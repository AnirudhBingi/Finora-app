# Integration Tests - Known Limitations

## Dynamic Import Limitation

Several integration tests are **skipped** because they test code paths that use dynamic imports (`await import()`).

### Why This Is a Problem

Jest cannot mock dynamic imports without ESM (ECMAScript Modules) support. When code uses `await import()`, it creates a new module instance that bypasses Jest's module cache where mocks are stored.

### Affected Tests

- **Auth Flow Tests**: `signUp`, `signIn`, `signOut` all use dynamic imports to load `profileService`
- **Chore Flow Tests**: `addChore`, `completeChore` use dynamic imports to load `choresService`

### Solutions

1. **Configure Jest for ESM** (complex, may break other things)
2. **Refactor code** to avoid dynamic imports in test paths (requires code changes)
3. **Accept limitation** and skip these tests (current approach)

### Current Status

These tests are marked with `.skip()` and include comments explaining why. The static import tests (like `expenseFlow.test.ts` for `billchopService`) work correctly.

### Future Work

Consider refactoring `coreAuth.ts` and `chores/operations.ts` to:
- Use static imports in development/test environments
- Only use dynamic imports in production for code splitting
- Or provide a way to inject the service for testing

