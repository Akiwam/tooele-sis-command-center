/*
 * A LOCAL STAND-IN FOR CANVAS, for tests and the demo only.
 *
 * We have no Canvas account or API token yet (STORY-001, decision A, 2026-12-10), so the SIS
 * is built against this small server, which answers the same requests real Canvas does for the
 * calls we use. The real client (sis/canvas/client.mjs) talks to it exactly as it would talk to
 * a real Canvas: swap the base URL and token and nothing else changes.
 *
 * It is NOT Canvas. Passing against it proves our logic, not Canvas's behaviour.
 *
 * Endpoints (Canvas REST v1 shapes, trimmed to the fields we read):
 *   GET  /api/v1/courses/:id                 one course
 *   GET  /api/v1/accounts/:id/courses        every course, paginated (Link: rel="next")
 *   GET  /api/v1/courses/:id/enrollments     enrollments, ?user_id=sis_user_id:X to filter
 *   POST /api/v1/courses/:id/enrollments     { enrollment: { user_id: "sis_user_id:X", type, enrollment_state } }
 *
 * Every request must carry `Authorization: Bearer <token>`; anything else gets 401, as Canvas does.
 */
import http from 'node:http';

export function createCanvasStandin({ token, courses = [] } = {}) {
  if (!token) throw new Error('createCanvasStandin needs a token to check requests against');
  /*
   * Test switches, so the failure paths can be exercised on purpose:
   *   failNext  answer the next N requests with 503 (Canvas briefly unavailable)
   *   hang      accept requests but never answer them (a dead network path)
   *   requests  how many requests reached the stand-in, to prove retries are capped
   */
  //   shapeChanged  answer the course list in a different shape, as if Canvas changed its API
  const state = { courses: new Map(courses.map((c) => [String(c.id), { ...c }])), failNext: 0, hang: false, requests: 0, shapeChanged: false, enrollments: [] };

  const send = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  const server = http.createServer((req, res) => {
    state.requests += 1;
    if (state.hang) return; // never answer: the caller's timeout must fire
    if (state.failNext > 0) {
      state.failNext -= 1;
      return send(res, 503, { errors: [{ message: 'Service temporarily unavailable.' }] });
    }
    if (req.headers.authorization !== `Bearer ${token}`) {
      return send(res, 401, { errors: [{ message: 'Invalid access token.' }] });
    }
    const url = new URL(req.url, 'http://standin');
    // GET /api/v1/accounts/:id/courses, paginated with a Link header the way Canvas does.
    if (req.method === 'GET' && /^\/api\/v1\/accounts\/\d+\/courses$/.test(url.pathname)) {
      if (state.shapeChanged) return send(res, 200, { courses: [...state.courses.values()] });
      const per = Math.min(Number(url.searchParams.get('per_page')) || 10, 100);
      const page = Number(url.searchParams.get('page')) || 1;
      const all = [...state.courses.values()];
      const slice = all.slice((page - 1) * per, page * per);
      if (page * per < all.length) {
        const next = new URL(url); next.searchParams.set('page', String(page + 1));
        res.setHeader('link', `<${next.href.replace('http://standin', `http://${req.headers.host}`)}>; rel="next"`);
      }
      return send(res, 200, slice);
    }
    // Enrollments in one course: list (filtered by user_id=sis_user_id:X) and create.
    const enr = /^\/api\/v1\/courses\/(\d+)\/enrollments$/.exec(url.pathname);
    if (enr) {
      if (!state.courses.has(enr[1])) return send(res, 404, { errors: [{ message: 'The specified resource does not exist.' }] });
      if (req.method === 'GET') {
        const who = (url.searchParams.get('user_id') || '').replace(/^sis_user_id:/, '');
        return send(res, 200, state.enrollments.filter((e) => String(e.course_id) === enr[1] && (!who || e.sis_user_id === who)));
      }
      if (req.method === 'POST') {
        let raw = '';
        req.on('data', (c) => { raw += c; });
        req.on('end', () => {
          let body;
          try { body = JSON.parse(raw); } catch { return send(res, 400, { errors: [{ message: 'Invalid JSON.' }] }); }
          const e = body && body.enrollment;
          if (!e || !/^sis_user_id:.+/.test(e.user_id || '')) return send(res, 400, { errors: [{ message: 'enrollment[user_id] is required.' }] });
          const created = { id: 9000 + state.enrollments.length + 1, course_id: Number(enr[1]), sis_user_id: e.user_id.replace(/^sis_user_id:/, ''), type: e.type || 'StudentEnrollment', enrollment_state: e.enrollment_state || 'invited' };
          state.enrollments.push(created);
          send(res, 200, created);
        });
        return;
      }
    }
    const course = /^\/api\/v1\/courses\/(\d+)$/.exec(url.pathname);
    if (req.method === 'GET' && course) {
      const c = state.courses.get(course[1]);
      return c ? send(res, 200, c) : send(res, 404, { errors: [{ message: 'The specified resource does not exist.' }] });
    }
    return send(res, 404, { errors: [{ message: 'The specified resource does not exist.' }] });
  });

  return {
    state,
    /** What a Canvas admin does in the Canvas UI: change a course, or remove one. */
    updateCourse: (id, patch) => { const c = state.courses.get(String(id)); if (!c) throw new Error(`no course ${id}`); Object.assign(c, patch); },
    removeCourse: (id) => state.courses.delete(String(id)),
    /** Starts on a free port and resolves to the base URL, e.g. http://127.0.0.1:53121 */
    listen: () => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`))),
    close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); }),
  };
}

// `npm run canvas:standin` starts one with a sample course, for poking at by hand.
if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const s = createCanvasStandin({ token: 'standin-token', courses: [{ id: 101, name: 'Clinical Procedures', course_code: 'MA-101', workflow_state: 'available' }] });
  s.listen().then((base) => console.log(`Canvas stand-in on ${base} (token: standin-token). Ctrl+C to stop.`));
}
