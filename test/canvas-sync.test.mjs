// STORY-001 criterion 1: "Given the SIS is operational, When a course is updated in Canvas,
// Then the SIS reflects the update within 5 minutes", plus its failure paths.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCanvasStandin } from '../sis/canvas/standin.mjs';
import { createCanvasClient } from '../sis/canvas/client.mjs';
import { createAuditLog } from '../sis/audit/log.mjs';
import { createCourseStore } from '../sis/courses/store.mjs';
import { createCourseSync, SYNC_INTERVAL_MS } from '../sis/canvas/sync.mjs';

const COURSES = [
  { id: 101, name: 'Clinical Procedures', course_code: 'MA-101', workflow_state: 'available' },
  { id: 102, name: 'Blueprint Reading', course_code: 'WLD-104', workflow_state: 'available' },
  { id: 103, name: 'Networking Essentials', course_code: 'IT-105', workflow_state: 'available' },
];

async function setup(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sis-sync-'));
  const canvas = createCanvasStandin({ token: 't-good', courses: COURSES });
  const baseUrl = await canvas.listen();
  const audit = createAuditLog({ file: path.join(dir, 'integration.log') });
  const store = createCourseStore({ file: path.join(dir, 'courses.json') });
  const client = createCanvasClient({ baseUrl, token: 't-good', audit, userId: 'svc-canvas-sync', sleep: async () => {} });
  const sync = createCourseSync({ client, store, audit, accountId: 1 });
  try { await fn({ canvas, audit, store, sync }); } finally { await canvas.close(); }
}

test('a course renamed in Canvas is renamed in the SIS on the next sync', async () => {
  await setup(async ({ canvas, store, sync, audit }) => {
    assert.deepEqual(await sync.runOnce(), { added: 3, updated: 0, unchanged: 0, missing_in_canvas: 0 });
    canvas.updateCourse(101, { name: 'Clinical Procedures I' });
    assert.deepEqual(await sync.runOnce(), { added: 0, updated: 1, unchanged: 2, missing_in_canvas: 0 });
    assert.equal(store.get(101).name, 'Clinical Procedures I');
    const line = audit.read().find((l) => l.action === 'sis.course_updated');
    assert.equal(line.user_id, 'svc-canvas-sync');
    assert.match(line.error, /Clinical Procedures" -> "Clinical Procedures I/);
  });
});

test('the sync runs every 2 minutes, so a change lands well inside 5 minutes', async () => {
  assert.ok(SYNC_INTERVAL_MS <= 5 * 60 * 1000 / 2, 'interval leaves at least half the 5-minute budget for the run itself');
  mock.timers.enable({ apis: ['setInterval'] });
  const settle = () => new Promise((r) => setImmediate(r)); // let the running sync finish
  try {
    let runs = 0;
    const fake = createCourseSync({ client: { listCourses: async () => { runs += 1; return []; } }, store: { all: () => ({}), putAll: () => {} }, audit: { append: () => {} }, accountId: 1 });
    const job = fake.start();
    assert.equal(runs, 1, 'runs at once on start');
    await settle();
    mock.timers.tick(SYNC_INTERVAL_MS);
    await settle();
    mock.timers.tick(SYNC_INTERVAL_MS);
    await settle();
    assert.equal(runs, 3, 'and again every interval: within 5 minutes of a change, at least two syncs have run');
    job.stop();
  } finally {
    mock.timers.reset();
  }
});

test('running the sync twice changes nothing the second time', async () => {
  await setup(async ({ sync, audit }) => {
    await sync.runOnce();
    const before = audit.read().filter((l) => l.action !== 'sis.course_sync' && l.action !== 'canvas.list_courses').length;
    assert.deepEqual(await sync.runOnce(), { added: 0, updated: 0, unchanged: 3, missing_in_canvas: 0 });
    assert.equal(audit.read().filter((l) => l.action !== 'sis.course_sync' && l.action !== 'canvas.list_courses').length, before);
  });
});

test('data mismatch: a course gone from Canvas is flagged, not deleted', async () => {
  await setup(async ({ canvas, store, sync, audit }) => {
    await sync.runOnce();
    canvas.removeCourse(102);
    const report = await sync.runOnce();
    assert.equal(report.missing_in_canvas, 1);
    assert.equal(store.get(102).sync_state, 'missing_in_canvas');
    assert.equal(store.get(102).name, 'Blueprint Reading', 'the SIS keeps what it had');
    assert.ok(audit.read().some((l) => l.action === 'sis.course_mismatch' && l.result === 'failed'));
  });
});

test('Canvas API change: an unexpected shape stops the run and saves nothing', async () => {
  await setup(async ({ canvas, store, sync }) => {
    await sync.runOnce();
    canvas.updateCourse(101, { name: 'Should not arrive' });
    canvas.state.shapeChanged = true;
    await assert.rejects(sync.runOnce(), (e) => e.kind === 'schema_changed');
    assert.equal(store.get(101).name, 'Clinical Procedures', 'the last good copy is untouched');
  });
});

test('Canvas API change: a course missing its id stops the run and saves nothing', async () => {
  await setup(async ({ canvas, store, sync, audit }) => {
    await sync.runOnce();
    canvas.updateCourse(103, { id: 'abc', name: 'Changed' });
    await assert.rejects(sync.runOnce(), (e) => e.kind === 'schema_changed');
    assert.equal(store.get(103).name, 'Networking Essentials');
    assert.ok(audit.read().some((l) => l.action === 'sis.course_sync' && l.result === 'failed'));
  });
});

test('pagination: every page of courses is read', async () => {
  await setup(async ({ canvas, sync, store }) => {
    for (let i = 0; i < 250; i += 1) canvas.state.courses.set(String(1000 + i), { id: 1000 + i, name: `Course ${i}`, course_code: `C-${i}`, workflow_state: 'available' });
    const report = await sync.runOnce();
    assert.equal(report.added, 253);
    assert.equal(Object.keys(store.all()).length, 253);
  });
});
