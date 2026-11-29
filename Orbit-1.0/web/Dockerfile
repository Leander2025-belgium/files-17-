# syntax=docker/dockerfile:1
# Orbit 1.0 — multi-stage build
#   target "web"   : Next.js standalone server (frontend + backend API)
#   target "tools" : migrations, seed, admin bootstrap and the background worker
#
# The Debian-based node:22-bookworm image already contains OpenSSL 3 (needed by Prisma) and CA certificates,
# so the build needs no apt access — only the npm registry and Prisma's engine download.
# Behind a TLS-inspecting corporate proxy, provide its CA as BuildKit secret "extra_ca" (see README).

ARG NODE_IMAGE=node:22-bookworm

FROM ${NODE_IMAGE} AS deps
WORKDIR /app
ENV NPM_CONFIG_UPDATE_NOTIFIER=false NPM_CONFIG_FUND=false NPM_CONFIG_AUDIT=false
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    npm ci

FROM deps AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production
RUN --mount=type=secret,id=extra_ca,required=false \
    if [ -s /run/secrets/extra_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca; fi; \
    npx prisma generate && npx next build && npm prune --omit=dev

FROM ${NODE_IMAGE} AS runtime
RUN groupadd -r -g 1001 orbit && useradd -r -u 1001 -g orbit -d /app -s /usr/sbin/nologin orbit
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
ARG ORBIT_VERSION=1.0.0
ENV ORBIT_VERSION=${ORBIT_VERSION}
LABEL org.opencontainers.image.title="Orbit" org.opencontainers.image.version="${ORBIT_VERSION}"

FROM runtime AS web
COPY --from=build --chown=orbit:orbit /app/.next/standalone ./
COPY --from=build --chown=orbit:orbit /app/.next/static ./.next/static
COPY --from=build --chown=orbit:orbit /app/public ./public
COPY --from=build --chown=orbit:orbit /app/orbit-server.cjs ./orbit-server.cjs
RUN mkdir -p /app/uploads && chown orbit:orbit /app/uploads
USER orbit
ENV PORT=3000 HOSTNAME=0.0.0.0 ORBIT_UPLOAD_DIR=/app/uploads
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "orbit-server.cjs"]

FROM runtime AS tools
COPY --from=build --chown=orbit:orbit /app/node_modules ./node_modules
COPY --from=build --chown=orbit:orbit /app/package.json ./package.json
COPY --from=build --chown=orbit:orbit /app/prisma ./prisma
COPY --from=build --chown=orbit:orbit /app/worker ./worker
COPY --from=build --chown=orbit:orbit /app/scripts ./scripts
USER orbit
HEALTHCHECK --interval=60s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "try{const t=+require('fs').readFileSync('/tmp/orbit-worker-heartbeat','utf8');process.exit(Date.now()-t<120000?0:1)}catch(e){process.exit(1)}"
CMD ["node", "worker/index.mjs"]
