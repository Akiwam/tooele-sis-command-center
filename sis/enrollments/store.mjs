/*
 * The SIS's enrollments (STORY-001 needs only the Canvas side of them: whether Canvas has this
 * enrollment yet). STORY-004 builds the rest of enrollment on top of this file.
 *
 * Same walking-skeleton pattern as sis/courses/store.mjs: a JSON file under data/ (kept out of
 * the public repo), saved through a temp file and a rename.
 */
import fs from 'node:fs';
import path from 'node:path';

export function createEnrollmentStore({ file }) {
  if (!file) throw new Error('createEnrollmentStore needs a file path');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const load = () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {});
  const save = (all) => { fs.writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2)); fs.renameSync(`${file}.tmp`, file); };

  return {
    get: (id) => load()[id] || null,
    put: (enrollment) => { const all = load(); all[enrollment.id] = enrollment; save(all); },
    /** Change some fields of one enrollment, leaving the rest as they are. */
    update: (id, patch) => { const all = load(); if (!all[id]) throw new Error(`no enrollment ${id}`); all[id] = { ...all[id], ...patch }; save(all); return all[id]; },
  };
}
