@echo off
REM Unified Inbox Service - Quick Setup Script (Windows)
REM This script automates the initial setup process

echo.
echo ========================================
echo Unified Inbox Service - Quick Setup
echo ========================================
echo.

REM Check if .env exists
if not exist .env (
    echo Creating .env file from .env.example...
    copy .env.example .env
    echo .env file created
    echo.
    echo WARNING: Please edit .env file with your Meta credentials before continuing
    echo.
    pause
) else (
    echo .env file already exists
)

REM Install dependencies
echo.
echo Installing dependencies...
call npm install

REM Generate Prisma Client
echo.
echo Generating Prisma Client...
call npm run prisma:generate

REM Run migrations
echo.
echo Running database migrations...
call npm run prisma:migrate

echo.
echo ========================================
echo Setup complete!
echo ========================================
echo.
echo Next steps:
echo 1. Make sure PostgreSQL is running: docker-compose up postgres -d
echo 2. Start the service: npm run dev
echo 3. Expose webhook with ngrok: ngrok http 3010
echo 4. Configure Meta webhook with ngrok URL
echo 5. Test OAuth flow: http://localhost:3010/auth/facebook
echo.
echo For detailed instructions, see README.md and TESTING_GUIDE.md
echo.
pause
