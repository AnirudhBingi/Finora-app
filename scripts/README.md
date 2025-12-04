---
summary: |
  Utility scripts for development, build, and maintenance tasks.
  Clean, focused scripts that actually perform useful operations.
audience: [Developers]
status: authoritative
last_updated: 2025-10-13
---

# 🛠️ Utility Scripts

**Clean, focused scripts for common development tasks**

---

## 📋 Available Scripts

| Script | Purpose | When to Use |
|--------|---------|-------------|
| **clear-cache.bat** | Clear Metro bundler cache | Metro bundler issues, cached errors |
| **fresh-install.bat** | Complete dependency reinstall | Dependency conflicts, package.json changes |
| **build-functions.bat** | Build Firebase Functions | Before deploying functions |

---

## 🧹 clear-cache.bat

**Purpose:** Clear Metro bundler cache and restart dev server

**When to use:**
- Metro bundler throwing errors
- Changes not reflecting in app
- Cached module issues
- After major code changes

**What it does:**
1. Removes `.expo` folder
2. Starts Metro with `--clear` flag

**Usage:**
```bash
cd /path/to/project
scripts\utilities\clear-cache.bat
```

**Duration:** ~30 seconds

---

## 📦 fresh-install.bat

**Purpose:** Complete fresh dependency install

**When to use:**
- After changing `package.json`
- Dependency conflicts
- node_modules corruption
- "Module not found" errors
- After pulling major changes

**What it does:**
1. Removes `node_modules` folder
2. Removes `package-lock.json`
3. Runs `npm install`
4. Clears Metro cache
5. Starts dev server

**Usage:**
```bash
cd /path/to/project
scripts\utilities\fresh-install.bat
```

**Duration:** 5-10 minutes (depends on internet speed)

**⚠️ Warning:** Requires confirmation before proceeding

---

## 🔥 build-functions.bat

**Purpose:** Build Firebase Functions for deployment

**When to use:**
- Before deploying functions to Firebase
- After changing function code
- TypeScript compilation needed

**What it does:**
1. Navigates to `functions/` directory
2. Runs `npm install` (if needed)
3. Runs `npm run build` (TypeScript compilation)
4. Returns to project root

**Usage:**
```bash
cd /path/to/project
scripts\utilities\build-functions.bat
```

**Duration:** 30-60 seconds

**Next step:** `firebase deploy --only functions`

---

## 🚀 Common Workflows

### Fix Metro Bundler Issues
```bash
scripts\utilities\clear-cache.bat
```

### After Pulling Changes
```bash
npm install
scripts\utilities\clear-cache.bat
```

### Complete Reset
```bash
scripts\utilities\fresh-install.bat
# Wait for completion
npm start
```

### Deploy Functions
```bash
scripts\utilities\build-functions.bat
# If successful:
firebase deploy --only functions
```

---

## 📝 Creating New Scripts

**Guidelines:**
1. Put in `/scripts/utilities/`
2. Add clear comments at top
3. Use echo for progress feedback
4. Add error handling
5. Include pause at end (Windows)
6. Update this README

**Template:**
```batch
@echo off
REM [Script purpose - one line description]
REM Use this when [scenario]

echo.
echo ================================================
echo  [Script Name]
echo ================================================
echo.

echo [1/N] [Step description]...
[commands]
echo      ✓ [Success message]

echo.
echo ✓ Complete!
pause
```

---

## ⚠️ Platform Note

These are **Windows batch files** (.bat).

**For macOS/Linux users:**
- Use equivalent shell scripts (.sh)
- Located in root directory (some exist):
  - `fix-date-fns.sh`
  - `sync-changes.sh`
  - `upgrade-expo-sdk.sh`

---

## 🗑️ What Was Removed

**Deleted:** 17 obsolete fix scripts (October 13, 2025)

**Reason:** 
- Issues already fixed in codebase
- Scripts were just documentation (echo statements)
- Better documentation exists in `/docs/archive/bugs/`
- Replaced with 3 clean, focused utility scripts

**Archived info:** See `/docs/archive/bugs/` for bug fix details

---

**Last Updated:** October 13, 2025  
**Maintainer:** Development Team


