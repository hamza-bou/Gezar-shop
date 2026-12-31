---
name: finalize-task
description: Finalize a verified Gezar task by rechecking it, merging safely to main, and confirming publication or production deployment.
---

# Finalize a Gezar task

Finalize one task by ID or explicit task-file link. This is the final release
workflow; do not implement unrelated features.

## Pre-merge gate

1. Read the task, tracker, acceptance criteria, verification log, and current
   diff.
2. Require status `VERIFIED`. If it is not verified, stop and direct the user
   to `verify-task`.
3. If code or documentation changed after verification, repeat the relevant
   verification before continuing.
4. Inspect the branch, worktree, and staged changes. Do not stage, overwrite,
   or commit unrelated user changes. If unrelated dirty changes make a safe
   release unclear, stop and ask.
5. Perform a final diff review for correctness, regressions, authorization,
   business-rule consistency, and architecture boundaries. Never use `any`.
6. Confirm tests, build, type-check, lint, and applicable frontend
   mobile/desktop checks have passed and are recorded. Never bypass a failing
   check.

## Merge to `main`

- Publish changes through the repository's normal branch/pull-request flow.
- Require the relevant review and CI checks. Respect branch protection; never
  force-push, bypass protection, or rewrite shared history.
- Merge to `main` only after all gates pass. If credentials, repository
  protections, CI, or a required human approval prevent merging, stop and
  report the exact blocker instead of claiming success.
- If creating a commit, include the required Copilot co-author trailer.
- After merge, verify that `origin/main` contains the task's merge commit and
  that the worktree is clean before updating task status.

## Publish and production verification

- After successful merge, set status to `PUBLISHED` and append the commit/PR
  reference to the task log and tracker.
- For a task with a production deployment, verify the actual deployment using
  the configured deployment status and production URL. Check the task's
  acceptance criteria in the live environment; for frontend work, repeat the
  relevant mobile and desktop UI checks.
- Set status to `LIVE IN PRODUCTION` only after production availability and the
  feature behavior are confirmed. Record the URL, deployment/commit reference,
  checks, and date.
- This repository currently has no configured production deployment target.
  Until one is configured and checked, leave the task `PUBLISHED`, explain
  that production status is unverified, and do not claim it is live.
- For documentation-only tasks, `PUBLISHED` means the documentation is merged
  to `main`; do not label it as a production feature.

## Finish

Keep the task file and tracker status synchronized and append a truthful,
dated status-log entry for each transition. Report the merge reference,
verification evidence, and whether the task is published or live.
