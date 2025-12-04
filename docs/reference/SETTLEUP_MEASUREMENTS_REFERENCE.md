# 📏 SettleUp Screen Header Measurements - REFERENCE

## ✅ **SettleUp Screen Header (Perfect Reference):**
```typescript
<LinearGradient
  colors={['#6366F1', '#8B5CF6', '#A78BFA']}
  start={{ x: 0, y: 0 }}
  end={{ x: 1, y: 1 }}
  style={{
    paddingTop: Math.max(25, 3),    // ✅ REFERENCE MEASUREMENT
    paddingBottom: 10,              // ✅ REFERENCE MEASUREMENT
    paddingHorizontal: 16,          // ✅ REFERENCE MEASUREMENT
  }}
>
```

## 🎯 **Standard Measurements to Apply:**
- **paddingTop**: `Math.max(25, 3)`
- **paddingBottom**: `10`
- **paddingHorizontal**: `16`
- **Gradient Colors**: `['#6366F1', '#8B5CF6', '#A78BFA']`
- **Gradient Direction**: `start: { x: 0, y: 0 }, end: { x: 1, y: 1 }`

## 📱 **Pages to Update:**
1. ✅ **Split Expense Pages**: Add Expense (Split Bill), Create Group, Scan Receipt
2. ✅ **Friend Management**: Add Friend, View History
3. ✅ **Task Management**: Add Task
4. ✅ **Personal Finance**: Add Income, Add Expense
5. ✅ **Detail/Edit Pages**: All edit, delete, detail pages
6. ✅ **Main Page Reduction**: Reduce main page topbar size slightly

---

## 🔧 **Implementation Plan:**
1. **Phase 1**: Update TopBar component with SettleUp measurements
2. **Phase 2**: Apply to all modal/screen headers
3. **Phase 3**: Reduce main page header size slightly
4. **Phase 4**: Ensure consistency across all pages


