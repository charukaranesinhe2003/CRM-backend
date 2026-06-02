#!/bin/bash

# Unified Inbox Service - Quick Setup Script
# This script automates the initial setup process

set -e

echo "🚀 Unified Inbox Service - Quick Setup"
echo "======================================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "✅ .env file created"
    echo "⚠️  Please edit .env file with your Meta credentials before continuing"
    echo ""
    read -p "Press Enter after you've updated the .env file..."
else
    echo "✅ .env file already exists"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install

# Generate Prisma Client
echo ""
echo "🔧 Generating Prisma Client..."
npm run prisma:generate

# Run migrations
echo ""
echo "🗄️  Running database migrations..."
npm run prisma:migrate

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Make sure PostgreSQL is running: docker-compose up postgres -d"
echo "2. Start the service: npm run dev"
echo "3. Expose webhook with ngrok: ngrok http 3010"
echo "4. Configure Meta webhook with ngrok URL"
echo "5. Test OAuth flow: http://localhost:3010/auth/facebook"
echo ""
echo "📚 For detailed instructions, see README.md and TESTING_GUIDE.md"
