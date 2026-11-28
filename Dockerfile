FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --chown=node:node server/ ./server/
COPY --chown=node:node serve.mjs ./
COPY --chown=node:node dist/ ./dist/
ENV KAAGAZ_HOST=0.0.0.0 KAAGAZ_PORT=3000
USER node
EXPOSE 3000
CMD ["node", "serve.mjs"]
