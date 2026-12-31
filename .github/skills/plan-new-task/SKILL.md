---
name: plan-new-task
description: Plan one Gezar task using the project specification, tracker, and task template without implementing it.
---

# Plan a new Gezar task

Plan exactly one task per invocation. This skill creates or updates planning
documentation only; do not implement application code.

## Preparation

1. Read `docs/tasks/README.md`, `docs/tasks/TEMPLATE.md`, the relevant task
   files, and the relevant product, architecture, and data-model specifications.
2. Check the tracker for existing tasks and dependencies. Choose the next
   unused sequential ID (`T01`, `T02`, ...); never reuse an ID.
3. Identify the affected area (`store`, `admin`, `server`, database, docs, or a
   combination) and state its boundary in the plan.
4. Reuse existing project decisions. Do not reopen an agreed decision without
   an explicit request to change it.

## Required task format

Create `docs/tasks/TNN-short-kebab-title.md` from `docs/tasks/TEMPLATE.md`.
Keep these sections in this order:

1. `What are we building?`
2. `Why are we building this? / Problem`
3. `Working steps`
4. `Open questions`
5. Scope, acceptance criteria, dependencies, verification, and status log.

Describe the user or system outcome before implementation details. Explain the
problem and why it matters. Make working steps actionable and ordered.

## Open-question policy

- For technical and design choices that can be derived from existing project
  decisions, select a recommended default and explain why. Mark it
  **Recommended**, not **Agreed**, until accepted.
- Ask the owner about unresolved business policy (for example catalog
  classification, order policy, pricing, or stock behavior). Use the `ask_user`
  tool for focused questions and include a recommendation when helpful; do not
  ask in plain text.
- If an unanswered business decision blocks the plan, keep it **Open** and
  leave the task `TO DO`; do not silently make the decision.
- List no speculative questions. Write `None` for an empty question section.

## Status and tracker

- New tasks start as `TO DO`.
- Add only the initial `TO DO` entry to the update log. Never pre-fill future
  status transitions or claim work has happened.
- Update the index table in `docs/tasks/README.md` with the ID, title, status,
  actual dependencies, and link to the task file.
- Add dependencies only when they are real prerequisites.
- Keep the tracker and task file status synchronized.

## Finish

Update the task index and `docs/tasks/README.md` only as needed. Do not edit
application code or create extra task files unless explicitly requested.
Summarize the task ID, status, files, recommendations, and business questions
that still need the owner's answer.
