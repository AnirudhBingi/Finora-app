# Coverage Reporting Setup

## Overview

This guide explains how to set up and use code coverage reporting for Finora.

**Target Coverage:**
- **Global:** 20% (minimum)
- **Critical Paths:** 60-80% (balanceCalculator, choreRotation, billchopService)

---

## Running Coverage

### Local Development

```bash
# Generate coverage report
npm run test:coverage

# Watch mode with coverage
npm run test:watch
```

### CI/CD

```bash
# Generate coverage for CI (includes lcov format)
npm run test:coverage:ci
```

---

## Coverage Reports

After running coverage, reports are generated in:

- **HTML Report:** `coverage/lcov-report/index.html`
- **LCOV Report:** `coverage/lcov.info` (for Codecov)
- **Text Report:** Console output

### View HTML Report

```bash
# Open in browser
open coverage/lcov-report/index.html  # macOS
start coverage/lcov-report/index.html # Windows
xdg-open coverage/lcov-report/index.html # Linux
```

---

## Coverage Thresholds

### Current Configuration

**Global Thresholds (20%):**
- Branches: 20%
- Functions: 20%
- Lines: 20%
- Statements: 20%

**Critical Path Thresholds (60-80%):**
- `balanceCalculator.ts`: 80%
- `choreRotation.ts`: 80%
- `billchopService.ts`: 60%

### Update Thresholds

Edit `jest.config.js`:

```javascript
coverageThreshold: {
  global: {
    branches: 20,
    functions: 20,
    lines: 20,
    statements: 20
  },
  'src/path/to/critical/file.ts': {
    branches: 80,
    functions: 80,
    lines: 80,
    statements: 80
  }
}
```

---

## Codecov Integration

### Setup Codecov

1. **Sign up at:** https://codecov.io
2. **Add repository** to Codecov
3. **Get upload token** from Codecov dashboard
4. **Add token to GitHub Secrets:** `CODECOV_TOKEN`

### GitHub Actions Integration

Add to `.github/workflows/ci.yml`:

```yaml
- name: Generate coverage
  run: npm run test:coverage:ci

- name: Upload coverage to Codecov
  uses: codecov/codecov-action@v3
  with:
    token: ${{ secrets.CODECOV_TOKEN }}
    files: ./coverage/lcov.info
    flags: unittests
    name: codecov-umbrella
```

### Coverage Badge

Add to README.md:

```markdown
[![codecov](https://codecov.io/gh/your-org/your-repo/branch/main/graph/badge.svg)](https://codecov.io/gh/your-org/your-repo)
```

---

## Coverage Goals

### Phase 0 (Current)
- ✅ Global: 20% minimum
- ✅ Critical paths: 60-80%
- ✅ Balance calculator: 80%
- ✅ Chore rotation: 80%
- ✅ BillChop service: 60%

### Phase 1 (Production Ready)
- ⏭️ Global: 40% minimum
- ⏭️ Critical paths: 80%+
- ⏭️ All services: 60%+

### Phase 2 (Market Leader)
- ⏭️ Global: 60% minimum
- ⏭️ Critical paths: 90%+
- ⏭️ All services: 70%+

---

## Improving Coverage

### 1. Identify Gaps

```bash
# Run coverage and view HTML report
npm run test:coverage
open coverage/lcov-report/index.html
```

### 2. Add Tests for Uncovered Code

Focus on:
- Critical business logic
- Error handling paths
- Edge cases
- Utility functions

### 3. Exclude Non-Critical Code

Add to `jest.config.js`:

```javascript
collectCoverageFrom: [
  'src/**/*.{ts,tsx}',
  '!src/**/*.d.ts',
  '!src/**/*.stories.{ts,tsx}',
  '!src/**/*.test.{ts,tsx}',
  '!src/**/__tests__/**', // Exclude test files
  '!src/types/**', // Exclude type definitions
]
```

---

## Best Practices

1. **Don't Aim for 100% Coverage**
   - Focus on critical paths
   - Test business logic, not implementation details
   - 60-80% is usually sufficient

2. **Coverage is a Tool, Not a Goal**
   - High coverage ≠ good tests
   - Quality > quantity
   - Focus on meaningful tests

3. **Update Thresholds Gradually**
   - Start with low thresholds
   - Increase as coverage improves
   - Don't set unrealistic goals

4. **Review Coverage Reports Regularly**
   - Check before merging PRs
   - Identify untested critical paths
   - Add tests for new features

---

## Troubleshooting

### Coverage Not Generating

**Issue:** No coverage files created

**Solution:**
- Ensure `--coverage` flag is used
- Check `collectCoverageFrom` in jest.config.js
- Verify test files are running

### Coverage Thresholds Failing

**Issue:** Tests fail due to low coverage

**Solution:**
- Add more tests for uncovered code
- Lower thresholds temporarily
- Exclude non-critical files

### Codecov Not Uploading

**Issue:** Coverage not appearing in Codecov

**Solution:**
- Verify `CODECOV_TOKEN` is set in GitHub Secrets
- Check `lcov.info` file exists
- Verify Codecov action is in workflow

---

## Next Steps

1. ✅ Coverage configuration updated
2. ✅ Coverage scripts added
3. ⏭️ Set up Codecov account
4. ⏭️ Add Codecov to CI/CD
5. ⏭️ Add coverage badge to README

---

**Last Updated:** 2025-01-24

