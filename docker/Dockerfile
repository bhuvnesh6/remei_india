# syntax=docker/dockerfile:1
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates tini && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM base AS build
RUN npm ci
COPY backend backend
COPY frontend frontend
ARG BACKEND_INTERNAL_URL=http://127.0.0.1:4000
ENV BACKEND_INTERNAL_URL=$BACKEND_INTERNAL_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Production dependencies for the API, including the Prisma CLI for migrations.
FROM base AS prod
COPY backend/prisma backend/prisma
RUN npm ci --omit=dev -w backend && cd backend && npx prisma generate

FROM node:22-bookworm-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates tini && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=prod /app/node_modules node_modules
COPY backend/package.json backend/
COPY --from=build /app/backend/dist backend/dist
COPY backend/prisma backend/prisma
COPY --from=build /app/frontend/.next/standalone web
COPY --from=build /app/frontend/.next/static web/frontend/.next/static
COPY --from=build /app/frontend/public web/frontend/public
COPY --chmod=755 docker/start.sh start.sh
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3000
# Goes through Next.js to Express to PostgreSQL, so any failed part marks the container unhealthy.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.FRONTEND_PORT||3000)+'/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["/app/start.sh"]
