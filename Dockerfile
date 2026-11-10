# Aurant Haper Simulator — production image (Fly / Render / any Docker host)
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/sim/package.json packages/sim/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci || npm install

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV AURANT_ROOT=/app
RUN npm run build -w apps/web

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV AURANT_ROOT=/app
ENV PORT=3000
COPY --from=build /app/apps/web/.next/standalone ./
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /app/apps/web/public ./apps/web/public
COPY --from=build /app/seed ./seed
COPY --from=build /app/docs ./docs
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
