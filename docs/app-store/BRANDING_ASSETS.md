# Finora Branding Assets Guide

This document outlines all branding assets required for the Finora app.

## App Icon Requirements

### iOS App Icon
- **1024x1024px** (required for App Store Connect)
- Format: PNG (no transparency)
- No rounded corners (iOS adds them automatically)
- Safe area: Keep important content within 1024x1024px, but iOS will mask to rounded corners

### Android App Icon
- **1024x1024px** base icon
- Format: PNG (no transparency)
- Safe area: Keep important content within the center 66% (676x676px) for adaptive icons

### Android Adaptive Icon
- **Foreground**: 1024x1024px PNG (transparency allowed)
  - Important content should be within center 66% (676x676px)
  - Can have transparent areas
- **Background**: Solid color or gradient
  - Current config: `#ffffff` (white)
  - Can be changed in `app.config.js` → `android.adaptiveIcon.backgroundColor`

### Icon Design Guidelines
- Use the Finora logo/brand mark
- Ensure high contrast for visibility on various backgrounds
- Test on both light and dark backgrounds
- Keep design simple and recognizable at small sizes
- Avoid text unless it's part of the brand mark

## Splash Screen Requirements

### Current Configuration
- **Image**: `./assets/splash.png`
- **Resize Mode**: `contain` (maintains aspect ratio)
- **Background Color**: `#ffffff` (white)

### Recommended Splash Screen Design
- **Size**: 2048x2732px (iPad Pro 12.9") or use largest device size
- Format: PNG
- Should include:
  - Finora logo (centered)
  - App tagline or branding (optional)
  - Background color matching app theme

### Device-Specific Sizes (Optional)
If you want device-specific splash screens, you can add:
- iPhone: 1242x2688px (iPhone 14 Pro Max)
- iPad: 2048x2732px (iPad Pro 12.9")
- Android: 1920x1920px (square, will be cropped)

## App Store Assets

### iOS App Store Screenshots

#### Required Sizes:
1. **iPhone 6.7" Display** (iPhone 14 Pro Max, 15 Pro Max)
   - 1290 x 2796 pixels
   - Portrait orientation

2. **iPhone 6.5" Display** (iPhone 11 Pro Max, XS Max)
   - 1242 x 2688 pixels
   - Portrait orientation

3. **iPhone 5.5" Display** (iPhone 8 Plus)
   - 1242 x 2208 pixels
   - Portrait orientation

4. **iPad Pro (12.9-inch)** (3rd generation)
   - 2048 x 2732 pixels
   - Portrait orientation

#### Optional but Recommended:
- iPhone 5.8" Display (iPhone X, XS, 11 Pro)
- iPad Pro (11-inch)
- iPad (10.2-inch)

### Android Play Store Assets

#### Screenshots:
- **Phone**: 1080 x 1920 pixels (minimum)
- **Tablet**: 1200 x 1920 pixels (optional but recommended)
- Format: PNG or JPEG
- Orientation: Portrait

#### Feature Graphic:
- **1024 x 500 pixels**
- Format: PNG or JPEG
- Used as banner at top of Play Store listing
- Should include app name and key visual elements

#### Promotional Graphic (Optional):
- **180 x 120 pixels**
- Small icon for promotional placements

## App Store Listing Content

### App Name
**Finora**

### Subtitle (iOS - 30 characters max)
**Split bills, track expenses, manage money together**

### Description Template

```
Finora makes managing shared expenses simple and social. Split bills, track expenses, and stay on top of your finances with friends, roommates, and groups.

KEY FEATURES:

💰 Split Bills Instantly
Split expenses with friends and groups. BillChop makes it easy to divide costs fairly and track who owes what.

📊 Personal Finance Tracking
Track your income and expenses, set budgets, and achieve financial goals. Get insights into your spending habits.

🏠 Roommate & Group Management
Perfect for roommates, housemates, and shared living situations. Track shared expenses, chores, and responsibilities.

🚗 Rideshare Tracking
Automatically track rides and calculate distances. Split ride costs with GPS-powered tracking.

✅ Chore Management
Assign and track chores with points and rewards. Keep shared spaces organized and fair.

👥 Social Finance
Connect with friends, join communities, and discover new ways to manage money together.

📱 Offline Support
Access your data even without internet. Changes sync automatically when you're back online.

🔒 Privacy & Security
Your financial data is encrypted and secure. We never share your information without your consent.

Perfect for:
• Roommates splitting rent and utilities
• Friends sharing vacation costs
• Couples managing household expenses
• Groups organizing events and activities
• Anyone who wants better financial visibility

Download Finora today and take control of your shared finances.
```

### Keywords (iOS - 100 characters max)
**expense tracker, split bills, bill splitter, roommate, shared expenses, personal finance, budget, money management, group expenses, finance app**

### Support URL
**https://finora.app/support** (update when available)

### Marketing URL (Optional)
**https://finora.app** (update when available)

### Privacy Policy URL
**https://finora.app/privacy** (update when available)

### Category
- **Primary**: Finance
- **Secondary**: Lifestyle (iOS) / Productivity (Android)

### Age Rating
- **4+** (iOS) - No objectionable content
- **Everyone** (Android)

## Brand Colors

### Primary Brand Color
- **Hex**: `#3B82F6` (Blue)
- Used for: Primary actions, highlights, brand elements

### Secondary Colors
- **Success**: `#10B981` (Green)
- **Error**: `#EF4444` (Red)
- **Warning**: `#F59E0B` (Amber)
- **Background**: `#FFFFFF` (White) / `#000000` (Black for dark mode)

## Logo Variations

### Full Logo
- Horizontal layout with "Finora" text
- Use for: Marketing materials, website, app store feature graphic

### Icon Only
- App icon mark without text
- Use for: App icon, favicon, small placements

### Dark Mode Variants
- Ensure logo is visible on both light and dark backgrounds
- May need separate versions for splash screen and app icon

## Asset File Structure

```
assets/
├── icon.png (1024x1024)
├── adaptive-icon.png (1024x1024, foreground)
├── splash.png (2048x2732 recommended)
└── app-store/
    ├── screenshots/
    │   ├── ios/
    │   │   ├── iphone-6.7-1290x2796.png
    │   │   ├── iphone-6.5-1242x2688.png
    │   │   ├── iphone-5.5-1242x2208.png
    │   │   └── ipad-2048x2732.png
    │   └── android/
    │       ├── phone-1080x1920.png
    │       └── tablet-1200x1920.png
    ├── feature-graphic-1024x500.png
    └── promotional-graphic-180x120.png
```

## Next Steps

1. **Design Assets**: Create or commission app icon, splash screen, and screenshots
2. **Update Assets**: Replace placeholder assets in `./assets/` directory
3. **Test**: Verify icons and splash screens on physical devices
4. **App Store Connect**: Upload screenshots and assets to App Store Connect
5. **Play Console**: Upload screenshots and feature graphic to Google Play Console

## Tools & Resources

- **Icon Generator**: [AppIcon.co](https://www.appicon.co/) or [IconKitchen](https://icon.kitchen/)
- **Screenshot Tools**: 
  - iOS: Xcode Simulator + Screenshot
  - Android: Android Studio Emulator + Screenshot
- **Design Tools**: Figma, Sketch, Adobe XD
- **Image Optimization**: [TinyPNG](https://tinypng.com/)

