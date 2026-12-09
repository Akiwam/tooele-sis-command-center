# STORY-008 — Implement Multi-Channel Communication Features

As an advisor, I want to communicate with students via multiple channels, so that I can provide timely support.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Communications Team
**Blocked by:** STORY-007

## The requirement this satisfies

- **REQ-156** (Functional, must) — The system must support multi-channel communication, including email, SMS, and system notifications.

## How to build it

Develop communication features supporting email, SMS, and notifications. Ensure all communications are logged.

## Failure paths you must handle

- Message delivery failures
- Incorrect channel selection
- Communication logging errors
- Unauthorized access to communications
- System downtime

## Where this fits

**Workspace:** Communications Dashboard

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a communication is sent, When a student receives it, Then it is delivered via the selected channel (email, SMS, notification).
- [ ] Given a student responds, When the response is logged, Then it is accessible to advisors.
- [ ] Trust: All communications are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
