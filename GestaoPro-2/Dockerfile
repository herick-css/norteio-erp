FROM node:22-bookworm-slim AS frontend
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install --no-audit --no-fund
COPY client/ ./
RUN npm run build
FROM node:22-bookworm-slim
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server/ ./
COPY database/ /app/database/
COPY --from=frontend /app/client/dist /app/client/dist
USER node
EXPOSE 3001
CMD ["node","index.js"]
