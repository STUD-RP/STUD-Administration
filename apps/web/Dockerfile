FROM docker.io/oven/bun:1.5.0-slim@sha256:87bb0c95059d336a4f0eeb75385e4035a6027e7323ac0d91587c2fa83e44123d AS bun-base
WORKDIR /usr/src/app

FROM bun-base AS bun-turbo
RUN bun install --global turbo@2.11.17
ENV DO_NOT_TRACK=1
ENV TURBO_TELEMETRY_DISABLED=1

FROM bun-turbo AS builder
COPY ./ ./
RUN turbo prune @repo/web --docker --production

FROM bun-turbo AS installer
COPY .gitignore .gitignore
COPY --from=builder /usr/src/app/out/json/ ./
COPY --from=builder /usr/src/app/out/bun.lock ./bun.lock
RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache bun install --frozen-lockfile
COPY --from=builder /usr/src/app/out/full/ ./
COPY turbo.json turbo.json

RUN turbo run build --filter=@repo/web...

FROM bun-base AS runner
ENV NODE_ENV=production

RUN groupadd --system --gid 1001 applicationgroup && useradd --system --uid 1001 --gid applicationgroup applicationuser
USER applicationuser
COPY --from=installer --chown=applicationuser:applicationgroup /usr/src/app/apps/web/.output ./apps/web/.output
WORKDIR /usr/src/app/apps/web
CMD ["bun", ".output/server/index.mjs"]
