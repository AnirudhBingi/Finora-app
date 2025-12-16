# Finora - Social Finance App

> **Split expenses, manage chores, track finances, and build community - all in one app.**

[![CI](https://github.com/your-org/finora/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/finora/actions/workflows/ci.yml)
[![Codecov](https://codecov.io/gh/your-org/finora/branch/main/graph/badge.svg)](https://codecov.io/gh/your-org/finora)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue.svg)](https://www.typescriptlang.org/)
[![React Native](https://img.shields.io/badge/React%20Native-0.81-blue.svg)](https://reactnative.dev/)

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm start

# Run on iOS
npm run ios

# Run on Android
npm run android
```

## 📱 Features

- **Bill Splitting** - Split expenses with friends and groups
- **Chore Management** - Assign and track household chores
- **Personal Finance** - Track income, expenses, budgets, and goals
- **Community** - Connect with friends, share posts, marketplace
- **Real-time Sync** - Offline-first with automatic sync
- **Smart Insights** - AI-powered financial insights

## 🏗️ Architecture

- **Frontend:** React Native + Expo
- **Backend:** Firebase (Firestore, Auth, Storage, Functions)
- **State Management:** Zustand
- **Language:** TypeScript

See [docs/important-docs/ARCHITECTURE_DESIGN.md](./docs/important-docs/ARCHITECTURE_DESIGN.md) for detailed architecture.

## 📚 Documentation

- **[Production Roadmap](./docs/important-docs/PRODUCTION_ROADMAP.md)** - Complete roadmap to production
- **[Architecture Design](./docs/important-docs/ARCHITECTURE_DESIGN.md)** - System architecture
- **[Feature Analysis](./docs/features/)** - Detailed feature documentation
- **[API Documentation](./docs/)** - Complete documentation index

## 🧪 Testing

```bash
# Run unit tests
npm test

# Run with coverage
npm run test:coverage

# Run E2E tests
npm run test:e2e
```

## 🛠️ Development

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Build
npm run build
```

## 📦 Project Structure

```
├── src/
│   ├── components/    # Reusable UI components
│   ├── screens/        # Screen components
│   ├── services/       # Business logic (facade pattern)
│   ├── state/         # State management (Zustand)
│   ├── hooks/         # Custom React hooks
│   ├── utils/         # Utilities
│   └── types/         # TypeScript types
├── functions/          # Firebase Cloud Functions
├── docs/              # Documentation
└── .github/           # CI/CD workflows
```

## 🔐 Environment Setup

Copy `.env.example` to `.env` and configure:

```bash
cp env.example .env
```

Required environment variables:
- Firebase configuration
- API keys (if needed)

## 📄 License

[Add your license here]

## 🤝 Contributing

[Add contributing guidelines]

---

**Status:** 🚧 In Development - Phase 0 (Foundation & Performance)

For detailed progress, see [Production Roadmap](./docs/important-docs/PRODUCTION_ROADMAP.md).

