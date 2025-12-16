# App Store Preparation Documentation

This directory contains all documentation and guidelines for preparing Finora for App Store submission.

## Contents

- **[BRANDING_ASSETS.md](./BRANDING_ASSETS.md)** - Complete guide for app icons, splash screens, and visual assets
- **[APP_STORE_LISTING.md](./APP_STORE_LISTING.md)** - All text content for App Store and Play Store listings

## Quick Checklist

### ✅ Completed
- [x] Updated `app.config.js` with "Finora" branding
- [x] Updated bundle identifiers and package names
- [x] Created branding assets documentation
- [x] Created app store listing content

### 📋 Remaining (Requires Design Work)
- [ ] Create app icon (1024x1024px)
- [ ] Create splash screen (2048x2732px recommended)
- [ ] Create Android adaptive icon foreground
- [ ] Create app store screenshots
- [ ] Create Play Store feature graphic (1024x500px)

## Next Steps

1. **Design Assets**: Use the specifications in `BRANDING_ASSETS.md` to create or commission:
   - App icon
   - Splash screen
   - Screenshots (can be generated from app after design is complete)

2. **Replace Placeholders**: Update assets in `./assets/` directory:
   - `icon.png`
   - `adaptive-icon.png`
   - `splash.png`

3. **App Store Connect**: 
   - Create app listing
   - Upload screenshots
   - Add description and metadata from `APP_STORE_LISTING.md`

4. **Google Play Console**:
   - Create app listing
   - Upload screenshots and feature graphic
   - Add description and metadata from `APP_STORE_LISTING.md`

## Asset Creation Tools

- **Icon Generators**: [AppIcon.co](https://www.appicon.co/), [IconKitchen](https://icon.kitchen/)
- **Screenshot Tools**: Xcode Simulator, Android Studio Emulator
- **Design Tools**: Figma, Sketch, Adobe XD

## Support

For questions about asset requirements or app store submission, refer to:
- [Apple App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Google Play Developer Policy](https://play.google.com/about/developer-content-policy/)

