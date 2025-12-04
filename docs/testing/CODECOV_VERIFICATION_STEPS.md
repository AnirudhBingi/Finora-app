# Codecov Verification Steps

## Step 4: Verify Configuration ✅

You've completed:
- ✅ Created Codecov account
- ✅ Added repository to Codecov
- ✅ Added `CODECOV_TOKEN` to GitHub Secrets

## Step 5: Test the Integration

### Option A: Test Locally First (Recommended)

**1. Generate Coverage Report Locally:**
```bash
npm run test:coverage
```

**2. Check Coverage Report:**
- Coverage report should be generated in `coverage/` directory
- Check that `coverage/lcov.info` file exists
- Open `coverage/lcov-report/index.html` in browser to view coverage

**3. Verify Coverage File:**
```bash
# Check if lcov.info exists
ls coverage/lcov.info

# View first few lines (should show coverage data)
head coverage/lcov.info
```

**Expected Result:**
- ✅ Coverage directory created
- ✅ `lcov.info` file exists
- ✅ HTML report generated
- ✅ Coverage percentages shown

---

### Option B: Test via GitHub Actions (Full Integration Test)

**1. Create a Test Branch:**
```bash
git checkout -b test-codecov-integration
```

**2. Make a Small Change:**
- Add a comment to any file, or
- Fix a typo in documentation, or
- Add a simple test

**Example - Add a test:**
```typescript
// In any test file, add:
it('should verify Codecov integration', () => {
  expect(true).toBe(true);
});
```

**3. Commit and Push:**
```bash
git add .
git commit -m "test: verify Codecov integration"
git push origin test-codecov-integration
```

**4. Create a Pull Request:**
- Go to GitHub repository
- Create PR from `test-codecov-integration` to `main` or `develop`
- GitHub Actions will automatically run

**5. Check GitHub Actions:**
- Go to **Actions** tab in GitHub
- Find the workflow run for your PR
- Look for these steps:
  - ✅ "Run tests with coverage" - Should pass
  - ✅ "Upload coverage to Codecov" - Should show "Uploading to Codecov"

**6. Check Codecov:**
- Go to [codecov.io](https://codecov.io)
- Select your repository
- Check if coverage data appears
- Should show coverage percentage

**7. Check PR Comment:**
- Go back to your PR on GitHub
- Codecov should automatically comment with coverage information
- Comment will show coverage diff and file changes

---

## What to Look For

### ✅ Success Indicators:

1. **GitHub Actions:**
   - "Upload coverage to Codecov" step shows: `✓ Uploading to Codecov`
   - No errors in the step

2. **Codecov Dashboard:**
   - Repository shows coverage percentage
   - Recent uploads visible
   - Coverage graph shows data

3. **PR Comment:**
   - Codecov bot comments on PR
   - Shows coverage percentage
   - Shows files changed with coverage

### ❌ Troubleshooting:

**If GitHub Actions Fails:**
- Check "Upload coverage to Codecov" step logs
- Verify `CODECOV_TOKEN` is set correctly in Secrets
- Check if `coverage/lcov.info` was generated

**If No PR Comment:**
- Wait a few minutes (Codecov may take time)
- Check Codecov dashboard directly
- Verify repository is connected in Codecov

**If Coverage Not Showing:**
- Verify tests actually ran
- Check `coverage/lcov.info` exists
- Check Codecov dashboard for errors

---

## Quick Verification Checklist

- [ ] Local coverage generation works (`npm run test:coverage`)
- [ ] `coverage/lcov.info` file exists
- [ ] GitHub Actions runs successfully
- [ ] "Upload coverage to Codecov" step passes
- [ ] Codecov dashboard shows repository
- [ ] Coverage data appears in Codecov
- [ ] PR comment appears (if testing via PR)

---

## Next Steps After Verification

Once Codecov is working:

1. **Monitor Coverage:**
   - Check coverage on each PR
   - Aim to maintain or increase coverage
   - Focus on critical paths (balanceCalculator, choreRotation)

2. **Set Coverage Goals:**
   - Current: 20% global minimum
   - Target: 60%+ on critical paths
   - Long-term: 80%+ on all critical code

3. **Add Coverage Badge (Optional):**
   - Get badge URL from Codecov dashboard
   - Add to README.md
   - Shows coverage status publicly

---

**Last Updated:** 2025-01-24

