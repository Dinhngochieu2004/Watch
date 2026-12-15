FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=development

COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund \
    && npm cache clean --force

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
