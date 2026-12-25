FROM node:22-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/dist ./dist
EXPOSE 3000
USER node
# Default: stateless MCP v2 HTTP server (/mcp, /health).
# For stdio mode, override CMD with: ["node", "/app/dist/src/index.js"]
CMD ["node", "/app/dist/src/http.js"]
