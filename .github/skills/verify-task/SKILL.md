---
name: verify-task
description: Review and verify one implemented Gezar task against its acceptance criteria, code quality, UX, and responsive behavior.
---

# Verify a Gezar task

Verify one implemented task by ID or explicit task-file link. Verification is
independent of implementation: report failures clearly and do not hide them
with fallbacks or success-shaped results.

## Requirements and review

1. Read the task, acceptance criteria, related specifications, and current
   diff.
2. Confirm the task is `IMPLEMENTED` (or `IN PROGRESS` when checking an
   iteration). Identify each criterion and the evidence needed to satisfy it.
3. Review the diff for correctness, regressions, unsafe assumptions, and
   adherence to the agreed component/service/repository boundaries.
4. Check for explicit `any`, unvalidated input, client-only authorization, and
   business rules that differ between clients and server.

## Automated checks

Run the smallest relevant tests, build, type-check, and lint commands for each
affected application. For backend/database tasks, also check Prisma schema and
migration consistency and exercise relevant API/transaction behavior.

Do not report a check as passing unless it was run and passed. Record the
commands and outcomes in the task log.

## Frontend UI/UX checks

For tasks that affect `store/` or `admin/`:

- Check every affected application, not just one when both changed.
- Run the app and use available browser tooling to exercise the changed flow.
- Inspect at least a narrow mobile viewport (320–375 CSS px) and a desktop
  viewport (at least 1280 CSS px); check for overflow, clipped content, and
  unusable controls.
- Review empty, loading, success, and error states that apply to the task.
- Check semantic structure, keyboard operation, visible focus, labels, and
  clear validation feedback.
- Report visual/UX issues and fix task-related defects before marking verified.

If browser tooling or a required environment is unavailable, state that
limitation; do not claim the UI or production behavior was visually verified.

## Status handling

- Set `VERIFIED` only when all acceptance criteria and applicable checks pass.
- If a check fails or a defect is found, keep/set the task to `IN PROGRESS`,
  append a dated log entry with evidence and the remaining work, and report it.
- When verified, update both the task file and tracker, and append the evidence
  to the status update log.
- Verification does not publish or deploy the task.
