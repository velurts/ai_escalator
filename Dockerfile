# ---- Build Stage ----
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=/
ARG VITE_APP_NAME="Ai Escalator"
ARG VITE_POLLING_INTERVAL_MS=15000

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_APP_NAME=$VITE_APP_NAME
ENV VITE_POLLING_INTERVAL_MS=$VITE_POLLING_INTERVAL_MS

RUN npm run build

# ---- Runtime Stage ----
FROM nginx:1.27-alpine

ENV BACKEND_PORT=5000
ENV NGINX_ENVSUBST_FILTER=^BACKEND_PORT$

COPY --from=builder /usr/src/app/dist /usr/share/nginx/html
COPY nginx.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
