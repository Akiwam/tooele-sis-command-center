# STORY-004 — Implement Student Enrollment Features

As a student, I want to enroll in courses easily, so that I can manage my academic progression.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Enrollment Team
**Blocked by:** STORY-003

## The requirement this satisfies

- **REQ-068** (Functional, must) — The system must support dynamic course scheduling and student enrollment in a non-term environment.
- **REQ-164** (Functional, must) — The system must support the College's open-entry, one-course-at-a-time instructional model.

## How to build it

Develop enrollment workflows that support open-entry, one-course-at-a-time models. Ensure all actions are logged.

## Failure paths you must handle

- Enrollment errors
- Course drop fails
- Schedule conflicts
- Unauthorized enrollment changes
- System downtime

## Where this fits

**Workspace:** Enrollment Portal

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the enrollment period is open, When a student selects a course, Then they can enroll without errors.
- [ ] Given a student is enrolled, When they drop a course, Then their enrollment status is updated immediately.
- [ ] Trust: All enrollment actions are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
