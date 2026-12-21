# Stage 1: production dependencies only
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Stage 2: one-off migration job (compose uses target: migrate)
FROM node:22-alpine AS migrate
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src/migrate.js ./src/migrate.js
COPY migrations ./migrations
USER node
CMD ["npm", "run", "migrate"]

# Stage 3: the service itself (must stay last, it is the default build)
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
USER node
EXPOSE 3002
CMD ["node", "src/index.js"]