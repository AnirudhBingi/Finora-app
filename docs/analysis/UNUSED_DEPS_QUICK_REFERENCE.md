# Unused Dependencies - Quick Reference

## ✅ Safe to Remove Immediately

```bash
npm uninstall install to react-dom
```

**Packages:**
- `install` - Unknown package, accidental addition
- `to` - Unknown package, accidental addition  
- `react-dom` - Not used in React Native (web only)

---

## ✅ Move to Dev Dependencies

```bash
npm uninstall metro metro-cache metro-resolver metro-source-map metro-transform-worker
npm install --save-dev metro metro-cache metro-resolver metro-source-map metro-transform-worker
```

**Reason:** Metro is a build tool, not needed at runtime

---

## ✅ Keep - Verified in Use

- `expo-mail-composer` - Used in `src/utils/invite.ts`
- `expo-sms` - Used in `src/utils/invite.ts`
- `expo-constants` - Likely required by Expo SDK (keep)

## ⚠️ Verify Before Removing

- `expo-device` - Verify usage
- `@react-native-community/slider` - Custom implementation found, verify if package is imported

---

## ⚠️ Verify Before Removing

### High Priority (Likely Unused)
```bash
# Check usage, then remove if not found
npm uninstall @babel/traverse @react-native-community/cli-server-api firebase-functions
```

### Medium Priority (Verify Each)
```bash
# Check each one individually
grep -r "expo-asset" src/
grep -r "expo-background-fetch" src/
grep -r "expo-speech" src/
grep -r "expo-task-manager" src/
# Remove if not found
```

---

## 📋 Removal Checklist

- [ ] Remove `install`, `to`, `react-dom`
- [ ] Move Metro packages to devDependencies
- [ ] Verify `@react-native-community/slider` usage
- [ ] Remove `@babel/traverse` (or move to dev)
- [ ] Remove `@react-native-community/cli-server-api`
- [ ] Remove `firebase-functions` (verify first)
- [ ] Verify and remove unused Expo modules
- [ ] Test app after each removal
- [ ] Re-run `npm run check:bundle`

---

## 🎯 Expected Results

After cleanup:
- **Removed:** 3-5 packages (install, to, react-dom, etc.)
- **Moved to dev:** 5 Metro packages
- **Bundle size reduction:** ~1-2 MB
- **Cleaner dependencies:** Easier maintenance

---

See `docs/UNUSED_DEPENDENCIES_ANALYSIS.md` for detailed analysis.

