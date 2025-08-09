# Theme System Implementation

## Overview
The app now has a comprehensive theme system that supports light, dark, and system themes. The theme is managed through a React Context and applied consistently across all components.

## Key Components

### 1. ThemeContext (`src/context/ThemeContext.tsx`)
- **ThemeProvider**: Wraps the app and provides theme context
- **useTheme()**: Hook to access theme colors and state
- **useThemeStyles()**: Utility hook for common theme-aware styles

### 2. Theme Types
```typescript
type Theme = 'light' | 'dark' | 'system';
```

### 3. Color Palette
The theme system provides a comprehensive color palette:

#### Light Theme Colors
- **Background**: `#FFFFFF`
- **Surface**: `#F8F9FA`
- **Text Primary**: `#1A1A1A`
- **Text Secondary**: `#5F6368`
- **Primary**: `#8B5CF6`
- **Success**: `#10B981`
- **Error**: `#EF4444`

#### Dark Theme Colors
- **Background**: `#0F0F0F`
- **Surface**: `#1A1A1A`
- **Text Primary**: `#FFFFFF`
- **Text Secondary**: `#E5E7EB`
- **Primary**: `#A78BFA`
- **Success**: `#34D399`
- **Error**: `#F87171`

## Usage

### Basic Theme Usage
```typescript
import { useTheme } from '../context/ThemeContext';

function MyComponent() {
  const { colors, isDark, theme } = useTheme();
  
  return (
    <View style={{ backgroundColor: colors.background }}>
      <Text style={{ color: colors.textPrimary }}>
        Hello World
      </Text>
    </View>
  );
}
```

### Using Theme Styles Utility
```typescript
import { useThemeStyles } from '../context/ThemeContext';

function MyComponent() {
  const styles = useThemeStyles();
  
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.text}>Content</Text>
      </View>
    </View>
  );
}
```

## Implementation Status

### ✅ Completed
1. **ThemeContext**: Created with comprehensive color palette
2. **App.tsx**: Wrapped with ThemeProvider
3. **SettingsScreen**: Updated to use theme system
4. **CommunityFeedScreen**: Updated to use theme system
5. **Settings Management**: Fixed `updateSettings` → `setSettings` function

### 🔄 In Progress
1. **Component Updates**: All components need to be updated to use the theme system
2. **Navigation**: Bottom tabs and stack navigation theming
3. **Modals**: All modal components need theme integration

### 📋 To Do
1. **Update all remaining screens** to use `useTheme()` hook
2. **Navigation theming**: Update tab bar and stack navigation colors
3. **Modal theming**: Update all modal components
4. **Form theming**: Update all input fields and forms
5. **Button theming**: Update all button components
6. **Icon theming**: Update all icon colors to use theme colors

## Theme-Aware Components

### Text Components
```typescript
// Use theme colors for text
<Text style={{ color: colors.textPrimary }}>Primary Text</Text>
<Text style={{ color: colors.textSecondary }}>Secondary Text</Text>
<Text style={{ color: colors.textTertiary }}>Tertiary Text</Text>
```

### Background Components
```typescript
// Use theme colors for backgrounds
<View style={{ backgroundColor: colors.background }}>Main Background</View>
<View style={{ backgroundColor: colors.surface }}>Surface Background</View>
<View style={{ backgroundColor: colors.card }}>Card Background</View>
```

### Interactive Components
```typescript
// Use theme colors for interactive elements
<TouchableOpacity style={{ backgroundColor: colors.primary }}>
  <Text style={{ color: colors.textInverse }}>Button</Text>
</TouchableOpacity>

<Switch
  trackColor={{ false: colors.surface, true: colors.primary }}
  thumbColor={value ? colors.textInverse : colors.textSecondary}
/>
```

## Settings Integration

The theme is managed through the user settings:
- **Settings Screen**: Users can toggle between light, dark, and system themes
- **Persistent Storage**: Theme preference is saved in AsyncStorage
- **System Integration**: Respects system theme when set to 'system'

## Best Practices

1. **Always use theme colors**: Never hardcode colors, always use `colors.*`
2. **Use semantic color names**: Use `textPrimary` instead of `#FFFFFF`
3. **Test both themes**: Always test components in both light and dark modes
4. **Use the utility hook**: Use `useThemeStyles()` for common patterns
5. **Consistent spacing**: Use theme-aware spacing and border radius

## Migration Guide

### For Existing Components
1. Import `useTheme` from `../context/ThemeContext`
2. Replace hardcoded colors with theme colors
3. Replace `isDark` checks with `colors.*` usage
4. Update all text colors to use `colors.textPrimary/secondary/tertiary`
5. Update all backgrounds to use `colors.background/surface/card`

### Example Migration
```typescript
// Before
const isDark = settings.theme === 'dark';
<View style={{ backgroundColor: isDark ? '#1F2937' : '#FFFFFF' }}>

// After
const { colors } = useTheme();
<View style={{ backgroundColor: colors.surface }}>
```

## Troubleshooting

### Common Issues
1. **"useTheme must be used within a ThemeProvider"**: Ensure component is wrapped in ThemeProvider
2. **Colors not updating**: Check that `setSettings` is being called correctly
3. **Inconsistent theming**: Ensure all components use the same color palette

### Debug Tips
1. Use `console.log(colors)` to see current theme colors
2. Check if `isDark` is correct for your use case
3. Verify that settings are being saved and loaded correctly

## Future Enhancements

1. **Custom Themes**: Allow users to create custom color schemes
2. **High Contrast Mode**: Add high contrast theme for accessibility
3. **Dynamic Colors**: Support for dynamic color schemes based on user preferences
4. **Theme Animations**: Smooth transitions between theme changes
5. **Component Library**: Create a theme-aware component library 