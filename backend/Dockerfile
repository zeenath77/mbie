FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer cache)
COPY package*.json ./
RUN npm ci --only=production

COPY . .

# Create upload and log dirs
RUN mkdir -p uploads logs

EXPOSE 5000

CMD ["node", "server.js"]
