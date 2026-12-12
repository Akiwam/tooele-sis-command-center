// STORY-001 walking skeleton: the SIS can reach Canvas (the local stand-in) and read a course,
// a bad token is refused rather than ignored, and every call lands in the integration log.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCanvasStandin } from '../sis/canvas/standin.mjs';
import { createCanvasClient, CanvasError } from '../sis/canvas/client.mjs';
import { createAuditLog } from '../sis/audit/log.mjs';

const COURSE = { id: 101, name: 'Clinical Procedures', course_code: 'MA-101', workflow_state: 'available' };
const tmpLog = () => createAuditLog({ file: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sis-audit-')), 'integration.log') });

async function withCanvas(fn) {
  const canvas = createCanvasStandin({ token: 't-good', courses: [COURSE] });
  const baseUrl = await canvas.listen();
  try { await fn(baseUrl); } finally { await canvas.close(); }
}

test('reads a course from Canvas end to end', async () => {
  await withCanvas(async (baseUrl) => {
    const course = await createCanvasClient({ baseUrl, token: 't-good', audit: tmpLog(), userId: 'svc-canvas-sync' }).getCourse(101);
    assert.equal(course.name, 'Clinical Procedures');
  });
});

test('failure path: a wrong token is reported as auth_failed', async () => {
  await withCanvas(async (baseUrl) => {
    const client = createCanvasClient({ baseUrl, token: 't-wrong', audit: tmpLog(), userId: 'svc-canvas-sync' });
    await assert.rejects(client.getCourse(101), (e) => e instanceof CanvasError && e.kind === 'auth_failed');
  });
});

test('trust: a successful call is logged with a timestamp and the user id', async () => {
  await withCanvas(async (baseUrl) => {
    const audit = tmpLog();
    await createCanvasClient({ baseUrl, token: 't-good', audit, userId: 'u101' }).getCourse(101);
    const [line] = audit.read();
    assert.equal(line.user_id, 'u101');
    assert.equal(line.action, 'canvas.get_course');
    assert.equal(line.subject, 'course:101');
    assert.equal(line.result, 'ok');
    assert.ok(!Number.isNaN(Date.parse(line.at)), 'at is a real timestamp');
  });
});

test('trust: a refused call is logged as failed, and the token is never written', async () => {
  await withCanvas(async (baseUrl) => {
    const audit = tmpLog();
    await assert.rejects(createCanvasClient({ baseUrl, token: 't-wrong', audit, userId: 'svc-canvas-sync' }).getCourse(101));
    const [line] = audit.read();
    assert.equal(line.result, 'failed');
    assert.match(line.error, /^auth_failed/);
    assert.ok(!fs.readFileSync(audit.file, 'utf8').includes('t-wrong'), 'the token never reaches the log');
  });
});

test('trust: the log refuses an entry that tries to carry a secret', () => {
  assert.throws(() => tmpLog().append({ user_id: 'u1', action: 'x', subject: 'y', result: 'ok', token: 'abc' }), /must not carry/);
});
