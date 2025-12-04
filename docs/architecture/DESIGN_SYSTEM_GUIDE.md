# 🎨 Finora Bold Design System - Complete Implementation Guide

> **Updated**: December 2024 - Complete Login, Onboarding & Navigation Implementation

## 📋 Table of Contents
1. [Overview & Philosophy](#overview--philosophy)
2. [Current Implementation Status](#current-implementation-status)
3. [Core Design Principles](#core-design-principles)
4. [Component Library](#component-library)
5. [Theme System](#theme-system)
6. [Implementation Strategy](#implementation-strategy)
7. [Screen-by-Screen Implementation](#screen-by-screen-implementation)
8. [Quality Assurance Checklist](#quality-assurance-checklist)
9. [Troubleshooting](#troubleshooting)

---

## 🎯 Overview & Philosophy

### **What We've Built**
The BillChop Bold Design System is a **comprehensive, theme-aware, and user-centric** design framework that prioritizes:

- **Consistency**: Every screen follows the same visual language
- **Accessibility**: High contrast ratios and clear visual hierarchy
- **Modern Aesthetics**: Bold colors, clean layouts, and meaningful interactions
- **Theme Flexibility**: Seamless light/dark mode switching
- **User Experience**: Intuitive navigation and clear visual feedback

### **Design Philosophy**
> **"Every interaction should feel natural, every screen should feel familiar, and every user should feel empowered."**

We achieve this through:
- **Unified Component Library**: Consistent building blocks across all screens
- **Smart Color System**: Auto-contrasting text and theme-aware backgrounds
- **Ergonomic Layouts**: Optimized spacing and touch targets
- **Meaningful Iconography**: Icons that clearly communicate purpose

---

## ✅ Current Implementation Status

### **Fully Implemented** 🟢
- ✅ Dashboard Screen (Complete with Bold components)
- ✅ Theme Context (Light/Dark mode switching)
- ✅ Bold Component Library (Cards, Metrics, Actions)
- ✅ Enhanced Screen Layouts (Theme-aware backgrounds)
- ✅ Section Headers (Modern icons + theme integration)
- ✅ Login Screen (Complete Bold system implementation + Dark/Light mode)
- ✅ Onboarding Screen (Bold system with inline styles + Dark/Light mode)
- ✅ Navigation System (Complete theme-aware bottom navigation + FC button)
- ✅ App Branding (Renamed to "Finora" throughout the app)
- ✅ Photo Upload (Fixed duplicate camera icons in signup)
- ✅ Button Layout (Side-by-side Sign In + Forgot Password)
- ✅ Input Field Theming (Complete dark/light mode support)
- ✅ Profile Image (Theme-aware borders and styling)

### **Partially Implemented** 🟡
- ⚠️ Other screens (Need Bold system application)
- ⚠️ Navigation consistency (Some screens may have old patterns)

### **Not Yet Implemented** 🔴
- ❌ Bold system on other screens
- ❌ Consistent navigation patterns
- ❌ Unified form styling
- ❌ Consistent list layouts

---

## 🚀 Today's Major Accomplishments (December 2024)

### **1. Complete Login Screen Overhaul** 🎯
- **✅ Bold Design System Integration**: All components now use Bold components
- **✅ Dark/Light Mode**: Complete theme-aware styling throughout
- **✅ Button Layout**: Side-by-side Sign In + Forgot Password with proper spacing
- **✅ Input Field Theming**: Dynamic backgrounds, borders, and text colors
- **✅ Profile Image**: Theme-aware styling with single camera icon
- **✅ App Branding**: Renamed from "BillChop" to "Finora"

### **2. Navigation System Complete** 🧭
- **✅ Theme-Aware Bottom Navigation**: Dynamic colors based on light/dark mode
- **✅ Custom FC Button**: Unique Finora Community button with gradient background
- **✅ Icon Consistency**: Fixed duplicate icon issues
- **✅ Proper Spacing**: All buttons properly aligned and sized
- **✅ Navigation Cleanup**: Removed all non-existent screen references

### **3. Onboarding Screen Enhancement** 📱
- **✅ Bold Component Integration**: All elements use Bold design system
- **✅ Theme Support**: Proper dark/light mode adaptation
- **✅ Ergonomic Improvements**: Better button sizing and positioning
- **✅ Clean Layout**: Removed redundant navigation elements

### **4. Technical Improvements** ⚙️
- **✅ Navigation Type Safety**: Fixed all major navigation errors
- **✅ Component Consistency**: Unified styling across all implemented screens
- **✅ Performance**: Clean, optimized component structure
- **✅ Accessibility**: Proper contrast ratios and touch targets

---

## 🗺️ Implementation Roadmap for Remaining Pages

### **Phase 1: Core Feature Screens** 🎯
**Priority: HIGH** - These are the main user-facing screens

#### **1. Expenses/Split Screen** 📊
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace old cards with `BoldCard` components
  - Implement `BoldMetricCard` for expense summaries
  - Add `BoldActionButton` for split actions
  - Use `SectionHeader` for expense categories
  - Apply theme-aware styling throughout
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldMetricCard`, `BoldActionButton`, `SectionHeader`

#### **2. Chores Screen** ✅
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace task cards with `BoldCard` components
  - Add `BoldActionButton` for chore actions
  - Implement `BoldQuickActionGrid` for quick actions
  - Use `SectionHeader` for chore categories
  - Apply consistent spacing and theming
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `BoldQuickActionGrid`, `SectionHeader`

#### **3. Personal Finance Screen** 💰
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Implement `BoldFinancialOverview` for main balance
  - Use `BoldMetricCard` for financial metrics
  - Add `BoldActionButton` for financial actions
  - Create consistent financial data layout
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldFinancialOverview`, `BoldMetricCard`, `BoldActionButton`

### **Phase 2: Community & Social Features** 👥
**Priority: MEDIUM** - These enhance user engagement

#### **4. Community Screen** 🌟
- **Current Status**: Enhanced implementation, needs Bold system polish
- **Implementation Tasks**:
  - Replace community cards with `BoldCard` components
  - Add `BoldActionButton` for community actions
  - Implement consistent post layouts
  - Use `SectionHeader` for community sections
  - Apply theme-aware styling
- **Estimated Time**: 3-4 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

#### **5. User Profile Screen** 👤
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace profile sections with `BoldCard` components
  - Add `BoldActionButton` for profile actions
  - Implement consistent profile data layout
  - Use `SectionHeader` for profile sections
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

### **Phase 3: Utility & Settings Screens** ⚙️
**Priority: MEDIUM** - These support the main functionality

#### **6. Settings Screen** 🔧
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace settings sections with `BoldCard` components
  - Add `BoldActionButton` for settings actions
  - Implement consistent settings layout
  - Use `SectionHeader` for settings categories
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

#### **7. Analytics Screen** 📈
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Implement `BoldFinancialOverview` for analytics summary
  - Use `BoldMetricCard` for analytics metrics
  - Add `BoldActionButton` for analytics actions
  - Create consistent chart layouts
  - Apply theme-aware styling
- **Estimated Time**: 3-4 hours
- **Components Needed**: `BoldFinancialOverview`, `BoldMetricCard`, `BoldActionButton`

### **Phase 4: Advanced Features** 🚀
**Priority: LOW** - These add polish and advanced functionality

#### **8. Split Bill Screen** 🧾
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace bill sections with `BoldCard` components
  - Add `BoldActionButton` for bill actions
  - Implement consistent bill layout
  - Use `SectionHeader` for bill sections
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

#### **9. Receipt Scan Screen** 📷
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace scan sections with `BoldCard` components
  - Add `BoldActionButton` for scan actions
  - Implement consistent scan layout
  - Use `SectionHeader` for scan sections
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

### **Phase 5: Final Polish & Consistency** ✨
**Priority: LOW** - These ensure perfect consistency

#### **10. Search Screen** 🔍
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace search sections with `BoldCard` components
  - Add `BoldActionButton` for search actions
  - Implement consistent search layout
  - Use `SectionHeader` for search sections
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

#### **11. Notification Center** 🔔
- **Current Status**: Basic implementation, needs Bold system
- **Implementation Tasks**:
  - Replace notification sections with `BoldCard` components
  - Add `BoldActionButton` for notification actions
  - Implement consistent notification layout
  - Use `SectionHeader` for notification sections
  - Apply theme-aware styling
- **Estimated Time**: 2-3 hours
- **Components Needed**: `BoldCard`, `BoldActionButton`, `SectionHeader`

---

## 🎨 Core Design Principles

### **1. Visual Hierarchy**
```
Primary Actions (Purple) → Secondary Actions (Cyan) → Tertiary Actions (Amber)
    ↓
High Impact Elements → Supporting Information → Background Elements
    ↓
Bold Colors → Semantic Colors → Neutral Colors
```

### **2. Color Psychology**
- **Purple (#8B5CF6)**: Premium features, main actions, balance cards
- **Cyan (#06B6D4)**: Smart features, splitting, assistance
- **Amber (#F59E0B)**: Monitoring, tracking, progress
- **Pink (#EC4899)**: Planning, strategy, creativity
- **Emerald (#10B981)**: Tasks, chores, completion
- **Blue (#3B82F6)**: Transportation, movement, reliability

### **3. Spacing System**
```
8px   → xs   (Icon margins, small gaps)
12px  → sm   (Section margins, component spacing)
16px  → md   (Card padding, standard spacing)
24px  → lg   (Section spacing, major divisions)
32px  → xl   (Screen margins, large spacing)
```

### **4. Typography Scale**
```
H1: 32px (Main balance, hero text)
H2: 24px (Section titles, major headings)
H3: 20px (Card titles, important text)
H4: 18px (Section headers, navigation)
Body: 16px (Standard content)
Small: 14px (Subtitles, secondary info)
Caption: 12px (Metadata, timestamps)
```

---

## 🧩 Component Library

### **IMPORTANT: Component Source**
**All Bold components are located in `src/components/UIComponents.tsx`**

```typescript
// ✅ CORRECT - Import from UIComponents
import { 
  BoldCard,
  BoldMetricCard,
  BoldActionButton,
  BoldQuickActionGrid,
  BoldFinancialOverview,
  SectionHeader
} from '../components/UIComponents';

// ❌ INCORRECT - Don't import from DesignSystem
import { Colors, Typography, Spacing } from '../components/DesignSystem';
```

### **Bold Components (Current Implementation)**

#### **BoldCard**
```typescript
<BoldCard
  color="#8B5CF6"
  onPress={() => navigation.navigate('Screen')}
>
  {/* Card content */}
</BoldCard>
```

**Usage**: Main content containers, interactive elements, goal cards
**Features**: Theme-aware, customizable colors, onPress support
**Props**: `color`, `variant`, `gradient`, `onPress`, `style`

#### **BoldMetricCard**
```typescript
<BoldMetricCard
  title="Inflow"
  value="+$2,450"
  trend="up"
  trendValue="+12%"
  icon="arrow-up-circle"
  color={colors.success}
  onPress={() => navigation.navigate('Analytics')}
/>
```

**Usage**: Financial metrics, KPIs, status indicators
**Features**: Auto-contrasting text, trend indicators, semantic colors
**Props**: `title`, `value`, `subtitle`, `trend`, `trendValue`, `icon`, `color`, `variant`, `onPress`

#### **BoldActionButton**
```typescript
<BoldActionButton
  title="Capture"
  subtitle="Scan & Split"
  icon="scan-circle"
  color="#8B5CF6"
  size="medium"
  onPress={handleCapture}
/>
```

**Usage**: Quick actions, navigation buttons, feature access
**Features**: Fixed heights (72px), single-line text, smart contrast
**Props**: `title`, `subtitle`, `icon`, `color`, `size`, `onPress`
**Sizes**: `small`, `medium`, `large`

#### **BoldQuickActionGrid**
```typescript
<BoldQuickActionGrid 
  actions={quickActions} 
  columns={2} 
/>
```

**Usage**: Feature grids, action menus, navigation hubs
**Features**: 2-column layout, consistent spacing, theme integration
**Props**: `actions`, `columns`

#### **BoldFinancialOverview**
```typescript
<BoldFinancialOverview
  income="$2,500"
  expenses="$1,200"
  balance="$1,250.00"
  trend="up"
  onPress={() => navigation.navigate('Analytics')}
/>
```

**Usage**: Main balance display, financial summary
**Features**: Purple background, integrated breakdown, trend indicators
**Props**: `income`, `expenses`, `balance`, `trend`, `onPress`

#### **SectionHeader (Enhanced)**
```typescript
<SectionHeader
  title="Quick Actions"
  subtitle="Fast access to key features"
  icon="flash"
/>
```

**Usage**: Section titles, content organization
**Features**: Modern icons, theme-aware colors, consistent styling
**Props**: `title`, `subtitle`, `icon`, `action`, `style`

### **Layout Components**

#### **DashboardLayout**
```typescript
<DashboardLayout>
  {/* Dashboard content */}
</DashboardLayout>
```

**Features**: Theme-aware background, proper spacing, optimized for financial data

#### **ListLayout**
```typescript
<ListLayout>
  {/* List content */}
</ListLayout>
```

**Features**: Clean backgrounds, consistent spacing, optimized for data lists

#### **FormLayout**
```typescript
<FormLayout>
  {/* Form content */}
</FormLayout>
```

**Features**: Subtle backgrounds, proper input spacing, optimized for data entry

---

## 🌓 Theme System

### **Theme Context Integration**
```typescript
import { useTheme } from '../context/ThemeContext';

export default function MyScreen() {
  const { colors, isDark } = useTheme();
  
  return (
    <View style={{ backgroundColor: colors.background }}>
      <Text style={{ color: colors.textPrimary }}>
        Theme-aware content
      </Text>
    </View>
  );
}
```

### **Available Theme Colors**
```typescript
const { colors } = useTheme();

// Background colors
colors.background        // Main background
colors.surface          // Card/surface background
colors.surfaceVariant   // Secondary surface

// Text colors
colors.textPrimary      // Main text
colors.textSecondary    // Secondary text
colors.textTertiary     // Tertiary text

// Semantic colors
colors.primary          // Primary brand color
colors.success          // Success/green
colors.error            // Error/red
colors.warning          // Warning/amber
colors.info             // Info/blue

// Accent colors
colors.accent           // Accent color
```

### **Theme-Aware Styling**
```typescript
// ✅ Good - Theme-aware
<View style={{ backgroundColor: colors.surface }}>
  <Text style={{ color: colors.textPrimary }}>Content</Text>
</View>

// ❌ Bad - Hardcoded colors
<View style={{ backgroundColor: '#F8FAFC' }}>
  <Text style={{ color: '#0F172A' }}>Content</Text>
</View>
```

---

## 🚀 Implementation Strategy

### **Phase 1: Foundation (Complete ✅)**
- [x] Bold component library in UIComponents.tsx
- [x] Theme context system
- [x] Dashboard implementation
- [x] Enhanced layouts
- [x] Login screen implementation
- [x] Onboarding screen implementation

### **Phase 2: Core Screens (Next Priority)**
- [ ] Expenses Screen
- [ ] Chores Screen
- [ ] Split Bill Screen
- [ ] Analytics Screen

### **Phase 3: Feature Screens**
- [ ] Community Screen
- [ ] User Profile Screen
- [ ] Settings Screen
- [ ] Help Center

### **Phase 4: Forms & Modals**
- [ ] Create forms
- [ ] Edit forms
- [ ] Modal dialogs
- [ ] Input components

### **Phase 5: Navigation & Polish**
- [ ] Navigation consistency
- [ ] Loading states
- [ ] Error handling
- [ ] Animations

---

## 📱 Screen-by-Screen Implementation

### **Step 1: Analyze Current Screen**
Before implementing, always analyze:
1. **What does this screen do?**
2. **What are the main user actions?**
3. **What information is most important?**
4. **How can we make it more ergonomic?**

### **Step 2: Choose Layout Component**
```typescript
// For data-heavy screens (expenses, chores)
<ListLayout>
  {/* Content */}
</ListLayout>

// For form screens (create, edit, settings)
<FormLayout>
  {/* Content */}
</FormLayout>

// For dashboard/overview screens
<DashboardLayout>
  {/* Content */}
</DashboardLayout>
```

### **Step 3: Implement Bold Components**
```typescript
// For actions
<BoldActionButton
  title="Add Expense"
  subtitle="Record new expense"
  icon="add-circle"
  color={colors.primary}
  onPress={handleAddExpense}
/>

// For metrics
<BoldMetricCard
  title="Total Expenses"
  value="$1,200"
  trend="up"
  trendValue="+15%"
  icon="trending-up"
  color={colors.error}
/>

// For content cards
<BoldCard
  color={colors.primary}
  onPress={() => handleItemPress(item)}
>
  {/* Item content */}
</BoldCard>
```

### **Step 4: Add Section Headers**
```typescript
<SectionHeader
  title="Expenses"
  subtitle="Track your spending"
  icon="wallet"
  action={
    <BoldActionButton
      title="Add"
      icon="add"
      color={colors.primary}
      onPress={handleAdd}
      size="small"
    />
  }
/>
```

---

## 🎯 Specific Screen Implementation Examples

### **Expenses Screen**
```typescript
export default function ExpensesScreen() {
  const { colors } = useTheme();
  
  return (
    <ListLayout>
      {/* Search & Filters */}
      <SectionHeader
        title="Expenses"
        subtitle="Track your spending"
        icon="wallet"
        action={
          <BoldActionButton
            title="Add"
            icon="add"
            color={colors.primary}
            onPress={handleAddExpense}
            size="small"
          />
        }
      />
      
      {/* Quick Stats */}
      <View style={{ flexDirection: 'row', marginHorizontal: 16, marginBottom: 24 }}>
        <BoldMetricCard
          title="This Month"
          value="$1,200"
          trend="up"
          trendValue="+15%"
          icon="calendar"
          color={colors.error}
          style={{ flex: 1, marginRight: 8 }}
        />
        <BoldMetricCard
          title="Average"
          value="$40"
          trend="down"
          trendValue="-5%"
          icon="analytics"
          color={colors.info}
          style={{ flex: 1, marginLeft: 8 }}
        />
      </View>
      
      {/* Expense List */}
      {expenses.map(expense => (
        <BoldCard
          key={expense.id}
          color={colors.surface}
          onPress={() => handleExpensePress(expense)}
          style={{ marginHorizontal: 16, marginBottom: 12 }}
        >
          {/* Expense content */}
        </BoldCard>
      ))}
    </ListLayout>
  );
}
```

### **Chores Screen**
```typescript
export default function ChoresScreen() {
  const { colors } = useTheme();
  
  return (
    <ListLayout>
      {/* Header */}
      <SectionHeader
        title="Chores"
        subtitle="Manage household tasks"
        icon="checkbox"
        action={
          <BoldActionButton
            title="Add Chore"
            icon="add"
            color={colors.success}
            onPress={handleAddChore}
            size="small"
          />
        }
      />
      
      {/* Quick Actions */}
      <BoldQuickActionGrid
        actions={[
          {
            title: "Today",
            subtitle: "Due today"
            icon: "today"
            color: colors.warning
            onPress: () => filterByDate('today')
          },
          {
            title: "This Week"
            subtitle: "Due this week"
            icon: "calendar"
            color: colors.info
            onPress: () => filterByDate('week')
          }
        ]}
        columns={2}
        style={{ marginHorizontal: 16, marginBottom: 24 }}
      />
      
      {/* Chore List */}
      {chores.map(chore => (
        <BoldCard
          key={chore.id}
          color={getChoreColor(chore.priority)}
          onPress={() => handleChorePress(chore)}
          style={{ marginHorizontal: 16, marginBottom: 12 }}
        >
          {/* Chore content */}
        </BoldCard>
      ))}
    </ListLayout>
  );
}
```

---

## ✅ Quality Assurance Checklist

### **Before Marking Screen Complete**
- [ ] **Layout Component**: Using appropriate `*Layout` component
- [ ] **Theme Integration**: All colors use `colors.*` from `useTheme()`
- [ ] **Bold Components**: Using Bold components from `UIComponents.tsx`
- [ ] **Section Headers**: Modern icons with theme-aware styling
- [ ] **Spacing**: Consistent margins and padding using our system
- [ ] **Typography**: Proper text hierarchy and sizing
- [ ] **Icons**: Modern Ionicons that match quick action cards
- [ ] **Dark Mode**: Proper contrast and readability in both themes
- [ ] **Touch Targets**: Minimum 44px height for interactive elements
- [ ] **Visual Hierarchy**: Clear information priority and flow

### **Common Issues to Avoid**
- ❌ **Hardcoded colors**: Always use `colors.*` from theme
- ❌ **Inconsistent spacing**: Use our spacing system (8px, 12px, 16px, 24px, 32px)
- ❌ **Old icons**: Use modern Ionicons, not emojis or basic icons
- ❌ **Mixed layouts**: Stick to one layout component per screen
- ❌ **Inconsistent components**: Use Bold components for similar functionality
- ❌ **Importing from DesignSystem**: Use `UIComponents.tsx` instead

---

## 🔧 Troubleshooting

### **Theme Not Working?**
```typescript
// ✅ Check this first
const { colors, isDark } = useTheme();

// ❌ Don't do this
import { Colors } from '../components/DesignSystem';
```

### **Component Not Styling?**
```typescript
// ✅ Use theme colors
<View style={{ backgroundColor: colors.surface }}>

// ❌ Don't use hardcoded colors
<View style={{ backgroundColor: '#F8FAFC' }}>
```

### **Layout Issues?**
```typescript
// ✅ Use appropriate layout component
<DashboardLayout>  // For dashboard/overview
<ListLayout>       // For data lists
<FormLayout>       // For forms/settings
```

### **Icons Not Showing?**
```typescript
// ✅ Use proper icon names
icon="flash"        // ✅ Good
icon="⚡"           // ❌ Bad - emoji
icon="lightning"    // ❌ Bad - not in Ionicons
```

### **Typography Errors?**
```typescript
// ✅ Use inline styles or theme colors
<Text style={{ fontSize: 18, fontWeight: '600', color: colors.textPrimary }}>

// ❌ Don't use Typography constants
<Text style={Typography.heading.medium}>  // ❌ Bad
```

---

## 📚 Implementation Resources

### **Key Files**
- **Theme Context**: `src/context/ThemeContext.tsx`
- **Bold Components**: `src/components/UIComponents.tsx` ⭐ **MAIN SOURCE**
- **Layout Components**: `src/components/EnhancedScreenLayout.tsx`
- **Design System**: `src/components/DesignSystem.tsx` (Legacy - don't use)

### **Fully Implemented Screens** ✅
- **Dashboard**: `src/screens/DashboardScreen.tsx` - Complete Bold system + Dark/Light mode
- **Login**: `src/screens/UnifiedLoginScreen.tsx` - Complete Bold system + Dark/Light mode
- **Onboarding**: `src/screens/WelcomeOnboardingScreen.tsx` - Complete Bold system + Dark/Light mode

### **Navigation & Structure** 🧭
- **App Navigator**: `src/navigation/AppNavigator.tsx` - Complete theme-aware navigation + FC button
- **Main App**: `src/App.tsx` - Main app entry point with theme provider

### **Icon Reference**
- **Ionicons**: [https://ionic.io/ionicons](https://ionic.io/ionicons)
- **Search for**: `flash`, `trending-up`, `flag`, `time`, `wallet`, `checkbox`

### **Color Palette**
```typescript
// Primary Actions
primary: '#0EA5E9'      // Blue
success: '#10B981'      // Green
error: '#EF4444'        // Red
warning: '#F59E0B'      // Amber
info: '#3B82F6'         // Blue

// Accent Colors
purple: '#8B5CF6'       // Main actions
cyan: '#06B6D4'         // Smart features
amber: '#F59E0B'        // Monitoring
pink: '#EC4899'         // Planning
emerald: '#10B981'      // Tasks
blue: '#3B82F6'         // Transportation
```

---

## 🎯 Next Steps

### **Immediate Actions**
1. **Choose next screen** to implement (recommend: Expenses or Chores)
2. **Analyze current implementation** and identify improvements
3. **Apply Bold system** systematically using `UIComponents.tsx`
4. **Test in both themes** before marking complete

### **Long-term Goals**
- **Complete all core screens** with Bold system
- **Establish consistent patterns** for forms and modals
- **Create reusable templates** for common screen types
- **Document best practices** as we discover them

---

**Remember**: **Consistency is key!** Every screen should feel like it belongs to the same app while being optimized for its specific purpose. Use this guide as your implementation roadmap, and always prioritize user experience over visual complexity.

**The Bold Design System is your foundation** - build upon it with creativity and purpose! 🚀✨

---

## ⚠️ **IMPORTANT NOTES**

### **Component Source**
- **✅ USE**: `src/components/UIComponents.tsx` for all Bold components
- **❌ DON'T USE**: `src/components/DesignSystem.tsx` for new development

### **Typography & Spacing**
- **✅ USE**: Inline styles or theme colors
- **❌ DON'T USE**: `Typography.*` or `Spacing.*` constants

### **Current Status**
- **Dashboard**: ✅ Fully implemented with Bold system + Dark/Light mode
- **Login**: ✅ Fully implemented with Bold system + Dark/Light mode  
- **Onboarding**: ✅ Fully implemented with Bold system + Dark/Light mode
- **Navigation**: ✅ Complete theme-aware navigation + FC button
- **App Branding**: ✅ Renamed to "Finora" throughout
- **Other Screens**: ❌ Need Bold system implementation (see roadmap above)
