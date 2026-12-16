# shortcut: single-stage image keeps devDeps (build tooling); split into multi-stage if image size matters
FROM node:22-bookworm-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && corepack enable
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile \
 && pnpm --filter @pirma/shared build \
 && pnpm --filter @pirma/web build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["pnpm", "--filter", "@pirma/web", "start"]
