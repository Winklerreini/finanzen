FROM node:24-slim AS base
RUN npm install -g pnpm@10
WORKDIR /app

FROM base AS deps
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY lib/db/package.json ./lib/db/
COPY lib/api-zod/package.json ./lib/api-zod/
COPY lib/api-client-react/package.json ./lib/api-client-react/
COPY lib/api-spec/package.json ./lib/api-spec/
COPY lib/object-storage-web/package.json ./lib/object-storage-web/
COPY artifacts/api-server/package.json ./artifacts/api-server/
COPY artifacts/clearledger/package.json ./artifacts/clearledger/
RUN pnpm install --frozen-lockfile

FROM deps AS build-api
COPY . .
RUN pnpm --filter @workspace/api-server run build

FROM deps AS build-web
COPY . .
ARG BASE_PATH=/
ENV BASE_PATH=$BASE_PATH
ARG PORT=3000
ENV PORT=$PORT
RUN pnpm --filter @workspace/clearledger run build

FROM node:24-slim AS api
RUN npm install -g pnpm@10
WORKDIR /app
COPY --from=build-api /app/artifacts/api-server/dist ./dist
COPY --from=build-api /app/artifacts/api-server/package.json ./package.json
COPY --from=build-api /app/node_modules ./node_modules
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "--enable-source-maps", "dist/index.mjs"]

FROM nginx:alpine AS web
COPY --from=build-web /app/artifacts/clearledger/dist/public /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
