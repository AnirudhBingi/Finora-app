#!/bin/bash

# Script to set IAM permissions for Firebase Callable Functions
# This script grants allAuthenticatedUsers the Cloud Functions Invoker role
# for all callable functions in the project

PROJECT_ID="billchop-f89a5"
REGION="us-central1"

echo "🔧 Setting IAM permissions for Firebase Callable Functions..."
echo "Project: $PROJECT_ID"
echo "Region: $REGION"
echo ""

# List of callable functions that need IAM permissions
FUNCTIONS=(
  "calculatePersonalFinancialHealth"
  "calculateSettlementAnalytics"
  "calculateFinancialHealth"
  "getUserFinancialOverview"
  "findCommunityMatches"
  "sendTransactionalEmail"
)

# Grant allAuthenticatedUsers the Cloud Functions Invoker role
for FUNCTION in "${FUNCTIONS[@]}"; do
  echo "📋 Setting IAM permissions for: $FUNCTION"
  
  # Check if function exists
  if gcloud functions describe $FUNCTION --region=$REGION --gen2 --project=$PROJECT_ID &>/dev/null; then
    echo "   ✅ Function exists: $FUNCTION"
    
    # Add IAM policy binding for allAuthenticatedUsers
    gcloud functions add-iam-policy-binding $FUNCTION \
      --region=$REGION \
      --member="allAuthenticatedUsers" \
      --role="roles/cloudfunctions.invoker" \
      --gen2 \
      --project=$PROJECT_ID
    
    if [ $? -eq 0 ]; then
      echo "   ✅ IAM permissions set successfully for: $FUNCTION"
    else
      echo "   ❌ Failed to set IAM permissions for: $FUNCTION"
    fi
  else
    echo "   ⚠️  Function not found: $FUNCTION (skipping)"
  fi
  echo ""
done

echo "✅ IAM permissions setup complete!"
echo ""
echo "📝 Verification:"
echo "To verify IAM permissions, run:"
echo "  gcloud functions get-iam-policy <function-name> --region=$REGION --gen2 --project=$PROJECT_ID"
echo ""
echo "Expected output should include:"
echo "  bindings:"
echo "  - members:"
echo "    - allAuthenticatedUsers"
echo "    role: roles/cloudfunctions.invoker"

