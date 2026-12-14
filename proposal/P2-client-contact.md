# P2: Establish rapport with the client contract manager (DRAFT, not committed)

Tooele Technical College, Student Information System, RFP Q2701. Proposal due **Fri 2026-12-18, 2:00 PM MST**, electronically via **U3P** (Ali, 2026-12-13, quoting RFP Section 2).

## 1. The one authorized client contact

The RFP names **no individual**. Section 2 (as quoted by Ali, BC comment 10602329565, 2026-12-13):
- Issuing office: "The Fiscal Services Department of Tooele Technical College" (88 S Tooele Blvd, Tooele, UT 84074).
- Suppliers may not discuss the RFP with anyone "except the Purchasing Official assigned to this RFP". The "Purchasing Official is the sole source of official information".
- Reference number in Section 2: "Q27001" (the file names say Q2701).

| Field | Value | Source |
|---|---|---|
| Role | **The Purchasing Official assigned to RFP Q27001 / Q2701** | RFP Section 2 |
| Name | **[WAITING: from the U3P event page; Ali will post it]** | Ali, BC 10602329565 |
| Email | **[WAITING: same]** | same |
| Channel | **U3P**, the official channel for this solicitation | Ali, BC 10602329565 |

**Rule:** the Purchasing Official is the only external contact for this pursuit. Contacting anyone else about the RFP breaks Section 2, and the dossier warns that ex-parte contact can disqualify the bid.

**Not the contract contact.** The portal dossier detected these, but none of them manages this contract. Do not contact them about the bid:
- DTS-SOC@utah.gov, (801) 538-3011: Utah DTS Security Operations Center, for security incident reporting (source: `2-Att.-B-Agency-IT-Terms-and-Conditions.docx`).
- 800-233-1121: SciQuest supplier-portal customer service (source: `5-RFP Q2701 Student Information System V1.3.docx`).
- Anyone else at Tooele Technical College, the State of Utah or DTS.

**Internal, not external:** Sharath is contacted in P4 and P7 only. Ali and Kes handle U3P, addenda, pricing and approvals.

## 2. Message to the Purchasing Official (DRAFT, held for Ali, never auto-sent; sent through U3P)

**Note for Ali:** the inquiry period closed on **Nov 30, 2026, 2:00 PM MST** (RFP V1.3), and no pre-proposal conference is being held, so a new question may not get an answer. This message therefore asks **no questions about the requirements**. It only introduces Colaberry, confirms that we intend to respond by the due date through U3P, and names one person for any procedural notice. Ali decides whether and when to send it, and who signs it.

> **To:** [Purchasing Official, from the U3P event page], via U3P
> **Subject:** RFP Q27001 Student Information System: Colaberry intends to respond
>
> Dear [Name],
>
> Thank you for issuing RFP Q27001 for Tooele Technical College's Student Information System. I am writing to let you know that Colaberry intends to submit a proposal by the December 18, 2026, 2:00 PM MST deadline through U3P.
>
> We have no questions on the requirements, as the inquiry period has closed. If the College issues an addendum or any procedural notice for this solicitation, [authorized representative] is our point of contact.
>
> We appreciate the work that went into this solicitation and look forward to submitting our response.
>
> Kind regards,
> [Authorized representative, title]
> Colaberry

## 3. Questions to bring to a client meeting

No pre-proposal conference will be held (RFP V1.3). These are ready in case the College invites us to a meeting, an oral presentation or trial testing (REQ-165), and they are asked only of the Purchasing Official or in a meeting the Purchasing Official arranges.

**Trial testing and Canvas**
1. For trial testing, will the College provide a Canvas test instance and a test course, and who sets up the API access on the College side? (REQ-001, REQ-144)
2. Which outcomes will the College measure during trial testing, and over what period? (REQ-165)
3. Is Canvas the only LMS in scope, or should grade sync also cover another system? (REQ-001, STORY-013)

**Data, security and compliance**
4. Who at the College or the State will run the assessments, audits and reviews the RFP allows, and how much notice do they need? (REQ-011)
5. For data that must stay in the United States, who gives "explicit authorization" for an exception, if one is ever needed? (REQ-025)
6. Would the College accept a SOC 2 Type I report now, with Type II on a stated timeline, during the first contract year? (REQ-146)
7. Which identity provider will SSO and MFA connect to (SAML 2.0)? (REQ-159)

**Implementation**
8. Which systems and how many years of student records should be migrated at go-live? (STORY-015)
9. Who on the College side approves each implementation milestone from kick-off to go-live? (STORY-017)
10. Are there blackout dates in the academic calendar when go-live or cut-over must not happen?

**Not asked here:** pricing (stays with Ali and Kes), anything already answered in the RFP, and anything that would reopen the closed inquiry period.

## 4. Contact log

| Date | With | Channel | What | Approved by |
|---|---|---|---|---|
| 2026-12-13 | Ali (internal) | Basecamp, Tooele ticket, comment 10602348913 | Message draft in section 2 handed to Ali for review; Purchasing Official's name pending Ali's U3P check. Nothing sent to the client. | Held for Ali |

Trust: the only external person contacted about this pursuit is the authorized client contact above, and every outreach is a draft Ali approves before it is sent.
