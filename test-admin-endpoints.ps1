# Admin Settings API Test Script for PowerShell
# Tests all 21 endpoints for admin settings functionality

$BaseUrl = "http://localhost:3000"
$Passed = 0
$Failed = 0

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Admin Settings API Test Suite" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

function Test-Endpoint {
    param(
        [string]$Method,
        [string]$Endpoint,
        [string]$Description,
        [string]$Body = $null
    )
    
    Write-Host "Testing: $Description... " -NoNewline
    
    try {
        $uri = "$BaseUrl$Endpoint"
        $headers = @{ "Content-Type" = "application/json" }
        
        if ($Body) {
            $response = Invoke-WebRequest -Uri $uri -Method $Method -Headers $headers -Body $Body -ErrorAction Stop
        } else {
            $response = Invoke-WebRequest -Uri $uri -Method $Method -Headers $headers -ErrorAction Stop
        }
        
        if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 300) {
            Write-Host "✓ PASSED" -ForegroundColor Green -NoNewline
            Write-Host " (HTTP $($response.StatusCode))" -ForegroundColor Gray
            $script:Passed++
            return $response.Content | ConvertFrom-Json
        }
    }
    catch {
        Write-Host "✗ FAILED" -ForegroundColor Red -NoNewline
        Write-Host " ($($_.Exception.Message))" -ForegroundColor Gray
        $script:Failed++
        return $null
    }
}

Write-Host "=========================================" -ForegroundColor Yellow
Write-Host "1. SETTINGS ENDPOINTS (6 tests)" -ForegroundColor Yellow
Write-Host "=========================================" -ForegroundColor Yellow

Test-Endpoint -Method "GET" -Endpoint "/settings" -Description "Get all settings"
Test-Endpoint -Method "GET" -Endpoint "/settings/company" -Description "Get company settings"
Test-Endpoint -Method "PUT" -Endpoint "/settings/company" -Description "Update company settings" `
    -Body '{"companyName":"Test Company","website":"https://test.com","businessCity":"Colombo","timezone":"Asia/Colombo"}'
Test-Endpoint -Method "PUT" -Endpoint "/settings/preferences" -Description "Update preferences" `
    -Body '{"currency":"USD","language":"English","dateFormat":"MM/DD/YYYY"}'
Test-Endpoint -Method "GET" -Endpoint "/settings/notifications" -Description "Get notification settings"
Test-Endpoint -Method "PUT" -Endpoint "/settings/notifications" -Description "Update notification settings" `
    -Body '{"newLeadAssigned":true,"campaignSent":false,"workflowErrors":true,"weeklyReport":true,"teamMemberJoins":false}'

Write-Host ""
Write-Host "=========================================" -ForegroundColor Yellow
Write-Host "2. INTEGRATION ENDPOINTS (4 tests)" -ForegroundColor Yellow
Write-Host "=========================================" -ForegroundColor Yellow

$integrations = Test-Endpoint -Method "GET" -Endpoint "/integrations" -Description "Get all integrations"

if ($integrations -and $integrations.Count -gt 0) {
    $integrationId = $integrations[0].id
    Test-Endpoint -Method "GET" -Endpoint "/integrations/$integrationId" -Description "Get integration by ID"
    Test-Endpoint -Method "POST" -Endpoint "/integrations/$integrationId/connect" -Description "Connect integration" `
        -Body '{"apiKey":"test-api-key","apiSecret":"test-api-secret"}'
    Test-Endpoint -Method "DELETE" -Endpoint "/integrations/$integrationId/disconnect" -Description "Disconnect integration"
} else {
    Write-Host "⚠ Skipping integration tests (no integrations found)" -ForegroundColor Yellow
    $script:Failed += 3
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Yellow
Write-Host "3. SYSTEM CONFIG ENDPOINTS (6 tests)" -ForegroundColor Yellow
Write-Host "=========================================" -ForegroundColor Yellow

Test-Endpoint -Method "GET" -Endpoint "/system/config" -Description "Get system configuration"
Test-Endpoint -Method "PUT" -Endpoint "/system/maintenance" -Description "Update maintenance mode" `
    -Body '{"enabled":false,"message":"System under maintenance"}'
Test-Endpoint -Method "PUT" -Endpoint "/system/feature-flags" -Description "Update feature flags" `
    -Body '{"flags":{"socialMediaManagement":true,"crmModule":true}}'
Test-Endpoint -Method "PUT" -Endpoint "/system/backup" -Description "Update backup configuration" `
    -Body '{"autoBackupEnabled":true,"backupFrequency":"daily","backupTime":"02:00","backupRetentionDays":30}'
Test-Endpoint -Method "PUT" -Endpoint "/system/branding" -Description "Update branding" `
    -Body '{"brandName":"CRM Pro","brandPrimaryColor":"#4f46e5","brandSecondaryColor":"#0891b2"}'
Test-Endpoint -Method "GET" -Endpoint "/system/health" -Description "Get system health"

Write-Host ""
Write-Host "=========================================" -ForegroundColor Yellow
Write-Host "4. SUBSCRIPTION PLAN ENDPOINTS (5 tests)" -ForegroundColor Yellow
Write-Host "=========================================" -ForegroundColor Yellow

$plans = Test-Endpoint -Method "GET" -Endpoint "/subscription-plans" -Description "Get all subscription plans"

if ($plans -and $plans.Count -gt 0) {
    $planId = $plans[0].id
    Test-Endpoint -Method "GET" -Endpoint "/subscription-plans/$planId" -Description "Get plan by ID"
    Test-Endpoint -Method "PUT" -Endpoint "/subscription-plans/$planId" -Description "Update plan" `
        -Body '{"displayName":"Updated Plan","monthlyPrice":99}'
} else {
    Write-Host "⚠ Skipping plan tests (no plans found)" -ForegroundColor Yellow
    $script:Failed += 2
}

$newPlan = Test-Endpoint -Method "POST" -Endpoint "/subscription-plans" -Description "Create new plan" `
    -Body '{"name":"test-plan","displayName":"Test Plan","description":"Test","monthlyPrice":49,"yearlyPrice":490,"maxContacts":500,"maxCampaigns":5,"maxSocialAccounts":3,"maxTeamMembers":2,"maxPostsPerMonth":50,"maxEmailsPerMonth":1000,"maxSmsPerMonth":100,"features":{},"sortOrder":5}'

if ($newPlan) {
    Test-Endpoint -Method "DELETE" -Endpoint "/subscription-plans/$($newPlan.id)" -Description "Delete plan"
}

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "TEST SUMMARY" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "Passed: $Passed" -ForegroundColor Green
Write-Host "Failed: $Failed" -ForegroundColor Red
Write-Host "Total: $($Passed + $Failed)"
Write-Host ""

if ($Failed -eq 0) {
    Write-Host "✓ All tests passed!" -ForegroundColor Green
    exit 0
} else {
    Write-Host "✗ Some tests failed" -ForegroundColor Red
    Write-Host "Note: Make sure Docker services are running: docker-compose up -d" -ForegroundColor Yellow
    exit 1
}
