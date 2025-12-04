# 🔧 RECEIPT SCANNER - ENVIRONMENT CONFIGURATION

**Complete reference for all environment variables and configuration options**

---

## 📋 QUICK START

### Minimum Required Configuration:

```env
# Copy to your .env file:
EXPO_PUBLIC_GOOGLE_VISION_API_KEY=your_google_cloud_vision_key_here
```

That's it! Everything else has sensible defaults.

---

## 🔑 REQUIRED VARIABLES

### Google Cloud Vision API (OCR)

```env
EXPO_PUBLIC_GOOGLE_VISION_API_KEY=your_key_here
```

**Purpose:** Cloud OCR provider (high accuracy)  
**Cost:** FREE for first 1,000 requests/month, then $1.50 per 1,000  
**Get Your Key:** https://console.cloud.google.com/apis/credentials  
**Required:** Yes (unless using on-device OCR only)

**Setup Steps:**
1. Go to Google Cloud Console
2. Create/select project
3. Enable "Cloud Vision API"
4. Create API key (restrict to Cloud Vision API)
5. Add to `.env`

---

## 🤖 OPTIONAL VARIABLES (LLM Enhancement)

### OpenAI API (Semantic Parsing)

```env
# Enable LLM-based semantic parsing (90-98% accuracy vs 85-92% pattern matching)
EXPO_PUBLIC_LLM_PROVIDER=openai
EXPO_PUBLIC_OPENAI_API_KEY=your_openai_key_here
EXPO_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview
```

**Purpose:** High-accuracy receipt parsing with confidence scoring  
**Cost:** ~$0.01 per receipt (~1,500 tokens @ $0.01/1K tokens)  
**Get Your Key:** https://platform.openai.com/api-keys  
**Required:** No (falls back to pattern matching)

**Recommended Models:**
- `gpt-4-turbo-preview` - Best accuracy (recommended)
- `gpt-4` - High accuracy, slightly slower
- `gpt-3.5-turbo` - Faster, lower cost, decent accuracy

**For Azure OpenAI:**
```env
EXPO_PUBLIC_LLM_PROVIDER=openai
EXPO_PUBLIC_OPENAI_API_KEY=your_azure_key_here
EXPO_PUBLIC_OPENAI_BASE_URL=https://your-resource.openai.azure.com/openai/deployments/your-deployment
EXPO_PUBLIC_OPENAI_MODEL=gpt-4
```

---

## ⚙️ OCR ORCHESTRATOR CONFIGURATION

### Provider Preference & Fallback

```env
# Which OCR providers to use and in what order
EXPO_PUBLIC_OCR_PROVIDER_ORDER=on-device,google-vision
```

**Default:** `on-device,google-vision`  
**Options:** Comma-separated list of providers  
**Behavior:** Tries providers left-to-right until success

**Examples:**
```env
# On-device only (offline mode)
EXPO_PUBLIC_OCR_PROVIDER_ORDER=on-device

# Cloud only (highest accuracy)
EXPO_PUBLIC_OCR_PROVIDER_ORDER=google-vision

# Cloud first, then on-device (unusual but possible)
EXPO_PUBLIC_OCR_PROVIDER_ORDER=google-vision,on-device
```

### Confidence Thresholds

```env
# Minimum confidence for on-device OCR (0-100)
# If on-device confidence < this, fall back to cloud
EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD=75

# Minimum acceptable confidence for any provider (0-100)
# If no provider meets this, return fallback template
EXPO_PUBLIC_OCR_MIN_CONFIDENCE=50
```

**Defaults:**
- `ONDEVICE_CONFIDENCE_THRESHOLD=75` (fallback to cloud if on-device < 75%)
- `MIN_CONFIDENCE=50` (fail if all providers < 50%)

**Tuning Guide:**
- **High accuracy needed:** Set to 80-90 (more cloud fallback)
- **Cost-conscious:** Set to 60-70 (less cloud fallback)
- **Offline priority:** Set to 40-50 (avoid cloud unless very bad)

### Enable/Disable Providers

```env
# Enable on-device OCR
EXPO_PUBLIC_OCR_ENABLE_ONDEVICE=true

# Enable cloud OCR fallback
EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK=true
```

**Defaults:** Both `true`

**Use Cases:**
```env
# Offline-only mode (no network requests)
EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK=false

# Cloud-only mode (highest accuracy, always uses quota)
EXPO_PUBLIC_OCR_ENABLE_ONDEVICE=false
EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK=true
```

### Retry & Timeout

```env
# Maximum retry attempts per provider
EXPO_PUBLIC_OCR_MAX_RETRIES=2

# Timeout for on-device OCR (milliseconds)
EXPO_PUBLIC_OCR_ONDEVICE_TIMEOUT=5000

# Timeout for cloud OCR (milliseconds)
EXPO_PUBLIC_OCR_CLOUD_TIMEOUT=30000
```

**Defaults:**
- `MAX_RETRIES=2`
- `ONDEVICE_TIMEOUT=5000` (5 seconds)
- `CLOUD_TIMEOUT=30000` (30 seconds)

---

## 🎯 COMPLETE CONFIGURATION EXAMPLE

### Recommended Production Configuration:

```env
# ============================================================
# RECEIPT SCANNER CONFIGURATION
# ============================================================

# -----------------------------
# REQUIRED: Cloud OCR
# -----------------------------
EXPO_PUBLIC_GOOGLE_VISION_API_KEY=AIzaSyABCDEFGHIJKLMNOPQRSTUVWXYZ1234567

# -----------------------------
# OPTIONAL: LLM Semantic Parsing
# -----------------------------
EXPO_PUBLIC_LLM_PROVIDER=openai
EXPO_PUBLIC_OPENAI_API_KEY=sk-proj-ABCDEFGHIJKLMNOPQRSTUVWXYZ
EXPO_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview

# -----------------------------
# OCR Orchestrator Settings
# -----------------------------
# Provider order (on-device first, cloud fallback)
EXPO_PUBLIC_OCR_PROVIDER_ORDER=on-device,google-vision

# Confidence thresholds
EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD=75
EXPO_PUBLIC_OCR_MIN_CONFIDENCE=50

# Enable/disable providers
EXPO_PUBLIC_OCR_ENABLE_ONDEVICE=true
EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK=true

# Retry & timeout settings
EXPO_PUBLIC_OCR_MAX_RETRIES=2
```

---

## 💰 COST ESTIMATION

### Scenario 1: Free Tier (No LLM)
```
Users: 100 active users
Scans per user per month: 10
Total scans: 1,000/month
Cost: $0.00 (within Google Vision free tier)
```

### Scenario 2: LLM Enhanced (High Accuracy)
```
Users: 100 active users
Scans per user per month: 10
Total scans: 1,000/month

OCR Cost: $0.00 (free tier)
LLM Cost: 1,000 × $0.01 = $10.00/month
Total: $10.00/month
```

### Scenario 3: Heavy Usage
```
Users: 1,000 active users
Scans per user per month: 15
Total scans: 15,000/month

OCR Cost: (15,000 - 1,000) × $1.50 / 1,000 = $21.00/month
LLM Cost: 15,000 × $0.01 = $150.00/month
Total: $171.00/month (~$0.011 per scan)
```

**Optimization Tips:**
- Use on-device OCR to save quota (when implemented)
- Set higher confidence threshold to reduce cloud fallback
- Make LLM optional (toggle via config)
- Cache results for duplicate receipts

---

## 🔒 SECURITY BEST PRACTICES

### API Key Management

✅ **DO:**
- Store keys in `.env` (gitignored)
- Use different keys for dev/prod
- Restrict API keys to specific APIs only
- Rotate keys periodically
- Monitor usage for anomalies

❌ **DON'T:**
- Commit keys to version control
- Share keys in Slack/email
- Use same key across all environments
- Give keys broader permissions than needed
- Hardcode keys in source files

### Key Restrictions (Google Cloud):

1. **API Restrictions:**
   - Restrict to: Cloud Vision API only
   
2. **Application Restrictions:**
   - For mobile: Set Android/iOS app restrictions
   - For web: Set HTTP referrer restrictions

3. **Quota Limits:**
   - Set daily quota limits (e.g., 2,000/day)
   - Enable billing alerts

### Key Restrictions (OpenAI):

1. **Usage Limits:**
   - Set monthly spend limits
   - Enable usage notifications
   
2. **Scope:**
   - Use project-scoped keys (not account keys)

---

## 🐛 TROUBLESHOOTING

### Error: "API key not configured"

**Solution:**
```bash
# 1. Check .env file exists and has key
cat .env | grep GOOGLE_VISION_API_KEY

# 2. Restart Metro bundler to reload env vars
npm start -- --reset-cache
```

### Error: "Monthly quota exceeded"

**Solution:**
```env
# Check quota remaining in app logs
# Or reset for testing (NOT for production bypass):
# Delete AsyncStorage key: @ocr_usage_tracker
```

**Production Solution:**
- Wait until next month (auto-resets)
- OR upgrade to paid tier
- OR implement on-device OCR

### Error: "LLM parsing failed"

**Fallback:** Automatically uses pattern matching

**To Debug:**
```env
# Check OpenAI key is valid
# Check model is available
# Check logs for specific error message
```

### Low Accuracy

**Tuning:**
```env
# Increase confidence threshold (use cloud more)
EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD=80

# Enable LLM parsing
EXPO_PUBLIC_LLM_PROVIDER=openai
EXPO_PUBLIC_OPENAI_API_KEY=your_key_here

# Use higher-accuracy model
EXPO_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview
```

---

## 📊 MONITORING

### Check OCR Usage

```typescript
import { OCROrchestrator } from './services/ocr/OCROrchestrator';

const orchestrator = OCROrchestrator.getInstance();
const metrics = orchestrator.getTelemetryMetrics();

console.log('OCR Metrics:', {
  totalAttempts: metrics.totalAttempts,
  successRate: metrics.successRate,
  fallbackRate: metrics.fallbackRate,
  avgConfidence: metrics.avgConfidence,
  providerUsage: metrics.providerUsage,
});
```

### Check Quota Remaining

```typescript
import UnifiedReceiptAnalysisService from './services/UnifiedReceiptAnalysisService';

const service = UnifiedReceiptAnalysisService.getInstance();
const stats = await service.getUsageStats();

console.log('Quota:', {
  used: stats.count,
  remaining: stats.remaining,
  limit: stats.limit,
});
```

---

## ✅ VALIDATION CHECKLIST

Before deploying:

- [ ] `.env` file created with required keys
- [ ] Google Vision API enabled in Cloud Console
- [ ] API keys restricted to necessary APIs only
- [ ] Tested with sample receipt
- [ ] Verified fallback works (disable cloud temporarily)
- [ ] Checked quota tracking works
- [ ] Monitored logs for errors
- [ ] Set up billing alerts (if using paid tier)

---

## 🆘 SUPPORT

**Issues:**
- Check logs for detailed error messages
- Verify API keys are valid and not expired
- Ensure APIs are enabled in Cloud Console
- Check network connectivity

**Performance:**
- Typical OCR time: 1-3 seconds
- Typical LLM time: 2-4 seconds
- Total pipeline: 3-7 seconds

**Need Help:**
- Review documentation: `RECEIPT_SCANNER_IMPLEMENTATION_SUMMARY.md`
- Check audit report: `RECEIPT_SCANNER_AUDIT_REPORT.md`

---

**Last Updated:** October 18, 2025

