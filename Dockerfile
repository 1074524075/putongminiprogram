FROM node:20-bookworm-slim
WORKDIR /workspace

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY backend/package*.json ./backend/
COPY backend/prisma ./backend/prisma

WORKDIR /workspace/backend
ENV PRISMA_CLI_BINARY_TARGETS=debian-openssl-3.0.x

RUN npm ci --ignore-scripts

COPY backend ./
RUN rm -rf node_modules/.prisma
RUN npx prisma generate
RUN npm run build

WORKDIR /workspace
COPY admin ./admin

WORKDIR /workspace/backend
EXPOSE 3000

CMD ["node", "dist/main.js"]
