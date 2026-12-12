/*
 * SIS -> CANVAS ENROLLMENT PUSH (STORY-001, second criterion: "Given a student enrolls in a
 * course via SIS, When the enrollment is processed, Then the student's status is updated in
 * Canvas").
 *
 * One call, pushEnrollment(enrollmentId, actor), does this:
 *   1. Who is asking? Only a registrar, or the enrollment service itself, may send an
 *      enrollment to Canvas. Anyone else is refused BEFORE Canvas is contacted, and the refusal
 *      is logged (failure path: unauthorized data access).
 *   2. Mark the enrollment canvas_status "pending".
 *   3. Ask Canvas whether this student already has an enrollment in that course. If so, record
 *      "synced" and stop: no second enrollment. This is what makes the push idempotent, and it
 *      is also how a push that timed out is finished safely on the next try.
 *   4. Otherwise create the enrollment in Canvas (one attempt, never blindly retried).
 *   5. Record "synced" with the Canvas enrollment id, or "failed" with the reason.
 *
 * Every Canvas call is logged by the client under the actor's user id, and the outcome is
 * logged here, so the log shows who asked, what Canvas was asked, and what came of it.
 */
export const ENROLLMENT_SERVICE_ID = 'svc-enrollment';
const MAY_PUSH = (actor) => actor && (actor.role === 'registrar' || actor.user_id === ENROLLMENT_SERVICE_ID);

export class NotAllowedError extends Error {
  constructor(message) { super(message); this.name = 'NotAllowedError'; this.kind = 'not_allowed'; }
}

export function createEnrollmentPush({ client, store, audit, now = () => new Date() }) {
  async function pushEnrollment(enrollmentId, actor) {
    const userId = (actor && actor.user_id) || 'unknown';
    const subject = `enrollment:${enrollmentId}`;

    if (!MAY_PUSH(actor)) {
      audit.append({ user_id: userId, action: 'sis.enrollment_push', subject, result: 'failed', error: `not_allowed: role "${actor && actor.role}" may not send enrollments to Canvas` });
      throw new NotAllowedError('Only a registrar or the enrollment service may send an enrollment to Canvas.');
    }
    const e = store.get(enrollmentId);
    if (!e) throw new Error(`no enrollment ${enrollmentId}`);

    store.update(enrollmentId, { canvas_status: 'pending', canvas_error: null });
    const canvas = client.as(userId);
    try {
      const existing = (await canvas.listEnrollments(e.canvas_course_id, e.sis_user_id)).find((x) => x.type === 'StudentEnrollment');
      const result = existing || (await canvas.createEnrollment(e.canvas_course_id, e.sis_user_id));
      const saved = store.update(enrollmentId, { canvas_status: 'synced', canvas_enrollment_id: result.id, canvas_state: result.enrollment_state, canvas_synced_at: now().toISOString() });
      audit.append({ user_id: userId, action: 'sis.enrollment_push', subject, result: 'ok', error: existing ? 'already in Canvas; nothing created' : null });
      return saved;
    } catch (err) {
      store.update(enrollmentId, { canvas_status: 'failed', canvas_error: `${err.kind || 'error'}: ${err.message}` });
      audit.append({ user_id: userId, action: 'sis.enrollment_push', subject, result: 'failed', error: `${err.kind || 'error'}: ${err.message}` });
      throw err;
    }
  }

  return { pushEnrollment };
}
