# Git Commit and Push Guide

## Overview

This guide helps you commit and push all changes to GitHub after 5 months of development.

---

## Step 1: Verify Git is Initialized

**Check if this is a git repository:**
```bash
git status
```

**If you see "not a git repository":**
```bash
git init
```

**If you see file changes, you're good to go!**

---

## Step 2: Check GitHub Connection

### A. Check Remote Repository

**Check if GitHub remote is configured:**
```bash
git remote -v
```

**Expected output:**
```
origin  https://github.com/yourusername/your-repo.git (fetch)
origin  https://github.com/yourusername/your-repo.git (push)
```

**If no remote exists, add one:**
```bash
git remote add origin https://github.com/yourusername/your-repo.git
```

### B. Verify GitHub Authentication

**Test GitHub connection:**
```bash
git ls-remote origin
```

**If you see errors, you need to authenticate:**

#### Option 1: Personal Access Token (Recommended)

1. **Create Personal Access Token:**
   - Go to GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Click "Generate new token (classic)"
   - Name: "Finora Development"
   - Select scopes: `repo` (full control of private repositories)
   - Click "Generate token"
   - **Copy the token** (you won't see it again!)

2. **Use token for authentication:**
   ```bash
   git remote set-url origin https://YOUR_TOKEN@github.com/yourusername/your-repo.git
   ```

#### Option 2: SSH Key (Alternative)

1. **Check if SSH key exists:**
   ```bash
   ls ~/.ssh/id_rsa.pub
   ```

2. **If no SSH key, generate one:**
   ```bash
   ssh-keygen -t ed25519 -C "your_email@example.com"
   ```

3. **Add SSH key to GitHub:**
   - Copy public key: `cat ~/.ssh/id_rsa.pub`
   - Go to GitHub → Settings → SSH and GPG keys → New SSH key
   - Paste key and save

4. **Update remote to use SSH:**
   ```bash
   git remote set-url origin git@github.com:yourusername/your-repo.git
   ```

#### Option 3: GitHub CLI (Easiest)

1. **Install GitHub CLI:**
   - Download from: https://cli.github.com/
   - Or: `winget install GitHub.cli` (Windows)

2. **Login:**
   ```bash
   gh auth login
   ```
   - Follow prompts to authenticate

---

## Step 3: Check Current Status

**See what files have changed:**
```bash
git status
```

**This will show:**
- Modified files
- New files (untracked)
- Deleted files

---

## Step 4: Review Changes (Optional but Recommended)

**See what changed in specific files:**
```bash
git diff
```

**See summary of changes:**
```bash
git diff --stat
```

---

## Step 5: Stage Changes

### Option A: Stage All Changes (Recommended for first commit)

**Stage everything:**
```bash
git add .
```

**Or stage specific files:**
```bash
git add src/
git add docs/
git add package.json
```

### Option B: Review and Stage Selectively

**See what will be added:**
```bash
git add -n .
```

**Then stage:**
```bash
git add .
```

---

## Step 6: Create .gitignore (If Not Exists)

**Check if .gitignore exists:**
```bash
cat .gitignore
```

**If it doesn't exist or is incomplete, create one:**

```gitignore
# Dependencies
node_modules/
package-lock.json

# Build outputs
dist/
build/
.expo/

# Environment variables
.env
.env.local
.env.*.local

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Testing
coverage/
.nyc_output/

# Logs
logs/
*.log
npm-debug.log*

# Firebase
.firebase/
firebase-debug.log

# EAS
.eas/

# Temporary files
*.tmp
*.temp
```

**Then stage it:**
```bash
git add .gitignore
```

---

## Step 7: Commit Changes

**Create a meaningful commit message:**

### For Major Update (5 months of changes):
```bash
git commit -m "feat: Major update - Phase 0 implementation

- Week 1: Authentication hardening, data sync foundation
- Week 2: Core features testing (BillChop, Chores)
- Week 3: Performance optimization (lazy loading, bundle size)
- Week 4: Testing infrastructure (E2E, manual checklist, Codecov)
- Week 5: Staging environment & CI/CD setup
- Added comprehensive test suites
- Implemented offline support
- Added Codecov integration
- Created deployment workflows
- Updated documentation"
```

### Or Simpler:
```bash
git commit -m "feat: Phase 0 implementation - Authentication, testing, and CI/CD setup"
```

### Or Multiple Commits (Better Practice):

**1. Core features:**
```bash
git add src/ package.json
git commit -m "feat: Core features implementation - BillChop, Chores, Personal Finance"
```

**2. Testing:**
```bash
git add src/__tests__/ .maestro/
git commit -m "test: Add comprehensive test suites and E2E testing"
```

**3. CI/CD:**
```bash
git add .github/ codecov.yml
git commit -m "ci: Add GitHub Actions workflows and Codecov integration"
```

**4. Documentation:**
```bash
git add docs/
git commit -m "docs: Add comprehensive documentation and guides"
```

---

## Step 8: Check Current Branch

**See what branch you're on:**
```bash
git branch
```

**If you need to create/switch branch:**
```bash
# Create and switch to new branch
git checkout -b develop

# Or switch to existing branch
git checkout main
```

---

## Step 9: Push to GitHub

### First Time Push (If Remote is Empty):

**Push to main branch:**
```bash
git push -u origin main
```

**Or push to develop:**
```bash
git push -u origin develop
```

### Subsequent Pushes:

**Push current branch:**
```bash
git push
```

**Push specific branch:**
```bash
git push origin main
```

### If You Get "Updates Were Rejected":

**This means remote has changes you don't have. Options:**

**Option 1: Pull first (Recommended):**
```bash
git pull origin main --rebase
git push
```

**Option 2: Force push (⚠️ Use with caution):**
```bash
git push --force
```
**Only use if you're sure you want to overwrite remote!**

---

## Step 10: Verify Push

**Check remote status:**
```bash
git status
```

**Should show:**
```
Your branch is up to date with 'origin/main'.
```

**Or check on GitHub:**
- Go to your repository on GitHub
- Check if files are there
- Check commit history

---

## Quick Command Summary

```bash
# 1. Check status
git status

# 2. Check remote
git remote -v

# 3. Stage all changes
git add .

# 4. Commit
git commit -m "feat: Phase 0 implementation"

# 5. Push
git push origin main
```

---

## Troubleshooting

### "Authentication Failed"

**Solution:**
- Use Personal Access Token (see Step 2B)
- Or use GitHub CLI: `gh auth login`

### "Remote Repository Not Found"

**Solution:**
- Create repository on GitHub first
- Then add remote: `git remote add origin https://github.com/username/repo.git`

### "Large File" Error

**Solution:**
- Remove large files from commit
- Add to .gitignore
- Use Git LFS for large files if needed

### "Merge Conflicts"

**Solution:**
```bash
# Pull with rebase
git pull origin main --rebase

# Resolve conflicts
# Then:
git add .
git rebase --continue
git push
```

---

## Best Practices

1. **Commit Often:** Don't wait 5 months! Commit daily or weekly
2. **Meaningful Messages:** Write clear commit messages
3. **Review Changes:** Use `git diff` before committing
4. **Use Branches:** Work on feature branches, merge to main
5. **Pull Before Push:** Always pull latest changes first

---

## Next Steps After Push

1. **Verify on GitHub:**
   - Check repository
   - Check Actions tab (CI should run)
   - Check if Codecov works

2. **Set Up Branch Protection:**
   - Settings → Branches
   - Protect main branch
   - Require PR reviews

3. **Test CI/CD:**
   - Create a test PR
   - Verify workflows run
   - Check Codecov uploads

---

**Last Updated:** 2025-01-24

