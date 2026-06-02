FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies BEFORE copying source code
RUN npm install

# Install NestJS CLI globally
RUN npm install -g @nestjs/cli

# Install additional required packages that may not be in package.json
RUN npm install @nestjs/platform-express class-validator class-transformer

# Copy source code AFTER installing dependencies
COPY . .

EXPOSE 3009

# Run in development mode with watch
CMD ["nest", "start", "--watch"]
