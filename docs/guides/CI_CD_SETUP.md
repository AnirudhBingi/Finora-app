# CI/CD Pipeline Setup Guide

## Overview

This guide explains the CI/CD pipeline setup for Finora, including GitHub Actions workflows, EAS Build configuration, and deployment automation.

---

## Current CI/CD Setup

### ✅ Existing Workflows

1. **`.github/workflows/ci.yml`** - Quality checks on every PR
   - Linting
   - Type checking
   - Tests
   - Build verification
   - Security audit

2. **`.github/workflows/deploy-staging.yml`** - Staging deployment
   - Triggers on merge to `develop`
   - Runs tests
   - Builds staging app (optional)
   - Publishes update to staging channel

3. **`.github/workflows/deploy-production.yml`** - Production deployment
   - Triggers on merge to `main` (with approval)
   - Runs all quality checks
   - Builds production app (optional)
   - Publishes update to production channel

---

## GitHub Secrets Required

### For EAS Build & Updates

1. **`EXPO_TOKEN`**
   - Get from: https://expo.dev/accounts/[your-account]/settings/access-tokens
   - Create token with "Full access"
   - Add to GitHub Secrets: Settings → Secrets → Actions

### For Firebase Deployment

1. **`FIREBASE_TOKEN`**
   - Get from: `firebase login:ci`
   - Add to GitHub Secrets

2. **`FIREBASE_STAGING_PROJECT_ID`**
   - Your staging Firebase project ID
   - Add to GitHub Secrets

3. **`FIREBASE_PRODUCTION_PROJECT_ID`**
   - Your production Firebase project ID
   - Add to GitHub Secrets

### For App Store Submission (Optional)

1. **`APPLE_ID`** - Your Apple ID email
2. **`APPLE_APP_SPECIFIC_PASSWORD`** - App-specific password
3. **`APPLE_TEAM_ID`** - Your Apple Team ID
4. **`ASC_APP_ID`** - App Store Connect App ID

### For Play Store Submission (Optional)

1. **`GOOGLE_SERVICE_ACCOUNT_KEY`** - Service account JSON (base64 encoded)
   - Get from: Google Cloud Console → IAM & Admin → Service Accounts
   - Create service account with Play Console access
   - Download JSON key
   - Base64 encode: `cat key.json | base64`

---

## Environment Setup in GitHub

### Create Environments

1. Go to: Repository → Settings → Environments
2. Create environments:
   - `staging`
   - `production`

### Configure Environment Secrets

For each environment, add secrets:

**Staging:**
- `EXPO_TOKEN`
- `FIREBASE_TOKEN`
- `FIREBASE_STAGING_PROJECT_ID`
- Environment variables from `.env.staging` (if needed)

**Production:**
- `EXPO_TOKEN`
- `FIREBASE_TOKEN`
- `FIREBASE_PRODUCTION_PROJECT_ID`
- Environment variables from `.env.production` (if needed)
- Add protection rules (require approval)

---

## Branch Protection Rules

### Main Branch (Production)

1. Go to: Repository → Settings → Branches
2. Add rule for `main`:
   - ✅ Require pull request reviews (1 approval)
   - ✅ Require status checks to pass
     - `quality-checks`
     - `security-audit`
   - ✅ Require branches to be up to date
   - ✅ Include administrators

### Develop Branch (Staging)

1. Add rule for `develop`:
   - ✅ Require pull request reviews (1 approval)
   - ✅ Require status checks to pass
     - `quality-checks`
   - ✅ Require branches to be up to date

---

## EAS Build Configuration

The `eas.json` file defines build profiles:

### Development Profile
- For local development
- Development client enabled
- Internal distribution

### Staging Profile
- For staging environment
- Uses staging channel
- Internal distribution
- Staging bundle identifier

### Production Profile
- For production releases
- Uses production channel
- Store distribution (for App Store/Play Store)
- Production bundle identifier

---

## Workflow Triggers

### Automatic Triggers

1. **PR to `main` or `develop`:**
   - Runs `ci.yml` (quality checks)

2. **Merge to `develop`:**
   - Runs `deploy-staging.yml` (staging deployment)

3. **Merge to `main`:**
   - Runs `deploy-production.yml` (production deployment, requires approval)

### Manual Triggers

All workflows support `workflow_dispatch` for manual triggering:

1. Go to: Actions → Select workflow → "Run workflow"
2. Choose branch
3. Click "Run workflow"

### Commit Message Triggers

Use special commit messages to trigger builds:

- `[build-ios]` - Build iOS app
- `[build-android]` - Build Android app
- `[build-all]` - Build both platforms
- `[deploy-functions]` - Deploy Firebase Functions

Example:
```bash
git commit -m "Release v1.0.0 [build-all]"
```

---

## Deployment Process

### Staging Deployment

1. **Merge to `develop`:**
   ```bash
   git checkout develop
   git merge feature/your-feature
   git push origin develop
   ```

2. **Automatic Actions:**
   - CI runs (tests, lint, type check)
   - If passes, staging deployment starts
   - Update published to `staging` channel

3. **Manual Build (if needed):**
   ```bash
   eas build --platform all --profile staging
   ```

### Production Deployment

1. **Merge to `main`:**
   ```bash
   git checkout main
   git merge develop
   git push origin main
   ```

2. **Approval Required:**
   - Go to: Actions → "Deploy to Production"
   - Review changes
   - Click "Review deployments" → Approve

3. **Automatic Actions:**
   - All quality checks run
   - Production deployment starts
   - Update published to `production` channel

4. **Native Build (if needed):**
   ```bash
   eas build --platform all --profile production
   ```

---

## Testing the Pipeline

### Test CI Workflow

1. Create a test PR:
   ```bash
   git checkout -b test/ci-pipeline
   git commit --allow-empty -m "Test CI pipeline"
   git push origin test/ci-pipeline
   ```

2. Create PR to `develop`
3. Verify all checks pass

### Test Staging Deployment

1. Merge test PR to `develop`
2. Verify staging deployment runs
3. Check staging channel for update

### Test Production Deployment

1. Merge `develop` to `main`
2. Approve production deployment
3. Verify production deployment runs
4. Check production channel for update

---

## Troubleshooting

### Workflow Fails: "EXPO_TOKEN not found"
**Solution:**
- Add `EXPO_TOKEN` to GitHub Secrets
- Verify secret name matches workflow

### Build Fails: "EAS credentials not found"
**Solution:**
- Run `eas login` locally
- Verify `EXPO_TOKEN` is valid
- Check token hasn't expired

### Update Not Showing
**Solution:**
- Check update was published: `eas update:list --channel staging`
- Verify channel name matches
- Clear app cache and restart

### Tests Fail in CI
**Solution:**
- Run tests locally: `npm test`
- Check for environment-specific issues
- Verify all mocks are set up correctly

---

## Best Practices

1. **Always Test Locally First**
   - Run `npm run verify:safe` before pushing
   - Fix issues before CI runs

2. **Small, Frequent Commits**
   - Easier to debug failures
   - Faster CI runs
   - Clearer history

3. **Use Feature Flags**
   - Deploy code without enabling features
   - Enable remotely when ready
   - Quick rollback if issues

4. **Monitor Deployments**
   - Watch GitHub Actions logs
   - Check error tracking after deployment
   - Monitor performance metrics

5. **Document Breaking Changes**
   - Clear commit messages
   - Update changelog
   - Communicate to team

---

## Next Steps

1. ✅ Set up GitHub Secrets
2. ✅ Configure branch protection
3. ✅ Test CI workflow
4. ✅ Test staging deployment
5. ✅ Test production deployment
6. ✅ Document team process

---

**Last Updated:** 2025-01-24

