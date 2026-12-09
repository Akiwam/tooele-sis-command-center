# STORY-017 — Provide Project Outline from Kick-off to Go Live

As a project coordinator, I want to provide a project outline from kick-off to go live, including key milestones, so that the project is well-organized and transparent.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Project Coordination Team
**Blocked by:** STORY-016

## The requirement this satisfies

- **REQ-166** (Functional, must) — The system must provide a project outline from kick-off to go live, including key milestones.

## How to build it

Develop a comprehensive project outline with milestones. Ensure logging of all updates and changes.

## Failure paths you must handle

- Milestone omission
- Progress update error
- Outline update logging failure

## Where this fits

**Workspace:** Project Management · create outline

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a project is initiated, when the outline is created, then the system includes all key milestones.
- [ ] Given a milestone is reached, when progress is updated, then the system reflects the current status.
- [ ] Trust: Given the project outline is updated, when changes occur, then the system logs the update history.

When every box above is ticked, stop and show the demo.
