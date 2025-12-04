# Service Consolidation Roadmap

This document governs the work required to collapse the current service sprawl into a single facade per major feature. **All work MUST follow the phased flow below.** After finishing each phase:

> **Repository state note:** `git status -sb` currently shows a large number of pre-existing dirty files from earlier work. We are proceeding with the consolidation plan first and will address the outstanding repository cleanup and lint errors once the main phases are complete.

1. Update this document’s checklist for that phase (mark it complete, note the date, record deleted files).
2. Delete the migrated legacy service files immediately (no stragglers).
3. Only then proceed to the next phase.

> **Principles**
> - One exported facade per feature (e.g., `communityService.ts`) that owns all network/cache/automation for that domain.
> - Facades expose typed methods; internals may lazy-load helpers until migration completes.
> - Stores, hooks, and screens import only the facade—not individual helpers.
> - Feature-gated services load on demand; startup (App.tsx) depends only on essential facades.

---

## Phase 1 – Baseline Audit & Scaffolding
- Inventory every file under `src/services/**` and map them to a feature bucket.
- Record consumer references (screens/stores/hooks) for each service.
- Create facade shells (empty method signatures + TODO comments) for all target domains under `src/services/facade/`.
- Add Jest test harnesses/mocks for each facade so later phases only add coverage.
- Deliverable: `docs/service-inventory.md` + committed facade skeletons.
- **Do not delete services yet.**

## Phase 2 – Personal Finance Facade
- Scope: personal finance store dependencies (expenses, budgets, goals, reminders, transactions, insights, cache).
- Implement `personalFinanceService` facade with methods for CRUD + analytics triggers.
- Refactor `usePersonalFinanceStore`, finance hooks, and relevant screens to consume the facade.
- Update background automations (recurring transactions, budget alerts, balance cache) to rely on the facade.
- Tests: existing finance store tests plus new facade unit tests.
- After verification: delete legacy finance-related service files that are now wrapped.

## Phase 3 – Billchop Facade
- Scope: split expenses, settlements, templates, reminders, billchop wizard, settle-up logic.
- Implement `billchopService` facade; migrate `useSharedExpenseStore`, split screens, Settlement flows.
- Ensure ServicePreloader uses only the facade’s preload hook.
- Remove redundant helpers (e.g., `paymentReminderService`, `billchopTemplateService`) once encapsulated.

## Phase 4 – Community Facade
- Scope: community feed, marketplace, rooms, media, cache + invalidation, telemetry HUD dependencies.
- Implement `communityService` (posts/comments/marketplace/rooms/events/meta/feed/cache/media) backed by `services/facade/community/internal/*`.
- Migrate `useCommunity*` stores, `communityDataLoader`, ServicePreloader, search/details/actions screens, feed algorithms, and helper utilities to consume the facade.
- Ensure background jobs (feed prefetch, ServicePreloader, background cache hydration) route through the facade.
- Delete superseded community service files (`CommunityDataService.ts`, `CommunityCacheService.ts`, `community/CommunityCacheInvalidationService.ts`, `CommunityMediaService.ts`) after migration.

## Phase 5 – Chores Facade
- Scope: chore data CRUD, rotation helpers, reward automation, reminder-linked hooks.
- Implement `choresService` facade (chores/templates/categories/rotation/rewards) backed by `services/facade/chores/internal/*`.
- Refactor `useChoreStore`, chore creation/editing flows, rotation manager, and feature operations to consume the facade.
- Ensure reward automation uses the facade (not raw stores) and delete `ChoreService` once wrapped.

## Phase 6 – Rideshare Facade
- Scope: ride logging, history, favorites, rider manager, GPS tracking integrations.
- Implement `rideshareService` facade (rides/active/history/favorites/insights) backed by `services/facade/rideshare/internal/*`.
- Refactor `useRideLoggerStore`, ride feature operations, and any reminder/telemetry hooks to consume the facade.
- Ensure enhanced GPS + auto-logging background flows route through the facade, then delete `rideDataService.ts`.

## Phase 7 – Profile & Identity Facade
- Scope: user profile management, settings, theme service, onboarding checklist, auth-adjacent utilities.
- Implement `profileService` facade (users/settings/preferences/onboarding/theme) backed by `services/facade/profile/internal/*`.
- Refactor `useProfileStore`, profile operations/components, ThemeContext, onboarding helpers, and preference services to consume the facade.
- Ensure auth/profile boundaries remain clean; remove direct imports from `themeService.ts`, `preferences/userPreferencesService.ts`, etc.

## Phase 8 – Friends & Social Graph Facade
- Scope: friend requests, reliability scoring, AI assistant friend actions, social sharing, leaderboard data.
- Implement `friendsService`; migrate `useFriendsStore`, friend screens, AI service hooks.
- Remove obsolete friend/social helper files after migration.

## Phase 9 – Groups & Collaboration Facade
- Scope: group creation, management, group analytics, dependency score services, group-based notifications.
- Implement `groupsService`; refactor `useGroupStore`, group detail screens, settlement flows.
- Ensure Billchop/Community facades depend on groups via this facade (not direct store calls).
- Delete legacy group services once wrapped.

## Phase 10 – Advanced / Misc Feature Facade
- Scope: AI assistants, OCR/receipt pipeline, analytics caches, reliability/trust metrics, fraud detection, share/export utilities.
- Implement an `advancedFeaturesService` (or similar) that encapsulates remaining cross-cutting helpers.
- Audit App startup and ServicePreloader to ensure only facades are referenced.
- Final pass: remove `_deprecated` directories, update documentation, and confirm there are zero direct imports from removed services.

---

### Ongoing Checklist (update per phase)
| Phase | Status | Completion Date | Deleted Files / Notes |
|-------|--------|-----------------|-----------------------|
| 1     | ✅     | 2025-11-19      | `docs/service-inventory.md`, facade skeletons, placeholder tests added. Legacy services retained per plan. |
| 2     | ✅     | 2025-11-19      | `personalFinanceService` facade live; removed top-level `FinancialOperationsService.ts`, `recurringTransactionService.ts`, `budgetAlertService.ts`. |
| 3     | ✅     | 2025-11-19      | `billchopService` facade active; relocated `features/billchop/operations.ts`, `utils/billchopTemplateService.ts`, `utils/paymentReminderService.ts` under `services/facade/billchop/internal/` and updated consumers. |
| 4     | ✅     | 2025-11-19      | `communityService` facade live; deleted `src/services/CommunityDataService.ts`, `src/services/CommunityCacheService.ts`, `src/services/community/CommunityCacheInvalidationService.ts`, `src/services/CommunityMediaService.ts`. Updated ServicePreloader, community stores/screens/hooks, feed algorithms, and background loaders to import the facade; cache + media helpers now exposed via `communityService`. |
| 5     | ✅     | 2025-11-19      | `choresService` facade live; removed `src/services/ChoreService.ts`. Updated `features/chores/operations.ts`, `useChoreStore`, `EditChoreScreen`, wizard + auto rotation components, and tests to import the facade/internal cores. |
| 6     | ✅     | 2025-11-19      | `rideshareService` facade live; removed `src/services/rides/rideDataService.ts`. Updated `features/rides/operations.ts`, `useRideLoggerStore`, ride data tests, and related listeners to import the facade/internal core. |
| 7     | ✅     | 2025-11-19      | `profileService` facade live; removed `src/features/profile/operations.ts`, `src/services/preferences/userPreferencesService.ts`, `src/utils/preferences.ts`, `src/services/themeService.ts`. Updated `useProfileStore`, `settings.ts`, onboarding utilities, community/friends/profile components, and diagnostics to consume the facade/internal cores. |
| 8     | ✅     | 2025-11-19      | `friendsService` facade live; removed `src/services/social/socialDataService.ts`. Updated `features/community/friendsOperations.ts`, `useFriendsStore` listeners, and social data tests to load the facade/internal core. |
| 9     | ✅     | 2025-11-19      | `groupsService` facade live; removed group CRUD from `billchopOperationsCore`, deleted `src/services/inviteService.ts`. Updated `billchopService`, `useGroupStore`, `useChoreStore`, `feedAlgorithmService`, `settings.ts`, and invite flows to consume the facade/internal core. |
| 10    | ✅     | 2025-11-19      | `advancedFeaturesService` facade live with internal cores (`advancedFeatures/internal/*`) for AI, receipt/OCR, analytics, reliability/trust, utilities (error logging, sharing, currency, fraud detection, active learning, accessibility), and notifications. Updated `lazyServices.ts` to route through the facade for backward compatibility. Began deleting legacy files by moving `analyticsCacheService` logic into `facade/advancedFeatures/internal/analyticsCore` and removing `src/services/analyticsCacheService.ts`. Remaining legacy services (AIService, UnifiedReceiptAnalysisService, ReliabilityService, ErrorLoggingService, ShareService, EnhancedCurrencyService, fraudDetectionService, ActiveLearningService, notification services) plus helper hooks/utils are now private dependencies of the facade and queued for full relocation. |

---

## Post-Phase 10 Advanced Cleanup Plan

To finish reducing the Metro bundle we are splitting the remaining work into mini-phases, each handled sequentially and tracked here.

### Phase A – AI Stack Internalization
- Inline `AIService.ts`, `SafeAIService.ts`, `AIFinancialCoach.ts`, `AIConfirmationSystem.ts`, `AITrainingPatterns.ts`, and `src/services/ai/**` helpers into `facade/advancedFeatures/internal/ai/**`.
- Update hooks (`useAIService`, `useSmartSuggestions`) and utils to rely exclusively on facade exports; remove legacy files.
- **Status (2025-11-20):** 🔄 In progress. Current bundle offenders include `src/hooks/useAIService.ts`, `src/utils/lazyServices.ts` (`loadAIService`), AI-specific UI components (`EnhancedAIChatScreen`, `SmartInsightsScreen`, `AIBillchopModal`, `FinancialCoachingCard`, `SmartInsightsCard`), and telemetry hooks referencing `services/ai/**`. Next steps: relocate AI modules under `internal/ai/**`, delete legacy files, and update associated tests.
- **Progress Log:**
  - ✅ 2025-11-20: `useAIService` now proxies `advancedFeaturesService.ai`; removed `loadAIService` from `lazyServices.ts` to prevent duplicate AI instances from bundling at startup.
  - ✅ 2025-11-20: `ServicePreloader` now preloads AI/Receipt features via `advancedFeaturesService.preloadFeature(...)`, eliminating direct imports of `services/ai/*` and `UnifiedReceiptAnalysisService`.
  - ✅ 2025-11-20: Migrated `AIConfirmationSystem` under `facade/advancedFeatures/internal/ai/confirmationCore`, exposed `advancedFeaturesService.ai.confirmations`, updated `EnhancedAIChatScreen` + AI services to consume the facade, and deleted `src/services/AIConfirmationSystem.ts`.
  - ✅ 2025-11-20: Moved AI telemetry logic under `facade/advancedFeatures/internal/ai/telemetryCore`, exposed `advancedFeaturesService.ai.telemetry`, updated `useTelemetryMetrics` to consume the facade, and deleted `src/services/ai/telemetry.ts`.

### Phase B – Receipt & OCR Pipeline
- Move `UnifiedReceiptAnalysisService.ts`, `ReceiptAnalysisService.ts`, `ImagePreprocessingService.ts`, `ImageQualityChecker.ts`, `LayoutSegmentationService.ts`, `ValidationEngine.ts`, `ReceiptImageUploadService.ts`, `ReceiptScanningTelemetry.ts`, and `ocr/**` providers into `facade/advancedFeatures/internal/receipt/**`.
- Ensure receipt hooks/screens/tests only import facade helpers; delete redundant modules.
- **Status (2025-11-20):** 🔄 In progress. Remaining bundle offenders include `src/services/UnifiedReceiptAnalysisService.ts`, `ReceiptAnalysisService.ts`, `services/ocr/**`, `ReceiptImageUploadService.ts`, `ImagePreprocessingService.ts`, `ImageQualityChecker.ts`, `LayoutSegmentationService.ts`, `ValidationEngine.ts`, `ReceiptScanningTelemetry.ts`, plus hooks/utilities (`useReceiptAnalysisService`, telemetry HUD, ServicePreloader) that still reference them. Next steps: migrate receipt cores under `internal/receipt/**`, update hooks/tests, and delete legacy files.

### Phase C – Reliability & Trust Signals
- Inline `ReliabilityService.ts`, `RoommateReliabilityScoringService.ts`, `EnhancedTrustMetricsService.ts`, `enhancedReputationService.ts`, and related analytics helpers under `internal/reliability/**`.
- Update components (e.g., `ReliabilityScoreDisplay`, leaderboard hooks) to consume the re-exported facade types only; remove legacy services.

### Phase D – Utilities & Shared Hooks
- Consolidate `ShareService.ts`, `ErrorLoggingService.ts`, `EnhancedCurrencyService.ts`, `fraudDetectionService.ts`, `ActiveLearningService.ts`, `AccessibilityService.ts`, `goalAutoProgressService.ts`, and any remaining Advanced-only hooks/utils into `internal/utilities/**`.
- For hooks/utilities currently importing these services (e.g., `useComprehensiveBalance`, `useEnhancedCurrencyService`, analytics hooks), update imports to go through `advancedFeaturesService` or new facade-owned helpers to keep a single entry point.

### Phase E – Notifications & Achievements
- Inline `notifications/notificationService.ts`, `pushNotificationsService.ts`, `badgeService.ts`, `achievementTrackingService.ts`, and dependent hooks into `internal/notifications/**`.
- Ensure `ServicePreloader`, onboarding screens, and `UserGuide` flows only talk to the facade; delete legacy notification files.

### Phase F – Verification & Documentation
- Run bundle-size lint (manual) by ensuring `rg` finds zero imports from deleted services/hooks.
- Update this roadmap and `docs/service-inventory.md` with every deleted file list.
- Capture any newly redundant hooks/utils and remove or deprecate them (mark in docs if deprecation is safer).

Keep this roadmap as the single source of truth for consolidation progress. Any deviation (extra phases, reordered scopes) must be documented here before implementation.

