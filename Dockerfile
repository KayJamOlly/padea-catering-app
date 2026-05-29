# syntax=docker/dockerfile:1

###########
# Builder #
###########
FROM node:22-bookworm-slim AS builder
WORKDIR /app

# OpenSSL is required by Prisma's query engine.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
# Install all deps (postinstall runs `nuxt prepare` + `prisma generate`).
RUN npm install

COPY . .
RUN npx prisma generate
RUN npm run build

###########
# Runner  #
###########
FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NITRO_PORT=3000
ENV NITRO_HOST=0.0.0.0

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# Nuxt build output (self-contained server bundle).
COPY --from=builder /app/.output ./.output
# Prisma schema, migrations, generated client and the seed assets needed at runtime.
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/server/generated ./server/generated
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/data ./data
COPY --from=builder /app/package.json ./package.json
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

EXPOSE 3000
ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", ".output/server/index.mjs"]
