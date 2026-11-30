FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

RUN mkdir -p /data

ENV NODE_ENV=production
ENV DB_PATH=/data/bolregister.db

EXPOSE 3000

CMD ["npm", "start"]