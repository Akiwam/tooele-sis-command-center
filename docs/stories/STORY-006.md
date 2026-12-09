# STORY-006 — Implement Financial Management Features

As a financial officer, I want to manage tuition and fees, so that I can offer flexible payment options to students.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Financial Team
**Blocked by:** STORY-005

## The requirement this satisfies

- **REQ-153** (Functional, must) — The system must allow for charging different tuition and fees based on course start date and provide configurable payment plans.

## How to build it

Develop financial management features that support variable pricing and payment plans. Ensure all transactions are logged.

## Failure paths you must handle

- Incorrect tuition calculation
- Payment plan activation fails
- Transaction logging errors
- Unauthorized financial changes
- System downtime

## Where this fits

**Workspace:** Financial Management Interface

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a course has variable pricing, When a student enrolls, Then the correct tuition is applied.
- [ ] Given a student selects a payment plan, When they confirm, Then the plan is activated immediately.
- [ ] Trust: All financial transactions are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
