# 🤖 AI Assistant Feature Documentation

**AI-powered financial coaching and intelligent assistance throughout Finora**

---

## 📚 Documentation

### Core Documents
- **[Features Guide](features-guide.md)** - Visual guide to AI features
- **[Enhancement Summary](enhancement-summary.md)** - AI enhancement overview
- **[Usage Guide](guide.md)** - How to use AI features

---

## 🎯 Overview

The AI Assistant provides:
- **Financial Coaching** - Personalized financial advice
- **Smart Insights** - AI-powered spending analysis
- **Receipt Parsing** - Semantic understanding of receipts
- **Natural Language** - Chat-based interactions
- **Predictive Analytics** - Future spending predictions
- **Goal Recommendations** - Intelligent savings suggestions

---

## 🤖 AI Features

### 1. AI Financial Coach
**Location:** Floating chat button + dedicated screen

**Capabilities:**
- Answer financial questions
- Analyze spending patterns
- Suggest budgets and goals
- Explain transactions
- Provide savings tips

### 2. AI Receipt Analysis
**Location:** Receipt scanner integration

**Capabilities:**
- Semantic text parsing with LLM
- Intelligent total detection
- Item extraction and categorization
- Confidence scoring
- Error correction suggestions

### 3. Smart Insights
**Location:** Dashboard + Analytics screen

**Capabilities:**
- Spending pattern detection
- Category recommendations
- Budget optimization
- Goal achievement predictions
- Anomaly detection

### 4. Billchop AI Wizard
**Location:** Billchop creation screen

**Capabilities:**
- Auto-suggest split methods
- Smart participant selection
- Category prediction
- Amount validation

---

## 🏗️ Architecture

### AI Services
```typescript
// Main AI Service
import { EnhancedAIService } from './services/EnhancedAIService';

// Financial Coach
import { AIFinancialCoach } from './services/AIFinancialCoach';

// Safe AI Wrapper
import { SafeAIService } from './services/SafeAIService';

// LLM Providers
import { LLMSemanticParser } from './services/llm/LLMSemanticParser';
import { OpenAILLMProvider } from './services/llm/OpenAILLMProvider';
```

### Components
```typescript
// Floating AI Button
import FloatingAIChatButton from './components/FloatingAIChatButton';

// AI Chat Screen
import EnhancedAIChatScreen from './screens/EnhancedAIChatScreen';

// AI Billchop Modal
import AIBillchopModal from './components/AIBillchopModal';

// Onboarding Assistant
import AIOnboardingAssistant from './components/AIOnboardingAssistant';
```

---

## 🔧 Configuration

### Environment Variables
```bash
# OpenAI API for LLM features
EXPO_PUBLIC_OPENAI_API_KEY=your_openai_key

# Optional: AI feature flags
EXPO_PUBLIC_AI_ENABLED=true
EXPO_PUBLIC_AI_COACH_ENABLED=true
EXPO_PUBLIC_AI_RECEIPT_PARSING_ENABLED=true
```

### Usage Example
```typescript
import { AIFinancialCoach } from './services/AIFinancialCoach';

const coach = AIFinancialCoach.getInstance();
const advice = await coach.getAdvice(userId, {
  context: 'spending_too_much',
  category: 'food',
  amount: 500
});
```

---

## 📊 AI Capabilities

### Financial Coaching
- Spending analysis
- Budget recommendations
- Goal setting assistance
- Savings strategies
- Debt reduction plans

### Receipt Processing
- Merchant identification
- Total amount extraction
- Item-level parsing
- Date detection
- Category suggestion

### Predictive Analytics
- Future spending predictions
- Budget forecast
- Goal achievement timeline
- Risk detection

---

## 🔗 Related Documentation

- [Receipt Scanner](../receipt-scanner/) - OCR integration
- [Personal Finance](../personal-finance/) - Financial insights
- [Billchop](../billchop/) - AI-assisted bill splitting
- [Services](../../reference/SERVICE_USAGE.md) - Service reference

---

## 🎯 Roadmap

### Current
- ✅ AI financial coach
- ✅ LLM-powered receipt parsing
- ✅ Smart insights generation
- ✅ Billchop AI wizard

### Planned
- [ ] Voice assistant integration
- [ ] Predictive budgeting
- [ ] Automated categorization
- [ ] Multi-language support
- [ ] Advanced analytics

---

**Last Updated:** October 19, 2025  
**Status:** Active Development

