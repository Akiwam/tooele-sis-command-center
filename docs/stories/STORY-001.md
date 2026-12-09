# STORY-001 — Integrate SIS with Canvas LMS

As an administrator, I want the SIS to integrate with Canvas LMS, so that course materials and student progress are synchronized.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Integration Team
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-001** (Functional, must) — The system must integrate with the Canvas LMS using the functional Canvas API.
- **REQ-144** (Constraint, must) — The system must have a functional API for Canvas.

## How to build it

Use the Canvas API to establish a secure connection for data exchange. Ensure all API calls are logged.

## Failure paths you must handle

- API authentication fails
- Data mismatch between systems
- Network connectivity issues
- Canvas API changes
- Unauthorized data access

## Where this fits

**Workspace:** Integration Dashboard

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the SIS is operational, When a course is updated in Canvas, Then the SIS reflects the update within 5 minutes.
- [ ] Given a student enrolls in a course via SIS, When the enrollment is processed, Then the student's status is updated in Canvas.
- [ ] Trust: All integration actions are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
