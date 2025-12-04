# TopBar - Quick Reference Guide

## 📏 **Current Measurements (28px Height)**

### **Basic Dimensions**
```
TopBar Height:        28px (content) + safe area
Title Font:           16px, weight 600, letter-spacing 0.2
Subtitle Font:        12px, weight 500, line-height 14px
Padding Bottom:       4px
Vertical Padding:     2px (for centering)
```

### **Buttons & Icons**
```
Button Size:          28px × 28px
Button Icon:          16px
Button Radius:        14px
Button Margin:        8px (right)
```

### **Profile Picture**
```
Profile Size:         28px × 28px
Profile Radius:       14px
Profile Icon:         16px (for initials)
```

### **Badges & Small Elements**
```
Badge Size:           14px
Badge Font:           9px
Badge Radius:         7px
Small Text:           11px
Small Icon:           12px
```

---

## 🎨 **Visual Style**

### **Colors**
```
Background:           Gradient (always on)
Text (Main):          #FFFFFF (white)
Text (Subtitle):      rgba(255,255,255,0.9)
Button Background:    rgba(255,255,255,0.15)
```

### **Typography**
```
Font Family (iOS):    SF Pro Display
Font Family (Android): sans-serif-medium
Title Weight:         600 (semi-bold)
Subtitle Weight:      500 (medium)
```

### **Effects**
```
Text Shadow:          rgba(0,0,0,0.25), offset (0,1), radius 2
Button Shadow:        Built-in elevation
```

---

## 🔧 **How to Use**

### **Basic Usage**
```typescript
import TopBar from '../components/TopBar';

<TopBar
  variant="screen"
  title="My Screen"
  subtitle="Optional subtitle"
  showBack={true}
/>
```

### **Variants**
```typescript
variant="home"       // Home screen (FINORA branding)
variant="screen"     // Standard screens (most common)
variant="modal"      // Modal dialogs (centered title)
variant="community"  // Community features
variant="finance"    // Financial screens
```

### **Common Props**
```typescript
// Navigation
showBack={true}              // Show back button
showSettings={true}          // Show settings icon
showProfile={true}           // Show profile picture
showNotifications={true}     // Show notification bell

// Custom Actions
rightIcon="settings"         // Custom right icon
onRightPress={() => {}}      // Right icon handler
leftIcon="close"             // Custom left icon (modals)
onLeftPress={() => {}}       // Left icon handler

// Content
title="Screen Title"         // Main title (required)
subtitle="More info"         // Optional subtitle
```

---

## 📱 **Common Patterns**

### **Standard Screen**
```typescript
<TopBar
  variant="screen"
  title="My Feature"
  subtitle="Description"
  showBack={true}
  showSettings={true}
  showProfile={false}
  showNotifications={false}
/>
```

### **Modal Screen**
```typescript
<TopBar
  variant="modal"
  title="Edit Profile"
  leftIcon="close"
  onLeftPress={() => navigation.goBack()}
  showBack={false}
  showSettings={false}
  showProfile={false}
  showNotifications={false}
/>
```

### **Home Screen**
```typescript
<TopBar
  variant="home"
  title="FINORA"
  showBack={false}
  showSettings={true}
  showProfile={true}
  showNotifications={true}
/>
```

### **With Custom Action**
```typescript
<TopBar
  variant="screen"
  title="Settings"
  showBack={true}
  rightIcon="save"
  onRightPress={handleSave}
/>
```

---

## ⚙️ **Customization**

### **To Change All TopBars**
Edit: `src/constants/TopBarMeasurements.ts`

```typescript
export const TOPBAR_MEASUREMENTS = {
  minHeight: 28,        // Change height here
  titleFontSize: 16,    // Change title font
  buttonSize: 28,       // Change button size
  // ... etc
}
```

### **Platform-Specific Fonts**
Automatically handled:
- **iOS**: SF Pro Display
- **Android**: sans-serif-medium

---

## ✅ **Best Practices**

1. ✅ **Always use TopBar component** - Don't create custom headers
2. ✅ **Choose the right variant** - Each has specific purpose
3. ✅ **Keep titles short** - 1-3 words work best
4. ✅ **Use subtitles wisely** - Optional, for context only
5. ✅ **Test on devices** - Verify safe area handling
6. ✅ **Consistent props** - Use same props for similar screens

---

## 🚫 **Don't Do This**

❌ Create custom headers  
❌ Mix font sizes manually  
❌ Add paddingTop to parent containers  
❌ Override TOPBAR_MEASUREMENTS inline  
❌ Use different button sizes  
❌ Skip the TopBar component  

---

## 📊 **Measurement Chart**

| Element | Size | Notes |
|---------|------|-------|
| TopBar height | 28px | Content area only |
| Title font | 16px | Weight 600 |
| Subtitle font | 12px | Weight 500 |
| Buttons | 28×28px | Perfect fit |
| Icons | 16px | Inside buttons |
| Profile | 28×28px | Round |
| Badges | 14px | Small & compact |
| Padding bottom | 4px | Breathing room |

---

## 🎯 **Quick Troubleshooting**

### **TopBar too tall?**
- Check if you added extra paddingTop
- Verify safe area insets handling
- Check parent container padding

### **Text cut off?**
- Title too long? Use subtitle instead
- Check minHeight in measurements
- Verify vertical centering (2px padding)

### **Buttons misaligned?**
- All buttons should be 28×28px
- Icons should be 16px
- Check TOPBAR_MEASUREMENTS is imported

### **Inconsistent across screens?**
- All should use TopBar component
- Check variant is correct
- Verify TOPBAR_MEASUREMENTS usage

---

## 📝 **Files to Know**

```
src/constants/TopBarMeasurements.ts    ← Measurements
src/components/TopBar.tsx               ← Component
src/components/OptimizedGradient.tsx    ← Gradient wrapper
```

---

## 🎉 **Result**

**Perfect 28px TopBar with:**
- ✅ Consistent height everywhere
- ✅ Optimized content sizing
- ✅ Professional appearance
- ✅ Easy to maintain
- ✅ Maximum screen space for content

---

**Need help? Check `TOPBAR_CONSISTENCY_SUMMARY.md` for detailed information!**

