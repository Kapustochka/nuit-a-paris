# Backend of Nuit à Paris: plain Node.js, no npm dependencies
FROM node:22-alpine
WORKDIR /app
COPY app.mjs ./
COPY lib ./lib
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3010 DATA_DIR=/data
USER node
EXPOSE 3010
HEALTHCHECK --interval=15s --timeout=4s --start-period=5s --retries=3 CMD wget -qO- http://127.0.0.1:3010/api/health >/dev/null || exit 1
CMD ["node", "app.mjs"]
