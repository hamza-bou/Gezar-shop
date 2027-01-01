# Gezar

Gezar is an online shop for selling meat. The project is organized into three
Applications: a customer-facing store, an administration app, and a backend API
server.

## Project structure

```text
gezar/
├── admin/       TypeScript React application for managing the shop
├── docs/        Product, architecture, security, and database specifications
├── server/      TypeScript Express backend for store and admin API endpoints
├── store/       TypeScript React application for customers to browse and buy meat
└── compose.yml  Docker Compose configuration for all apps and PostgreSQL
```

See [`docs/README.md`](./docs/README.md) for the living project specifications
and their decision status.

### `store/`

The customer-facing storefront, built with React and Vite. It will host the
shop's meat catalog and the customer shopping experience.

### `admin/`

The shop management application, built with React and Vite. It will be used to
manage products, the catalog, and other shop operations.

### `server/`

The backend application, built with Express. It will provide API endpoints for
the store and admin applications. A basic `/health` endpoint is available at
`/health`.

### `compose.yml`

Runs the store, admin, server, and PostgreSQL database together using Docker
Compose. PostgreSQL data is kept in a named Docker volume.

## Database

The project uses PostgreSQL `18.7`, an actively supported stable release. The
official PostgreSQL versioning page lists PostgreSQL 18 as supported through
November 14, 2030, and recommends running the latest minor release for each
major version. The official PostgreSQL Docker image publishes the `18.7-alpine`
tag.

The server can reach the database at `db:5432` inside Docker. When connecting
from the host machine, use `localhost:5432`. The development database is named
`gezar` and uses the `gezar` user. The Compose file uses a local-development
password by default; set `POSTGRES_PASSWORD` in your environment to override
it. Do not use the development default in production.

References:

- [PostgreSQL versioning and support policy](https://www.postgresql.org/support/versioning/)
- [Official PostgreSQL Docker image documentation and tags](https://github.com/docker-library/docs/tree/master/postgres)

## Work on each application separately

Install dependencies in the application folder before running it:

```bash
cd store
npm install
npm run dev
```

The same React development commands are available in `admin/`. From the project
root, you can run either app with:

```bash
cd admin
npm install
npm run dev
```

For either React app, use `npm run build` to type-check and create a production
build, `npm run typecheck` to only check types, and `npm run lint` to check the
code.

To work on the backend separately:

```bash
# From the repository root, start the database.
docker compose up -d db

cd server
# Copy this once; keep any local/custom values in .env.
cp .env.example .env
npm install
npm run db:migrate:deploy
npm run db:seed
npm run auth:create-admin
npm run dev
```

The server reads `DATABASE_URL` from `server/.env` when running directly on
your machine. The example uses the local Docker Compose database defaults.
Keep `server/.env` private and out of version control.
Compose configures the server to use `db:5432` regardless of the host-local
`DATABASE_URL`; set `SERVER_DATABASE_URL` only when intentionally connecting
the container to another database.
`npm run db:seed` upserts fictional Kefta/Cotlit products, stock, and
`Demo`-prefixed categories for local testing; it is safe to rerun and refuses
to run when `NODE_ENV=production`.
`npm run auth:create-admin` prompts for the initial admin email and masked
password, and refuses to create another admin once one exists. The admin app
signs in at <http://localhost:5174>; its API calls use the Vite `/api` proxy.
Set `AUTH_ALLOWED_ORIGINS` and `BCRYPT_COST` in `server/.env` to override the
local defaults when needed.

The server's `npm run dev` command restarts it when files change. Use
`npm run typecheck` to check types, `npm run build` to compile to `dist/`, and
`npm run lint` to check code, and `npm start` to run the compiled server.

## Run with Docker

From the project root, start all applications with:

```bash
docker compose up --build
```

For a fresh database, initialize the schema and create the first admin from a
second terminal:

```bash
docker compose exec server npm run db:migrate:deploy
docker compose exec server npm run auth:create-admin
```

Open the applications at:

- Store: <http://localhost:5173>
- Admin: <http://localhost:5174>
- Catalog products API: <http://localhost:3000/api/catalog/products>
- Catalog categories API: <http://localhost:3000/api/catalog/categories>
- PostgreSQL: `localhost:5432`

Stop the applications with:

```bash
docker compose down
```
