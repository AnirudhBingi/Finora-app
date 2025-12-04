# 🔧 RECEIPT SCANNER - OPERATIONS RUNBOOK

**For:** DevOps, SRE, Support Teams  
**Version:** 2.0 (Unified Architecture)  
**Last Updated:** October 18, 2025

---

## 🎯 QUICK REFERENCE

### Health Check:
```typescript
import { OCROrchestrator } from './services/ocr/OCROrchestrator';
import { ReceiptScanningTelemetry } from './services/ReceiptScanningTelemetry';

// Check OCR health
const orchestrator = OCROrchestrator.getInstance();
const metrics = orchestrator.getTelemetryMetrics();
console.log('Success Rate:', metrics?.successRate + '%');

// Check telemetry
const telemetry = ReceiptScanningTelemetry.getInstance();
const stats = await telemetry.getMetrics();
console.log('Needs Edit Rate:', stats.percentNeedingEdits + '%');
```

### Emergency Contacts:
- **OCR Issues:** Check Google Cloud Console
- **LLM Issues:** Check OpenAI Usage Dashboard
- **App Issues:** Check Firebase Console

---

## 🚨 INCIDENT RESPONSE

### Scenario 1: High Error Rate (>10%)

**Symptoms:**
- Many failed scans
- Users report "OCR failed" errors
- Telemetry shows low success rate

**Diagnosis:**
```typescript
// Check provider health
const orchestrator = OCROrchestrator.getInstance();
const metrics = orchestrator.getTelemetryMetrics();

console.log('Provider usage:', metrics.providerUsage);
console.log('Fallback rate:', metrics.fallbackRate + '%');
console.log('Success rate:', metrics.successRate + '%');
```

**Common Causes:**
1. **Google Vision API quota exceeded**
   - Check: Google Cloud Console → Vision API → Quota
   - Fix: Wait for monthly reset OR upgrade to paid tier
   
2. **API key invalid/expired**
   - Check: Test API key manually
   - Fix: Regenerate key, update `.env`
   
3. **Network issues**
   - Check: Device connectivity
   - Fix: Verify cloud fallback is enabled

**Resolution:**
```env
# Temporary: Disable cloud OCR if quota exceeded
EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK=false

# Enable pattern matching fallback
EXPO_PUBLIC_LLM_SKIP=true
```

---

### Scenario 2: Low Accuracy (<80%)

**Symptoms:**
- Users report incorrect extraction
- High edit rate (>50%)
- Low confidence scores

**Diagnosis:**
```typescript
const telemetry = ReceiptScanningTelemetry.getInstance();
const stats = await telemetry.getMetrics();

console.log('Avg Confidence:', stats.avgConfidence + '%');
console.log('Percent Needing Edits:', stats.percentNeedingEdits + '%');
console.log('Avg Image Quality:', stats.avgImageQuality + '%');
```

**Common Causes:**
1. **Poor image quality**
   - Check: `avgImageQuality` < 70
   - Fix: Improve user guidance (better lighting, hold steady)
   
2. **LLM not enabled**
   - Check: `EXPO_PUBLIC_OPENAI_API_KEY` set?
   - Fix: Enable LLM parsing for +5-10% accuracy
   
3. **Confidence threshold too low**
   - Check: `EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD`
   - Fix: Increase to use cloud more (e.g., 80 vs 75)

**Resolution:**
```env
# Enable LLM for higher accuracy
EXPO_PUBLIC_OPENAI_API_KEY=your_key_here
EXPO_PUBLIC_OPENAI_MODEL=gpt-4-turbo-preview

# Use cloud OCR more aggressively
EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD=80
```

---

### Scenario 3: Slow Processing (>10s)

**Symptoms:**
- Users report long waits
- Timeout errors
- Poor UX

**Diagnosis:**
```typescript
const telemetry = ReceiptScanningTelemetry.getInstance();
const stats = await telemetry.getMetrics();

console.log('Avg Processing Time:', stats.avgProcessingTime + 'ms');
console.log('P95:', stats.processingTimePercentiles.p95 + 'ms');
console.log('P99:', stats.processingTimePercentiles.p99 + 'ms');
```

**Common Causes:**
1. **LLM enabled (adds 2-4s)**
   - Expected: Cloud OCR (1-3s) + LLM (2-4s) = 3-7s total
   - Fix: Disable LLM if speed critical
   
2. **Large images**
   - Check: Image preprocessing
   - Fix: Ensure resize is enabled (max 1600px)
   
3. **Network latency**
   - Check: Network connection quality
   - Fix: Use on-device OCR when available

**Resolution:**
```env
# Disable LLM for faster processing
EXPO_PUBLIC_LLM_SKIP=true

# Use pattern matching (faster, slightly less accurate)
```

---

### Scenario 4: Quota Exceeded

**Symptoms:**
- "Monthly limit reached" message
- OCR unavailable
- Falls back to manual entry

**Diagnosis:**
```typescript
import OCRUsageTracker from './services/OCRUsageTracker';

const tracker = OCRUsageTracker.getInstance();
const stats = await tracker.getUsageStats();

console.log('Usage:', stats.count + '/' + stats.limit);
console.log('Remaining:', stats.remaining);
console.log('Status:', stats.status);
```

**Solutions:**

**Option 1: Wait for Reset (Free)**
- Resets automatically on 1st of month
- Users can manually enter receipts

**Option 2: Upgrade to Paid Tier**
- $1.50 per 1,000 requests after free tier
- Enable billing in Google Cloud Console

**Option 3: Implement On-Device OCR**
- See: `OnDeviceOCRProvider.ts` comments
- Unlimited, free, offline
- Requires native module

**Option 4: Reduce Usage**
```env
# Disable cloud fallback (use on-device only)
EXPO_PUBLIC_OCR_ENABLE_CLOUD_FALLBACK=false

# Increase on-device confidence threshold (use cloud less)
EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD=60
```

---

## 📊 MONITORING DASHBOARDS

### Key Metrics to Track:

#### 1. Success Rate
**Target:** >90%  
**Alert:** <80%  
**Critical:** <70%

**Query:**
```typescript
const metrics = orchestrator.getTelemetryMetrics();
if (metrics.successRate < 80) {
  // Alert team
}
```

---

#### 2. Confidence Distribution
**Target:** >50% in 85-100% confidence range  
**Alert:** >30% in 0-70% range

**Query:**
```typescript
const telemetry = ReceiptScanningTelemetry.getInstance();
const stats = await telemetry.getMetrics();
console.log('Confidence Distribution:', stats.confidenceDistribution);
```

---

#### 3. Edit Rate
**Target:** <30%  
**Alert:** >50%  
**Critical:** >70%

**Indicates:** Accuracy issues if edit rate is high

---

#### 4. Processing Time
**Target:** P95 < 5s (without LLM), P95 < 8s (with LLM)  
**Alert:** P95 > 10s

---

#### 5. Provider Fallback Rate
**Target:** <20%  
**Alert:** >50%

**High fallback = on-device not working well**

---

## 🔧 COMMON MAINTENANCE TASKS

### Task: Update OCR Provider

**When:** Adding new provider or changing preference

**Steps:**
1. Create provider class implementing `IOCRProvider`
2. Register in `OCROrchestrator.initializeProviders()`
3. Update provider order in `.env`:
   ```env
   EXPO_PUBLIC_OCR_PROVIDER_ORDER=new-provider,google-vision
   ```
4. Test thoroughly
5. Deploy

---

### Task: Tune Confidence Thresholds

**When:** Optimizing cost vs accuracy trade-off

**Current Defaults:**
```env
EXPO_PUBLIC_OCR_ONDEVICE_CONFIDENCE_THRESHOLD=75
EXPO_PUBLIC_OCR_MIN_CONFIDENCE=50
```

**Tuning Guide:**

| Scenario | On-Device Threshold | Impact |
|----------|---------------------|--------|
| **Cost-conscious** | 60-70 | More on-device, less cloud → lower cost, lower accuracy |
| **Accuracy-focused** | 80-90 | More cloud fallback → higher cost, higher accuracy |
| **Balanced** | 75 | Good balance (default) |

**Change Process:**
1. Update `.env`
2. Restart app
3. Monitor telemetry for 1 week
4. Adjust if needed

---

### Task: Reset OCR Quota (Testing Only)

**WARNING:** This is for testing only. Do NOT use to bypass quotas in production.

**Steps:**
```typescript
import OCRUsageTracker from './services/OCRUsageTracker';

const tracker = OCRUsageTracker.getInstance();
await tracker.manualReset();
console.log('✅ Quota reset');
```

---

### Task: Export Active Learning Data

**When:** Monthly or quarterly for model improvement

**Steps:**
```typescript
import { ActiveLearningService } from './services/ActiveLearningService';

const service = ActiveLearningService.getInstance();
const exportData = await service.exportForTraining();

// Save to file or send to training pipeline
console.log(exportData);
```

**Use:** Train custom models or improve prompts

---

### Task: Clear Telemetry Data

**When:** Testing or privacy compliance

**Steps:**
```typescript
import { ReceiptScanningTelemetry } from './services/ReceiptScanningTelemetry';

const telemetry = ReceiptScanningTelemetry.getInstance();
await telemetry.clearTelemetry();
console.log('✅ Telemetry cleared');
```

---

## 🔍 DEBUGGING GUIDE

### Debug Mode:

Enable detailed logging:
```typescript
// In your code or via console:
console.log('OCR Orchestrator Telemetry:', orchestrator.getTelemetry());
console.log('Scanning Metrics:', await telemetry.getMetrics());
console.log('Active Learning Metrics:', await activeLearning.getMetrics());
```

### Common Issues:

#### "Provider not available"
- Check API keys in `.env`
- Verify APIs enabled in cloud console
- Check network connectivity

#### "Low confidence" warnings
- Check image quality scores
- Verify OCR provider working
- Consider enabling LLM parsing

#### "Validation errors"
- Check totals math
- Verify line items
- Review validation issues array

#### "Timeout errors"
- Increase timeout in config
- Check network speed
- Consider using on-device OCR

---

## 📈 PERFORMANCE BENCHMARKS

### Expected Performance:

| Component | Target | Alert If |
|-----------|--------|----------|
| **Image Quality Check** | <200ms | >500ms |
| **Preprocessing** | <300ms | >1s |
| **On-Device OCR** | <1s | >3s |
| **Cloud OCR** | 1-3s | >5s |
| **Layout Segmentation** | <100ms | >500ms |
| **LLM Parsing** | 2-4s | >10s |
| **Validation** | <50ms | >200ms |
| **Total (cloud+LLM)** | 3-7s | >12s |

### Optimization Tips:

**For Speed:**
- Disable LLM (use pattern matching)
- Use on-device OCR
- Reduce image size

**For Accuracy:**
- Enable LLM parsing
- Use cloud OCR
- Increase confidence thresholds

**For Cost:**
- Use on-device OCR
- Increase on-device confidence threshold
- Cache results

---

## 🔐 SECURITY CHECKLIST

### API Key Management:
- [ ] Keys stored in `.env` (gitignored)
- [ ] Different keys for dev/staging/prod
- [ ] Keys restricted to specific APIs
- [ ] Rotation schedule defined
- [ ] Usage monitoring enabled
- [ ] Billing alerts configured

### Privacy Compliance:
- [ ] User consent flow implemented
- [ ] PII redaction working
- [ ] Data deletion capability
- [ ] Privacy policy updated
- [ ] GDPR compliance (if EU users)

---

## 📞 ESCALATION PATH

### Level 1: User Support
- Guide users through better photo capture
- Help with manual entry
- Check if quota exceeded

### Level 2: Engineering
- Review telemetry for patterns
- Check provider health
- Tune thresholds

### Level 3: Vendor Support
- Google Vision API issues
- OpenAI API issues
- Billing problems

---

## ✅ PRE-DEPLOYMENT CHECKLIST

Before deploying new changes:

- [ ] All smoke tests pass
- [ ] Integration tests pass
- [ ] E2E tests pass
- [ ] Staging environment tested
- [ ] Configuration validated
- [ ] API keys verified
- [ ] Rollback plan ready
- [ ] Team notified
- [ ] Monitoring dashboards ready
- [ ] Documentation updated

---

## 🎯 SLA TARGETS

- **Availability:** 99.5% (excluding planned maintenance)
- **Success Rate:** >90%
- **P95 Processing Time:** <8s (with LLM), <5s (without LLM)
- **Error Rate:** <5%

---

**Runbook Version:** 2.0  
**Architecture Version:** Unified  
**Next Review:** Monthly

