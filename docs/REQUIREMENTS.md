# Tooele Technical College - Student Information System — Requirements

A comprehensive Student Information System (SIS) for Tooele Technical College, focusing on integration, data security, compliance, and user-friendly interfaces.

This is the source of truth for what you are building. Your Claude Code prompts
point here. If you sharpen a requirement, edit it — your version is the real one.

| Kind | Meaning |
|---|---|
| Functional | something the system does |
| Safety | a guardrail, with a check that enforces it |
| Reliability | how it behaves when something fails |
| Constraint | a technology or vendor you must use — context, not a task |

## Assessment and Audit Capabilities

### REQ-011 — Safety · must

The system must allow the State of Utah or designated third parties to perform assessments, audits, and reviews.

Fulfilled by: STORY-011

## Communications and Case Management

### REQ-156 — Functional · must

The system must support multi-channel communication, including email, SMS, and system notifications.

Fulfilled by: STORY-008

## Confidentiality and Data Handling Protocols

### REQ-025 — Safety · must

The system must prohibit transferring, storing, or accessing Non-Public and/or State Data outside the United States without explicit authorization.

Fulfilled by: STORY-011

### REQ-027 — Safety · must

The system must treat Federal Data as confidential and not divulge it except as necessary for contract performance.

Fulfilled by: STORY-011

## Course and Enrollment Management

### REQ-068 — Functional · must

The system must support dynamic course scheduling and student enrollment in a non-term environment.

Fulfilled by: STORY-003, STORY-004

### REQ-149 — Functional · must

The system must enable flexible pacing and dynamic calculation of student completion timelines.

Fulfilled by: STORY-003

### REQ-154 — Functional · must

The system must support grade entry and synchronization with LMS, and provide alerts for academic performance issues.

Fulfilled by: STORY-013

### REQ-164 — Functional · must

The system must support the College's open-entry, one-course-at-a-time instructional model.

Fulfilled by: STORY-004

## Data Security and Compliance Framework

### REQ-005 — Safety · must

The system must report unauthorized access, acquisition, disclosure, loss of access, or destruction of data in compliance with the GDPA.

Fulfilled by: STORY-002

## Financials

### REQ-153 — Functional · must

The system must allow for charging different tuition and fees based on course start date and provide configurable payment plans.

Fulfilled by: STORY-006

## Implementation, Configuration, and Support

### REQ-161 — Functional · must

The system must provide implementation services, including configuration, migration, and deployment support.

Fulfilled by: STORY-015

### REQ-165 — Safety · must

The system must demonstrate the College's expected outcomes during trial testing.

Fulfilled by: STORY-016

### REQ-166 — Functional · must

The system must provide a project outline from kick-off to go live, including key milestones.

Fulfilled by: STORY-017

## Indemnification and Legal Compliance

### REQ-112 — Safety · must

The system must incorporate legal compliance features to ensure indemnification of Tooele Technical College.

Fulfilled by: STORY-011

## Insurance and Liability Management

### REQ-046 — Functional · must

The system must manage insurance requirements ensuring all vehicles used are covered under the CAL insurance policy.

Fulfilled by: STORY-012

## Integration and Technology

### REQ-159 — Safety · must

The system must support SSO and MFA security technologies based on SAML2.0.

Fulfilled by: STORY-014

## Integration Module

### REQ-001 — Functional · must

The system must integrate with the Canvas LMS using the functional Canvas API.

Fulfilled by: STORY-001

### REQ-144 — Constraint

The system must have a functional API for Canvas.

Fulfilled by: STORY-001

## Online Admissions Portal

### REQ-065 — Functional · must

The system must include an online admissions portal for submitting applications with dynamic program requirements.

Fulfilled by: STORY-005

### REQ-155 — Functional · must

The system must provide an online admissions application portal supporting custom forms and document uploads with dynamic requirements.

Fulfilled by: STORY-005

## Reporting and Analytics

### REQ-157 — Functional · must

The system must provide standard and ad hoc reporting capabilities, including compliance reporting.

Fulfilled by: STORY-010

## Technical Support and Training

### REQ-082 — Functional · must

The system must provide technical support and training resources for users.

Fulfilled by: STORY-009

### REQ-170 — Functional · must

The system must provide training scheduled no later than 30 days from full installation.

Fulfilled by: STORY-009

### REQ-175 — Functional · must

The system must provide technical support during normal business hours, excluding national holidays.

Fulfilled by: STORY-009

## User Interface and Experience

### REQ-146 — Safety · must

The system must meet Title II accessibility standards, WCAG 2.1 Level AA, and provide a SOC 2 Type II report annually.

Fulfilled by: STORY-007
