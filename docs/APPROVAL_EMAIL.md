# Approval by email

Quick Campaign generates a separate job for LinkedIn, Instagram and Facebook. Once drafts finish, choose **Send for approval** to send one email to the signed-in account email. Standard Image Studio also exposes this action immediately after **Teach Zorvyn your style** and before **Review draft**. Click **Send approval email** once: the active visual, selected caption tone and generated hashtags go into three platform previews in a single email, without filling the scheduling form. The email review link preserves the asset and tone. Unsaved edits in the separate scheduling form are not included. The three preview images reuse one inline attachment. The HTML email has platform-specific artwork, caption and hashtags, a plain-text alternative, and review links. Generated images are embedded from the shared local image volume where possible (up to 6 MiB total); otherwise the email links to the review page.

Opening an email or visiting a review link never publishes anything. The recipient must sign into the original Zorvyn account, review the drafts, connect their social accounts, select a future publication time, and explicitly approve each post or all remaining posts. The existing scheduler queues the posts and prevents duplicate approvals for the same draft. Individual scheduling results are shown; disconnected accounts cannot be approved in the review page. No AI credits are consumed by sending or approving an existing draft.

## Enable SMTP on EC2

Use the existing mailbox provider's authenticated SMTP submission settings. Set these variables in `backend/.env` (do not commit credentials):

```dotenv
SMTP_HOST=
SMTP_PORT=465
SMTP_SECURITY=ssl
SMTP_USERNAME=
SMTP_PASSWORD=
SMTP_FROM_EMAIL=
PUBLIC_BASE_URL=https://zorvyn.metrova.in
```

For a provider that requires STARTTLS, use its submission port (typically 587) and `SMTP_SECURITY=starttls`. Use the mailbox's approved sender address. The feature returns a readable unavailable message until SMTP is configured. Sending is rate-limited per account and globally. Mailbox/provider limits, charges and delivery are separate from AWS.

## Deployment

From the repository, rebuild the API and frontend, then recreate only the API and standalone frontend container. No new AWS services, database migration, or worker changes are needed. Keep existing database, Redis and shared image volumes intact.

## Acceptance checks

1. Generate three drafts from Quick Campaign, then send the email once.
2. Check the email has three platform previews and platform-specific copy.
3. Open the review link signed out; sign in as the draft owner. A different account cannot access the drafts.
4. Choose a future time and approve connected accounts, checking the scheduler for each post.
5. Reopen the email and retry approval; the scheduler must not duplicate the original approval.
6. Confirm email opening and link prefetching do not schedule anything.
