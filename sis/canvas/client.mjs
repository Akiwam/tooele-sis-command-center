/*
 * The SIS side of the Canvas connection (STORY-001, REQ-001, REQ-144).
 *
 * Every call has an explicit timeout and a capped number of attempts, and every attempt
 * (success or failure) is written to the integration log with who made it.
 *
 * Retried, because trying again can help: no answer in time, no connection, Canvas busy
 * (429) or Canvas briefly down (5xx). Not retried, because trying again cannot help and may
 * do harm: a refused token (401, retrying can get a key locked), forbidden (403), not found
 * (404) or any other 4xx.
 *
 * The base URL and token come from the caller (in production: environment variables), never
 * from this file. The repo is public.
 */
const RETRYABLE = new Set(['timeout', 'network', 'unavailable']);

export function createCanvasClient(options) {
  const { baseUrl, token, audit, userId, timeoutMs = 10_000, attempts = 3, backoffMs = 500, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = options;
  if (!baseUrl || !token) throw new Error('Canvas client needs a baseUrl and a token');
  if (!audit || !userId) throw new Error('Canvas client needs an audit log and the user id it acts as');
  if (!(attempts >= 1 && attempts <= 5)) throw new Error('attempts must be between 1 and 5');

  async function once(path, { method = 'GET', body } = {}) {
    let res;
    try {
      res = await fetch(path.startsWith('http') ? path : `${baseUrl}${path}`, {
        method,
        headers: { authorization: `Bearer ${token}`, accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      throw e.name === 'TimeoutError'
        ? new CanvasError('timeout', `Canvas did not answer within ${timeoutMs} ms.`)
        : new CanvasError('network', `Could not reach Canvas: ${e.message}`);
    }
    if (res.status === 401) throw new CanvasError('auth_failed', 'Canvas refused the token (401).');
    if (res.status === 429 || res.status >= 500) throw new CanvasError('unavailable', `Canvas answered ${res.status} for ${path}.`);
    if (!res.ok) throw new CanvasError('http_error', `Canvas answered ${res.status} for ${path}.`);
    const data = await res.json();
    const next = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get('link') || '');
    // A next page must stay on the same Canvas host: a Link header pointing anywhere else
    // would send our token to a server we never chose.
    if (next && new URL(next[1]).origin !== new URL(baseUrl).origin) throw new CanvasError('schema_changed', 'Canvas pointed the next page at a different host.');
    return { body: data, next: next ? next[1] : null };
  }

  async function request(action, subject, path, opts) {
    return (await requestPage(action, subject, path, opts)).body;
  }

  /*
   * `retry: false` is for calls that CREATE something. If a create times out we cannot tell
   * whether Canvas made it, and a blind retry could make it twice. Those callers check what
   * exists first and try again on their next run instead (see sis/canvas/enroll.mjs).
   */
  async function requestPage(action, subject, path, { retry = true, ...send } = {}) {
    const max = retry ? attempts : 1;
    for (let n = 1; ; n += 1) {
      try {
        const page = await once(path, send);
        audit.append({ user_id: userId, action, subject, result: 'ok', error: n > 1 ? `succeeded on attempt ${n} of ${max}` : null });
        return page;
      } catch (err) {
        audit.append({ user_id: userId, action, subject, result: 'failed', error: `${err.kind}: ${err.message} (attempt ${n} of ${max})` });
        if (!RETRYABLE.has(err.kind) || n >= max) throw err;
        await sleep(backoffMs * 2 ** (n - 1)); // 0.5 s, 1 s, 2 s ...
      }
    }
  }

  /**
   * Every course in a Canvas account, following Canvas's pagination. Capped at maxPages so a
   * Link header that never ends cannot loop forever. A body that is not a list means Canvas
   * changed its API: that is reported as schema_changed and never retried.
   */
  async function listCourses(accountId, { perPage = 100, maxPages = 50 } = {}) {
    const out = [];
    let path = `/api/v1/accounts/${encodeURIComponent(accountId)}/courses?per_page=${perPage}`;
    for (let page = 1; path; page += 1) {
      if (page > maxPages) throw new CanvasError('schema_changed', `Canvas returned more than ${maxPages} pages of courses.`);
      const { body, next } = await requestPage('canvas.list_courses', `account:${accountId} page:${page}`, path);
      if (!Array.isArray(body)) {
        audit.append({ user_id: userId, action: 'canvas.list_courses', subject: `account:${accountId}`, result: 'failed', error: 'schema_changed: the course list is not a list' });
        throw new CanvasError('schema_changed', 'Canvas answered the course list with something that is not a list.');
      }
      out.push(...body);
      path = next;
    }
    return out;
  }

  const sis = (sisUserId) => `sis_user_id:${sisUserId}`;
  return {
    getCourse: (id) => request('canvas.get_course', `course:${id}`, `/api/v1/courses/${encodeURIComponent(id)}`),
    listCourses,
    /** A student's enrollments in one Canvas course, found by their SIS id. */
    listEnrollments: (courseId, sisUserId) => request('canvas.list_enrollments', `course:${courseId} student:${sisUserId}`,
      `/api/v1/courses/${encodeURIComponent(courseId)}/enrollments?user_id=${encodeURIComponent(sis(sisUserId))}`),
    /** Enroll a student as active. Never retried: see requestPage. */
    createEnrollment: (courseId, sisUserId) => request('canvas.create_enrollment', `course:${courseId} student:${sisUserId}`,
      `/api/v1/courses/${encodeURIComponent(courseId)}/enrollments`,
      { retry: false, method: 'POST', body: { enrollment: { user_id: sis(sisUserId), type: 'StudentEnrollment', enrollment_state: 'active' } } }),
    /** The same client acting for a different user, so each log line names who asked. */
    as: (otherUserId) => createCanvasClient({ ...options, userId: otherUserId }),
  };
}

export class CanvasError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'CanvasError';
    this.kind = kind;
  }
}
