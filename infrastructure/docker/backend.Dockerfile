FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/backend/package.json ./apps/backend/package.json
RUN pnpm install --frozen-lockfile --filter @ecommerce-starter/backend...

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/backend/node_modules ./apps/backend/node_modules
COPY apps/backend ./apps/backend
WORKDIR /app/apps/backend
RUN pnpm build

FROM base AS runner
ENV NODE_ENV=production
WORKDIR /app/apps/backend

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 medusa

COPY --from=builder --chown=medusa:nodejs /app/node_modules /app/node_modules
COPY --from=builder --chown=medusa:nodejs /app/apps/backend/node_modules ./node_modules
COPY --from=builder --chown=medusa:nodejs /app/apps/backend/.medusa/server ./.medusa/server
COPY --from=builder --chown=medusa:nodejs /app/apps/backend/src ./src
COPY --from=builder --chown=medusa:nodejs /app/apps/backend/package.json ./package.json
COPY --from=builder --chown=medusa:nodejs /app/apps/backend/medusa-config.ts ./medusa-config.ts
COPY --from=builder --chown=medusa:nodejs /app/apps/backend/tsconfig.json ./tsconfig.json

RUN mkdir -p static .medusa/server/static && chown -R medusa:nodejs static .medusa

USER medusa
EXPOSE 9000

CMD ["sh", "-c", "npx medusa db:migrate && cd .medusa/server && npx medusa start"]
