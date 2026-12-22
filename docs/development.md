# Development

## Development Environment

### Prerequisites

- [Bun](https://bun.com/) v1.5.0
- [Docker](https://www.docker.com/)

### Installation

```sh
# Clone the repository
git clone https://github.com/STUD-RP/STUD-Administration.git

# Go to the project root
cd STUD-Administration

# Configure environment variables
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env

# Install dependencies
bun install --frozen-lockfile

# Install the Chromium browser (and its system dependencies) of Playwright, used by the `apps/web` tests
bunx playwright install --with-deps chromium
```

### Start Keycloak

Every sign-in goes through the Keycloak of the [`keycloak-auth`](https://github.com/STUD-RP/keycloak-auth) repository. It needs no configuration in development, and creates the [demo accounts](#demo-accounts).

```sh
# Clone the repository, next to this one (it is private, so this needs an SSH key on your GitHub account)
git clone git@github.com:STUD-RP/keycloak-auth.git ../keycloak-auth

# Start Keycloak, and wait until it is ready
docker compose --file ../keycloak-auth/compose.yaml up --detach --build --wait
```

To start again from the original demo accounts (e.g: to set up a one-time password again), delete its database, then start it again:

```sh
docker compose --file ../keycloak-auth/compose.yaml down --volumes
```

### Start the application

```sh
# Start the development Docker services (e.g: Database)
docker compose --file compose.dev.yaml up --detach

# Database migrations and seeding
bun run database:migrate
bun run database:seed

# Development Web app and API server
bun run dev
```

To start again from an empty database, delete it, then run the commands above again:

```sh
docker compose --file compose.dev.yaml down --volumes
```

#### Services (with default `.env.example`)

- [`apps/api`](../apps/api): <http://localhost:5176/api> (directly at <http://localhost:4500>)
- [`apps/web`](../apps/web): <http://localhost:5176> (main application)
- [PostgreSQL](https://www.postgresql.org/) database (and job queue), port: `5434`
- [AdminNeo](https://www.adminneo.org/): <http://localhost:4081>

From the `keycloak-auth` repository:

- Keycloak: <http://localhost:8081/auth> (administration console at <http://localhost:8081/auth/admin>, account `admin` / `admin`)
- Mailpit, which receives the invitations: <http://localhost:8025>

Keycloak only accepts the web app at <http://localhost:5176>, so changing `PORT` in `apps/web/.env` breaks the sign-in.

#### Demo accounts

The accounts live in Keycloak, which asks each administrator to set up a one-time password at their first sign-in. The password of every demo account is `dev-password-studrp`:

| Email                            | What it shows                            |
| -------------------------------- | ---------------------------------------- |
| `admin-studrp@studrp.example`    | A Super Administrator                    |
| `bureau-cnamus@studrp.example`   | An Association Administrator of CNAMUS   |
| `bureau-adecaweb@studrp.example` | An Association Administrator of ADECAWEB |
| `etudiant-cnamus@studrp.example` | A student, whom the application refuses  |

`bun run database:seed` creates 12 Associations, 253 Users and 120 Tickets, to fill the lists, with the Payments and the Accounting Entries of 9 Associations since September 2025. CNAMUS and ADECAWEB are the Associations of the demo accounts. The seeded Users have no account in Keycloak, so nobody signs in as one of them, and saving their Associations fails.

#### Try the application by hand

Once Keycloak and the application run, and the database is seeded:

1. **Super Administrator**: open <http://localhost:5176> and sign in as `admin-studrp@studrp.example`. Keycloak shows a QR code. Scan it with an authenticator app (e.g: FreeOTP), then enter the code it gives. The Associations, Users, Commissions, Tickets and history of every Association are there.
2. **Invitation**: from the list of Users, create a User with an email of your choice, as an administrator of CNAMUS. The invitation arrives at <http://localhost:8025>. Open its link in a private window to choose a password, then sign in.
3. **Association Administrator**: in another private window, sign in as `bureau-cnamus@studrp.example`, with its own QR code. Only CNAMUS is there. Open a Ticket, then answer it as the Super Administrator.
4. **Refused account**: in another private window, sign in as `etudiant-cnamus@studrp.example`. The application refuses the account, and no QR code is asked.
5. **Gateway**: run the commands of the next section.

#### Call the API as the gateway

`bun run dev` does not start the gateway. These commands call the `/v1` routes in its place, with the secrets of `apps/api/.env.example`:

```sh
curl "http://localhost:4500/v1/associations/cnamus/accounting-summary" \
  --header "X-Gateway-Secret: secret" \
  --header "X-User-Id: 00000000-0000-4000-8000-000000000001" \
  --header "X-User-Roles: STUDRP_ADMIN"
```

An event is signed with `ADMIN_WEBHOOK_SECRET`. This payment of 11 € appears in the commissions of CNAMUS, and sending it again answers `"duplicate":true`:

```sh
EVENT='{"id":"01a29ddb-0000-7000-8000-000000000001","type":"payment.succeeded","version":1,"source":"money","association":"cnamus","occurredAt":"2026-12-22T12:00:00.000Z","data":{"paymentId":"01a29ddb-0000-7000-8000-000000000002","amountCents":1100,"split":{"platformAmountCents":50}}}'
SIGNATURE=$(printf '%s' "$EVENT" | openssl dgst -sha256 -hmac "secret" -r | cut -d ' ' -f 1)
curl "http://localhost:4500/v1/webhooks/events" \
  --header "Content-Type: application/json" \
  --header "X-StudRP-Signature: sha256=$SIGNATURE" \
  --data "$EVENT"
```

Without a gateway, the API logs an error each time it publishes an event, then tries again later. The rest of the application works.

### Database

```sh
# Database migrations
bun run database:migrate

# Revert the last migration
bun run database:migrate:down

# Create a new migration (e.g: `add_user_avatar`) and list it in `migrations/_migrations.ts`
bun run database:migrate:make -- add_user_avatar

# Generate the database types (`apps/api/src/tools/database/codegen.ts`) after a migration
bun run database:codegen

# Database seeding
bun run database:seed
```

### Scripts

```sh
# Generate a secret (e.g: `ENCRYPTION_KEY` in `apps/api/.env`)
bun run --cwd apps/api generate-secret

# Storybook (UI components): http://localhost:6006
bun run --cwd apps/web dev:storybook
```

## Conventions

### Main Technologies/Frameworks/Libraries used

Monorepo using [Turborepo](https://turborepo.com/) with:

- [TypeScript](https://www.typescriptlang.org/): Programming language.
- [TanStack Start](https://tanstack.com/start)/[React](https://react.dev/): UI and main frontend.
- [oRPC](https://orpc.dev/): API and main backend.
    - [kysely](https://kysely.dev/): Type-safe SQL query builder.
    - [zod](https://zod.dev): Schema-based data validation.

Check npm deps with updates: `bun outdated --recursive`.

Pin GitHub actions deps to SHA: `bunx action-pinner@latest fix`.

Kill port (e.g: port 4500): `bunx kill-port@latest 4500`

### Linting/Formatting/Tests

- Linting: [`bun lint`](https://bun.com/docs/lint) (configured by [`.oxlintrc.json`](../.oxlintrc.json))
- Formatting: [`bun fmt`](https://bun.com/docs/format) (configured by [`.oxfmtrc.json`](../.oxfmtrc.json))
- Unit Tests: [Bun Test Runner](https://bun.com/docs/test) (`apps/api`, `shared/*`)
- Component Tests: [Vitest](https://vitest.dev/) browser mode with [Storybook](https://storybook.js.org/) stories (`apps/web`)

```sh
# Lint
bun run lint:fmt
bun run lint:turbo
bun run lint

# Format
bun run fmt

# Tests
bun run test

# Build the executables `apps/api/admin-api` and `apps/web/admin-web`
bun run build

# Build and start the executables
bun run start

# To execute a command in a specific package (e.g: shared/utils)
cd shared/utils
bun run test
```

The [CI pipeline](../.github/workflows/ci.yml) verifies code best practices and tests pass.

### Branching

`main` is the only permanent branch. Active development, features and fixes merge here.

Each feature/fix gets a dedicated branch from `main`: `feat/<feature-name>` or `fix/<bug-name>`. Open a PR for review, merge to `main`, delete the branch.

Releases live on ephemeral `release/*` branches. Delete them once tagged. Git tags are permanent and immutable, and the server deploys the latest stable one:

- `v1.0.0-beta.1`: pre-release, for Quality Assurance (QA).
- `v1.0.0`: stable version, for `production`.

See [Production Environment / Release](./production.md#release) for the release process.

### Commit Convention

Follows [Conventional Commits](https://www.conventionalcommits.org/) and [Semantic Versioning](https://semver.org/) for version/release management.

Commits must be **atomic**, following 3 rules:

- One subject only (feature, fix, etc.).
- Clear, concise message.
- Must not break CI or make repo incoherent.
