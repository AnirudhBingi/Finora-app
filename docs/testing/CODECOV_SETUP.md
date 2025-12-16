# Codecov Setup Guide

## Overview

Codecov provides code coverage reporting and analysis for your repository. It integrates with GitHub to show coverage on PRs and track coverage trends.

## Setup Steps

### 1. Create Codecov Account

1. Go to [codecov.io](https://codecov.io)
2. Sign in with GitHub
3. Authorize Codecov to access your repositories

### 2. Add Repository to Codecov

1. After signing in, click "Add a repository"
2. Select your Finora repository
3. Copy the repository upload token (you'll need this for GitHub Secrets)

### 3. Configure GitHub Secrets

1. Go to your GitHub repository
2. Navigate to **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add the following secret:
   - **Name:** `CODECOV_TOKEN`
   - **Value:** Your Codecov upload token (from step 2)

### 4. Verify Configuration

The following files are already configured:

- ✅ `codecov.yml` - Codecov configuration file
- ✅ `.github/workflows/ci.yml` - Updated to upload coverage
- ✅ `jest.config.js` - Coverage thresholds configured
- ✅ `package.json` - Coverage scripts available

### 5. Test the Integration

1. Make a small code change
2. Push to a branch
3. Create a PR
4. Check the GitHub Actions run:
   - Coverage should be generated
   - Coverage should be uploaded to Codecov
   - PR should show coverage comment

## Configuration Details

### Coverage Thresholds

**Global Threshold:** 20% (minimum)
- Branches: 20%
- Functions: 20%
- Lines: 20%
- Statements: 20%

**Critical Paths (Higher Thresholds):**
- `balanceCalculator.ts`: 80%
- `choreRotation.ts`: 80%
- `billchopService.ts`: 60%

### Coverage Reports

Coverage reports are generated in:
- `coverage/lcov.info` - LCOV format (for Codecov)
- `coverage/lcov-report/` - HTML report (local viewing)

### Viewing Coverage

**Local:**
```bash
npm run test:coverage
# Open coverage/lcov-report/index.html in browser
```

**Online:**
- Go to [codecov.io](https://codecov.io)
- Select your repository
- View coverage reports, trends, and PR comments

## GitHub Actions Integration

The CI workflow automatically:
1. Runs tests with coverage
2. Generates LCOV report
3. Uploads to Codecov
4. Codecov comments on PRs with coverage diff

### Workflow Steps

```yaml
- name: Run tests with coverage
  run: npm run test:coverage:ci

- name: Upload coverage to Codecov
  uses: codecov/codecov-action@v4
  with:
    token: ${{ secrets.CODECOV_TOKEN }}
    files: ./coverage/lcov.info
```

## PR Comments

Codecov automatically comments on PRs with:
- Coverage diff (increase/decrease)
- Files changed with coverage
- Overall coverage percentage
- Flags (unit, integration)

## Troubleshooting

### Coverage Not Uploading

1. **Check GitHub Secrets:**
   - Ensure `CODECOV_TOKEN` is set in repository secrets
   - Token should be from Codecov dashboard

2. **Check Workflow Logs:**
   - Go to Actions tab in GitHub
   - Check the CI workflow run
   - Look for "Upload coverage to Codecov" step

3. **Check Codecov Dashboard:**
   - Go to codecov.io
   - Check if repository is connected
   - Verify uploads are being received

### Coverage Report Not Generating

1. **Check Jest Configuration:**
   ```bash
   npm run test:coverage
   ```
   - Should generate `coverage/` directory
   - Should create `lcov.info` file

2. **Check File Paths:**
   - Ensure `collectCoverageFrom` in `jest.config.js` includes your files
   - Check `ignore` patterns in `codecov.yml`

### Coverage Thresholds Failing

If coverage is below thresholds:
1. **Increase Coverage:**
   - Add more tests
   - Focus on critical paths first

2. **Adjust Thresholds:**
   - Update `jest.config.js` thresholds
   - Or update `codecov.yml` status targets

## Best Practices

1. **Maintain Coverage:**
   - Aim for 60%+ on critical paths
   - Don't let coverage decrease in PRs

2. **Review PR Comments:**
   - Check coverage diff on each PR
   - Ensure new code has tests

3. **Track Trends:**
   - Monitor coverage trends over time
   - Set goals for coverage improvement

4. **Focus on Quality:**
   - Coverage % is a metric, not a goal
   - Focus on testing critical paths
   - Don't write tests just for coverage

## Commands

```bash
# Generate coverage report (local)
npm run test:coverage

# Generate coverage for CI (LCOV format)
npm run test:coverage:ci

# View coverage report
open coverage/lcov-report/index.html  # macOS
start coverage/lcov-report/index.html  # Windows
```

## Resources

- [Codecov Documentation](https://docs.codecov.com/)
- [Codecov GitHub Action](https://github.com/codecov/codecov-action)
- [Jest Coverage](https://jestjs.io/docs/configuration#collectcoveragefrom-array)

---

**Last Updated:** 2025-01-24

