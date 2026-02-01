FROM node:20-slim AS builder

# Switch to Yandex mirror for stability
RUN sed -i 's/deb.debian.org/mirror.yandex.ru/g' /etc/apt/sources.list.d/debian.sources

RUN apt-get update \
  && apt-get install -y openssl python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./
COPY prisma ./prisma

# Use npm mirror and install dependencies
RUN npm config set registry https://registry.npmmirror.com/
RUN npm ci

# Generate Prisma Client
RUN npx prisma generate

# Copy source code
COPY src ./src

# Build TypeScript
RUN npm run build
# ------------------------------
#       RUNTIME IMAGE
# ------------------------------

FROM node:20-slim AS runner

# Switch to Yandex mirror for stability
RUN sed -i 's/deb.debian.org/mirror.yandex.ru/g' /etc/apt/sources.list.d/debian.sources

# Prisma requires OpenSSL in runtime
RUN apt-get update \
  && apt-get install -y openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./

# Copy node_modules from builder and prune dev deps
COPY --from=builder /app/node_modules ./node_modules
RUN npm prune --omit=dev

# Copy compiled JS
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma

CMD ["node", "dist/server_ingest.js"]
