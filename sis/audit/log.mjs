/*
 * THE INTEGRATION LOG (STORY-001 Trust criterion: "All integration actions are logged with
 * timestamps and user IDs").
 *
 * Append-only: one JSON object per line, and nothing in this module edits or deletes a line.
 * A State audit (REQ-011) reads it as it was written.
 *
 * Every line has:
 *   at       ISO-8601 time the action finished
 *   user_id  who acted: a person's user id, or a service id such as "svc-canvas-sync"
 *   action   what was attempted, e.g. "canvas.get_course"
 *   subject  what it was about, e.g. "course:101"
 *   result   "ok" or "failed"
 *   error    the failure kind and message, or null
 *
 * It never takes secrets: there is no field for a token, and `append` refuses an entry that
 * carries one, so a careless caller cannot write the Canvas key into a log someone else reads.
 */
import fs from 'node:fs';
import path from 'node:path';

const REQUIRED = ['user_id', 'action', 'subject', 'result'];
const SECRET_KEYS = /token|secret|password|authorization/i;

export function createAuditLog({ file, now = () => new Date() }) {
  if (!file) throw new Error('createAuditLog needs a file path');
  fs.mkdirSync(path.dirname(file), { recursive: true });

  function append(entry) {
    for (const k of REQUIRED) if (!entry[k]) throw new Error(`audit entry is missing ${k}`);
    if (!['ok', 'failed'].includes(entry.result)) throw new Error(`audit result must be ok or failed, got ${entry.result}`);
    const bad = Object.keys(entry).find((k) => SECRET_KEYS.test(k));
    if (bad) throw new Error(`audit entry must not carry "${bad}"`);
    const line = { at: now().toISOString(), user_id: entry.user_id, action: entry.action, subject: entry.subject, result: entry.result, error: entry.error ?? null };
    fs.appendFileSync(file, JSON.stringify(line) + '\n');
    return line;
  }

  /** Every line, oldest first. For audits and tests; the log itself is never rewritten. */
  function read() {
    if (!fs.existsSync(file)) return [];
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  }

  return { append, read, file };
}
