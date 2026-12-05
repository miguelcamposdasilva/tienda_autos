FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY app.js server.js ./
EXPOSE 3000
# El proceso no se ejecuta como root (REQ-SEG-08)
USER node
CMD ["node", "server.js"]
