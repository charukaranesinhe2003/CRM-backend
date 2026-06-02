#!/bin/bash

# Admin Settings API Test Script
# Tests all 21 endpoints for admin settings functionality

BASE_URL="http://localhost:3000"
ADMIN_SERVICE_URL="http://localhost:3001"

echo "========================================="
echo "Admin Settings API Test Suite"
echo "========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

# Function to test endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local description=$3
    local data=$4
    
    echo -n "Testing: $description... "
    
    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" -X GET "$BASE_URL$endpoint")
    elif [ "$method" = "POST" ]; then
        response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    elif [ "$method" = "PUT" ]; then
        response=$(curl -s -w "\n%{http_code}" -X PUT "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -d "$data")
    elif [ "$method" = "DELETE" ]; then
        response=$(curl -s -w "\n%{http_code}" -X DELETE "$BASE_URL$endpoint")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" -ge 200 ] && [ "$http_code" -lt 300 ]; then
        echo -e "${GREEN}✓ PASSED${NC} (HTTP $http_code)"
        ((PASSED++))
    else
        echo -e "${RED}✗ FAILED${NC} (HTTP $http_code)"
        echo "Response: $body"
        ((FAILED++))
    fi
}

echo "========================================="
echo "1. SETTINGS ENDPOINTS (6 tests)"
echo "========================================="

test_endpoint "GET" "/settings" "Get all settings"
test_endpoint "GET" "/settings/company" "Get company settings"
test_endpoint "PUT" "/settings/company" "Update company settings" \
    '{"companyName":"Test Company","website":"https://test.com","businessCity":"Colombo","timezone":"Asia/Colombo"}'
test_endpoint "PUT" "/settings/preferences" "Update preferences" \
    '{"currency":"USD","language":"English","dateFormat":"MM/DD/YYYY"}'
test_endpoint "GET" "/settings/notifications" "Get notification settings"
test_endpoint "PUT" "/settings/notifications" "Update notification settings" \
    '{"newLeadAssigned":true,"campaignSent":false,"workflowErrors":true,"weeklyReport":true,"teamMemberJoins":false}'

echo ""
echo "========================================="
echo "2. INTEGRATION ENDPOINTS (4 tests)"
echo "========================================="

test_endpoint "GET" "/integrations" "Get all integrations"
test_endpoint "GET" "/integrations/1" "Get integration by ID (will fail if no data)"

# Get first integration ID for testing
INTEGRATION_ID=$(curl -s "$BASE_URL/integrations" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ ! -z "$INTEGRATION_ID" ]; then
    test_endpoint "POST" "/integrations/$INTEGRATION_ID/connect" "Connect integration" \
        '{"apiKey":"test-api-key","apiSecret":"test-api-secret"}'
    test_endpoint "DELETE" "/integrations/$INTEGRATION_ID/disconnect" "Disconnect integration"
else
    echo -e "${YELLOW}⚠ Skipping connect/disconnect tests (no integrations found)${NC}"
    ((FAILED+=2))
fi

echo ""
echo "========================================="
echo "3. SYSTEM CONFIG ENDPOINTS (6 tests)"
echo "========================================="

test_endpoint "GET" "/system/config" "Get system configuration"
test_endpoint "PUT" "/system/maintenance" "Update maintenance mode" \
    '{"enabled":false,"message":"System under maintenance"}'
test_endpoint "PUT" "/system/feature-flags" "Update feature flags" \
    '{"flags":{"socialMediaManagement":true,"crmModule":true}}'
test_endpoint "PUT" "/system/backup" "Update backup configuration" \
    '{"autoBackupEnabled":true,"backupFrequency":"daily","backupTime":"02:00","backupRetentionDays":30}'
test_endpoint "PUT" "/system/branding" "Update branding" \
    '{"brandName":"CRM Pro","brandPrimaryColor":"#4f46e5","brandSecondaryColor":"#0891b2"}'
test_endpoint "GET" "/system/health" "Get system health"

echo ""
echo "========================================="
echo "4. SUBSCRIPTION PLAN ENDPOINTS (5 tests)"
echo "========================================="

test_endpoint "GET" "/subscription-plans" "Get all subscription plans"

# Get first plan ID for testing
PLAN_ID=$(curl -s "$BASE_URL/subscription-plans" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ ! -z "$PLAN_ID" ]; then
    test_endpoint "GET" "/subscription-plans/$PLAN_ID" "Get plan by ID"
    test_endpoint "PUT" "/subscription-plans/$PLAN_ID" "Update plan" \
        '{"displayName":"Updated Plan","monthlyPrice":99}'
else
    echo -e "${YELLOW}⚠ Skipping plan tests (no plans found)${NC}"
    ((FAILED+=2))
fi

test_endpoint "POST" "/subscription-plans" "Create new plan" \
    '{"name":"test-plan","displayName":"Test Plan","description":"Test","monthlyPrice":49,"yearlyPrice":490,"maxContacts":500,"maxCampaigns":5,"maxSocialAccounts":3,"maxTeamMembers":2,"maxPostsPerMonth":50,"maxEmailsPerMonth":1000,"maxSmsPerMonth":100,"features":{},"sortOrder":5}'

# Get the created plan ID and delete it
NEW_PLAN_ID=$(curl -s "$BASE_URL/subscription-plans" | grep -o '"name":"test-plan"' -A 20 | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ ! -z "$NEW_PLAN_ID" ]; then
    test_endpoint "DELETE" "/subscription-plans/$NEW_PLAN_ID" "Delete plan"
else
    echo -e "${YELLOW}⚠ Skipping delete test (plan not created)${NC}"
    ((FAILED++))
fi

echo ""
echo "========================================="
echo "TEST SUMMARY"
echo "========================================="
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo "Total: $((PASSED + FAILED))"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    exit 0
else
    echo -e "${RED}✗ Some tests failed${NC}"
    exit 1
fi
