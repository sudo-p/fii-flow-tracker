# ── Stage 1: Build ──
FROM node:20-slim AS build

WORKDIR /app

# Copy workspace root + package files
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/

# Install ALL deps (including devDependencies for build)
RUN npm ci

# Copy source
COPY shared/ shared/
COPY server/ server/
COPY client/ client/

# Build server (tsc with build config for monorepo)
RUN cd server && npx tsc -p tsconfig.build.json

# Build client (vite)
RUN cd client && npx vite build

# ── Stage 2: Production ──
FROM node:20-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy workspace root package files
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/

# Install production deps only (better-sqlite3 needs native build)
RUN npm ci --omit=dev

# Copy compiled server (rootDir=.. puts output at dist/server/src/)
COPY --from=build /app/server/dist/server/src server/dist

# Copy built client
COPY --from=build /app/client/dist client/dist

# Copy seed data (needed for first sync)
COPY server/seed server/seed

ENV NODE_ENV=production
ENV SERVER_PORT=8080
ENV DB_PATH=/tmp/fii_flows.db
ENV SEED_DIR=/app/server/seed
ENV CLIENT_DIR=/app/client/dist

EXPOSE 8080

CMD ["node", "server/dist/index.js"]
