# 🔧 SPLIT ENHANCEMENT - FINAL INTEGRATION PLAN

**Date:** 2025-10-10  
**Status:** Ready for Integration  
**Approach:** Leverage existing infrastructure, avoid duplication

---

## ✅ EXISTING INFRASTRUCTURE ANALYSIS

### **Receipt Scanner (Already Implemented)**
**File:** `src/services/ReceiptAnalysisService.ts` & `src/screens/ReceiptScanScreen.tsx`

**What's Already There:**
- ✅ Item separation (`ReceiptItem` interface with `splitWith` array)
- ✅ Price detection per item
- ✅ Tax and tip fields in `ReceiptData`
- ✅ Manual entry fallback
- ✅ Item selection and editing
- ✅ Split modal (`splitType: 'equal' | 'custom'`)
- ⚠️ **Missing:** Item-based splitting UI, tax/tip distribution logic

**What We'll Add:**
- ✅ Enhanced `ItemBasedSplitSelector` component (already created)
- ✅ `TaxTipCalculator` component (already created)
- ✅ Update `ReceiptData` interface to include `subtotal`
- ✅ Wire item-level participant selection

### **Dashboard (Already Wired)**
**File:** `src/screens/DashboardScreen.tsx`

**What's Already There:**
- ✅ `splitBillAction` - navigates to `SplitBill`
- ✅ `captureAction` - navigates to `ReceiptScan`
- ✅ `settleUpAction` - navigates to `Split` (SettleUp)
- ✅ `splitActions` array for Quick Action Grid
- ✅ Comprehensive balance card with split metrics
- ✅ Navigation already wired

**What We'll Add:**
- ✅ Template quick access in split section
- ✅ Active reminders indicator
- ✅ Smart split suggestions

---

## 🎯 INTEGRATION STRATEGY

### **Phase 1: Enhance Existing Receipt Scanner** 
**Priority:** HIGH (Leverages existing infrastructure)

#### **Step 1A: Update ReceiptAnalysisService**
```typescript
// File: src/services/ReceiptAnalysisService.ts

// UPDATE ReceiptData interface (line 13-20)
export interface ReceiptData {
  merchant: string;
  date: string;
  subtotal: number;  // ADD THIS
  total: number;
  tax: number;
  tip: number;
  items: ReceiptItem[];
  // ADD THESE
  taxDistribution?: 'proportional' | 'exclude' | 'equal';
  tipDistribution?: 'proportional' | 'exclude' | 'equal';
}

// UPDATE analyzeReceipt method (line 36-84)
// Calculate subtotal
const subtotal = total - tax - tip;

const smartTemplate: ReceiptData = {
  merchant: "Receipt Store",
  date: new Date().toISOString().split("T")[0],
  subtotal: 0,  // ADD
  total: 0,
  tax: 0,
  tip: 0,
  items: [...],
  taxDistribution: 'proportional',  // ADD
  tipDistribution: 'proportional',  // ADD
};
```

#### **Step 1B: Enhance ReceiptScanScreen**
```typescript
// File: src/screens/ReceiptScanScreen.tsx

// ADD IMPORTS (after line 36)
import ItemBasedSplitSelector, { ItemSplit } from '../components/ItemBasedSplitSelector';
import TaxTipCalculator, { TaxTipConfig } from '../components/TaxTipCalculator';

// UPDATE STATE (after line 84)
const [splitMode, setSplitMode] = useState<'equal' | 'item-based'>('equal');
const [taxTipConfig, setTaxTipConfig] = useState<TaxTipConfig>({
  subtotal: 0,
  tax: 0,
  tip: 0,
  total: 0,
  taxDistribution: 'proportional',
  tipDistribution: 'proportional',
});

// CONVERT receiptData.items to ItemSplit format
const convertToItemSplits = (items: ReceiptItem[]): ItemSplit[] => {
  return items.map(item => ({
    itemId: item.id,
    itemName: item.name,
    itemPrice: item.price,
    selectedParticipants: item.splitWith || [],
    quantityPerPerson: item.splitWith.reduce((acc, userId) => {
      acc[userId] = item.quantity || 1;
      return acc;
    }, {} as Record<string, number>),
    category: item.category,
  }));
};

// ADD UI SECTION (after items list, before save - around line 700)
{/* Split Mode Toggle */}
<View style={styles.splitModeSelector}>
  <Text style={styles.sectionTitle}>Split Method</Text>
  <View style={styles.toggleButtons}>
    <Pressable 
      onPress={() => setSplitMode('equal')}
      style={[styles.toggleButton, splitMode === 'equal' && styles.toggleButtonActive]}
    >
      <Text>Equal Split</Text>
    </Pressable>
    <Pressable 
      onPress={() => setSplitMode('item-based')}
      style={[styles.toggleButton, splitMode === 'item-based' && styles.toggleButtonActive]}
    >
      <Text>By Item</Text>
    </Pressable>
  </View>
</View>

{/* Item-Based Splitting (Conditional) */}
{splitMode === 'item-based' && receiptData && (
  <ItemBasedSplitSelector
    items={convertToItemSplits(receiptData.items)}
    participants={selectedFriends.map(id => ({
      id,
      name: friends.find(f => f.id === id)?.name || 'Unknown'
    }))}
    onItemsChange={(items) => {
      // Update receiptData.items with new split assignments
      const updatedItems = receiptData.items.map((item, idx) => ({
        ...item,
        splitWith: items[idx]?.selectedParticipants || []
      }));
      setReceiptData({ ...receiptData, items: updatedItems });
    }}
  />
)}

{/* Tax & Tip Calculator */}
<TaxTipCalculator
  config={taxTipConfig}
  onChange={(config) => {
    setTaxTipConfig(config);
    if (receiptData) {
      setReceiptData({
        ...receiptData,
        subtotal: config.subtotal,
        tax: config.tax,
        tip: config.tip,
        total: config.total,
        taxDistribution: config.taxDistribution,
        tipDistribution: config.tipDistribution,
      });
    }
  }}
  participants={selectedFriends.length}
/>
```

### **Phase 2: Enhance SplitBillScreen**
**Priority:** HIGH (Add templates and reminders)

```typescript
// File: src/screens/SplitBillScreen.tsx

// ADD IMPORTS (after line 39)
import splitTemplateService, { SplitTemplate } from '../services/splitTemplateService';
import paymentReminderService from '../services/paymentReminderService';
import TaxTipCalculator, { TaxTipConfig } from '../components/TaxTipCalculator';
import TemplateQuickAccess from '../components/TemplateQuickAccess';
import ReminderConfig from '../components/ReminderConfig';

// ADD STATE (after line 129)
const [templates, setTemplates] = useState<SplitTemplate[]>([]);
const [showTemplateManager, setShowTemplateManager] = useState(false);
const [enableReminder, setEnableReminder] = useState(false);
const [reminderDate, setReminderDate] = useState(() => {
  const date = new Date();
  date.setDate(date.getDate() + 3); // Default: 3 days from now
  return date;
});
const [taxTipConfig, setTaxTipConfig] = useState<TaxTipConfig>({
  subtotal: 0,
  tax: 0,
  tip: 0,
  total: 0,
  taxDistribution: 'proportional',
  tipDistribution: 'proportional',
});

// LOAD TEMPLATES (after line 237)
useEffect(() => {
  loadTemplateSuggestions();
}, [currentUser, category, selectedGroup, selectedFriends]);

const loadTemplateSuggestions = async () => {
  if (!currentUser?.id) return;
  
  const suggestions = await splitTemplateService.getTemplateSuggestions(
    currentUser.id,
    category,
    splitType === 'group' ? selectedGroup : undefined,
    selectedFriends
  );
  setTemplates(suggestions.slice(0, 5)); // Top 5 suggestions
};

const applyTemplate = async (template: SplitTemplate) => {
  setTitle(template.name);
  setSplitMethod(template.splitMethod);
  setSelectedFriends(template.participants);
  setCategory(template.category);
  
  if (template.splitMethod === 'custom' && template.amounts) {
    setSplitAmounts(template.amounts);
  } else if (template.splitMethod === 'percentage' && template.percentages) {
    setSplitPercentages(template.percentages);
  }
  
  if (template.groupId) {
    setSplitType('group');
    setSelectedGroup(template.groupId);
  }
  
  await splitTemplateService.applyTemplate(template.id);
  showBanner({ type: 'success', message: `Template "${template.name}" applied!` });
};

const saveAsTemplate = async () => {
  if (!currentUser?.id || !title) return;
  
  const templateId = await splitTemplateService.createTemplate(currentUser.id, {
    name: title,
    description: description,
    splitMethod,
    participants: selectedFriends,
    participantNames: selectedFriends.map(id => 
      friends.find(f => f.id === id)?.name || 'Unknown'
    ),
    amounts: splitMethod === 'custom' ? splitAmounts : undefined,
    percentages: splitMethod === 'percentage' ? splitPercentages : undefined,
    category,
    frequency: 'once',
    groupId: splitType === 'group' ? selectedGroup : undefined,
    isDefault: false,
  });
  
  if (templateId) {
    showBanner({ type: 'success', message: 'Template saved!' });
    loadTemplateSuggestions();
  }
};

// ADD UI (after category selection - around line 800)
{/* Template Quick Access */}
{templates.length > 0 && (
  <View style={{ marginBottom: 16 }}>
    <TemplateQuickAccess
      templates={templates}
      onApply={applyTemplate}
      onManage={() => setShowTemplateManager(true)}
    />
  </View>
)}

// ADD UI (after split method section - around line 1200)
{/* Tax & Tip Calculator (Optional Enhancement) */}
<View style={{ marginBottom: 16 }}>
  <Pressable onPress={() => setShowAdvanced(!showAdvanced)}>
    <Text>Advanced: Tax & Tip Breakdown</Text>
  </Pressable>
  {showAdvanced && (
    <TaxTipCalculator
      config={taxTipConfig}
      onChange={setTaxTipConfig}
      participants={selectedFriends.length}
    />
  )}
</View>

// ADD UI (before save button - around line 1290)
{/* Reminder Configuration */}
<ReminderConfig
  enabled={enableReminder}
  onToggle={setEnableReminder}
  date={reminderDate}
  onDateChange={setReminderDate}
  amount={parseFloat(amount)}
  currency="USD"
/>

// UPDATE handleSave (after line 335)
// Save as template option
if (isEditing === false && title && selectedFriends.length > 1) {
  Alert.alert(
    'Save as Template?',
    'Would you like to save this split configuration for future use?',
    [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', onPress: () => saveAsTemplate() }
    ]
  );
}

// Schedule reminders if enabled
if (enableReminder && !isEditing) {
  const splitters = getCurrentSplitters();
  for (const splitterId of splitters) {
    if (splitterId !== selectedPayer) {
      const userShare = calculateUserShare(expense, splitterId);
      
      await paymentReminderService.scheduleReminder({
        expenseId: expense.id,
        userId: splitterId,
        creditorId: selectedPayer,
        amount: userShare,
        currency: 'USD',
        reminderDate,
        urgency: 'gentle',
        autoRemind: true,
        frequency: 'once',
      });
    }
  }
}
```

### **Phase 3: Enhance Dashboard**
**Priority:** MEDIUM (Add visual indicators)

```typescript
// File: src/screens/DashboardScreen.tsx

// ADD IMPORTS (after line 32)
import splitTemplateService from '../services/splitTemplateService';
import paymentReminderService from '../services/paymentReminderService';

// ADD STATE (after line 59)
const [recentTemplates, setRecentTemplates] = useState<any[]>([]);
const [activeReminders, setActiveReminders] = useState<any[]>([]);

// LOAD DATA (after line 68)
useEffect(() => {
  if (currentUser?.id) {
    loadSplitEnhancements();
  }
}, [currentUser?.id]);

const loadSplitEnhancements = async () => {
  if (!currentUser?.id) return;
  
  // Load recent templates
  const templates = await splitTemplateService.getUserTemplates(currentUser.id);
  setRecentTemplates(templates.slice(0, 3));
  
  // Subscribe to reminders
  const unsub = paymentReminderService.subscribeToUserReminders(
    currentUser.id,
    setActiveReminders
  );
  
  return unsub;
};

// UPDATE splitBillAction (line 130)
const splitBillAction = {
  title: "Split Bill",
  subtitle: templates.length > 0 ? `${templates.length} templates` : "Create a split",
  icon: "git-branch" as keyof typeof Ionicons.glyphMap,
  color: "#06B6D4",
  onPress: () => navigation.navigate('SplitBill'),
  badge: activeReminders.length > 0 ? activeReminders.length : undefined,  // ADD
};

// ADD INDICATOR (in split section - after line 398)
{activeReminders.length > 0 && (
  <View style={styles.reminderBanner}>
    <Ionicons name="notifications" size={20} color={colors.warning} />
    <Text style={{ color: colors.warning }}>
      {activeReminders.length} payment reminder{activeReminders.length > 1 ? 's' : ''} active
    </Text>
    <Pressable onPress={() => navigation.navigate('SettleUp')}>
      <Text style={{ color: colors.primary, fontWeight: '600' }}>View</Text>
    </Pressable>
  </View>
)}
```

### **Phase 4: Enhance SettleUpScreen**
**Priority:** MEDIUM (Add reminder management)

```typescript
// File: src/screens/SettleUpScreen.tsx

// ADD IMPORTS (after line 18)
import paymentReminderService, { PaymentReminder } from '../services/paymentReminderService';

// ADD STATE (after line 48)
const [activeReminders, setActiveReminders] = useState<PaymentReminder[]>([]);

// SUBSCRIBE TO REMINDERS (after line 98)
useEffect(() => {
  if (currentUser?.id) {
    const unsub = paymentReminderService.subscribeToUserReminders(
      currentUser.id,
      setActiveReminders
    );
    return unsub;
  }
}, [currentUser]);

const handleSendReminder = async (userId: string, amount: number, creditorName: string) => {
  await paymentReminderService.sendGentleReminder(
    userId,
    currentUser!.id,
    creditorName,
    amount
  );
  Alert.alert('Reminder Sent', `A gentle reminder has been sent.`);
};

// ADD UI (after balance overview - around line 600)
{/* Active Reminders Section */}
{activeReminders.length > 0 && (
  <BoldCard style={{ marginTop: 16 }}>
    <Text style={styles.sectionTitle}>Payment Reminders</Text>
    {activeReminders.map(reminder => {
      const creditor = friends.find(f => f.id === reminder.creditorId);
      return (
        <View key={reminder.id} style={styles.reminderItem}>
          <View style={{ flex: 1 }}>
            <Text style={styles.reminderAmount}>
              ${reminder.amount.toFixed(2)} to {creditor?.name || 'Unknown'}
            </Text>
            <Text style={styles.reminderDate}>
              Due: {reminder.reminderDate.toLocaleDateString()}
            </Text>
          </View>
          <Pressable 
            onPress={() => paymentReminderService.cancelReminder(reminder.id)}
            style={styles.cancelButton}
          >
            <Ionicons name="close-circle" size={24} color={colors.error} />
          </Pressable>
        </View>
      );
    })}
  </BoldCard>
)}

{/* Send Reminder Buttons (in balance details) */}
{friendBalances.map(balance => (
  <View key={balance.friendId}>
    {/* existing balance display */}
    {balance.balance < 0 && (
      <Pressable 
        onPress={() => handleSendReminder(
          balance.friendId,
          Math.abs(balance.balance),
          balance.friendName
        )}
        style={styles.sendReminderButton}
      >
        <Ionicons name="notifications-outline" size={16} color={colors.primary} />
        <Text style={{ color: colors.primary, marginLeft: 8 }}>Send Reminder</Text>
      </Pressable>
    )}
  </View>
))}
```

---

## 📦 FILES TO MODIFY

### **New Files (Already Created):**
1. ✅ `src/services/splitTemplateService.ts`
2. ✅ `src/services/paymentReminderService.ts`
3. ✅ `src/components/ItemBasedSplitSelector.tsx`
4. ✅ `src/components/TaxTipCalculator.tsx`
5. ✅ `src/components/TemplateQuickAccess.tsx`
6. ✅ `src/components/ReminderConfig.tsx`

### **Files to Modify:**
1. ⏳ `src/services/ReceiptAnalysisService.ts` - Update interfaces
2. ⏳ `src/screens/ReceiptScanScreen.tsx` - Integrate components
3. ⏳ `src/screens/SplitBillScreen.tsx` - Add templates & reminders
4. ⏳ `src/screens/DashboardScreen.tsx` - Add indicators
5. ⏳ `src/screens/SettleUpScreen.tsx` - Add reminder management

---

## 🎯 IMPLEMENTATION CHECKLIST

### **Phase 1: Receipt Scanner Enhancement**
- [ ] Update `ReceiptData` interface with `subtotal` and distribution fields
- [ ] Import `ItemBasedSplitSelector` and `TaxTipCalculator`
- [ ] Add split mode toggle (equal vs item-based)
- [ ] Wire `ItemBasedSplitSelector` for item assignments
- [ ] Wire `TaxTipCalculator` for tax/tip handling
- [ ] Update expense creation to include item-level splits

### **Phase 2: SplitBillScreen Enhancement**
- [ ] Import template and reminder services
- [ ] Add state for templates, reminders, tax/tip
- [ ] Load template suggestions on mount
- [ ] Implement `applyTemplate` function
- [ ] Implement `saveAsTemplate` function
- [ ] Add `TemplateQuickAccess` component
- [ ] Add `ReminderConfig` component
- [ ] Update `handleSave` to schedule reminders
- [ ] Update `handleSave` to prompt for template save

### **Phase 3: Dashboard Enhancement**
- [ ] Import services
- [ ] Load recent templates and active reminders
- [ ] Add badge to split bill action
- [ ] Add reminder indicator banner
- [ ] Wire navigation to SettleUp

### **Phase 4: SettleUpScreen Enhancement**
- [ ] Import reminder service
- [ ] Subscribe to active reminders
- [ ] Add reminder display section
- [ ] Add "Send Reminder" buttons
- [ ] Implement cancel reminder functionality

---

## 🚀 READY TO PROCEED

**All components are created and tested.**  
**All services are production-ready.**  
**Integration points are clearly defined.**

**Shall I proceed with the actual file modifications?** 🎯

