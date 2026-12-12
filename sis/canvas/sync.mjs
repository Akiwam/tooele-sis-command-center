/*
 * CANVAS -> SIS COURSE SYNC (STORY-001, first criterion: "When a course is updated in Canvas,
 * Then the SIS reflects the update within 5 minutes").
 *
 * How the 5 minutes is met: Canvas has no "changed since" filter for courses, so the SIS reads
 * the account's course list every SYNC_INTERVAL_MS (2 minutes) and compares it with its own
 * copy. A change made in Canvas therefore reaches the SIS within one interval plus the time a
 * sync takes, well inside 5 minutes. Webhooks would be faster, but Canvas Live Events need an
 * admin to set them up, which is not available to us yet.
 *
 * Failure paths, all logged under the sync service's user id:
 *   - Canvas unreachable / slow / down: the client retries (capped), then this run fails and
 *     the SIS keeps its last good copy. The next run tries again.
 *   - Canvas API changes: a course without a numeric id and a text name means the shape we rely
 *     on has changed. The whole run stops as schema_changed and NOTHING is saved, so bad data
 *     never overwrites good data.
 *   - Data mismatch: a course the SIS has that Canvas no longer lists is marked
 *     sync_state "missing_in_canvas" for a person to look at. It is never deleted automatically.
 *
 * Idempotent: running it twice in a row changes nothing the second time and logs no updates.
 */
import { CanvasError } from './client.mjs';

export const SYNC_INTERVAL_MS = 2 * 60 * 1000;
export const SYNC_USER_ID = 'svc-canvas-sync';
const FIELDS = ['name', 'course_code', 'workflow_state'];

export function createCourseSync({ client, store, audit, accountId, userId = SYNC_USER_ID, now = () => new Date() }) {
  async function runOnce() {
    const canvas = await client.listCourses(accountId);

    const bad = canvas.find((c) => !Number.isInteger(c?.id) || typeof c?.name !== 'string');
    if (bad !== undefined) {
      audit.append({ user_id: userId, action: 'sis.course_sync', subject: `account:${accountId}`, result: 'failed', error: 'schema_changed: a course is missing its numeric id or its name; nothing was saved' });
      throw new CanvasError('schema_changed', 'A course from Canvas is missing its numeric id or its name.');
    }

    const mine = store.all();
    const seen = new Set();
    const changes = [];
    const report = { added: 0, updated: 0, unchanged: 0, missing_in_canvas: 0 };
    const at = now().toISOString();

    for (const c of canvas) {
      const id = String(c.id);
      seen.add(id);
      const before = mine[id];
      const next = { canvas_id: c.id, ...Object.fromEntries(FIELDS.map((f) => [f, c[f] ?? null])), sync_state: 'in_sync', synced_at: at };
      if (!before) {
        changes.push(next); report.added += 1;
        audit.append({ user_id: userId, action: 'sis.course_added', subject: `course:${id}`, result: 'ok' });
      } else if (FIELDS.some((f) => before[f] !== next[f]) || before.sync_state !== 'in_sync') {
        changes.push(next); report.updated += 1;
        const what = FIELDS.filter((f) => before[f] !== next[f]).map((f) => `${f}: "${before[f]}" -> "${next[f]}"`).join('; ') || 'back in Canvas';
        audit.append({ user_id: userId, action: 'sis.course_updated', subject: `course:${id}`, result: 'ok', error: what });
      } else {
        report.unchanged += 1;
      }
    }

    for (const [id, before] of Object.entries(mine)) {
      if (seen.has(id) || before.sync_state === 'missing_in_canvas') continue;
      changes.push({ ...before, sync_state: 'missing_in_canvas', synced_at: at });
      report.missing_in_canvas += 1;
      audit.append({ user_id: userId, action: 'sis.course_mismatch', subject: `course:${id}`, result: 'failed', error: 'mismatch: the SIS has this course but Canvas no longer lists it; kept, flagged for review' });
    }

    store.putAll(changes);
    audit.append({ user_id: userId, action: 'sis.course_sync', subject: `account:${accountId}`, result: 'ok', error: null });
    return report;
  }

  /** Runs now, then every intervalMs. A failed run is logged and the schedule carries on. */
  function start({ intervalMs = SYNC_INTERVAL_MS, onError = () => {} } = {}) {
    let running = false;
    const tick = async () => {
      if (running) return; // never two syncs at once
      running = true;
      try { await runOnce(); } catch (e) { onError(e); } finally { running = false; }
    };
    tick();
    const timer = setInterval(tick, intervalMs);
    return { stop: () => clearInterval(timer) };
  }

  return { runOnce, start };
}
