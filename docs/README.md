---
summary: |
  Main documentation index for VibeCode Expense Tracker (Finora).
  Navigate to architecture, guides, patterns, and reference docs.
audience: [All]
status: authoritative
last_updated: 2025-10-15
---

# 📚 VibeCode Expense Tracker - Documentation

**Welcome to the Finora documentation!** This is your single source of truth for understanding, building, and maintaining the application.

---

## ⚡ Latest Updates (October 15, 2025)

**🆕 New implementations and documentation:**
- ⭐ [START_HERE.md](../START_HERE.md) - **Your entry point** for latest work
- ⭐ [Deep Dive Development Areas](architecture/DEEP_DIVE_DEVELOPMENT_AREAS.md) - Technical analysis (33k chars)
- ⭐ [Implementation Action Plan](planning/IMPLEMENTATION_ACTION_PLAN.md) - Complete P0/P1/P2 roadmap
- ⭐ [Integration Guide](guides/INTEGRATION_GUIDE_P0_FIXES.md) - How to integrate new fixes

**✅ Completed:** 6 new services, 90+ tests, performance improvements, conflict resolution

---

## 🚀 Quick Start

**New to the project?** Start here:
1. 📖 Read [START_HERE.md](../START_HERE.md) in root for latest overview ⭐ **NEW**
2. 📖 Read [README.md](../README.md) in root for project overview
3. 🏗️ Review [Deep Dive Summary](architecture/DEEP_DIVE_COMPLETE_SUMMARY.md) for comprehensive analysis ⭐ **NEW**
4. ⚙️ Follow [Setup Guide](guides/setup.md) for environment configuration
5. 🎯 Check [Common Patterns](patterns/COMMON_PATTERNS.md) for code recipes

**Building a feature?** Reference:
- 📚 [Service Usage Guide](reference/SERVICE_USAGE.md)
- 🔄 [State Management Patterns](patterns/STATE_MANAGEMENT.md)
- 🎨 [Design System](architecture/DESIGN_SYSTEM_GUIDE.md)

---

## 📁 Documentation Structure

```
/docs
├── 📖 README.md                    # ← You are here
├── /architecture                   # System design & architecture
├── /guides                         # How-to guides and tutorials
├── /reference                      # API docs and service usage
├── /patterns                       # Code patterns and recipes
├── /planning                       # Roadmaps and future work
├── /processes                      # Development processes
├── /changelog                      # Change history
└── /archive                        # Historical documentation
```

---

## 🏗️ Architecture

**Understand the system:**

| Document | Purpose | Audience |
|----------|---------|----------|
| [Complete Codebase Analysis](architecture/COMPLETE_CODEBASE_ANALYSIS.md) | Comprehensive system overview (1800 lines!) | Devs, AI |
| [Deep Dive Development Areas](architecture/DEEP_DIVE_DEVELOPMENT_AREAS.md) | **NEW** Technical deep dive of 5 focus areas (33k chars) | Devs, AI |
| [Deep Dive Summary](architecture/DEEP_DIVE_COMPLETE_SUMMARY.md) | **NEW** Executive summary of analysis + implementations | All |
| [Architecture Quick Reference](architecture/ARCHITECTURE_QUICK_REFERENCE.md) | High-level architecture patterns | Devs |
| [Data Flow Diagram](architecture/DATA_FLOW_DIAGRAM.md) | How data flows through the system | Devs, Ops |
| [Feature Architecture](architecture/COMPREHENSIVE_FEATURE_ARCHITECTURE.md) | Feature-by-feature breakdown | Devs, PM |
| [Design System Guide](architecture/DESIGN_SYSTEM_GUIDE.md) | UI/UX design system | Devs, Design |

---

## 📘 Guides

**Step-by-step tutorials:**

| Guide | Purpose | Time |
|-------|---------|------|
| [Quick Start](guides/QUICK_START_GUIDE.md) | Get up and running | 15 min |
| [Setup Guide](guides/setup.md) | Environment & Firebase setup | 30 min |
| [Integration Guide - P0 Fixes](guides/INTEGRATION_GUIDE_P0_FIXES.md) | **NEW** Integrate performance & reliability fixes | 30 min |
| [Store Refactoring Guide](guides/STORE_REFACTORING_GUIDE.md) | **NEW** Split large store files | 20 min |
| [Error Tracking Setup](guides/ERROR_TRACKING_SETUP_GUIDE.md) | **NEW** Add Sentry monitoring | 30 min |
| [Firebase Config Quickstart](guides/FIREBASE_CONFIG_QUICKSTART.md) | Quick Firebase setup | 15 min |
| [Testing Guide](guides/TESTING.md) | How to write and run tests | 20 min |
| [Deployment Guide](guides/DEPLOYMENT.md) | Production deployment | 45 min |
| [Troubleshooting](guides/TROUBLESHOOTING.md) | Common issues & solutions | As needed |

---

## 📖 Reference

**API documentation and usage:**

| Document | Purpose |
|----------|---------|
| [Service Usage Guide](reference/SERVICE_USAGE.md) | Comprehensive guide for 80+ services |
| [API Contracts](reference/API_CONTRACTS.md) | Data shapes and interfaces |
| [Utils Reference](reference/UTILS_REFERENCE.md) | Utility functions guide |
| [Firestore Indexes](reference/INDEX_CREATION_GUIDE.md) | Database index guide |
| [Button Sizing](reference/BUTTON_SIZING_STANDARDS.md) | UI measurement standards |
| [Visual Placement](reference/VISUAL_BUTTON_PLACEMENT_GUIDE.md) | Layout guidelines |
| [SettleUp Measurements](reference/SETTLEUP_MEASUREMENTS_REFERENCE.md) | Component measurements |

---

## 🔄 Patterns

**Copy-paste ready code recipes:**

| Pattern | Use Case |
|---------|----------|
| [Common Patterns](patterns/COMMON_PATTERNS.md) | Initialization, data fetching, mutations |
| [State Management](patterns/STATE_MANAGEMENT.md) | Zustand patterns and best practices |
| [Sync Patterns](patterns/SYNC_PATTERNS.md) | Real-time sync, optimistic updates |

---

## 🗺️ Planning

**Roadmaps and future work:**

| Document | Status |
|----------|--------|
| [Implementation Action Plan](planning/IMPLEMENTATION_ACTION_PLAN.md) | **NEW** P0, P1, P2 roadmap with timeline | ⭐ Active |
| [Feature Roadmap](planning/COMPREHENSIVE_FEATURE_ROADMAP.md) | Active roadmap |
| [Advanced Features](planning/ADVANCED_FEATURES_IMPLEMENTATION_PLAN.md) | Advanced feature plans |
| [BOLD Migration](planning/BOLD_SYSTEM_MIGRATION_ROADMAP.md) | Migration roadmap |
| [Onboarding Phase 3](planning/onboarding-phase-3-roadmap.md) | Future onboarding enhancements |
| [Remaining Gaps](planning/remaining-feature-gaps.md) | Known issues to address |
| [Pending Config Changes](planning/pending-config-changes.md) | Config/dependency changes |
| [Competitive Analysis](planning/COMPETITIVE_ANALYSIS_AND_ACTION_PLAN.md) | Market analysis |

---

## ⚙️ Processes

**How we work:**

| Document | Purpose |
|----------|---------|
| [Contributing Guide](../CONTRIBUTING.md) | How to contribute (also in root) |
| [Quality Assurance Report](processes/QUALITY_ASSURANCE_REPORT.md) | **NEW** ✅ QA verification (Oct 15) |
| [Import/Export Verification](processes/IMPORT_EXPORT_VERIFICATION.md) | **NEW** Import/export validation (Oct 15) |
| [Documentation Standards](processes/DOCUMENTATION.md) | How to write docs |
| [Code Review](processes/CODE_REVIEW.md) | Review process |
| [Cleanup Plan](processes/DOCUMENTATION_CLEANUP_PLAN.md) | Documentation cleanup process |
| [Inventory](processes/DOCUMENTATION_INVENTORY.md) | Original inventory |
| [Technical Issues Analysis](processes/TECHNICAL_ISSUES_ANALYSIS.md) | Known technical issues |
| [Performance & State Audit](processes/PERFORMANCE_AND_STATE_AUDIT.md) | Performance analysis |

---

## 📝 Changelog

**Recent changes:**

| Document | Purpose |
|----------|---------|
| [P0 Implementation Complete](changelog/P0_IMPLEMENTATION_COMPLETE.md) | **NEW** ✅ P0 critical fixes summary (Oct 15) |
| [Implementation Summary](changelog/IMPLEMENTATION_SUMMARY_REPORT.md) | **NEW** ✅ Complete implementation report (Oct 15) |
| [Documentation Changelog](changelog/DOCUMENTATION_CHANGELOG.md) | Documentation cleanup summary (Oct 13) |
| [Code Improvements Log](changelog/CODE_IMPROVEMENTS_IMPLEMENTATION_REPORT.md) | Code improvements (Oct 13) |
| [Performance Optimizations](changelog/PERFORMANCE_OPTIMIZATIONS_COMPLETE.md) | Performance fixes (Historical) |
| [Firebase Import Fix](changelog/FIREBASE_IMPORT_FIX_COMPLETE.md) | Firebase import resolution (Historical) |

---

## 📦 Archive

**Historical documentation:**

See [Archive README](archive/README.md) for index of 107 historical documents.

**Categories:**
- 🐛 Bugs (16 files) - Bug fix reports
- ✨ Features (30 files) - Implementation reports
- 📊 Status (15 files) - Progress reports
- 🔄 Evolution (20 files) - Component iterations
- 🎨 Design (11 files) - Design decisions
- 📁 Misc (15 files) - Various

---

## 🎯 Documentation by Role

### For Developers

**First Day:**
1. [Complete Codebase Analysis](architecture/COMPLETE_CODEBASE_ANALYSIS.md)
2. [Setup Guide](guides/setup.md)
3. [Common Patterns](patterns/COMMON_PATTERNS.md)

**Daily Work:**
- [Service Usage](reference/SERVICE_USAGE.md)
- [State Management](patterns/STATE_MANAGEMENT.md)
- [Design System](architecture/DESIGN_SYSTEM_GUIDE.md)

**When Stuck:**
- [Troubleshooting](guides/TROUBLESHOOTING.md)
- [Archive](archive/) - Check similar past issues

### For Product/PM

**Strategic:**
- [Feature Roadmap](planning/COMPREHENSIVE_FEATURE_ROADMAP.md)
- [Competitive Analysis](planning/COMPETITIVE_ANALYSIS_AND_ACTION_PLAN.md)
- [Advanced Features](planning/ADVANCED_FEATURES_IMPLEMENTATION_PLAN.md)

**Tactical:**
- [Remaining Gaps](planning/remaining-feature-gaps.md)
- [Pending Changes](planning/pending-config-changes.md)

### For QA/Testing

**Testing:**
- [Testing Guide](guides/TESTING.md)
- [Troubleshooting](guides/TROUBLESHOOTING.md)

**Reference:**
- [Feature Architecture](architecture/COMPREHENSIVE_FEATURE_ARCHITECTURE.md)
- [Service Usage](reference/SERVICE_USAGE.md)

### For Designers

**Design System:**
- [Design System Guide](architecture/DESIGN_SYSTEM_GUIDE.md)
- [Button Sizing](reference/BUTTON_SIZING_STANDARDS.md)
- [Visual Placement](reference/VISUAL_BUTTON_PLACEMENT_GUIDE.md)

**Reference:**
- Design archive for evolution history

---

## 📐 Documentation Standards

All documentation follows these conventions:

### Front-Matter
```markdown
---
summary: Brief 2-3 line summary
audience: [Developers, QA, etc.]
status: authoritative | draft | archived
last_updated: YYYY-MM-DD
related_docs:
  - /docs/path/to/related.md
---
```

### Structure
1. **Purpose** - What this covers
2. **When to Use** - When to reference
3. **How It Works** - Explanation
4. **How to Use** - Step-by-step
5. **Examples** - Copy-paste ready code
6. **Pitfalls** - Common issues
7. **Related Docs** - Cross-references

### Code Snippets
- Runnable in isolation
- Include imports
- Add comments
- Show expected output

**See:** [Documentation Standards](processes/DOCUMENTATION.md) for full details

---

## 🔍 Search Tips

### By Topic
- **Authentication:** Search "auth" in /reference/SERVICE_USAGE.md
- **Balance Calculations:** See /architecture/COMPLETE_CODEBASE_ANALYSIS.md section on balances
- **Real-time Sync:** See /patterns/SYNC_PATTERNS.md
- **UI Components:** See /architecture/DESIGN_SYSTEM_GUIDE.md

### By File Type
- **Guides:** Step-by-step tutorials → /guides
- **Reference:** API docs → /reference
- **Patterns:** Code recipes → /patterns
- **Planning:** Future work → /planning

### By Status
- **Authoritative:** Current, maintained docs
- **Draft:** Work in progress
- **Archived:** Historical reference only

---

## 🆘 Help

### Can't Find Something?

1. **Check this index** - Navigate to appropriate folder
2. **Search in folder** - Use your IDE search
3. **Check archive** - May be historical
4. **Ask the team** - Create a GitHub issue

### Doc Issues?

Found an error, outdated info, or missing content?
1. Open a GitHub issue with "Documentation:" prefix
2. Or submit a PR with the fix
3. Follow [Contributing Guide](../CONTRIBUTING.md)

---

## 📊 Documentation Health

**Last Cleanup:** October 13, 2025  
**Total Documents:** ~45 active + 107 archived  
**Coverage:** Comprehensive  
**Status:** ✅ Healthy

**Metrics:**
- Root directory: 2 files (down from 130!)
- Organized docs: 45 files
- Archived docs: 107 files
- Documentation debt: Low

---

## 🎯 Maintenance

### Weekly
- [ ] Review new code for docs needed
- [ ] Update changelog with significant changes
- [ ] Check for outdated information

### Monthly
- [ ] Review and update guides
- [ ] Verify all links work
- [ ] Archive completed work

### Quarterly
- [ ] Full documentation audit
- [ ] Update architecture diagrams
- [ ] Refresh examples and code snippets
- [ ] Clean up archive

---

**Documentation Maintained By:** Development Team  
**Last Major Cleanup:** October 13, 2025  
**Next Review:** January 2026

**Questions?** See [Contributing Guide](../CONTRIBUTING.md) or ask the team!


