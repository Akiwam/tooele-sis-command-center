/*
 * The SIS's own copy of its courses (STORY-001). Canvas is where instructors edit a course;
 * this is what the rest of the SIS reads, kept in step by sis/canvas/sync.mjs.
 *
 * Walking skeleton: a JSON file, written whole on each save (write to a temp file, then rename,
 * so a crash mid-save never leaves half a file). A database replaces this later without
 * changing the four functions below.
 *
 * The file lives under data/, which .gitignore keeps out of the public repo.
 */
import fs from 'node:fs';
import path from 'node:path';

export function createCourseStore({ file }) {
  if (!file) throw new Error('createCourseStore needs a file path');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const load = () => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {});
  const save = (all) => { fs.writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2)); fs.renameSync(`${file}.tmp`, file); };

  return {
    /** Every course, keyed by its Canvas id. */
    all: () => load(),
    get: (canvasId) => load()[String(canvasId)] || null,
    /** Insert or replace one course. */
    put: (course) => { const all = load(); all[String(course.canvas_id)] = course; save(all); },
    /** Replace many in one write, so a sync is saved all together or not at all. */
    putAll: (courses) => { const all = load(); for (const c of courses) all[String(c.canvas_id)] = c; save(all); },
  };
}
