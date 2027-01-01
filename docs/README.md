# Gezar specifications

This folder is the lightweight, living specification for Gezar. Update these
documents when a business or technical decision changes, and use them as the
baseline for implementation and tests.

## Status labels

- **Agreed** — explicitly decided for the project.
- **Proposed** — a starting design that still needs confirmation.
- **Open** — a decision the project has not made yet.

Do not treat proposed or open items as implemented behavior.

## Documents

- [Product and operations](./product-and-operations.md) — products sold by
  weight, catalog, store, admin, inventory, orders, and business rules.
- [Architecture and security](./architecture-and-security.md) — application
  boundaries, technology decisions, authentication, and authorization.
- [Database model](./database-model.md) — conceptual ERD and proposed
  PostgreSQL entities.
- [Task tracker](./tasks/README.md) — task index, current status, and lifecycle
  rules.
- [Task template](./tasks/TEMPLATE.md) — required structure for each planned
  task.
- [Project workflow skills](../.github/skills/) — planning, implementation,
  verification, and finalization.

The four individual skill files are:

- [Plan new task](../.github/skills/plan-new-task/SKILL.md)
- [Implement task](../.github/skills/implement-task/SKILL.md)
- [Verify task](../.github/skills/verify-task/SKILL.md)
- [Finalize task](../.github/skills/finalize-task/SKILL.md)

## Lightweight spec-driven workflow

1. Agree on a business or technical behavior and record it in the relevant
   specification.
2. Keep unresolved choices marked **Open**; do not silently turn assumptions
   into requirements.
3. Implement the behavior in the server or client layer described by the
   architecture document.
4. Add or update tests to verify the specified behavior.
5. Update the specification if implementation reveals a deliberate change in
   the decision.

The database model documents the domain conceptually; the Prisma schema and
migrations in `server/` are the source of truth for the implemented database.
