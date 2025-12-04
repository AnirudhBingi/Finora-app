# 🎬 RECEIPT SCANNER - DEMO SCRIPT

**For:** Testing end-to-end functionality  
**Duration:** 15-20 minutes  
**Version:** 2.0 (Unified Architecture)

---

## 🎯 OBJECTIVE

Test the complete receipt scanning pipeline with:
1. **Good quality receipt** (should achieve 90%+ confidence)
2. **Mediocre quality receipt** (should trigger user review)
3. **Poor quality receipt** (should provide helpful feedback)

---

## 🛠️ SETUP

### Prerequisites:
```bash
# 1. Install dependencies (if not already)
npm install

# 2. Ensure .env is configured
cat .env | grep GOOGLE_VISION_API_KEY
cat .env | grep OPENAI_API_KEY  # Optional

# 3. Start app
npm start -- --reset-cache
```

### Test Images:
Prepare 3 receipt images:
- **Good:** Clear, well-lit, focused Walmart/Target receipt
- **Mediocre:** Slightly faded or small text
- **Poor:** Very faded thermal receipt or blurry image

---

## 📝 TEST CASE 1: HIGH-QUALITY RECEIPT

### Expected Result: 90%+ confidence, minimal edits needed

### Steps:
1. Open app
2. Navigate to: **Billchop → Scan Receipt** (or wherever mapped)
3. **Take photo** of high-quality receipt OR upload from gallery
4. Wait for processing (3-7 seconds with LLM, 1-3 seconds without)

### Verify:
- ✅ Quality check passes (green indicator)
- ✅ OCR extracts text (preview shown)
- ✅ Merchant name correct
- ✅ Date extracted correctly
- ✅ All items listed with prices
- ✅ Subtotal, tax, tip, total all correct
- ✅ Overall confidence 85%+
- ✅ Validation: "No issues" or minimal warnings
- ✅ Math checks out (subtotal + tax + tip = total)

### Check Logs:
```
🎯 [UnifiedAnalysis] Starting receipt analysis pipeline...
📊 STEP 1: Quality Check...
   Quality: 92/100 (PASS)
🎨 STEP 2: Preprocessing...
   Time: 285ms
📖 STEP 3: OCR Extraction...
   Provider: google-vision
   Confidence: 94%
   Blocks: 47
🔍 STEP 4: Layout Segmentation...
   Regions: 4 (Header ✓, Items ✓, Totals ✓, Meta ✓)
🤖 STEP 5: Semantic Parsing...
   Strategy: llm-semantic
   Merchant: "Walmart"
   Total: $23.45
   Items: 8
   Confidence: 92%
✅ STEP 6: Validation...
   Valid: true
   Issues: 0
   Confidence: 95%
🎉 [UnifiedAnalysis] Complete in 4,523ms
   Confidence: 93%
   Needs Review: No
```

### Success Criteria:
- [ ] Merchant extracted correctly
- [ ] Date in YYYY-MM-DD format
- [ ] All items present with correct prices
- [ ] Totals match (±$0.02)
- [ ] Confidence 85%+
- [ ] No validation errors
- [ ] Processing time <8s

**If Failed:** Check API keys, network, logs

---

## 📝 TEST CASE 2: MEDIOCRE-QUALITY RECEIPT

### Expected Result: 60-80% confidence, user review recommended

### Steps:
1. Use slightly faded or small-text receipt
2. Follow same capture process as Test Case 1
3. Observe quality warnings
4. Verify edit UI is accessible

### Verify:
- ⚠️ Quality check warns (yellow indicator)
- ✅ OCR still works (fallback to cloud if on-device fails)
- ⚠️ Some fields may be incorrect
- ⚠️ Confidence 60-80%
- ⚠️ "User review recommended" message
- ✅ Can edit all fields
- ✅ Suggestions provided for uncertain fields

### Check Logs:
```
📊 STEP 1: Quality Check...
   Quality: 65/100 (PASS but warnings)
   Issues: Image could be sharper, Low contrast
📖 STEP 3: OCR Extraction...
   Provider: on-device → google-vision (fallback)
   Fallback reason: Low confidence (68%)
🤖 STEP 5: Semantic Parsing...
   Confidence: 72%
✅ STEP 6: Validation...
   Issues: 2 warnings
🎉 [UnifiedAnalysis] Complete
   Confidence: 70%
   Needs Review: Yes ⚠️
```

### User Action:
- Review extracted data
- Correct merchant name if wrong
- Verify items
- Confirm total
- Save

### Success Criteria:
- [ ] Quality warnings shown
- [ ] OCR fallback triggered correctly
- [ ] Data extracted (may need edits)
- [ ] Edit UI accessible
- [ ] Confidence 60-80%
- [ ] needsUserReview = true
- [ ] User can save after editing

**If Failed:** Check fallback logic, validation thresholds

---

## 📝 TEST CASE 3: POOR-QUALITY RECEIPT

### Expected Result: <50% confidence OR quality check fails, helpful guidance provided

### Steps:
1. Use very faded thermal receipt OR very blurry image
2. Attempt capture
3. Observe quality feedback
4. Follow suggestions to retake

### Verify:
- 🔴 Quality check fails or warns (red indicator)
- 💡 Helpful suggestions shown:
  - "Use better lighting"
  - "Hold camera steady"
  - "Move closer"
- ✅ Can retake photo
- ⚠️ If proceeding, OCR may fail
- ✅ Fallback to manual entry template works

### Check Logs:
```
📊 STEP 1: Quality Check...
   Quality: 38/100 (FAIL)
   Issues: Image too dark, Image is blurry
⚠️ Image quality too poor for OCR - using template
📋 [UnifiedAnalysis] Returning template (reason: quality_too_low)
```

### User Action:
- See helpful tips
- **Retake photo** with better lighting/focus
- OR proceed with manual entry

### Success Criteria:
- [ ] Quality issues detected
- [ ] Helpful suggestions provided
- [ ] Can retake photo
- [ ] Fallback template loads
- [ ] Manual entry possible
- [ ] No crashes or errors

**If Failed:** Check quality checker, threshold settings

---

## 📊 TEST CASE 4: OFFLINE MODE

### Expected Result: On-device OCR attempts, graceful fallback when unavailable

### Steps:
1. **Enable airplane mode** OR set `offline: true` in options
2. Scan receipt
3. Observe provider selection

### Verify:
- 📱 Attempts on-device OCR first
- ⚠️ Falls back gracefully if on-device not implemented
- ✅ Shows "offline mode" message
- ✅ Pattern matching fallback works

### Check Logs:
```
🎯 [OCROrchestrator] Starting OCR session
   Offline mode: true
   Preferred providers: on-device
📖 [OCROrchestrator] Attempting provider: on-device
⚠️ [OnDevice] Using placeholder implementation
🔄 [UnifiedAnalysis] Using pattern-based fallback parsing...
```

### Success Criteria:
- [ ] Respects offline mode
- [ ] Only attempts on-device providers
- [ ] Graceful fallback to pattern matching
- [ ] No network errors
- [ ] User can still enter data manually

---

## 📊 TEST CASE 5: QUOTA EXCEEDED

### Expected Result: Graceful degradation, manual entry available

### Steps:
1. **Simulate quota exceeded:**
   ```typescript
   import OCRUsageTracker from './services/OCRUsageTracker';
   const tracker = OCRUsageTracker.getInstance();
   // Record 1005 uses (exceeds 1000 limit)
   for (let i = 0; i < 1005; i++) {
     await tracker.recordOCRUsage();
   }
   ```
2. Attempt to scan receipt
3. Observe quota message

### Verify:
- ⚠️ "Monthly quota exceeded" message
- 📅 Shows next reset date
- ✅ Fallback template loads
- ✅ Manual entry still works
- ✅ Graceful user experience

### Cleanup:
```typescript
await tracker.manualReset(); // Reset for continued testing
```

### Success Criteria:
- [ ] Quota check prevents API call
- [ ] Clear message to user
- [ ] Manual entry available
- [ ] No errors or crashes
- [ ] Reset date shown

---

## 📊 TEST CASE 6: VALIDATION & AUTO-FIX

### Expected Result: Detects math errors, suggests fixes

### Test Data:
Create receipt with intentional math error:
- Subtotal: $10.00
- Tax: $1.00
- Tip: $2.00
- Total: **$20.00** ❌ (should be $13.00)

### Verify:
- ❌ Validation detects error
- 💡 Suggests fix: "Recalculate total: $20.00 → $13.00"
- ✅ Can apply auto-fix
- ✅ After fix, validation passes

### Check Logs:
```
✅ STEP 6: Validation...
   Valid: false
   Issues: 1 error
   Error: Subtotal + Tax + Tip ≠ Total (13.00 vs 20.00, diff: $7.00)
   Suggested fix available: Recalculate total
```

### Success Criteria:
- [ ] Math error detected
- [ ] Clear error message
- [ ] Suggested fix provided
- [ ] Fix is accurate
- [ ] Can apply fix easily

---

## 📊 TELEMETRY VERIFICATION

### After Running All Tests:

```typescript
import { ReceiptScanningTelemetry } from './services/ReceiptScanningTelemetry';
import { OCROrchestrator } from './services/ocr/OCROrchestrator';

// Get scanning metrics
const telemetry = ReceiptScanningTelemetry.getInstance();
const metrics = await telemetry.getMetrics();

console.log('Total Scans:', metrics.totalScans);
console.log('Success Rate:', metrics.successRate + '%');
console.log('Avg Confidence:', metrics.avgConfidence + '%');
console.log('Fallback Rate:', metrics.fallbackRate + '%');

// Get OCR metrics
const orchestrator = OCROrchestrator.getInstance();
const ocrMetrics = orchestrator.getTelemetryMetrics();

console.log('Provider Usage:', ocrMetrics.providerUsage);
```

### Expected Results:
- Total scans: 5-6 (number of tests run)
- Success rate: 60-80% (some intentionally fail)
- Provider usage: Mostly Google Vision (on-device not implemented yet)
- Fallback rate: 20-40%

---

## 🎓 DEMO PRESENTATION SCRIPT

### For Stakeholders (5 minutes):

**1. Introduction (30s)**
> "Our new unified receipt scanner uses AI to automatically extract merchant, items, and totals from receipt photos with 90-98% accuracy."

**2. Live Demo - Good Receipt (2 min)**
> "Watch as I scan this Walmart receipt... [capture]"
> "In 3-4 seconds, it extracted the merchant, date, all 8 items, and calculated the correct total."
> "Notice the confidence score: 93% - very high accuracy."

**3. Show Validation (1 min)**
> "The system also validates the math: items add up to subtotal, and subtotal + tax + tip equals the total."
> "If there's an error, it suggests fixes automatically."

**4. Show Fallbacks (1 min)**
> "If OCR fails or quota is exceeded, users can still enter data manually."
> "The system gracefully degrades - always usable, never blocks the user."

**5. Show Metrics (30s)**
> "We track accuracy, processing time, and user edits to continuously improve."
> [Show telemetry dashboard]

---

## ✅ ACCEPTANCE CRITERIA

### Overall Demo Success:
- [ ] All 6 test cases pass
- [ ] Good receipt: 90%+ confidence
- [ ] Mediocre receipt: 60-80% confidence, user review works
- [ ] Poor receipt: Quality feedback shown, fallback works
- [ ] Offline mode: Graceful degradation
- [ ] Quota exceeded: Clear message, manual entry available
- [ ] Validation: Detects errors, suggests fixes
- [ ] Telemetry: Metrics collected correctly
- [ ] No crashes or critical errors
- [ ] User experience smooth and intuitive

### Performance:
- [ ] Processing time <8s (with LLM) or <5s (without)
- [ ] UI responsive during processing
- [ ] Error messages clear and helpful
- [ ] Confidence indicators visible and accurate

---

## 🐛 COMMON ISSUES & SOLUTIONS

### Issue: "API key not configured"
**Fix:** Add keys to `.env`, restart Metro

### Issue: "No text detected"
**Fix:** Check image quality, retake photo

### Issue: "Validation errors"
**Expected:** Some receipts have math errors - suggests fixes

### Issue: "Processing timeout"
**Fix:** Increase timeout in config OR disable LLM

---

## 📞 SUPPORT

**Questions:** Review `RECEIPT_SCANNER_IMPLEMENTATION_SUMMARY.md`  
**Configuration:** See `RECEIPT_SCANNER_ENVIRONMENT_CONFIG.md`  
**Operations:** See `RECEIPT_SCANNER_OPERATIONS_RUNBOOK.md`  
**Audit Details:** See `RECEIPT_SCANNER_AUDIT_REPORT.md`

---

**Demo Script Version:** 1.0  
**Last Updated:** October 18, 2025  
**Next Review:** After user testing feedback

