# Medusa v2 backend image: one image, run as "server" or "worker" via MEDUSA_WORKER_MODE.
# Build context: the REPO ROOT (Coolify: Base Directory "/", Dockerfile "/infra/docker/medusa.Dockerfile").
#   docker build -f infra/docker/medusa.Dockerfile -t medusa .
# Migrations run as Coolify's pre-deployment command on the server: npx medusa db:migrate

ARG NODE_VERSION=22-bookworm-slim

FROM node:${NODE_VERSION} AS build
WORKDIR /app
COPY store/backend/package.json store/backend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY store/backend/ ./
# medusa build writes the runnable app (and the admin UI) to .medusa/server
RUN npm run build \
 && cd .medusa/server \
 && npm install --omit=dev --no-audit --no-fund

FROM node:${NODE_VERSION}
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /app/.medusa/server ./
USER node
EXPOSE 9000
CMD ["npm", "run", "start"]
