# Finora Architecture Design

**Purpose:** Define clear architecture, repository structure, and communication patterns  
**Status:** Production-ready architecture blueprint  
**Last Updated:** 2025-01-24

---

## 🏗️ Repository Structure

### **Recommended: Monorepo (Current → Optimized)**

**Decision:** Keep single repository with clear boundaries for now. Migrate to separate repos when team scales (>5 developers) or when deployment independence is critical.

**Structure:**
```
finora/
├── apps/
│   ├── mobile/              # React Native app (iOS/Android)
│   └── web/                 # Future: Next.js web app (optional)
├── packages/
│   ├── backend/
│   │   ├── functions/       # Firebase Cloud Functions
│   │   └── api/             # Future: Standalone Node.js API (optional)
│   ├── shared/             # Shared TypeScript types, utilities
│   └── config/             # Shared configs (ESLint, TypeScript, etc.)
├── docs/                    # Documentation
├── scripts/                 # Build/deploy scripts
├── .github/                 # CI/CD workflows
└── package.json             # Root package.json (workspace manager)
```

**Why Monorepo:**
- ✅ Shared types between frontend/backend (single source of truth)
- ✅ Easier code sharing (utilities, constants)
- ✅ Atomic commits across frontend/backend
- ✅ Simplified CI/CD (one pipeline)
- ✅ Better for small teams (1-5 developers)

**When to Split:**
- Team grows >5 developers
- Need independent deployment cycles
- Different teams own frontend vs backend
- Scale requires microservices

---

## 📱 Frontend Architecture

### **Mobile App (React Native + Expo)**

**Location:** `apps/mobile/` (or current root `src/`)

**Structure:**
```
apps/mobile/
├── src/
│   ├── components/         # Reusable UI components (154 files)
│   ├── screens/            # Screen components (77 files)
│   ├── navigation/         # Navigation setup (3 files)
│   ├── services/           # Service facades (46 files)
│   │   └── facade/         # Business logic layer
│   ├── state/              # Zustand stores (30 files)
│   │   ├── stores/         # Feature stores
│   │   └── managers/       # Subscription/listener managers
│   ├── hooks/              # Custom React hooks (25 files)
│   ├── utils/               # Utilities (60 files)
│   ├── types/              # TypeScript types (15 files)
│   ├── config/             # Configuration
│   ├── lib/                 # Firebase initialization
│   └── context/            # React contexts (Theme)
├── assets/                  # Images, fonts, icons
├── app.config.js           # Expo configuration
├── package.json
└── tsconfig.json
```

**Key Patterns:**
- **Service Facade Pattern:** Business logic in `services/facade/`, UI calls facades
- **State Management:** Zustand stores with Firestore real-time subscriptions
- **Lazy Loading:** Heavy screens/services loaded on-demand
- **Cache-First:** AsyncStorage → Firestore sync strategy

**Communication with Backend:**
- Direct Firestore reads/writes (real-time listeners)
- Firebase Cloud Functions (callable functions)
- Firebase Storage (media uploads)
- No REST API layer (Firebase SDK handles networking)

---

## 🔧 Backend Architecture

### **Current: Firebase Cloud Functions**

**Location:** `packages/backend/functions/` (or current `functions/`)

**Structure:**
```
packages/backend/functions/
├── src/
│   ├── index.ts            # Main entry point
│   ├── analyticsFunctions.ts
│   ├── communityFunctions.ts
│   ├── notificationFunctions.ts
│   ├── emailFunctions.ts
│   ├── emailService.ts
│   └── types/              # Shared types
├── lib/                    # Compiled JavaScript
├── package.json
└── tsconfig.json
```

**Function Types:**
1. **Callable Functions:** Client-invoked (e.g., `generateCommunityInsights`)
2. **Scheduled Functions:** Cron jobs (e.g., `sendScheduledPaymentReminders`)
3. **Firestore Triggers:** Event-driven (e.g., `calculateReliabilityScore`)

**Deployment:** Firebase Functions (us-central1 region)

### **Future: Standalone Node.js API (Optional)**

**When Needed:**
- Complex business logic requiring better control
- Need for traditional REST API
- Microservices architecture
- Better observability/debugging

**Structure (if implemented):**
```
packages/backend/api/
├── src/
│   ├── server.ts           # Express/Fastify server
│   ├── routes/             # API routes
│   ├── controllers/        # Request handlers
│   ├── services/           # Business logic
│   ├── middleware/         # Auth, validation, rate limiting
│   └── types/              # Shared types
├── package.json
└── tsconfig.json
```

**Communication:**
- REST API endpoints (`/api/v1/...`)
- GraphQL (optional, if needed)
- WebSocket (optional, for real-time features)

---

## 🔄 Communication Patterns

### **Current Architecture (Firebase-First)**

```
┌─────────────────┐
│  Mobile App     │
│  (React Native) │
└────────┬────────┘
         │
         ├──► Firestore (Real-time reads/writes)
         │    - Direct document access
         │    - Real-time listeners
         │
         ├──► Cloud Functions (Callable)
         │    - generateCommunityInsights()
         │    - sendTransactionalEmail()
         │
         ├──► Firebase Storage
         │    - Media uploads
         │    - Receipt images
         │
         └──► Firebase Auth
              - Authentication
              - User sessions
```

**Pros:**
- ✅ Simple, no API layer needed
- ✅ Real-time sync built-in
- ✅ Offline support (Firestore)
- ✅ Scalable (Firebase handles infrastructure)

**Cons:**
- ⚠️ Vendor lock-in (Firebase)
- ⚠️ Limited control over backend logic
- ⚠️ Harder to add custom middleware

### **Future Architecture (Hybrid)**

```
┌─────────────────┐
│  Mobile App     │
│  (React Native) │
└────────┬────────┘
         │
         ├──► Firestore (Real-time data)
         │    - Expenses, groups, users
         │    - Real-time sync
         │
         ├──► REST API (Business logic)
         │    - Complex calculations
         │    - AI/ML features
         │    - Third-party integrations
         │
         └──► Firebase Storage
              - Media files
```

**When to Add REST API:**
- Complex business logic (AI, analytics)
- Third-party integrations (payment processors)
- Better control over request/response
- Need for API versioning

---

## 📦 Shared Code

### **Shared Package**

**Location:** `packages/shared/`

**Purpose:** Code shared between frontend and backend

**Contents:**
```
packages/shared/
├── src/
│   ├── types/              # TypeScript types
│   │   ├── expense.ts
│   │   ├── user.ts
│   │   ├── group.ts
│   │   └── index.ts
│   ├── constants/           # Shared constants
│   ├── utils/               # Shared utilities
│   └── validation/         # Validation schemas (Zod)
├── package.json
└── tsconfig.json
```

**Usage:**
- Frontend imports: `@finora/shared/types`
- Backend imports: `@finora/shared/types`
- Single source of truth for data models

---

## 🗄️ Data Layer

### **Firestore (Primary Database)**

**Collections:**
- `users` - User profiles
- `expenses` - Shared expenses
- `personalExpenses` - Personal expenses
- `groups` - Expense groups
- `chores` - Chore assignments
- `rideshares` - Ride sharing
- `transactions` - Settlements
- `budgets` - Budget definitions
- `goals` - Financial goals
- `friendships` - Friend relationships
- `communityPosts` - Community posts
- `marketplaceListings` - Marketplace items
- `events` - Community events
- `rooms` - Room/roommate listings

**Access Pattern:**
- Real-time listeners via Zustand stores
- Cache-first hydration (AsyncStorage → Firestore)
- Optimistic updates with rollback

### **Firebase Storage (Media)**

**Paths:**
- `users/{userId}/profile/{imageId}` - Profile images
- `receipts/{receiptId}` - Receipt images
- `community/{postId}/media/{mediaId}` - Community media
- `marketplace/{listingId}/images/{imageId}` - Marketplace images

**Access Pattern:**
- Direct upload from mobile app
- CDN delivery (Firebase Storage URLs)

---

## 🚀 Deployment Architecture

### **Mobile App Deployment**

**Platform:** Expo EAS (Expo Application Services)

**Channels:**
- `development` - Internal testing
- `staging` - Beta testing (TestFlight, Play Store beta)
- `production` - App Store, Play Store

**Build Process:**
1. Code pushed to `main` branch
2. CI/CD triggers EAS build
3. Build artifacts uploaded
4. Submit to App Store/Play Store (production channel)

### **Backend Deployment**

**Platform:** Firebase Functions

**Environments:**
- `staging` - Staging Firebase project
- `production` - Production Firebase project

**Deployment Process:**
1. Code pushed to `main` branch
2. CI/CD runs `firebase deploy --only functions`
3. Functions deployed to us-central1 region

### **Database Deployment**

**Firestore:**
- Indexes: `firebase deploy --only firestore:indexes`
- Rules: `firebase deploy --only firestore:rules`

**Storage:**
- Rules: `firebase deploy --only storage`

---

## 🔐 Security Architecture

### **Authentication**

**Provider:** Firebase Auth
- Email/password
- Phone authentication
- Biometric (local)

**Session Management:**
- Firebase Auth handles sessions
- Token refresh automatic
- Secure token storage (Keychain/Keystore)

### **Authorization**

**Firestore Rules:**
- User-based access control
- Group membership checks
- Resource ownership validation

**Storage Rules:**
- Public read for profile images
- Authenticated write
- Owner-only delete

### **API Security**

**Firebase App Check:**
- ~~Removed~~ - reCAPTCHA v3 only works on web, not iOS/Android
- Can be enabled later with DeviceCheckProvider (iOS) or PlayIntegrityProvider (Android)
- Not required for initial production release

**Cloud Functions:**
- Authentication required (`context.auth`)
- Input validation
- Error handling (no sensitive data leaks)

---

## 📊 Observability

### **Error Tracking**

**Tool:** Sentry
- Crash reporting
- Error tracking
- Performance monitoring
- Release tracking

### **Analytics**

**Tool:** Firebase Analytics
- User events
- Screen views
- Custom events
- Conversion tracking

### **Performance**

**Tool:** Firebase Performance Monitoring
- App startup time
- Network requests
- Screen rendering
- Custom traces

### **Logging**

**Backend:** Cloud Functions logs (Firebase Console)
**Frontend:** Sentry (errors), console (development only)

---

## 🔄 Development Workflow

### **Local Development**

1. **Start Mobile App:**
   ```bash
   cd apps/mobile
   npm start
   ```

2. **Start Firebase Emulators:**
   ```bash
   firebase emulators:start
   ```

3. **Run Backend Functions Locally:**
   ```bash
   cd packages/backend/functions
   npm run serve
   ```

### **Code Organization Rules**

1. **Frontend (`apps/mobile/`):**
   - UI components, screens, navigation
   - Service facades (business logic)
   - State management (Zustand)
   - No direct Firestore access (use services)

2. **Backend (`packages/backend/`):**
   - Cloud Functions
   - Business logic
   - Third-party integrations
   - No UI code

3. **Shared (`packages/shared/`):**
   - Types only
   - Constants
   - Validation schemas
   - No business logic

### **Dependency Rules**

- ✅ Frontend can import from `@finora/shared`
- ✅ Backend can import from `@finora/shared`
- ❌ Frontend cannot import from backend
- ❌ Backend cannot import from frontend
- ✅ Both can use Firebase SDKs

---

## 📈 Scaling Strategy

### **Phase 1: Current (0-10K users)**
- Monorepo structure
- Firebase-only backend
- Direct Firestore access
- Cloud Functions for background jobs

### **Phase 2: Growth (10K-100K users)**
- Add REST API for complex features
- Implement caching (Redis)
- CDN for media (Cloudflare)
- Queue system for background jobs (Bull/BullMQ)

### **Phase 3: Scale (100K+ users)**
- Consider separate repos
- Microservices architecture
- Database sharding
- Load balancing
- Auto-scaling infrastructure

---

## ✅ Architecture Decisions

### **Why Monorepo?**
- Small team (easier coordination)
- Shared types (single source of truth)
- Atomic commits (frontend + backend together)
- Simplified CI/CD

### **Why Firebase-First?**
- Rapid development
- Built-in real-time sync
- Offline support
- Scalable infrastructure
- Can add REST API later if needed

### **Why Service Facade Pattern?**
- Separation of concerns
- Testable business logic
- Reusable across features
- Easy to mock for testing

### **Why Zustand?**
- Lightweight (small bundle size)
- Simple API
- Good TypeScript support
- Works well with Firestore subscriptions

---

## 🎯 Next Steps

1. **Restructure Repository (if needed):**
   - Move to monorepo structure (apps/, packages/)
   - Set up workspace manager (npm workspaces or pnpm)
   - Update CI/CD for new structure

2. **Set Up Shared Package:**
   - Create `packages/shared/`
   - Move shared types
   - Set up package exports

3. **Document API Contracts:**
   - Document Firestore collections
   - Document Cloud Functions
   - Create API documentation

4. **Implement CI/CD:**
   - GitHub Actions workflows
   - Automated testing
   - Automated deployments

---

**This architecture supports:**
- ✅ Current development needs
- ✅ Production launch
- ✅ Scaling to 10K-50K users
- ✅ Future growth (can evolve to separate repos + REST API)

**Ready to implement and scale.**

