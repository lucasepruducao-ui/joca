FROM node:24-slim
WORKDIR /app
COPY package.json server.mjs seed.json ./
COPY public ./public
RUN mkdir -p /app/data && chown -R node:node /app
USER node
ENV PORT=80 DATA_DIR=/app/data
EXPOSE 80
CMD ["node","server.mjs"]
