FROM docker.io/oven/bun:1.5.0-slim@sha256:87bb0c95059d336a4f0eeb75385e4035a6027e7323ac0d91587c2fa83e44123d AS bun-base
WORKDIR /usr/src/app

FROM bun-base AS bun-turbo
RUN bun install --global turbo@2.11.17
ENV DO_NOT_TRACK=1
ENV TURBO_TELEMETRY_DISABLED=1

FROM bun-turbo AS builder
COPY ./ ./
RUN turbo prune @repo/api --docker

FROM bun-turbo AS installer
COPY .gitignore .gitignore
COPY --from=builder /usr/src/app/out/json/ ./
COPY --from=builder /usr/src/app/out/bun.lock ./bun.lock
RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache bun install --frozen-lockfile
COPY --from=builder /usr/src/app/out/full/ ./
COPY tsconfig.json tsconfig.json
WORKDIR /usr/src/app/apps/api
RUN bun run build
RUN mkdir --parents /runtime/etc \
    && ldd ./admin-api \
        | grep --only-matching '/[^ ]*' \
        | xargs cp --parents --dereference --target-directory=/runtime \
    && echo "applicationuser:x:1001:1001::/:/sbin/nologin" > /runtime/etc/passwd \
    && echo "applicationgroup:x:1001:" > /runtime/etc/group

FROM scratch AS runner
COPY --from=installer /runtime/ /
COPY --from=installer /usr/src/app/apps/api/admin-api /usr/local/bin/admin-api
ENV NODE_ENV=production
ARG VERSION=0.0.0-develop
ENV VERSION=$VERSION
USER applicationuser
ENTRYPOINT ["admin-api"]
CMD ["serve"]
