# setup-demo.ps1
# This script executes the seeding procedures for the CRM Demo

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "        CRM Demo Data Seeder (Docker)        " -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/3] Executing Admin Seed Script (Superadmin & Settings)..." -ForegroundColor Yellow
$adminContainer = docker-compose ps -q admin-service
if (-not $adminContainer) {
    Write-Host "Error: admin-service container is not running." -ForegroundColor Red
    exit 1
}

# Run the NestJS seed script inside the admin-service container
docker exec -i $adminContainer npx ts-node src/seed.ts
if ($LASTEXITCODE -ne 0) {
    Write-Host "Admin seeding failed!" -ForegroundColor Red
    exit 1
}
Write-Host "Admin seeding successful." -ForegroundColor Green
Write-Host ""

Write-Host "[2/3] Executing CRM Ultra-Realistic Dummy Data Seed..." -ForegroundColor Yellow
# Call the CRM service seed endpoint directly through the local port
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3005/crm/seed/full" -Method Post -ErrorAction Stop
    Write-Host "CRM Data Seed successful!" -ForegroundColor Green
    Write-Host "Generated: $($response.details.stages) Stages, $($response.details.contacts) Contacts, $($response.details.deals) Deals, $($response.details.interactions) Interactions" -ForegroundColor Gray
} catch {
    Write-Host "CRM Data Seed failed!" -ForegroundColor Red
    Write-Host $_.Exception.Message
    exit 1
}
Write-Host ""

Write-Host "[3/3] Demo Setup Complete!" -ForegroundColor Cyan
Write-Host "You can now log in to the platform with:" -ForegroundColor White
Write-Host "  Email: superadmin@crm.com" -ForegroundColor Green
Write-Host "  Password: SuperAdmin@123" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Cyan
