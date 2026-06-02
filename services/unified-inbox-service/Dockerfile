FROM node:20-alpine

# Install OpenSSL for Prisma
RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm install

RUN npm install -g @nestjs/cli

# Generate Prisma Client
RUN npx prisma generate

COPY . .

# Build the application
RUN npm run build

EXPOSE 3010

CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
