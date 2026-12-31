# Threadline Studio Desk

A frontend prototype for a fashion studio’s shared inbox. It uses prepared sample conversations and a local mock API; no messaging channels or AI services are connected.

## Start

```sh
cd frontend
npm ci
npx playwright install chromium
npm run dev
```

## Checks

```sh
cd frontend
npm run typecheck
npm run lint
npm test
npm run build
```

`npm test` runs the unit suite and the Chromium browser journey. `npx playwright install chromium` downloads the browser used by the end-to-end tests.

## Current prototype

- A clean demo starts with six conversations across WhatsApp, Instagram, and email, covering New enquiry, Order update, Incident report, Fitting / appointment, Payment / invoice, and Other. It includes three saved customers, one uncertain Amara match, an unlinked fitting request, a linked order update, and an unreviewed dress-job proposal. The Jobs directory starts empty so accepted proposals and manually created jobs are easy to distinguish.
- Open sample conversations and inspect their message history and classifications.
- Scan the category label on each conversation and filter the list by category; category, unread, and search filters can be combined.
- Edit a suggested reply. Changes save in this browser and remain a draft; the prototype does not send messages.
- Save or link customer profiles from conversations and review uncertain matches.
- Create customer profiles directly from the Customers directory and edit saved customer details.
- Review and edit deterministic job proposals extracted from sample conversations. Their customer follows the source conversation’s customer link; save or resolve that link in the conversation panel, then accept or dismiss the proposal.
- Accepting a proposal saves it in the Jobs directory with the conversation’s confirmed customer link and the requested date text from the conversation. Repeated acceptance or reload does not create a duplicate job.
- Create jobs directly from the Jobs directory, select a saved customer, and edit job details and status.
- Customer records, manually created jobs, accepted proposals, and job proposals are local prototype data; no backend or connected messaging channel is used.

The UI depends on the `InboxApi` contract in `frontend/src/features/inbox/api/`. The current implementation is `createMockInboxApi`, backed by browser storage. Replace that implementation when a real service is introduced.

## Reuse-first conventions

Before adding UI, validation, state, or data access, search these existing homes and extend a suitable implementation:

- Shared UI primitives live in `frontend/src/shared/components/ui/`. `Button.tsx` was added because Threadline had no shared action button; its primary, secondary, and compact variants reuse existing button styles and add no visual treatment. `Select.tsx` follows the reusable searchable select pattern and styling from the local reference project. All dropdowns use it. Feature-specific components live beside their feature. The conversation customer form reuses the existing `CustomerForm` with a compact variant.
- Domain validation schemas live in `frontend/src/features/*/schemas/`. UI and mock-service validation reuse those schemas; shared option lists such as job statuses come from the schema.
- API contracts live in `frontend/src/features/*/api/`. The prototype mock implementation is `frontend/src/features/inbox/services/mockInboxApi.ts`; pages use the typed contracts instead of storage access.
- Feature state lives in `frontend/src/features/*/hooks/`. Check for an existing hook before introducing parallel state or persistence logic. Customer mutations share one validation and record-creation path in `mockInboxApi.ts`.

The local reference project is `/Users/nubiaville/Desktop/alumniApp2`. Its shared button and select patterns are in `frontend/src/shared/components/ui/Button.tsx` and `frontend/src/shared/components/ui/SelectInput.tsx`; validation examples are in `frontend/src/features/authentication/schemas/authSchema.ts`, and service examples are in `frontend/src/features/store/services/address.service.ts`. Threadline’s shared `Select.tsx` follows the reference’s rounded trigger, warm neutral palette, portal menu, selected/count states, keyboard navigation, and search for larger option sets.

Use **Reset demo data** in the desktop sidebar or **Reset** in the phone navigation to restore the prepared sample workspace. The confirmation explains that the action removes Threadline’s saved prototype changes. It clears only the `threadline.inbox.v1`, `threadline.customers.v1`, `threadline.jobs.v1`, and `threadline.job-proposals.v1` keys, then reloads the sample conversations, customers, and proposed job. Browser storage used by other apps is left alone.

## Demo walkthrough

Allow about five minutes. Start from the clean sample workspace, or choose **Reset demo data** first.

1. In **Inbox**, open Amara Okeke. Check the WhatsApp source, the **Needs review** customer match, and the category, priority, and status labels. Edit the suggested reply, then use **Copy draft**. The card identifies it as a private sample draft; there is no send action.
2. Confirm Amara’s suggested customer match. Review the detected dress job, edit its details if needed, and accept it. Open **Jobs** and check that the saved job shows Amara and the requested date from the conversation.
3. Return to **Inbox** and choose **Simulate incoming message**. Find Amina Yusuf marked unread, open the conversation, and confirm that it changes to read. Filter by **Payment / invoice**, then by **Fitting / appointment** with **Unread** selected. Try search and clear the filters.
4. In **Customers**, create a customer from scratch and open the new profile. In **Jobs**, create a job for that customer, then open and edit it.
5. Choose **Reset demo data** and confirm **Restore sample data** to leave the workspace ready for the next reviewer.

Messages, drafts, classifications, customer records, and jobs in this walkthrough are local mock data. No external message is sent, and job suggestions remain proposals until accepted.
