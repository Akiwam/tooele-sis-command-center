# STORY-014 — Implement SSO and MFA Security Technologies

As a system administrator, I want to implement SSO and MFA based on SAML2.0, so that user authentication is secure and streamlined.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** IT Security Team
**Blocked by:** STORY-013

## The requirement this satisfies

- **REQ-159** (Safety, must) — The system must support SSO and MFA security technologies based on SAML2.0.

## How to build it

Configure SSO and MFA using SAML2.0. Ensure logging of all authentication attempts and failures.

## Failure paths you must handle

- SSO configuration error
- MFA prompt failure
- Authentication logging failure

## Where this fits

**Runs headless:** Authentication Service — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a user attempts to log in, when SSO is configured, then the system authenticates using SAML2.0.
- [ ] Given a user logs in, when MFA is required, then the system prompts for additional authentication.
- [ ] Trust: Given a login attempt, when authentication fails, then the system logs the attempt and failure reason.

When every box above is ticked, stop and show the demo.
