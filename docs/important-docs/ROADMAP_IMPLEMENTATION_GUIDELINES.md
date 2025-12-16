# Roadmap Implementation Guidelines

**Last Updated:** 2025-01-24  
**Purpose:** Ensure we stay focused on the roadmap and don't deviate

---

## 🎯 Core Principle

**The roadmap is the single source of truth.** Only implement what's explicitly listed in the roadmap for the current phase/week.

---

## 📋 Implementation Rules

### **Rule 0: Implementation Approach (CRITICAL)**
**DO NOT CREATE SETUP GUIDES OR DOCUMENTATION WITH INSTRUCTIONS**

**Instead:**
- ✅ **IMPLEMENT DIRECTLY** - Write actual code, configuration files, and setup
- ✅ **STEP-BY-STEP IN CHAT** - Work through implementation step-by-step in conversation
- ❌ **NO GUIDES** - Do not create markdown files with "how-to" instructions
- ✅ **ACTUAL CODE** - Create actual implementation files that work

**What to create:**
- ✅ Actual code files (`.ts`, `.tsx`, `.js`, etc.)
- ✅ Configuration files (`.json`, `.yaml`, etc.)
- ✅ Implementation utilities and services

**What NOT to create:**
- ❌ Setup guides with instructions
- ❌ "How-to" documentation files
- ❌ Markdown files explaining how to do something

### **Rule 1: Check Roadmap First**
Before implementing anything:
1. ✅ Read the roadmap for the current phase/week
2. ✅ Identify what needs to be done
3. ✅ Check if it's already implemented
4. ✅ Only implement what's listed

### **Rule 2: No Deviations**
- ❌ **DO NOT** add features not in the roadmap
- ❌ **DO NOT** implement "nice-to-have" features
- ❌ **DO NOT** skip ahead to future phases
- ✅ **DO** stick to the roadmap tasks

### **Rule 3: Update Roadmap First**
If you discover something important that's missing from the roadmap:

1. **STOP** - Do not implement it yet
2. **ASSESS** - Is it critical for the current phase?
3. **UPDATE** - Add it to the roadmap in the appropriate phase/week
4. **THEN IMPLEMENT** - Only after roadmap is updated

**Example:**
```
❌ WRONG: "I'll add feature X because it's important"
✅ CORRECT: "Feature X is important but not in roadmap. Let me add it to Week 2, then implement it."
```

### **Rule 4: Dependencies Are Allowed**
If a roadmap task requires a dependency that's missing:
1. ✅ Update roadmap to include the dependency
2. ✅ Implement the dependency first
3. ✅ Then implement the main task

**Example:**
```
Roadmap says: "Offline support: Queue writes when offline"
Requires: Network detection (not explicitly mentioned)
Action: Add "Network detection" to roadmap, then implement both
```

### **Rule 5: Review Existing Code First**
Before implementing any roadmap task:
1. ✅ Search the codebase for existing implementations
2. ✅ Check if it already exists (even if partial)
3. ✅ Document what exists vs what's missing
4. ✅ Only implement what's missing

**Example:**
```
Roadmap says: "Implement cache-first strategy"
Action: Search codebase → Found `localCache.ts` → Document it exists → Mark as complete
```

---

## ✅ What We've Implemented (Phase 0, Week 1)

### **Authentication Hardening:**
- ✅ Session management (`src/utils/sessionManager.ts`)
- ✅ Rate limiting (`src/utils/rateLimiter.ts`, integrated into auth flows)

### **Data Sync Foundation:**
- ✅ Cache-first strategy (EXISTS: `src/utils/localCache.ts`)
- ✅ Offline support (IMPLEMENTED: `src/utils/offlineQueue.ts`, `src/utils/networkStatus.ts`)
- ✅ Offline indicator (`src/components/OfflineIndicator.tsx`)

### **Error Handling:**
- ✅ Global error boundary (EXISTS: `src/components/ErrorBoundary.tsx`)
- ✅ Network error handling (IMPLEMENTED: `src/utils/networkStatus.ts`)

---

## ⚠️ What's Still Needed (Phase 0, Week 1)

### **Authentication Hardening:**
- [ ] Test all auth flows
- [ ] Implement biometric authentication
- [ ] Account recovery flow
- [ ] Test edge cases

### **Data Sync Foundation:**
- [ ] Conflict resolution (version tracking)
- [ ] Data integrity checks
- [ ] Real-time listener reconnection testing
- [ ] Pagination for all lists

### **Error Handling:**
- [ ] Firebase error handling
- [ ] User-friendly error messages
- [ ] Error logging (Sentry prep)

---

## 📝 Roadmap Update Process

When updating the roadmap:

1. **Identify the phase/week** where the task belongs
2. **Add the task** with clear description
3. **Mark dependencies** if any
4. **Update status** if already implemented
5. **Document the change** in this file

**Format:**
```markdown
- [ ] **New Task Name**
  - [ ] Subtask 1
  - [ ] Subtask 2
  - **Note:** Added on [date] because [reason]
```

---

## 🎯 Current Focus

**Phase 0, Week 1: Authentication & Data Sync**

**Status:** In Progress  
**Completed:** Session management, rate limiting, offline support infrastructure  
**Next:** Testing, conflict resolution, pagination

---

## 📚 Related Documents

- `docs/PRODUCTION_ROADMAP.md` - Main roadmap
- `docs/PHASE0_WEEK1_IMPLEMENTATION.md` - Week 1 implementation details
- `docs/PHASE0_WEEK1_PROGRESS.md` - Week 1 progress tracking

---

**Remember:** The roadmap is our guide. Follow it, update it when needed, but don't deviate from it.

