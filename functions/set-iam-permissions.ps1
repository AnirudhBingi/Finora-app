# PowerShell script to set IAM permissions for Firebase Callable Functions
# This script grants allAuthenticatedUsers the Cloud Functions Invoker role
# for all callable functions in the project

$PROJECT_ID = "billchop-f89a5"
$REGION = "us-central1"

Write-Host "🔧 Setting IAM permissions for Firebase Callable Functions..." -ForegroundColor Cyan
Write-Host "Project: $PROJECT_ID"
Write-Host "Region: $REGION"
Write-Host ""

# List of callable functions that need IAM permissions
$FUNCTIONS = @(
  "calculatePersonalFinancialHealth",
  "calculateSettlementAnalytics",
  "calculateFinancialHealth",
  "getUserFinancialOverview",
  "findCommunityMatches",
  "sendTransactionalEmail"
)

# Grant allAuthenticatedUsers the Cloud Functions Invoker role
foreach ($FUNCTION in $FUNCTIONS) {
  Write-Host "📋 Setting IAM permissions for: $FUNCTION" -ForegroundColor Yellow
  
  # Check if function exists
  $functionExists = gcloud functions describe $FUNCTION --region=$REGION --gen2 --project=$PROJECT_ID 2>&1
  
  if ($LASTEXITCODE -eq 0) {
    Write-Host "   ✅ Function exists: $FUNCTION" -ForegroundColor Green
    
    # Add IAM policy binding for allAuthenticatedUsers
    gcloud functions add-iam-policy-binding $FUNCTION `
      --region=$REGION `
      --member="allAuthenticatedUsers" `
      --role="roles/cloudfunctions.invoker" `
      --gen2 `
      --project=$PROJECT_ID
    
    if ($LASTEXITCODE -eq 0) {
      Write-Host "   ✅ IAM permissions set successfully for: $FUNCTION" -ForegroundColor Green
    } else {
      Write-Host "   ❌ Failed to set IAM permissions for: $FUNCTION" -ForegroundColor Red
    }
  } else {
    Write-Host "   ⚠️  Function not found: $FUNCTION (skipping)" -ForegroundColor Yellow
  }
  Write-Host ""
}

Write-Host "✅ IAM permissions setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Verification:" -ForegroundColor Cyan
Write-Host "To verify IAM permissions, run:"
Write-Host "  gcloud functions get-iam-policy <function-name> --region=$REGION --gen2 --project=$PROJECT_ID"
Write-Host ""
Write-Host "Expected output should include:"
Write-Host "  bindings:"
Write-Host "  - members:"
Write-Host "    - allAuthenticatedUsers"
Write-Host "    role: roles/cloudfunctions.invoker"

