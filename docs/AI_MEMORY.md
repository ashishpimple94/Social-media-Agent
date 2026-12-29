# Zorvyn AI Memory (phase 1)

This is local, explicit-feedback learning. It does not train model weights or call a new AI/embedding API.

## User workflow

1. Open Image Studio and choose **AI Memory · Adaptive style**, or pick a manual style.
2. Generate a draft using the existing generation pipeline.
3. In the review area, select the visual style to rate, then choose Like this style or Not for my brand. You may also rate the draft without specifying a style.
4. Open Brand Kit → AI Memory & Learning to see recent ratings, style scores and the preferred style. Forget any stored rating without deleting the draft.
5. Adaptive mode selects the highest positive likes-minus-dislikes score for this account and brand. Explicit styles override the learnt preference. Hiring and fixed visual-format requests do not use adaptive memory.

## Implementation

- Feedback is stored in the existing job campaign_metadata JSON column. No schema migration or additional services.
- Authenticated feedback is allowed only on an owned completed draft. A single rating per draft is replaceable or removable.
- Memory is scoped to account and normalized brand name. The query reads at most 100 recent rated drafts. Only a recognized style name is passed into the existing creative planner; no historical prompts are sent.
- When an adaptive preference is applied, cached image reuse is bypassed for that generation so stale results cannot defeat the preference.
- Memory does not create extra OpenRouter calls. Existing inference charges continue; a learned style may change the token count of an existing request.
- This does not implement vision critique, embedding retrieval, caption-edit inference, automatic regeneration or social performance analytics.

## Deployment

Rebuild API and worker with docker-compose.ec2.yml, recreate only those two services, then rebuild and replace the frontend image. The existing PostgreSQL and Redis volumes are retained. No new AWS resources are required.

## Tests

`PYTHONPATH=backend python backend/tests/test_agent_memory.py -v`

The database integration test uses SQLite and verifies tenant/brand separation, replacing feedback, and forgetting feedback. PostgreSQL production verification is still recommended after deployment.
