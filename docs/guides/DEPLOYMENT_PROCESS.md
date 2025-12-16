# Deployment Process Guide

## Overview

This guide documents the deployment process for Finora, including staging and production deployments, rollback procedures, and best practices.

---

## Deployment Environments

### 1. Development
- **Purpose:** Local development and testing
- **Firebase Project:** Development project (or local emulator)
- **Config:** `app.config.development.js`
- **Environment:** `.env` (local)
- **Channel:** N/A (local only)

### 2. Staging
- **Purpose:** Pre-production testing
- **Firebase Project:** Staging project
- **Config:** `app.config.staging.js`
- **Environment:** `.env.staging`
- **Channel:** `staging`
- **Auto-deploy:** On merge to `develop` branch

### 3. Production
- **Purpose:** Live app for users
- **Firebase Project:** Production project
- **Config:** `app.config.production.js`
- **Environment:** `.env.production`
- **Channel:** `production`
- **Auto-deploy:** On merge to `main` branch (with approval)

---

## Deployment Workflow

### Staging Deployment

1. **Create Feature Branch:**
   ```bash
   git checkout -b feature/your-feature
   ```

2. **Develop and Test Locally:**
   ```bash
   npm start
   # Test on device/simulator
   ```

3. **Create Pull Request:**
   - Push to GitHub
   - Create PR to `develop` branch
   - CI runs automatically (tests, lint, type check)

4. **Review and Merge:**
   - Code review
   - All checks pass
   - Merge to `develop`

5. **Automatic Staging Deploy:**
   - GitHub Actions deploys to staging
   - Update published to `staging` channel
   - Test on staging environment

6. **Staging Testing:**
   - Manual testing on staging app
   - Verify all features work
   - Check for regressions

### Production Deployment

1. **Merge to Main:**
   ```bash
   git checkout develop
   git pull
   git checkout main
   git merge develop
   git push origin main
   ```

2. **Production Deployment (Manual):**
   - Go to GitHub Actions
   - Run "Deploy to Production" workflow
   - Requires approval (if configured)

3. **Or Use Commit Message Triggers:**
   ```bash
   git commit -m "Release v1.0.0 [build-ios] [build-android]"
   git push origin main
   ```

4. **Monitor Deployment:**
   - Check GitHub Actions logs
   - Verify build success
   - Monitor error tracking (Sentry)

5. **Post-Deployment:**
   - Smoke test production app
   - Monitor error rates
   - Check performance metrics

---

## Rollback Procedure

### Quick Rollback (Expo Updates)

If an OTA update breaks something:

1. **Revert to Previous Update:**
   ```bash
   # List recent updates
   eas update:list --channel production
   
   # Revert to specific update
   eas update:rollback --channel production --target <update-id>
   ```

2. **Or Publish Previous Code:**
   ```bash
   git checkout <previous-commit>
   eas update --channel production --message "Rollback to stable version"
   ```

### Full Rollback (Native Build)

If a native build breaks something:

1. **Revert Code:**
   ```bash
   git revert <commit-hash>
   git push origin main
   ```

2. **Build New Version:**
   ```bash
   eas build --platform all --profile production
   ```

3. **Submit to App Stores:**
   - iOS: Submit via App Store Connect
   - Android: Submit via Play Console
   - Use expedited review if critical

---

## Feature Flags

Feature flags allow enabling/disabling features remotely without deploying new code.

### Implementation (Future)

```typescript
// src/config/featureFlags.ts
import { getRemoteConfig } from 'firebase/remote-config';

export const featureFlags = {
  async isFeatureEnabled(featureName: string): Promise<boolean> {
    const remoteConfig = getRemoteConfig();
    await remoteConfig.fetchAndActivate();
    return remoteConfig.getBoolean(featureName);
  }
};
```

### Usage

```typescript
if (await featureFlags.isFeatureEnabled('newExpenseFlow')) {
  // Show new UI
} else {
  // Show old UI
}
```

---

## Staged Rollout (Play Store)

For Android, use staged rollout:

1. **Initial Release:** 1% of users
2. **Monitor:** Check crash reports, error rates
3. **Increase:** 5% → 10% → 50% → 100%
4. **Rollback:** If issues found, pause rollout

### Play Console Steps:
1. Go to Play Console
2. Select your app
3. Go to "Release" → "Production"
4. Click on release
5. Click "Manage staged rollout"
6. Adjust percentage

---

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing
- [ ] Code reviewed and approved
- [ ] Type checking passes
- [ ] Linting passes
- [ ] Build verification passes
- [ ] Environment variables configured
- [ ] Firebase project ready
- [ ] Security rules reviewed

### Staging Deployment
- [ ] Merged to `develop` branch
- [ ] CI/CD pipeline passed
- [ ] Staging build successful
- [ ] Update published to staging channel
- [ ] Manual testing completed
- [ ] No critical bugs found
- [ ] Performance acceptable

### Production Deployment
- [ ] Staging testing completed successfully
- [ ] All production checks passed
- [ ] Production build successful
- [ ] Update published to production channel
- [ ] App Store/Play Store submission ready (if native)
- [ ] Rollback plan prepared
- [ ] Team notified

### Post-Deployment
- [ ] Smoke test production app
- [ ] Monitor error tracking (Sentry)
- [ ] Check performance metrics
- [ ] Verify critical user flows
- [ ] Monitor user feedback
- [ ] Document any issues

---

## Emergency Procedures

### Critical Bug Found in Production

1. **Immediate Actions:**
   - Assess severity (data loss? security? crash?)
   - Notify team
   - Check if feature flag can disable feature

2. **Quick Fix Available:**
   - Create hotfix branch
   - Fix and test locally
   - Deploy to staging (fast-track)
   - Deploy to production

3. **No Quick Fix:**
   - Rollback to previous version
   - Disable feature via feature flag (if available)
   - Communicate to users (if needed)

### Data Issue

1. **Assess Impact:**
   - How many users affected?
   - What data is corrupted?
   - Can it be fixed programmatically?

2. **Fix Strategy:**
   - Create data migration script
   - Test on staging
   - Run on production (with backup)
   - Verify fix

---

## Best Practices

1. **Always Test in Staging First**
   - Never deploy directly to production
   - Staging should mirror production

2. **Use Semantic Versioning**
   - `v1.0.0` - Major release
   - `v1.1.0` - Minor release (new features)
   - `v1.1.1` - Patch release (bug fixes)

3. **Keep Deployments Small**
   - Small, frequent deployments > large, infrequent
   - Easier to rollback
   - Easier to debug

4. **Monitor After Deployment**
   - Watch error rates
   - Check performance metrics
   - Monitor user feedback

5. **Document Changes**
   - Clear commit messages
   - Update changelog
   - Communicate breaking changes

6. **Have Rollback Plan**
   - Know how to rollback
   - Test rollback procedure
   - Keep previous version available

---

## Troubleshooting

### Build Fails
- Check EAS credentials
- Verify environment variables
- Check build logs for specific errors
- Ensure dependencies are up to date

### Update Not Showing
- Clear app cache
- Restart app
- Check update channel
- Verify update was published

### Wrong Environment
- Check environment variables
- Verify correct config file
- Clear app data
- Rebuild app

---

**Last Updated:** 2025-01-24

