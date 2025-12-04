# 🚀 START HERE - Finora (VibeCode Expense Tracker)

**Welcome to Finora!** This is your entry point to understanding and working with the codebase.

---

## 📖 Quick Navigation

### 🆕 New to the Project?
1. Read **[README.md](README.md)** - Project overview and setup
2. Review **[docs/README.md](docs/README.md)** - Master documentation index
3. Check **[Architecture Overview](docs/architecture/COMPLETE_CODEBASE_ANALYSIS.md)** - System design

### 🛠️ Building Features?
- **[Features Documentation](docs/features/)** - Feature-specific guides
  - [Billchop (Split Expenses)](docs/features/billchop/) - Shared expense management
  - [Receipt Scanner](docs/features/receipt-scanner/) - AI-powered OCR
  - [Personal Finance](docs/features/personal-finance/) - Budget & goals
  - [Wizards](docs/features/wizards/) - Multi-step UI flows
  - [AI Assistant](docs/features/ai-assistant/) - AI features

### 📚 Need Technical Docs?
- **[Guides](docs/guides/)** - Setup, deployment, testing
- **[Reference](docs/reference/)** - API docs and service usage
- **[Patterns](docs/patterns/)** - Code recipes and best practices

---

## 🎯 What is Finora?

**Finora** is a comprehensive expense tracking and financial management app with:

### Core Features
- 💰 **Billchop** - Split bills with friends (equal, %, custom, item-based)
- 📸 **Receipt Scanner** - AI-powered OCR with Google Vision + OpenAI
- 💵 **Personal Finance** - Track income, expenses, budgets, and goals
- 🎯 **Smart Budgets** - Category-based budgets with alerts
- 🏆 **Financial Goals** - Savings goals with auto-allocation
- 📊 **Analytics** - Spending insights and trends
- 🤖 **AI Coach** - Financial advice and recommendations
- 👥 **Groups** - Manage shared expenses with roommates/friends
- 🌍 **Multi-Currency** - Home country + local currency support
- 🎨 **Wizards** - Guided flows for complex tasks

### Technical Highlights
- **React Native** + **Expo** (~54.0)
- **Firebase** (Firestore, Auth, Storage, Functions)
- **TypeScript** (strict mode)
- **Zustand** (state management)
- **Real-time sync** with offline support
- **120+ services** for comprehensive functionality
- **68 screens** covering all features
- **Production-ready** security rules

---

## 🏗️ Architecture Quick Facts

### Project Size
- **~50,000 lines** of TypeScript code
- **121 services** (organized in folders)
- **120+ components** (reusable UI)
- **68 screens** (complete app flow)
- **8 Zustand stores** (state management)
- **90+ tests** (unit tests)

### Key Technologies
```typescript
// Frontend
React Native 0.81.4
Expo ~54.0
TypeScript 5.9.2
Zustand 5.0.8

// Backend
Firebase 12.2.1
Firestore (NoSQL)
Firebase Auth
Firebase Storage
Firebase Functions

// Features
Google Vision API (OCR)
OpenAI API (AI parsing)
date-fns 3.6.0
```

---

## 🚀 Quick Start

### 1. Setup Environment
```bash
# Clone and install
git clone <repo-url>
cd finora
npm install

# Configure environment
cp env.example .env
# Add your Firebase credentials
```

### 2. Start Development
```bash
npm start           # Start Expo dev server
npm run ios         # Run on iOS
npm run android     # Run on Android
```

### 3. Read Documentation
```bash
# Essential reading
docs/README.md                          # Master index
docs/guides/setup.md                    # Setup guide
docs/architecture/COMPLETE_CODEBASE_ANALYSIS.md  # Deep dive
```

---

## 📂 Repository Structure

```
/
├── src/
│   ├── components/      # 120+ UI components
│   ├── screens/         # 68 screen components
│   ├── services/        # 121 services (organized)
│   ├── state/           # 8 Zustand stores
│   ├── utils/           # 33 utility modules
│   ├── types/           # TypeScript definitions
│   ├── navigation/      # React Navigation setup
│   └── context/         # React Context (theme)
│
├── docs/
│   ├── features/        # Feature-specific docs
│   ├── architecture/    # System design
│   ├── guides/          # How-to guides
│   ├── reference/       # API reference
│   ├── patterns/        # Code patterns
│   ├── planning/        # Roadmaps
│   └── archive/         # Historical docs
│
├── functions/           # Firebase Cloud Functions
├── assets/              # Images, fonts, icons
├── App.tsx              # Root component
├── README.md            # Project overview
└── package.json         # Dependencies

```

---

## 🎯 Common Tasks

### Adding a New Feature
1. Read [Common Patterns](docs/patterns/COMMON_PATTERNS.md)
2. Check [Architecture Guide](docs/architecture/)
3. Review similar existing features
4. Follow [Design System](docs/architecture/DESIGN_SYSTEM_GUIDE.md)

### Fixing a Bug
1. Check [Troubleshooting Guide](docs/guides/TROUBLESHOOTING.md)
2. Search [Archive](docs/archive/) for similar issues
3. Review service documentation
4. Test with [Testing Guide](docs/guides/TESTING.md)

### Understanding a Feature
- **Billchop**: [docs/features/billchop/](docs/features/billchop/)
- **Receipt Scanner**: [docs/features/receipt-scanner/](docs/features/receipt-scanner/)
- **Personal Finance**: [docs/features/personal-finance/](docs/features/personal-finance/)

---

## 📊 Project Status

### ✅ Production Ready
- Core expense management
- Real-time synchronization
- Firebase security rules
- Authentication & authorization
- Offline support
- Multi-currency support

### 🚧 Active Development
- Receipt scanner (85% complete)
- AI features enhancement
- Advanced analytics
- Performance optimizations

### 📋 Planned
- Web version
- Advanced reporting
- Export functionality
- Third-party integrations

---

## 🆘 Need Help?

### Documentation
- **General**: [docs/README.md](docs/README.md)
- **Setup**: [docs/guides/setup.md](docs/guides/setup.md)
- **Troubleshooting**: [docs/guides/TROUBLESHOOTING.md](docs/guides/TROUBLESHOOTING.md)
- **API Reference**: [docs/reference/](docs/reference/)

### Common Questions
**Q: Where do I start?**  
A: Read README.md, then docs/guides/setup.md

**Q: How do I add a feature?**  
A: Check docs/patterns/COMMON_PATTERNS.md

**Q: Where's the documentation for X?**  
A: Check docs/features/ or docs/README.md

**Q: Something's broken, what do I do?**  
A: Check docs/guides/TROUBLESHOOTING.md

---

## 🎯 Next Steps

### For New Developers
1. ✅ Read this file
2. ✅ Setup environment ([docs/guides/setup.md](docs/guides/setup.md))
3. ✅ Read [Complete Codebase Analysis](docs/architecture/COMPLETE_CODEBASE_ANALYSIS.md)
4. ✅ Review [Common Patterns](docs/patterns/COMMON_PATTERNS.md)
5. ✅ Explore feature documentation

### For Existing Developers
- Check [docs/planning/](docs/planning/) for roadmap
- Review [docs/changelog/](docs/changelog/) for recent changes
- See [docs/features/](docs/features/) for feature updates

---

## 📞 Contact & Support

**Project**: Finora (VibeCode Expense Tracker)  
**Tech Stack**: React Native + Expo + Firebase + TypeScript  
**Documentation**: [docs/README.md](docs/README.md)  
**Contributing**: [CONTRIBUTING.md](CONTRIBUTING.md)

---

**Last Updated:** October 19, 2025  
**Documentation Status:** ✅ Organized & Current  
**Project Status:** 🟢 Active Development

**Ready to build something amazing? Start with [README.md](README.md)!** 🚀
