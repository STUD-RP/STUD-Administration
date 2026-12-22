# Production Environment

See [Development / Branching](./development.md#branching) for the branching model.

## Overview

| Trigger                  | CI does                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| Push to `release/*`      | Runs the full test suite, then builds and pushes Docker images `sha-<sha>` for `web`, `api` |
| Push tag `v1.0.0-beta.1` | Re-tags `sha-<sha>` as `1.0.0-beta.1` and `beta`. No rebuild.                               |
| Push tag `v1.0.0`        | Re-tags `sha-<sha>` as `1.0.0` and `latest`. No rebuild.                                    |

Git tags keep the `v` (`v1.0.0`), docker tags drop it (`1.0.0`).

### Registry

Images live in the [GitHub Container Registry](https://docs.github.com/packages/working-with-a-github-packages-registry/working-with-the-container-registry):

- `ghcr.io/theoludwig/cnam-erp-web`
- `ghcr.io/theoludwig/cnam-erp-api`

| Docker tag  | Meaning                                                |
| ----------- | ------------------------------------------------------ |
| `1.0.0`     | Immutable, one per release                             |
| `beta`      | Latest pre-release                                     |
| `latest`    | Latest production release                              |
| `sha-<sha>` | One per `release/*` push, full 40-character commit SHA |

## Release

```sh
git checkout -b release/v1.0.0 main
git push
```

1. Wait for CI to go green. The `build-push` job pushes Docker images `sha-<sha>` for `web` and `api`.
2. Create the release with tag `v1.0.0` on the release branch. The `deploy` job runs in seconds.
3. Deploy on the host (see [Deployment](#deployment)).
4. Delete the release branch: `git push origin --delete release/v1.0.0`.

## Deployment

### Host

The host holds:

```text
cnam-erp/
  compose.yaml
  .env
  apps/api/.env
  apps/web/.env
```

Copy the `.env.example` files to `.env` and adapt them to the host. In `apps/api/.env`, set `DATABASE_HOST=cnam-erp-database` and `DATABASE_PORT=5432`. Replace every `secret` and `password` value (`bun run --cwd apps/api generate-secret` generates a secret). The `EMAIL_*` variables in `apps/api/.env` point to the SMTP server of the host.

The host publishes one port (`WEB_PORT`) and one public URL. `apps/web` serves the application and forwards every `/api/**` request to `apps/api` over the internal network. `compose.yaml` sets the internal URLs (`API_INTERNAL_URL`, `WEB_INTERNAL_URL`).

| File            | Value                                        |
| --------------- | -------------------------------------------- |
| `.env`          | `WEB_PORT=49162`                             |
| `apps/web/.env` | `VITE_WEB_URL="https://stud-admin.tompr.fr"` |
| `apps/api/.env` | `WEB_URL="https://stud-admin.tompr.fr"`      |

The reverse proxy in front of `WEB_PORT` serves HTTPS. The authentication cookie is `secure`, so a browser drops it over plain HTTP. The pages and API responses of `apps/web` pin HTTPS for 2 years (`Strict-Transport-Security`), so the host and every subdomain below it must keep serving HTTPS.

The database migrates before the new API starts, so the new version never runs on a schema it does not know.

```sh
cd cnam-erp

export VERSION=1.0.0

# Pull the images of the version
docker compose pull

# Start the database and Redis, and wait until they are healthy
docker compose up --detach --wait cnam-erp-database cnam-erp-redis

# Migrate the database in a one-off container of the new version
docker compose run --rm --no-deps cnam-erp-api migrate

# Start the services
docker compose up --detach
```

Each image holds one compiled executable, `cnam-erp-api` or `cnam-erp-web`, and no shell.

### Services (default `.env.example`)

- `apps/web`: <http://localhost:4000>
- `apps/api`: <http://localhost:4000/api>

```sh
# To execute commands in a service (e.g: `cnam-erp-api`), `cnam-erp-api` alone lists its commands
docker compose exec cnam-erp-api cnam-erp-api

# To see the logs of a service (e.g: `cnam-erp-api`)
docker compose logs --follow cnam-erp-api

# To see the status of all services
docker compose ps

# Database migrations
docker compose exec cnam-erp-api cnam-erp-api migrate

# Database seeding
docker compose exec cnam-erp-api cnam-erp-api seed

# Execute a database query
docker compose exec cnam-erp-database bash
psql --username="$POSTGRES_USER" --dbname="$POSTGRES_DB"
\dt
```
