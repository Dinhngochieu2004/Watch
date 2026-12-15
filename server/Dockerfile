FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=development

COPY package.json package-lock.json ./
RUN apk add --no-cache --virtual .build-deps python3 make g++ \
    && npm ci --include=dev --no-audit --no-fund \
    && npm cache clean --force \
    && apk del .build-deps

EXPOSE 3000
CMD ["npm", "start"]