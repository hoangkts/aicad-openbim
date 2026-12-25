FROM node:18-alpine AS base

FROM base AS builder
WORKDIR /app
COPY package.json ./
# For monorepo we might need to copy root package.json and workspace files
# but this is a simple skeleton for now.
COPY apps/web/package.json ./apps/web/
RUN npm --workspace=apps/web install

COPY apps/web ./apps/web
RUN npm --workspace=apps/web run build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static

EXPOSE 3000
CMD ["node", "apps/web/server.js"]
