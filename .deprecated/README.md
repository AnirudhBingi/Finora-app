# 📦 DEPRECATED CODE

**Date:** October 18, 2025  
**Reason:** Consolidation into unified architecture  
**Audit Reference:** `RECEIPT_SCANNER_AUDIT_REPORT.md`

---

## ⚠️ WARNING

**These files are DEPRECATED and should NOT be used.**

They are kept here temporarily for:
1. Emergency rollback capability
2. Reference during migration
3. Audit trail

**Deletion Schedule:** After 1 week of stable production (October 25, 2025)

---

## 📁 DEPRECATED FILES

### UniversalReceiptAnalysisService.ts
**Original Location:** `src/services/UniversalReceiptAnalysisService.ts`  
**Reason:** Features consolidated into `src/services/UnifiedReceiptAnalysisService.ts`  
**Last Used:** Never (was orphaned, not in navigation)  
**Can Delete:** After verifying UnifiedService works

### UniversalReceiptScanScreen.tsx
**Original Location:** `src/screens/UniversalReceiptScanScreen.tsx`  
**Reason:** Not in navigation, features to be merged into ReceiptScanScreen.tsx  
**Last Used:** Never (orphaned)  
**Can Delete:** After UI consolidation complete

### UniversalReceiptParser.ts
**Original Location:** `src/services/UniversalReceiptParser.ts`  
**Reason:** Features consolidated into LLMSemanticParser  
**Last Used:** Only by UniversalReceiptAnalysisService (also deprecated)  
**Can Delete:** After verifying LLMSemanticParser works

---

## 🔄 RESTORATION PROCEDURE

If you need to restore these files:

```bash
# 1. Copy file back
cp .deprecated/UniversalReceiptAnalysisService.ts src/services/

# 2. Update imports (if needed)
# 3. Test thoroughly
# 4. Deploy
```

---

## 🗑️ DELETION SCHEDULE

**After 1 Week of Stable Production:**
- Date: October 25, 2025
- Verify: No production issues
- Action: Delete this entire `.deprecated/` folder

---

**Created:** October 18, 2025  
**Review Date:** October 25, 2025

