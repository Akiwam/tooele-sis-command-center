# STORY-012 — Manage Insurance Requirements for Vehicle Coverage

As a fleet manager, I want to ensure all vehicles are covered under the CAL insurance policy, so that compliance with insurance requirements is maintained.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Fleet Management Team
**Blocked by:** STORY-011

## The requirement this satisfies

- **REQ-046** (Functional, must) — The system must manage insurance requirements ensuring all vehicles used are covered under the CAL insurance policy.

## How to build it

Integrate with CAL insurance database to verify and log vehicle insurance status.

## Failure paths you must handle

- Vehicle without insurance
- Expired insurance alert failure
- Insurance verification logging failure

## Where this fits

**Workspace:** Fleet Management · verify insurance

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a vehicle is added to the system, when it is registered, then the system verifies its insurance coverage under CAL policy.
- [ ] Given a vehicle's insurance is about to expire, when the expiration date is near, then the system alerts the fleet manager.
- [ ] Trust: Given a vehicle is used, when it is checked out, then the system logs the insurance verification.

When every box above is ticked, stop and show the demo.
