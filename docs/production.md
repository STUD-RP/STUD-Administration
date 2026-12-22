# Production Environment

See [Development / Branching](./development.md#branching) for the branching model.

The infrastructure team hosts the application, on a server that nobody else accesses. This repository publishes Docker images, and the server follows them. The full rules are in [STUD-INFRA / Déployer une application](https://github.com/STUD-RP/STUD-INFRA/blob/main/docs/deployer-une-application.md) (in French).

## Overview

| Trigger                  | CI does                                                                                     |
| ------------------------ | ------------------------------------------------------------------------------------------- |
| Push to `release/*`      | Runs the full test suite, then builds and pushes Docker images `sha-<sha>` for `web`, `api` |
| Push tag `v1.0.0-beta.1` | Re-tags `sha-<sha>` as `1.0.0-beta.1` and `beta`. No rebuild.                               |
| Push tag `v1.0.0`        | Re-tags `sha-<sha>` as `1.0.0` and `latest`. No rebuild. This puts the version online.      |

Git tags keep the `v` (`v1.0.0`), docker tags drop it (`1.0.0`).

### Registry

Images live in the [GitHub Container Registry](https://docs.github.com/packages/working-with-a-github-packages-registry/working-with-the-container-registry), and are public:

- `ghcr.io/stud-rp/admin-web`
- `ghcr.io/stud-rp/admin-api`

| Docker tag  | Meaning                                                |
| ----------- | ------------------------------------------------------ |
| `1.0.0`     | Immutable, one per release                             |
| `beta`      | Latest pre-release                                     |
| `latest`    | Latest production release, the tag the server follows  |
| `sha-<sha>` | One per `release/*` push, full 40-character commit SHA |

Each image holds one compiled executable, `admin-web` or `admin-api`, and no shell. It runs as a non-root user, and knows its version from the name of the release branch that built it.

## Release

```sh
git checkout -b release/v1.0.0 main
git push
```

1. Wait for CI to go green. The `build-push` job pushes Docker images `sha-<sha>` for `web` and `api`.
2. Create the release with tag `v1.0.0` on the release branch. The `deploy` job runs in seconds.
3. The server deploys the new `latest` images within about 5 minutes.
4. Delete the release branch: `git push origin --delete release/v1.0.0`.

### What the server does

Every 5 minutes, the server pulls the `latest` images. When one changed, it restarts the application, then checks the health route of each service.

The API migrates the database when it starts, before it listens. Nobody runs a migration by hand.

When a health route does not answer in time, the server goes back to the previous images and alerts the infrastructure team. The database keeps the migrations of the refused version. The previous version sees migrations it does not know, logs their names, and starts without migrating. So a migration must stay compatible with the previously released version.

## Deployment

### Services

| Container   | Port   | Reached by                                      | Health route     |
| ----------- | ------ | ----------------------------------------------- | ---------------- |
| `admin-web` | `4000` | Internet, <https://stud-admin.tompr.fr>         | `/server/health` |
| `admin-api` | `4500` | The internal network only, `admin-web` included | `/health`        |

`admin-web` serves the application and forwards every `/api/**` request to `admin-api`. Cloudflare serves HTTPS in front of it. The authentication cookie is `secure`, so a browser drops it over plain HTTP. The pages and API responses of `admin-web` pin HTTPS for 2 years (`Strict-Transport-Security`), so the host and every subdomain below it must keep serving HTTPS.

A health route answers `200` with `{ "status": "UP", "service": "admin", "version": "1.0.0" }`. The one of `admin-api` answers `503` with the status `DOWN` when the database is unreachable, or while the API shuts down.

### Declaration

The file `apps/admin.yml` of STUD-INFRA declares the application. Any change to it (variable, memory, service) goes through a pull request in that repository.

```yaml
services:
    web:
        image: ghcr.io/stud-rp/admin-web
        port: 4000
        public: true
        health: /server/health
        env:
            WEB_URL: https://stud-admin.tompr.fr
            API_INTERNAL_URL: http://admin-api:4500
            KEYCLOAK_URL: https://stud-api.tompr.fr/auth
    api:
        image: ghcr.io/stud-rp/admin-api
        port: 4500
        health: /health
        database: true
        env:
            WEB_URL: https://stud-admin.tompr.fr
            KEYCLOAK_URL: https://stud-api.tompr.fr/auth
            KEYCLOAK_INTERNAL_URL: http://keycloak:8080/auth
            GATEWAY_URL: http://gateway-api:8080
        secrets:
            - ENCRYPTION_KEY
            - ADMIN_SERVICE_SECRET: keycloak-admin
            - GATEWAY_SECRET: gateway
            - ADMIN_WEBHOOK_SECRET: webhook-admin
```

`secrets` lists names only. The server keeps each value and gives it to the API. It generates them once, except `ENCRYPTION_KEY`, which the infrastructure team set in its vault. `keycloak-admin`, `gateway` and `webhook-admin` are the identifiers of the secrets that the server also gives to Keycloak or to the gateway.

`GATEWAY_URL` is the container of the gateway on the internal network, `<application>-<service>`. Its name and its port come from the declaration of the gateway in STUD-INFRA, which does not exist yet. Confirm them with the Gateway team before the first deployment.

### Environment variables

| Variable                                                                                | Service      | Set by                                     |
| --------------------------------------------------------------------------------------- | ------------ | ------------------------------------------ |
| `PORT`, `TZ`                                                                            | `web`, `api` | The server                                 |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD` | `api`        | The server                                 |
| `WEB_URL`                                                                               | `web`, `api` | `apps/admin.yml`                           |
| `API_INTERNAL_URL`                                                                      | `web`        | `apps/admin.yml`                           |
| `KEYCLOAK_URL`                                                                          | `web`, `api` | `apps/admin.yml`                           |
| `KEYCLOAK_INTERNAL_URL`                                                                 | `api`        | `apps/admin.yml`                           |
| `GATEWAY_URL`                                                                           | `api`        | `apps/admin.yml`                           |
| `ENCRYPTION_KEY`                                                                        | `api`        | The infrastructure team's vault            |
| `ADMIN_SERVICE_SECRET`                                                                  | `api`        | The server, the same value as in Keycloak  |
| `GATEWAY_SECRET`, `ADMIN_WEBHOOK_SECRET`                                                | `api`        | The server, the same values as the gateway |

`KEYCLOAK_URL` is the address browsers reach Keycloak at, and the one it signs its tokens with. `KEYCLOAK_INTERNAL_URL` is the address the API calls it at, inside the network of the server.

`ENCRYPTION_KEY`, `ADMIN_SERVICE_SECRET`, `GATEWAY_SECRET` and `ADMIN_WEBHOOK_SECRET` are secrets. No repository ever holds their values in plain text. `ENCRYPTION_KEY` never changes once set: the stored bank details become unreadable without it, so the infrastructure team keeps it in its vault. `ADMIN_SERVICE_SECRET` is the secret of the Keycloak client `admin-service`. `GATEWAY_SECRET` proves to the API that a `/v1` request comes from the gateway. `ADMIN_WEBHOOK_SECRET` signs the events that the gateway delivers.

Each service refuses to start in production when one of its variables is missing, except the ones the server sets, and names it.

A new variable is added to the `.env.example` of its application with a fake value, then to `apps/admin.yml` (in `env`, or in `secrets` when it is one), before the release that reads it.

### Work that could not be finished

When someone creates an association, the API creates its groups in Keycloak, then publishes the creation to the gateway. It also publishes each later change of an association. Jobs saved in the database do this work: `CreateAssociationGroupsJob` and `PublishEventJob`.

When Keycloak or the gateway does not answer, the API logs the failure and tries again, at most 1 hour later, for about 7 days. Then it logs that the job `is no longer retried` and keeps it in the database, with the last error:

```sql
SELECT "id", "error", "data" FROM "queue_jobs" WHERE "status" = 'failed';
```

Once Keycloak and the gateway work again, this runs every one of them again. Running a job twice is safe: the groups that exist stay as they are, and the gateway ignores the events it already received.

```sql
UPDATE "queue_jobs" SET "status" = 'pending', "score" = 0, "finished_at" = NULL WHERE "status" = 'failed';
```

An event of another service that cannot be handled is logged with its `id`, then forgotten. The gateway delivers it again on request (`POST /api/events/{eventId}/redeliver`).

### Try the images locally

```sh
docker build --file apps/web/Dockerfile --build-arg VERSION=1.0.0 --tag admin-web ./
docker build --file apps/api/Dockerfile --build-arg VERSION=1.0.0 --tag admin-api ./
```

`docker run --rm admin-api help` lists the commands of the API. Each one but `serve` runs once, then exits.
