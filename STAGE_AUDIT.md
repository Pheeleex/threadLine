# Fashion app build guide audit

**Audit date:** 2026-12-30  
**Guide reviewed:** `~/Downloads/FASHION_APP_BUILD_GUIDE.md`

## Summary

Stages 0–7 pass their current automated and manual gates. The prototype release review is complete.

## Stage 0 — Foundation

**Automated gate: PASS.** The project has a React/Vite app, route table, strict TypeScript, ESLint, Vitest, shared shell, design tokens, and a default-route smoke test. `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` pass.

**Manual gate: PASS.** Desktop and phone-width layouts were reviewed in the browser. Route navigation, inbox list, selected thread, and mobile navigation were visible and usable.

**Result: PASS.**

## Stage 1 — Shared inbox

**Automated gate: PASS.** The mock inbox provides conversation list and thread views, channel/source labels, selected conversation state, unread indicators, search across names/channels/previews/messages, All and Unread filters, and distinct empty-inbox and no-results states. Opening an unread conversation marks it read in local mock storage.

Conversation rows also show one of six message categories: **New enquiry**, **Order update**, **Incident report**, **Fitting / appointment**, **Payment / invoice**, or **Other**. The category filter combines with search and the unread filter. Older saved sample inboxes are upgraded with any missing sample-category examples while preserving their current conversation state.

The prototype also has a demo-only **Simulate incoming message** control. It adds a mock inbound conversation at the top as unread; opening it changes the row to read. The control never sends to a real channel.

- Unit coverage verifies conversation selection and channel/state display, message search, unread filtering and read-on-open behavior, empty results and clearing filters, and the empty inbox state.
- Browser journeys verify opening a conversation and seeing its channel and unread state, plus opening and returning from a thread at phone width. The simulator journey checks that a new row appears unread and changes to read when opened.
- Stage 1 behavior remains covered by the current unit and browser suites.

**Manual gate: PASS.** The inbox list and thread were reviewed at desktop and 390×844 phone widths. Search/filter controls, source labels, the Unread dot/label, the explicit Read label after opening, thread back action, and mobile navigation were visible; the list and thread fit the phone layout.

**Result: PASS.**

## Stage 2 — Classifications and reply drafts

**Automated gate: PASS.** The thread shows sample category, priority, and status classifications. Suggested replies are editable and save in local browser storage. The copy action writes the current draft to the clipboard and confirms success; clipboard failures are shown without implying the draft was copied. Missing or non-text drafts in older saved data recover to the sample draft while preserving the rest of a valid conversation.

- Unit coverage verifies all classification labels, editing and persistence, copying the edited text, missing and stale draft recovery, and that no send action is available.
- Browser journeys verify classifications and draft-only messaging on desktop, plus the classification panel and copy control in the phone thread.
- `npm test`: 12 unit tests and 3 Playwright browser tests pass.

**Manual gate: PASS.** Category, priority, and status labels are legible on desktop and in the scrollable phone thread. The draft textarea is editable, the copy action is visible, and both “Private sample draft · not sent” and “Draft only” make the prototype boundary clear.

**Result: PASS.**

## Stage 3 — Customer records and conversation linking

**Automated gate: PASS.** The Customers page lists saved profiles and shows a selected profile’s email, phone, and studio notes. From a conversation, the user can save a new customer with optional contact details and notes, link an existing profile, change a link, or confirm/correct an uncertain match. The inbox names the linked customer and clearly marks links as **Linked**, **Not linked**, or **Needs review**; the uncertain match explains that it is based on the name and should be checked before confirmation.

- Unit coverage verifies customer creation and persistence through a fresh API instance, linking and changing a link, uncertain-match confirmation, uncertain-match correction in the inbox, and customer list/profile selection.
- Browser journeys verify creating and linking a customer from a conversation, persistence after refresh, and correcting an uncertain match at phone width with the corrected link still present after refresh.
- Full suite: 19 unit tests and 5 Playwright browser tests pass.

**Manual gate: PASS.** On desktop, the linked customer and uncertain-match explanation are legible beside the thread. At 390×844, the customer link card is reachable below the thread and shows its review state and actions; the Customers page keeps its list and profile readable without horizontal overflow.

**Result: PASS.**

## Stage 4 — Detected job suggestions

**Automated gate: PASS.** The inbox shows a deterministic mock job suggestion tied to its source conversation. The proposal has editable work type, requested date, and job status. Its customer association comes from the source conversation: a confirmed customer appears automatically, an uncertain match shows its candidate without confirming it, and an unlinked conversation shows the sender and points to the customer controls above. Acceptance requires a confirmed, valid conversation link. Accepted and dismissed proposals become terminal review states that persist in browser storage. Rechecking the same source conversation returns its existing proposal, and persisted duplicate sources are reduced to one proposal.

- Unit coverage verifies mock detection and duplicate prevention, proposal editing, customer linking, acceptance gating and persistence, and dismissal without acceptance.
- Browser journeys verify editing and accepting a proposal after correcting the source conversation’s customer link, plus detecting and dismissing a proposal from a simulated new enquiry. Saving the new enquiry’s sender as a customer updates the proposal automatically.
- Full suite: 25 unit tests and 7 Playwright browser tests pass.

**Manual gate: PASS.** At phone width, a simulated wedding enquiry produced a clearly marked proposed job with the source message, a missing-year/design-details note, and the sender’s name. The Accept job action stayed disabled while the conversation link was unresolved. After saving and linking the sender through the conversation customer card, the proposal showed that customer automatically and acceptance became available. The accepted state was clear on phone and desktop.

**Result: PASS.**

## Stage 5 — Manual customer and job creation

**Automated gate: PASS.** Customers can be created from the Customers directory without a conversation, reviewed, and edited. Jobs can be created from the Jobs directory with a saved-customer selection, optional requested date and notes, and a status. Both record types persist in browser storage and can be opened and edited. Form and service validation cover required names and job types, invalid email addresses and dates, and missing or unknown customer links.

- Unit coverage verifies customer creation and editing, customer validation, job creation and editing, required job data, invalid dates, customer selection, and persistence through a fresh API instance.
- Browser journey creates a customer and job from scratch, edits both, reloads, and verifies the saved job and customer still appear. It also checks the phone-width layout has no horizontal overflow.
- Full suite: 31 unit tests and 8 Playwright browser tests pass. Typecheck, lint, and production build pass.

**Manual gate: PASS.** The customer directory and job directory were reviewed at desktop width. The job form was reviewed at 390×844: fields, customer choice, status, date, notes, and save/cancel actions fit the phone layout; the form stacks beneath the job list and mobile navigation remains visible. The browser journey confirmed both records can be opened and edited.

**Result: PASS.**

## Stage 6 — Connected workflow and usability pass

**Automated gate: PASS.** The conversation customer link now drives the detected-job workflow through acceptance: the proposal uses the confirmed linked customer, and acceptance creates a saved job in the Jobs directory. The conversation’s requested date text is preserved even when it is not a complete calendar date. Saving is idempotent by source conversation, including reconciliation after a stale or interrupted proposal save. The accepted proposal and its job remain available after refresh.

- Unit coverage verifies accepting a proposal creates a linked saved job with the source date text, and that reconciliation does not create duplicates. Customer and Jobs loading errors are also covered.
- Browser journeys cover the main inbox-to-customer and inbox-to-job paths, proposal dismissal, uncertain customer review, accepted-job persistence, empty inbox, and invalid customer-form feedback. Phone-width journeys exercise the empty inbox, uncertain match, dismissed proposal, and manual create/edit flows.
- Full suite: 34 unit tests and 9 Playwright browser tests pass. Typecheck, lint, and production build pass.

**Manual gate: PASS.** The desktop inbox-to-job flow was reviewed in the browser: conversation classification and draft are visible, customer match can be confirmed, proposal acceptance reports success, and the saved job appears with its linked customer and conversation-derived date. At 390×844, the mobile job details, inbox/thread layout, no-results state, dismissed proposal feedback, and inline invalid-email feedback were reviewed. Phone-width browser journeys also cover the empty inbox and uncertain customer match; the customer/job forms were visually reviewed at this width during Stage 5.

**Result: PASS.**

## Stage 7 — Release walkthrough

**Automated gate: PASS.** The README now specifies a reproducible clean install with `npm ci`, the documented checks, and the production build. The reset control clears only Threadline’s four prototype storage keys; the app reloads the prepared sample workspace while unrelated browser storage stays intact.

- Reset unit coverage verifies all four Threadline keys are removed and another app’s storage remains.
- A phone-width browser journey changes inbox, customer, job, and proposal data; cancels a reset once; confirms the reset; and verifies the clean sample inbox, uncertain Amara match, original proposal, three customers, and empty Jobs directory return.
- The category browser journey verifies the category filter on mobile, combines it with the unread filter, and checks for horizontal overflow. The reset journey verifies all six sample categories return to the clean workspace.
- Current checks: 39 unit tests and 11 Chromium browser journeys pass; `npm run typecheck`, `npm run lint`, and `npm run build` pass.

**Manual gate: PASS.** The README walkthrough was completed from the visible UI starting with a reset: review and copy a draft, confirm the customer match, accept the detected job and find it in Jobs, simulate and open a new message, use search and the unread filter, create and edit a customer and a job, then reset to the sample workspace. The prototype-space notice, draft-only label, proposal/accepted states, and local prototype-data labels were visible throughout. The reset confirmation was reviewed on desktop; phone access and the reset journey passed at 390×844.

**Result: PASS.**

## Cross-cutting rules

- **Architecture: PASS.** Routes live in `App.tsx`; startup and router setup live in `main.tsx`; inbox, customer, and job UI, API contracts, mock service, fixtures, and shared shell have separate homes. Browser storage is accessed by the mock service, not page components.
- **Reuse-first: PASS.** `shared/components/ui/Button.tsx` centralizes the existing action-button styles behind shared variants, and `shared/components/ui/Select.tsx` follows the local `alumniApp2` searchable select’s styling and interaction pattern. Conversation customer creation reuses `CustomerForm` and `customerInputSchema`; customer mutations share validation and record creation in the mock service; job status choices derive from `jobStatusSchema`. Compact customer and proposal forms share their existing control styles. The API contracts and mock service remain the existing data-access path. `README.md` records these conventions and the exact local `alumniApp2` reference paths.
- **Strict TypeScript and lint: PASS.** Strict compiler settings remain enabled. The root element is checked before rendering. Persisted inbox data is parsed with a Zod schema before entering the domain model; there are no unchecked casts at that boundary.
- **Prototype boundary: PASS.** Fixtures, drafts, classifications, customer links, manually created jobs, and job proposals are local. Job detection is deterministic mock behavior. No backend, live channel, or AI integration is present, and the UI does not claim a reply was sent or a job was accepted before the user action.
- **Demo reset: PASS.** Reset removes only `threadline.inbox.v1`, `threadline.customers.v1`, `threadline.jobs.v1`, and `threadline.job-proposals.v1`, then reloads the prepared fixture state. Other local storage keys are preserved.
- **Guide starting-point note: STALE.** Section 9 says there is no frontend project. The workspace now contains the foundation, shared inbox, classifications, reply drafts, customer records, detected job proposals, and manual customer/job creation. The guide itself was left unchanged.
- **Environment note.** The installed jsdom/Vitest packages emit upstream engine warnings under Node 25.6.1. Typecheck, lint, tests, and production build completed successfully.

## Release review

All seven implementation stages in the guide have passed. The shared inbox now includes six category labels and filters, with an upgrade path for existing saved sample data. No later stage is listed.
