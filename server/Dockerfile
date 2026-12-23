# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=development

# Chỉ copy manifest: layer cache giữ nguyên khi sửa source. Cache mount giữ npm cache giữa các lần build.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --include=dev --no-audit --no-fund

EXPOSE 3000
# -L: polling (bind mount Windows/macOS không có inotify). Bỏ qua src/uploads, không thì mỗi lần upload ảnh server restart.
CMD ["npx", "nodemon", "-L", "--watch", "src", "--ext", "ts,json", "--ignore", "src/uploads", "--exec", "tsx", "src/server.ts"]
