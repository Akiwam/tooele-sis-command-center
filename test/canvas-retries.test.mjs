// STORY-001 failure paths: network trouble is retried a capped number of times, a refused
// token is not retried at all, and every attempt is in the integration log.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createCanvasStandin } from '../sis/canvas/standin.mjs';
import { createCanvasClient, CanvasError } from '../sis/canvas/client.mjs';
import { createAuditLog } from '../sis/audit/log.mjs';

const COURSE = { id: 101, name: 'Clinical Procedures' };
const tmpLog = () => createAuditLog({ file: path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sis-audit-')), 'integration.log') });
const noWait = async () => {};

async function withCanvas(fn) {
  const canvas = createCanvasStandin({ token: 't-good', courses: [COURSE] });
  const baseUrl = await canvas.listen();
  try { await fn(canvas, baseUrl); } finally { await canvas.close(); }
}

test('Canvas down twice, then up: the third attempt succeeds and all three are logged', async () => {
  await withCanvas(async (canvas, baseUrl) => {
    canvas.state.failNext = 2;
    const audit = tmpLog();
    const course = await createCanvasClient({ baseUrl, token: 't-good', audit, userId: 'svc-canvas-sync', sleep: noWait }).getCourse(101);
    assert.equal(course.name, 'Clinical Procedures');
    assert.equal(canvas.state.requests, 3);
    assert.deepEqual(audit.read().map((l) => l.result), ['failed', 'failed', 'ok']);
    assert.match(audit.read()[2].error, /attempt 3 of 3/);
  });
});

test('Canvas never answers: gives up after 3 timed-out attempts, not forever', async () => {
  await withCanvas(async (canvas, baseUrl) => {
    canvas.state.hang = true;
    const audit = tmpLog();
    const client = createCanvasClient({ baseUrl, token: 't-good', audit, userId: 'svc-canvas-sync', timeoutMs: 100, sleep: noWait });
    await assert.rejects(client.getCourse(101), (e) => e instanceof CanvasError && e.kind === 'timeout');
    assert.equal(canvas.state.requests, 3);
    assert.equal(audit.read().length, 3);
    assert.ok(audit.read().every((l) => l.result === 'failed' && /^timeout/.test(l.error)));
  });
});

test('a refused token is not retried: one attempt, one log line', async () => {
  await withCanvas(async (canvas, baseUrl) => {
    const audit = tmpLog();
    await assert.rejects(createCanvasClient({ baseUrl, token: 't-wrong', audit, userId: 'svc-canvas-sync', sleep: noWait }).getCourse(101), (e) => e.kind === 'auth_failed');
    assert.equal(canvas.state.requests, 1);
    assert.equal(audit.read().length, 1);
  });
});

test('no connection at all is reported as network and retried', async () => {
  const audit = tmpLog();
  const client = createCanvasClient({ baseUrl: 'http://127.0.0.1:1', token: 't', audit, userId: 'svc-canvas-sync', sleep: noWait });
  await assert.rejects(client.getCourse(101), (e) => e.kind === 'network');
  assert.equal(audit.read().length, 3);
});
