// STORY-001 criterion 2: "Given a student enrolls in a course via SIS, When the enrollment is
// processed, Then the student's status is updated in Canvas", plus its failure paths.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCanvasStandin } from '../sis/canvas/standin.mjs';
import { createCanvasClient } from '../sis/canvas/client.mjs';
import { createAuditLog } from '../sis/audit/log.mjs';
import { createEnrollmentStore } from '../sis/enrollments/store.mjs';
import { createEnrollmentPush, ENROLLMENT_SERVICE_ID } from '../sis/canvas/enroll.mjs';

const REGISTRAR = { user_id: 'u101', role: 'registrar' };
const KAI = { id: 'e101', sis_user_id: 's101', canvas_course_id: 101 };

async function setup(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sis-enroll-'));
  const canvas = createCanvasStandin({ token: 't-good', courses: [{ id: 101, name: 'Clinical Procedures' }] });
  const baseUrl = await canvas.listen();
  const audit = createAuditLog({ file: path.join(dir, 'integration.log') });
  const store = createEnrollmentStore({ file: path.join(dir, 'enrollments.json') });
  store.put({ ...KAI });
  const client = createCanvasClient({ baseUrl, token: 't-good', audit, userId: ENROLLMENT_SERVICE_ID, sleep: async () => {} });
  try { await fn({ canvas, baseUrl, audit, store, push: createEnrollmentPush({ client, store, audit }) }); } finally { await canvas.close(); }
}

test('an enrollment processed in the SIS appears in Canvas and is marked synced', async () => {
  await setup(async ({ canvas, store, push, audit }) => {
    const saved = await push.pushEnrollment('e101', REGISTRAR);
    assert.equal(canvas.state.enrollments.length, 1);
    assert.equal(canvas.state.enrollments[0].sis_user_id, 's101');
    assert.equal(canvas.state.enrollments[0].enrollment_state, 'active');
    assert.equal(saved.canvas_status, 'synced');
    assert.equal(store.get('e101').canvas_enrollment_id, canvas.state.enrollments[0].id);
    assert.ok(audit.read().filter((l) => l.user_id === 'u101').length >= 3, 'the registrar is named on every line: list, create, outcome');
  });
});

test('pushing the same enrollment twice creates only one Canvas enrollment', async () => {
  await setup(async ({ canvas, push, audit }) => {
    await push.pushEnrollment('e101', REGISTRAR);
    await push.pushEnrollment('e101', { user_id: ENROLLMENT_SERVICE_ID, role: 'service' });
    assert.equal(canvas.state.enrollments.length, 1);
    assert.match(audit.read().at(-1).error, /already in Canvas/);
  });
});

test('unauthorized: an instructor may not push, and Canvas is never contacted', async () => {
  await setup(async ({ canvas, store, push, audit }) => {
    await assert.rejects(push.pushEnrollment('e101', { user_id: 'u103', role: 'instructor' }), (e) => e.kind === 'not_allowed');
    assert.equal(canvas.state.requests, 0);
    assert.equal(store.get('e101').canvas_status, undefined, 'nothing changed on the enrollment');
    const [line] = audit.read();
    assert.equal(line.user_id, 'u103');
    assert.equal(line.result, 'failed');
    assert.match(line.error, /^not_allowed/);
  });
});

test('Canvas down: the enrollment is marked failed with the reason, and a later push finishes it', async () => {
  await setup(async ({ canvas, store, push }) => {
    canvas.state.failNext = 3; // the lookup's three attempts all fail
    await assert.rejects(push.pushEnrollment('e101', REGISTRAR), (e) => e.kind === 'unavailable');
    assert.equal(store.get('e101').canvas_status, 'failed');
    assert.match(store.get('e101').canvas_error, /^unavailable/);
    assert.equal(canvas.state.enrollments.length, 0);

    await push.pushEnrollment('e101', REGISTRAR);
    assert.equal(store.get('e101').canvas_status, 'synced');
    assert.equal(canvas.state.enrollments.length, 1);
  });
});

test('a create that fails is not retried blindly: one POST, then the next push checks first', async () => {
  await setup(async ({ canvas, baseUrl, store, audit }) => {
    // A client whose lookup succeeds, after which Canvas goes down for exactly one request.
    const base = createCanvasClient({ baseUrl, token: 't-good', audit, userId: ENROLLMENT_SERVICE_ID, sleep: async () => {} });
    const client = { as: (u) => { const c = base.as(u); return { ...c, listEnrollments: async (...a) => { const r = await c.listEnrollments(...a); canvas.state.failNext = 1; return r; } }; } };
    const push = createEnrollmentPush({ client, store, audit });

    const before = canvas.state.requests;
    await assert.rejects(push.pushEnrollment('e101', REGISTRAR), (e) => e.kind === 'unavailable');
    assert.equal(canvas.state.requests - before, 2, 'one lookup + one POST: the POST was not retried');
    assert.equal(store.get('e101').canvas_status, 'failed');

    // Next push (normal client) checks Canvas first and then creates exactly one.
    await createEnrollmentPush({ client: base, store, audit }).pushEnrollment('e101', REGISTRAR);
    assert.equal(canvas.state.enrollments.length, 1);
    assert.equal(store.get('e101').canvas_status, 'synced');
  });
});
