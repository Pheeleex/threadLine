# Jobs: product plan

## Product boundary

The app is an internal workspace for one studio and its staff. A client never needs an account and does not see any part of this app. Client messages continue through the source channel, such as WhatsApp or Instagram. The app does not send job details or internal dates to clients.

Each account represents one studio. The workspace should feel tailored to that studio, using its name and identity where appropriate. Do not add a studio switcher or suggest that one account manages multiple studios.

The app supports the studio's existing way of working. It does not decide whether staff should promise a client a date. Staff may optionally document something they have already communicated, but this is separate from an internal target and does not send anything.

## Goal

A job is the studio's durable internal work record. Staff should be able to see who requested the work, which customer it belongs to, what the studio is making, what changed, who changed it, when it changed, and how each change affected the studio's internal target date.

The record distinguishes facts supplied by the customer from internal studio planning. A customer-requested date must never become an internal target automatically, and an internal target must never be described as a client promise.

## Information a job keeps

### Identity and source

- **Work item:** garment or service, with its current description.
- **Customer:** the customer record associated with the job.
- **Requester:** the person who asked for the work. This can be a contact from a conversation and can differ from the customer record.
- **Source:** linked conversation and channel when the job came from an enquiry, or “Created manually” when it did not.
- **Requested at:** when the enquiry arrived or the manual job was created.
- **Created by / owner:** which staff member created the record and who currently owns the work. The prototype can use the existing Studio Ade identity until it has real staff accounts.

Keep a requester name snapshot in the job record so later customer-profile edits do not rewrite who originally made the request.

### Dates and commitments

Keep these concepts separate:

1. **Customer-requested date:** the date the customer asked for, including their original wording when it is not a confirmed calendar date.
2. **Internal target date:** the date the studio is aiming to finish by. It is for studio planning and tracking. It is not shared with clients by this app.
3. **Optional client commitment record:** if staff want to document a date or commitment they have already communicated to a client, they can record it as an internal note or timeline event. This is optional and separate from the target date. The app does not create, send, or recommend client promises.

Track internal target history so staff can see each previous target, the new target, who changed it, when, and why. Never label a target as promised or imply that a client knows about it.

### Work and status

- Current work description and notes.
- Current status and status history.
- Current owner/designer and assignment history.
- Optional garment details, measurements, materials, fitting, and collection/delivery information as the prototype grows.

## Timeline and audit record

The job detail should have a chronological **Timeline**. Append events when work is created or something meaningful changes. Each event records:

- Event type and plain-language summary.
- Timestamp.
- Actor (studio staff member, or system for a detected proposal).
- Before and after values for changed fields.
- Reason or note when work details or the internal target change.
- Source conversation when the event came from an inbox action.

Initial event types:

- Job created from a conversation or created manually.
- Customer or requester linked/corrected.
- Work details changed.
- Status changed.
- Owner assigned or changed.
- Internal target set, revised, or removed.
- Optional client commitment recorded or revised by staff.
- Note added.
- Job completed or cancelled.

Audit events are append-only. Editing the current job updates its summary fields and adds an event; it does not erase the previous value or silently replace history.

## Recording the effect of a work change

When staff change production details such as garment, fabric, measurements, quantity, or fit, the save flow asks about the effect on the internal target date:

- **No change to target date**
- **Target date revised** — enter the new date
- **Needs review** — impact is not known yet

Staff add a short reason. If the target changes, show the difference from the previous target, such as “moved 3 days later.” If it is unchanged, record that explicitly in the timeline. Notes, owner changes, and routine status changes do not need to ask this question.

Do not ask whether the client was informed when an internal target changes. If staff independently choose to communicate a commitment through the original message channel, they can optionally document that fact in the job timeline. The app must not imply it sent a message or that a target change was communicated.

## Job list and detail layout

### Job list

Keep the current job list, but make each row scannable for operational work:

- Work item and customer.
- Status and owner.
- Internal target date, or “No target set.”
- A clear late/at-risk signal based on the internal target and completion state, using language that makes clear this is an internal planning signal.

The customer-requested date should remain visible in the detail and can appear in the list when it differs from the internal target.

### Job detail

Use the current detail panel as the job workspace, organized as:

1. **Summary:** work item, customer, requester, source, requested-at timestamp, owner, status, customer-requested date, internal target date, and any optional client commitment record.
2. **Timeline:** creation, edit, status, assignment, target-date, and note events with before/after values and reasons.
3. **Actions:** edit work details, record a change, update status/owner, add a note, and set or revise the internal target.

The header should show current status and internal target date. A revised target should be visible without requiring staff to inspect the full timeline.

## Main workflows

### Accept a detected job from a conversation

- Preserve the source conversation and sender as requester.
- Use the confirmed linked customer as the customer; keep requester distinct if they differ.
- Record job creation time as the time the proposal is accepted.
- Carry over the customer-requested date and original wording.
- Leave the internal target empty unless staff choose one. Never copy the requested date into the target automatically.
- Add a “Created from conversation” timeline event with the acting staff user.

### Create a job manually

- Select a customer and set the requester (default to the customer, editable when someone else requested it).
- Capture requested-at time as now, with an optional backdated request time if staff are entering an older enquiry.
- Enter the work description, requested date, status, and notes.
- Make the internal target optional; if entered, record it as the first target-date event.

### Edit a job

- Show current details and save changes as timeline events with old/new values.
- Require a reason and target-impact choice when production details change.
- For target-date changes, preserve old and new dates, actor, time, and reason. Optional client commitments can be documented separately by staff, without changing or sending the internal target.

## Prototype data model

Extend the existing `Job` with requester/source snapshots, `requestedAt`, internal target date, optional staff-recorded client commitment, and owner fields. Add a `JobTimelineEvent` record containing `id`, `jobId`, `type`, `occurredAt`, `actor`, `summary`, optional field changes, optional reason, and optional target-date impact. A target-date revision is represented in the timeline so its full history remains visible.

Use the mock API as the only persistence boundary, matching the existing customer and job architecture. Keep the current proposal-to-job source link and duplicate protection.

For existing saved jobs without audit history, add one honest baseline event when first migrated. Do not invent historical edits, request times, or targets that were never stored.

## Jobs implementation phases

The prototype already has a basic jobs list, job detail/editing, manual creation, and job creation from an accepted conversation proposal. The phases below build on those flows rather than replacing them. Each phase should leave the app usable and give us a clear review point.

### Phase 1 — Job record and persistence foundation

**Goal:** Give every job a reliable internal record with the information needed for tracking.

**Implement:**

- Add requester name snapshot, source/channel snapshot, requested-at timestamp, created-by and current owner fields.
- Keep customer-requested date and original wording separate from the optional internal target date.
- Add a safe local-storage migration for existing jobs. Do not invent historical request times, targets, or edits.
- Keep persistence behind the existing mock API boundary.

**Automated checks:** Verify new and existing jobs load, save, and persist after refresh; verify older stored jobs migrate without fabricated history.

**Manual review:** Open an existing job and a newly created job. Confirm the customer, requester, source, request time, owner, requested date, and target are distinct and understandable.

### Phase 2 — Provenance in job creation flows

**Goal:** Make it clear who requested the job and how it entered the studio's workload.

**Implement:**

- From a conversation proposal, preserve the source conversation/channel, sender as requester, linked customer, request date, and acceptance time.
- For manual creation, support selecting the customer and setting a requester, defaulting the requester to the customer when appropriate.
- Leave the internal target unset unless staff enter one. Never copy a customer-requested date into it.
- Preserve duplicate prevention for proposals from the same source conversation.

**Automated checks:** Cover manual creation and proposal acceptance, requester/customer distinction, date separation, source preservation, and duplicate prevention.

**Manual review:** Accept a detected job and create one manually. Confirm each job shows the right requester, customer, source, request date, and optional target.

### Phase 3 — Append-only timeline foundation

**Goal:** Make the job's history trustworthy and readable.

**Implement:**

- Add typed `JobTimelineEvent` records with job ID, timestamp, actor, summary, optional before/after values, reason, and source reference.
- Record job creation events for manual jobs and accepted proposals.
- Show an honest baseline event for migrated jobs that have no stored history; label it as the record being brought into the timeline rather than implying it is the original creation time.
- Keep events append-only and persist them through the mock API.

**Automated checks:** Verify event creation, ordering, actor/timestamp presence, persistence after refresh, and baseline migration behavior.

**Manual review:** Compare a manually created and conversation-created job. Confirm the timeline tells how each entered the studio and never presents fabricated history.

### Phase 4 — Audited job changes

**Goal:** Show what changed, who changed it, and when.

**Implement:**

- Record before/after values for work-description, customer/requester link, status, and owner changes.
- Add a reason for production-detail changes and a note event for staff-entered notes.
- Keep a concise current summary on the job while preserving all prior values in the timeline.
- Make customer-link corrections visible so mistaken links can be understood and fixed.

**Automated checks:** Cover each tracked edit, correct before/after values, actor/time, correction of a customer link, event ordering, and refresh persistence.

**Manual review:** Change the work, customer, status, and owner. Confirm the current summary is correct and the timeline retains the previous values and reasons.

### Phase 5 — Internal target date and change impact

**Goal:** Help staff plan delivery and see how production changes affect that plan.

**Implement:**

- Let staff set, revise, or clear an optional internal target date.
- When production details change, require a target impact: “No change,” “Target revised,” or “Needs review,” plus a short reason.
- Show the target-date difference in the timeline when revised; keep customer-requested date, internal target, and any optional staff-recorded client commitment as separate values.
- Allow staff to optionally document a client commitment they already communicated. Do not send it, imply it was sent, or require staff to make one.

**Automated checks:** Cover setting, revising, and clearing a target; each impact choice; date difference; reason; persistence; and separation from requested dates and optional client-commitment records.

**Manual review:** Change production details with no target impact, a revised target, and an unknown impact. Confirm the timeline makes each outcome clear and nothing describes an internal target as client-facing.

### Phase 6 — Scannable jobs list

**Goal:** Let studio staff quickly understand which work needs attention.

**Implement:**

- Show work item, customer, status, owner, and internal target in each job row.
- Show “No target set” when there is no internal target.
- Add an internal late/at-risk signal based on target date and completion state.
- Keep the customer-requested date available in job details and highlight it when it differs from the internal target.

**Automated checks:** Cover list rendering for missing targets, differing requested/target dates, completed jobs, overdue targets, and current status/owner.

**Manual review:** Scan a mix of jobs with no target, on-time targets, overdue targets, and completed work. Confirm the signal reads as an internal planning aid.

### Phase 7 — Connected workflow and release review

**Goal:** Make the complete job workflow reliable on desktop and mobile.

**Implement:**

- Connect inbox-to-job creation, manual creation, customer linking/correction, audited edits, target tracking, and list navigation.
- Add loading, empty, error, and confirmation states where those flows need them.
- Prepare representative demo jobs, a reliable reset path, and a short walkthrough.
- Keep the workspace studio-specific and staff-only; client communication remains in the originating channel.

**Automated checks:** Run job-focused checks and browser journeys for conversation-to-job, manual creation, customer correction, production change impact, target revision, and persistence after refresh.

**Manual review:** Walk through the main flows at desktop and mobile widths, including empty jobs, an uncertain or corrected customer link, a missing target, a changed target, and an invalid form. Have a reviewer follow the demo without implementation guidance.

## Product decisions captured

- The internal target date is optional until staff choose one. Customer-requested dates never become targets automatically.
- The prototype can show **Studio Ade** as the acting user and allow a separate owner/designer to be assigned to a job.
- A production-detail change asks for a target-date impact: “No change,” “Target revised,” or “Needs review.” Routine notes/status changes do not ask.
- A client commitment staff choose to record stays optional, internal, and separate from the target date. Client communication remains in the originating channel.
- Each account is one studio, with a workspace tailored to that studio and no studio-switching UI.
