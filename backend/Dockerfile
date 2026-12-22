FROM node:22-bookworm-slim
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY backend/server.js ./
COPY frontend/ ../frontend/
ENV NODE_ENV=production
USER node
CMD ["node","server.js"]
