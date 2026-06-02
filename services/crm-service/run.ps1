$env:DATABASE_URL = "postgresql://crm_user:crm_password@localhost:5432/crm_db"
$env:DB_HOST = "localhost"
$env:SERVICE_PORT = "3005"
Set-Location f:\#CRM\CRM_backend\services\crm-service
npm run dev
