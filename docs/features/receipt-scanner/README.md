# 📸 Receipt Scanner Feature Documentation

**Universal Receipt Scanner** with AI-powered OCR and intelligent parsing.

---

## 📚 Documentation

### Core Documents
- **[Architecture](architecture.md)** - Complete system architecture and design patterns
- **[Configuration](configuration.md)** - Environment setup and tuning guide
- **[Operations](operations.md)** - Operations runbook and incident response
- **[Testing Guide](testing.md)** - Test scenarios and demo procedures

---

## 🎯 Overview

The receipt scanner provides:
- **Multi-provider OCR** - Google Vision API + on-device fallback
- **AI-powered parsing** - Semantic parsing with OpenAI
- **Image preprocessing** - Quality enhancement and optimization
- **Intelligent validation** - Confidence scoring and error detection
- **Usage tracking** - Cost monitoring and quota management
- **Active learning** - Continuous improvement from corrections

---

## 🏗️ Architecture

```
User takes photo
    ↓
Image Quality Check
    ↓
Preprocessing (crop, enhance, optimize)
    ↓
OCR (Google Vision → fallback to on-device)
    ↓
Text Extraction
    ↓
Semantic Parsing (rules + LLM)
    ↓
Validation & Confidence Scoring
    ↓
Return structured receipt data
```

---

## 📖 Quick Links

**For Developers:**
- [Architecture](architecture.md) - System design
- Code: `src/services/UnifiedReceiptAnalysisService.ts`
- Tests: `src/__tests__/receiptScanning.smoke.test.ts`

**For DevOps:**
- [Configuration](configuration.md) - Environment variables
- [Operations](operations.md) - Monitoring and incidents

**For QA:**
- [Testing Guide](testing.md) - Test scenarios
- [Demo Script](testing.md#demo-script) - Stakeholder demo

---

## 🔧 Quick Start

### 1. Configuration
```bash
# Add to .env
EXPO_PUBLIC_GOOGLE_VISION_API_KEY=your_key
EXPO_PUBLIC_OPENAI_API_KEY=your_key
EXPO_PUBLIC_OCR_CONFIDENCE_THRESHOLD=0.7
```

### 2. Usage
```typescript
import UnifiedReceiptAnalysisService from './services/UnifiedReceiptAnalysisService';

const service = UnifiedReceiptAnalysisService.getInstance();
const receipt = await service.analyzeReceipt(imageUri, { userId });
```

### 3. Testing
```bash
npm test receiptScanning.smoke.test.ts
```

---

## 📊 Performance

- **Success Rate:** 85-95% (good quality images)
- **Processing Time:** 2-5 seconds
- **Cost:** ~$0.003 per scan (Google Vision)
- **Fallback:** On-device OCR (free, 60-70% accuracy)

---

## 🔗 Related Documentation

- [Billchop](../billchop/) - Integration with expense creation
- [Architecture](../../architecture/) - System design patterns
- [Guides](../../guides/) - Setup and troubleshooting

---

**Last Updated:** October 19, 2025  
**Status:** Production Ready (85% complete)

