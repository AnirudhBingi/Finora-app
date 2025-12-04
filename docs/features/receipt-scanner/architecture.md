# 🏗️ RECEIPT SCANNER - ARCHITECTURE DOCUMENTATION

**Version:** 2.0 (Unified Architecture)  
**Last Updated:** October 18, 2025

---

## 🎯 ARCHITECTURE OVERVIEW

### Design Principles:
1. **Provider-Switchable:** Easy to swap OCR/LLM providers
2. **Layered:** Clear separation of concerns
3. **Resilient:** Multiple fallback strategies
4. **Observable:** Comprehensive telemetry and metrics
5. **Privacy-Conscious:** On-device first, consent-driven learning
6. **Cost-Effective:** Free tier first, cloud fallback when needed

---

## 📐 SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────┐
│                        USER INTERFACE LAYER                      │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  ReceiptScanScreen.tsx (consolidated)                     │  │
│  │  - Image capture (camera/gallery)                         │  │
│  │  - Live quality feedback                                  │  │
│  │  - Progress indicators                                    │  │
│  │  - Confidence display                                     │  │
│  │  - Interactive editing                                    │  │
│  └────────────┬─────────────────────────────────────────────┘  │
└───────────────┼────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────────┐
│                    ORCHESTRATION LAYER                           │
│                                                                  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  UnifiedReceiptAnalysisService.ts                         │  │
│  │  (Main pipeline orchestrator)                             │  │
│  │                                                            │  │
│  │  Pipeline:                                                 │  │
│  │  1. Quality Check                                          │  │
│  │  2. Preprocessing                                          │  │
│  │  3. OCR (provider-switchable)                             │  │
│  │  4. Layout Segmentation                                    │  │
│  │  5. LLM Semantic Parsing                                   │  │
│  │  6. Validation                                             │  │
│  │  7. Confidence Scoring                                     │  │
│  │  8. User Review Flagging                                   │  │
│  └────────────┬─────────────────────────────────────────────┘  │
└───────────────┼────────────────────────────────────────────────┘
                │
      ┌─────────┴─────────┬──────────────┬─────────────┐
      ▼                   ▼              ▼             ▼
┌─────────────────────────────────────────────────────────────────┐
│                       PROCESSING LAYER                           │
├──────────────────┬────────────────┬───────────────┬─────────────┤
│ Image            │ Layout         │ LLM           │ Validation  │
│ Preprocessing    │ Segmentation   │ Semantic      │ Engine      │
│                  │                │ Parser        │             │
│ - Quality check  │ - Regions      │ - Provider    │ - Math      │
│ - Resize         │ - Header       │   switchable  │   checks    │
│ - Enhance        │ - Items        │ - OpenAI      │ - Date      │
│ - Normalize      │ - Totals       │ - Confidence  │   parsing   │
│                  │ - Meta         │ - Fallback    │ - Auto-fix  │
└──────────────────┴────────────────┴───────────────┴─────────────┘
                │
      ┌─────────┴──────────┬──────────────┐
      ▼                    ▼              ▼
┌─────────────────────────────────────────────────────────────────┐
│                       PROVIDER LAYER                             │
├──────────────────┬──────────────────┬──────────────────────────┤
│ OCR Orchestrator │ LLM Providers    │ Support Services         │
│                  │                  │                          │
│ - On-device OCR  │ - OpenAI GPT-4   │ - OCR Usage Tracker      │
│ - Google Vision  │ - Future: Claude │ - Active Learning        │
│ - Future: Others │ - Future: Local  │ - Telemetry              │
│ - Fallback logic │                  │ - Image Utils            │
└──────────────────┴──────────────────┴──────────────────────────┘
```

---

## 🔄 SEQUENCE DIAGRAM

### Complete Receipt Analysis Flow:

```
User              Screen            UnifiedService    OCROrch   LLMParser  Validator
 │                  │                     │              │          │          │
 │─┐ Capture Image  │                     │              │          │          │
 │ │────────────────►                     │              │          │          │
 │                  │                     │              │          │          │
 │                  │─┐ analyzeReceipt()  │              │          │          │
 │                  │ │──────────────────►│              │          │          │
 │                  │                     │              │          │          │
 │                  │                     │─┐ Check Quality         │          │
 │                  │                     │ │            │          │          │
 │                  │                     │◄┘            │          │          │
 │                  │                     │              │          │          │
 │                  │                     │─┐ Preprocess │          │          │
 │                  │                     │ │            │          │          │
 │                  │                     │◄┘            │          │          │
 │                  │                     │              │          │          │
 │                  │                     │─┐ extractText()         │          │
 │                  │                     │ │───────────►│          │          │
 │                  │                     │              │          │          │
 │                  │                     │              │─┐ Try On-Device     │
 │                  │                     │              │ │        │          │
 │                  │                     │              │◄┘ (fallback)        │
 │                  │                     │              │          │          │
 │                  │                     │              │─┐ Try Cloud (Vision)
 │                  │                     │              │ │        │          │
 │                  │                     │              │◄┘ ✅ Success        │
 │                  │                     │              │          │          │
 │                  │                     │◄─────────────┤          │          │
 │                  │                     │   OCRResult  │          │          │
 │                  │                     │              │          │          │
 │                  │                     │─┐ segment()  │          │          │
 │                  │                     │ │            │          │          │
 │                  │                     │◄┘ (regions)  │          │          │
 │                  │                     │              │          │          │
 │                  │                     │─┐ parse(text, regions)  │          │
 │                  │                     │ │────────────┼─────────►│          │
 │                  │                     │              │          │          │
 │                  │                     │              │          │─┐ Call LLM
 │                  │                     │              │          │ │ (OpenAI)
 │                  │                     │              │          │◄┘ JSON
 │                  │                     │              │          │          │
 │                  │                     │◄─────────────┼──────────┤          │
 │                  │                     │   ParsedData │          │          │
 │                  │                     │              │          │          │
 │                  │                     │─┐ validate(data)        │          │
 │                  │                     │ │────────────┼──────────┼─────────►│
 │                  │                     │              │          │          │
 │                  │                     │              │          │          │─┐
 │                  │                     │              │          │          │ │
 │                  │                     │              │          │          │ │ Check
 │                  │                     │              │          │          │ │ Math
 │                  │                     │              │          │          │ │
 │                  │                     │              │          │          │◄┘
 │                  │                     │◄─────────────┼──────────┼──────────┤
 │                  │                     │  ValidationResult       │          │
 │                  │                     │              │          │          │
 │                  │◄────────────────────┤              │          │          │
 │                  │   ReceiptData       │              │          │          │
 │                  │   (with confidence) │              │          │          │
 │                  │                     │              │          │          │
 │◄─────────────────┤                     │              │          │          │
 │  Display Results │                     │              │          │          │
 │  + Confidence    │                     │              │          │          │
 │                  │                     │              │          │          │
```

**Processing Time:**
- Quality Check: ~100ms
- Preprocessing: ~300ms
- OCR (cloud): ~2s
- Segmentation: ~50ms
- LLM Parsing: ~3s
- Validation: ~20ms
- **Total: ~5.5s**

---

## 🏢 COMPONENT RESPONSIBILITIES

### UnifiedReceiptAnalysisService
**Role:** Main orchestrator  
**Responsibilities:**
- Coordinate all pipeline steps
- Handle errors and fallbacks
- Return unified ReceiptData
- Emit telemetry

**Does NOT:**
- Perform OCR directly
- Parse text directly
- Handle UI

---

### OCROrchestrator
**Role:** OCR provider management  
**Responsibilities:**
- Select best available provider
- Attempt providers in order
- Handle fallback logic
- Track provider performance

**Does NOT:**
- Analyze receipt content
- Validate data
- Interact with UI

---

### LLMSemanticParser
**Role:** Structured data extraction  
**Responsibilities:**
- Convert text → structured JSON
- Assign per-field confidence
- Generate alternatives for ambiguous values
- Provide rationales

**Does NOT:**
- Perform OCR
- Validate consistency
- Make final decisions

---

### ValidationEngine
**Role:** Consistency checking  
**Responsibilities:**
- Verify numeric accuracy
- Detect inconsistencies
- Generate suggested fixes
- Calculate validation confidence

**Does NOT:**
- Parse receipt text
- Modify data (only suggests)
- Interact with user

---

## 🔌 PROVIDER INTERFACES

### IOCRProvider
**Implementations:**
- `GoogleVisionOCRProvider` (cloud)
- `OnDeviceOCRProvider` (placeholder)
- Future: Azure OCR, AWS Textract, etc.

**Contract:**
```typescript
interface IOCRProvider {
  name: string;
  type: 'on-device' | 'cloud';
  initialize(): Promise<void>;
  isAvailable(): Promise<OCRProviderAvailability>;
  extractText(imageUri: string): Promise<OCRResult>;
  dispose(): Promise<void>;
}
```

### ILLMProvider
**Implementations:**
- `OpenAILLMProvider`
- Future: AnthropicProvider, LocalModelProvider, etc.

**Contract:**
```typescript
interface ILLMProvider {
  name: string;
  initialize(config: LLMProviderConfig): Promise<void>;
  isAvailable(): Promise<LLMProviderAvailability>;
  complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse>;
  dispose(): Promise<void>;
}
```

---

## 🔀 FALLBACK STRATEGIES

### 3-Tier Fallback System:

```
1. On-Device OCR (fast, free, private)
   ↓ (if confidence < 75% OR fails)
   
2. Cloud OCR (accurate, requires network, uses quota)
   ↓ (if fails OR quota exceeded)
   
3. Pattern Matching (fast, deterministic, 85% accurate)
   ↓ (if all fail)
   
4. Manual Entry Template (always works)
```

### LLM Parsing Fallback:

```
1. LLM Semantic Parsing (90-98% accurate, costs ~$0.01)
   ↓ (if API unavailable OR error)
   
2. Pattern Matching Fallback (85-92% accurate, free)
   ↓ (if fails)
   
3. Manual Entry (100% accurate, user effort)
```

---

## 📊 DATA FLOW

```
Raw Image (file:// URI)
    ↓
[Quality Check]
    ↓ QualityScore
Preprocessed Image (enhanced)
    ↓
[OCR Provider]
    ↓ OCRResult { text, blocks, confidence }
[Layout Segmentation]
    ↓ SegmentationResult { regions }
[LLM Semantic Parser]
    ↓ ParsedReceiptData { fields with confidence }
[Validation Engine]
    ↓ ValidationResult { issues, fixes }
[UnifiedService.convertToReceiptData()]
    ↓
ReceiptData {
  merchant, date, total, items,
  confidence, needsUserReview,
  validationIssues, ...
}
    ↓
[User Interface]
    → Display + Edit if needed
    → Create Expense
```

---

## 🏢 SERVICE DEPENDENCIES

```
UnifiedReceiptAnalysisService
├── ImagePreprocessingService ✅ (KEEP - from audit)
│   └── expo-image-manipulator
├── ImageQualityChecker ✅ (KEEP - from audit)
│   └── expo-file-system, react-native Image
├── OCROrchestrator ⭐ (NEW)
│   ├── GoogleVisionOCRProvider ⭐ (NEW)
│   │   └── OCRUsageTracker ✅ (KEEP - from audit)
│   │       └── AsyncStorage
│   └── OnDeviceOCRProvider ⭐ (NEW - placeholder)
├── LayoutSegmentationService ⭐ (NEW)
├── LLMSemanticParser ⭐ (NEW)
│   └── OpenAILLMProvider ⭐ (NEW)
└── ValidationEngine ⭐ (NEW)
    └── date-fns

Support Services:
├── ActiveLearningService ⭐ (NEW)
│   └── AsyncStorage
├── ReceiptScanningTelemetry ⭐ (NEW)
│   └── AsyncStorage
└── imageUtils ✅ (KEEP - from audit)
    └── expo-image-picker
```

**Legend:**
- ✅ KEEP (from audit - no changes)
- ⭐ NEW (created in this implementation)
- 🔀 CONSOLIDATED (merged duplicates)

---

## 🎚️ CONFIGURATION LAYERS

### 1. Environment Variables (`.env`)
**Scope:** Deployment-specific  
**Examples:**
- API keys
- Provider selection
- Thresholds
- Feature flags

### 2. Runtime Configuration (OCROrchestrator)
**Scope:** Can be changed at runtime  
**Examples:**
```typescript
orchestrator.updateConfig({
  onDeviceConfidenceThreshold: 80,
  preferredProviders: ['google-vision'], // Skip on-device
});
```

### 3. Default Configuration (Code)
**Scope:** Hardcoded defaults  
**Examples:** Timeout values, retry counts

---

## 🔐 SECURITY ARCHITECTURE

### Secrets Management:
```
API Keys (sensitive)
    ↓
Environment Variables (.env, gitignored)
    ↓
process.env.EXPO_PUBLIC_*
    ↓
Provider Initialization (runtime)
    ↓
Never logged or exposed to users
```

### Privacy Layers:
1. **On-Device First:** Data never leaves device if on-device OCR succeeds
2. **Cloud OCR:** Image sent to Google Vision (necessary for OCR)
3. **LLM Parsing:** Text only sent (not image)
4. **Active Learning:** User opt-in required, PII redacted
5. **Telemetry:** Anonymized metrics only

---

## 🧪 TESTABILITY

### Unit Tests:
- Each service independently testable
- Mock interfaces for providers
- Deterministic results

### Integration Tests:
- Pipeline tests with mock providers
- Fallback logic verification
- Error handling paths

### E2E Tests:
- Full flow with real (sample) images
- UI interaction tests
- Performance benchmarks

---

## 🎯 DESIGN PATTERNS USED

1. **Singleton:** All services (thread-safe instance management)
2. **Strategy:** Provider interfaces (OCR, LLM)
3. **Chain of Responsibility:** Fallback orchestration
4. **Factory:** Provider creation
5. **Observer:** Telemetry collection
6. **Adapter:** Legacy service compatibility

---

## 🔄 EVOLUTION PATH

### Current State (v2.0):
- ✅ Provider-switchable OCR
- ✅ LLM semantic parsing (OpenAI)
- ✅ Comprehensive validation
- 🟡 On-device OCR (placeholder)

### Future Enhancements (v2.1+):
- Implement native on-device OCR (iOS Vision / Android ML Kit)
- Add Anthropic Claude provider
- Add local LLM models (TensorFlow.js)
- Implement table detection for complex receipts
- Add multi-language support
- Implement active learning pipeline (automated retraining)

---

## 📚 CODE ORGANIZATION

```
src/services/
├── ocr/                           ⭐ NEW: OCR providers
│   ├── IOCRProvider.ts
│   ├── GoogleVisionOCRProvider.ts
│   ├── OnDeviceOCRProvider.ts
│   └── OCROrchestrator.ts
├── llm/                           ⭐ NEW: LLM providers
│   ├── ILLMProvider.ts
│   ├── OpenAILLMProvider.ts
│   └── LLMSemanticParser.ts
├── UnifiedReceiptAnalysisService.ts  ⭐ NEW: Main orchestrator
├── LayoutSegmentationService.ts      ⭐ NEW: Region detection
├── ValidationEngine.ts                ⭐ NEW: Consistency checks
├── ActiveLearningService.ts           ⭐ NEW: User corrections
├── ReceiptScanningTelemetry.ts        ⭐ NEW: Metrics tracking
├── ImagePreprocessingService.ts       ✅ KEEP: Image enhancement
├── ImageQualityChecker.ts             ✅ KEEP: Quality scoring
├── OCRUsageTracker.ts                 ✅ KEEP: Quota management
├── EnhancedReceiptParser.ts           ✅ KEEP: Pattern fallback
├── ReceiptAnalysisService.ts          🔀 DEPRECATED (compatibility)
└── GoogleVisionOCRService.ts          🔀 DEPRECATED (wrapped in provider)
```

---

## ✅ QUALITY GATES

### Before Production:
- [ ] All unit tests pass (150+ tests)
- [ ] Integration tests pass (20+ tests)
- [ ] E2E tests pass (10+ tests)
- [ ] Smoke tests pass (10 tests)
- [ ] Performance benchmarks met
- [ ] Security review complete
- [ ] Documentation complete
- [ ] Team training complete
- [ ] Monitoring dashboards ready
- [ ] Rollback plan validated

---

## 📞 REFERENCES

- **Audit Report:** `RECEIPT_SCANNER_AUDIT_REPORT.md`
- **Implementation Summary:** `RECEIPT_SCANNER_IMPLEMENTATION_SUMMARY.md`
- **Environment Config:** `RECEIPT_SCANNER_ENVIRONMENT_CONFIG.md`
- **Operations Runbook:** `RECEIPT_SCANNER_OPERATIONS_RUNBOOK.md`
- **Migration Changelog:** `RECEIPT_SCANNER_MIGRATION_CHANGELOG.md`
- **Demo Script:** `RECEIPT_SCANNER_DEMO_SCRIPT.md`

---

**Architecture Version:** 2.0  
**Documented By:** AI System Architect  
**Next Review:** Quarterly or after major changes

