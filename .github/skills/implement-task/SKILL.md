---
name: implement-task
description: Implement one planned Gezar task while following its scope, architecture layers, and status workflow.
---

# Implement a Gezar task

Implement one existing task by ID or explicit task-file link. Do not expand
scope to unrelated work.

## Before implementation

1. Read the task file, tracker, related specifications, and affected code.
2. Confirm the task is `TO DO` or `IN PROGRESS` and that prerequisites are
   complete.
3. Resolve blocking business questions with the owner before coding. Use the
   `ask_user` tool; do not ask in plain text or turn a recommendation into a
   business decision without confirmation.
4. Set the task and tracker to `IN PROGRESS` and append a dated update-log
   entry before making implementation changes.

## Choose the affected applications

Determine whether the task changes:

- backend only (`server/`);
- customer frontend only (`store/`);
- admin frontend only (`admin/`);
- both frontends; or
- a combination of frontend, backend, and database.

State the affected applications and keep API, types, and call sites consistent.
Do not duplicate business rules in the clients.

## Frontend implementation rules

- Use React Router for route definitions in each frontend.
- Keep route-level containers responsible for composing the page and its data
  flow; extract reusable UI into focused components instead of building one
  oversized page component.
- Keep state as close as practical to its consumers. Use shared state only for
  state genuinely shared across routes/features; do not add a global state
  library without a concrete requirement.
- Preserve accessible semantics, loading/error/empty states, and responsive
  behavior.
- Keep the store and admin independent unless a shared package is explicitly
  designed.

## Backend and database implementation rules

Follow the agreed one-way dependency flow:

```text
Express route/handler -> service -> repository -> Prisma -> PostgreSQL
```

- Keep route handlers thin; put business rules in services.
- Put persistence behind repositories and use Prisma for database access.
- Define schema changes in Prisma schema and generate Prisma migrations; do not
  edit a live database schema manually.
- Avoid raw SQL unless Prisma cannot reasonably express the required
  operation; document the reason and test that path.
- Use database transactions where a business operation must update related
  records consistently (for example accepting an order and changing stock).
- Validate inputs and enforce authorization in the server, not only in UI
  routes.

## TypeScript and scope

- Use strict TypeScript and explicit domain/request/response types.
- Never use `any`; use a narrow type, `unknown` plus validation, or a
  discriminated union instead.
- Follow the task acceptance criteria and existing repository conventions.
- Add focused tests for introduced behavior and update directly related
  documentation.

## Completion

Run the task's relevant checks. When the planned deliverable is implemented,
set the task and tracker to `IMPLEMENTED` and append a dated log entry with
files and checks actually completed. Do not mark it `VERIFIED`, `PUBLISHED`,
or `LIVE IN PRODUCTION`; those are separate workflow stages.

If blocked, do not claim implementation completion. Record the blocker in the
task log and report the decision or prerequisite needed.
