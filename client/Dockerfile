# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=development

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include=dev --no-audit --no-fund

EXPOSE 5173
CMD ["npx", "vite", "--host", "0.0.0.0", "--logLevel", "warn"]
