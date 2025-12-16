# Code Signing Guide

Complete guide for setting up code signing for iOS and Android production builds.

## Overview

Code signing is required to:
- **iOS**: Distribute apps through the App Store
- **Android**: Distribute apps through Google Play Store
- **Both**: Ensure app integrity and security

## iOS Code Signing

### Prerequisites

1. **Apple Developer Account**
   - Enroll in [Apple Developer Program](https://developer.apple.com/programs/)
   - Cost: $99/year
   - Required for App Store distribution

2. **App Store Connect App Record**
   - Create app in [App Store Connect](https://appstoreconnect.apple.com/)
   - Bundle ID: `com.finora.app`
   - App name: "Finora"

### Option 1: Automatic (EAS Build - Recommended)

EAS Build handles code signing automatically. This is the easiest and most secure method.

#### Setup Steps

1. **Configure EAS**
   ```bash
   eas build:configure
   ```
   - Select iOS platform
   - EAS will guide you through setup

2. **Login to Apple Developer Account**
   - EAS will prompt for Apple ID
   - Use your Apple Developer account email
   - EAS will handle certificate generation

3. **Build**
   ```bash
   eas build --platform ios --profile production
   ```
   - EAS automatically:
     - Creates certificates
     - Creates provisioning profiles
     - Signs the app
     - Stores credentials securely

#### Benefits

- ✅ Automatic certificate management
- ✅ Secure credential storage
- ✅ No manual certificate handling
- ✅ Automatic renewal
- ✅ Team collaboration friendly

### Option 2: Manual (Xcode)

If you prefer manual control or need to build locally.

#### Step 1: Create Certificates

1. **App Store Distribution Certificate**
   - Go to [Apple Developer Certificates](https://developer.apple.com/account/resources/certificates/list)
   - Click "+" to create new certificate
   - Select "Apple Distribution"
   - Follow instructions to create CSR (Certificate Signing Request)
   - Download certificate
   - Double-click to install in Keychain

2. **Development Certificate** (for testing)
   - Select "Apple Development"
   - Follow same process

#### Step 2: Create Provisioning Profiles

1. **App Store Provisioning Profile**
   - Go to [Provisioning Profiles](https://developer.apple.com/account/resources/profiles/list)
   - Click "+" to create new profile
   - Select "App Store"
   - Select App ID: `com.finora.app`
   - Select Distribution Certificate
   - Name: "Finora App Store"
   - Download profile
   - Double-click to install

2. **Development Provisioning Profile** (for testing)
   - Select "Development"
   - Select your development certificate
   - Select devices for testing
   - Download and install

#### Step 3: Configure in Xcode

1. **Open Project**
   ```bash
   cd ios
   open Finora.xcworkspace
   ```

2. **Configure Signing**
   - Select project in navigator
   - Select target "Finora"
   - Go to "Signing & Capabilities"
   - Check "Automatically manage signing"
   - Select your Team
   - Xcode will use correct provisioning profile

3. **Manual Signing** (if needed)
   - Uncheck "Automatically manage signing"
   - Select Provisioning Profile
   - Select Certificate

#### Step 4: Build

```bash
# In Xcode
Product → Archive

# Or via command line
xcodebuild -workspace Finora.xcworkspace \
  -scheme Finora \
  -configuration Release \
  archive -archivePath build/Finora.xcarchive
```

### Troubleshooting iOS Code Signing

#### Error: "No signing certificate found"
- **Solution**: Create certificate in Apple Developer portal
- **Or**: Use EAS Build (automatic)

#### Error: "Provisioning profile expired"
- **Solution**: Download new profile from Apple Developer portal
- **Or**: Use EAS Build (auto-renewal)

#### Error: "Bundle identifier mismatch"
- **Solution**: Ensure bundle ID in `app.config.js` matches App Store Connect
- Current: `com.finora.app`

#### Error: "Team not found"
- **Solution**: Add your Apple ID to Xcode → Preferences → Accounts
- Ensure you're part of the developer team

## Android Code Signing

### Prerequisites

1. **Google Play Console Account**
   - Create account at [Google Play Console](https://play.google.com/console)
   - Cost: $25 one-time fee
   - Required for Play Store distribution

2. **Package Name**
   - Already set: `com.finora.app`
   - Must match in `app.config.js`

### Option 1: Automatic (EAS Build - Recommended)

EAS Build handles keystore generation and signing automatically.

#### Setup Steps

1. **Configure EAS**
   ```bash
   eas credentials
   ```
   - Select Android
   - Select "Set up a new keystore"
   - EAS will generate and store securely

2. **Build**
   ```bash
   eas build --platform android --profile production
   ```
   - EAS automatically:
     - Uses stored keystore
     - Signs the app
     - Creates AAB (Android App Bundle)

#### Benefits

- ✅ Automatic keystore management
- ✅ Secure credential storage
- ✅ No manual keystore handling
- ✅ Team collaboration friendly

### Option 2: Manual

If you prefer manual control or need to build locally.

#### Step 1: Generate Keystore

```bash
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore finora-release.keystore \
  -alias finora \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

**Important Information to Provide:**
- Keystore password (save securely!)
- Key password (can be same as keystore)
- Your name and organization
- City, State, Country

#### Step 2: Store Keystore Securely

**CRITICAL**: Never commit keystore to git!

1. **Store in Secure Location**
   - Password manager
   - Encrypted drive
   - Secure cloud storage (encrypted)

2. **Backup Keystore**
   - Create multiple backups
   - Store in different locations
   - Document password securely

3. **Add to .gitignore**
   ```
   *.keystore
   finora-release.keystore
   ```

#### Step 3: Configure for Local Builds

For bare workflow, add to `android/app/build.gradle`:

```gradle
android {
    signingConfigs {
        release {
            storeFile file('../../finora-release.keystore')
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias "finora"
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
        }
    }
}
```

Set environment variables:
```bash
export KEYSTORE_PASSWORD=your-keystore-password
export KEY_PASSWORD=your-key-password
```

#### Step 4: Build

```bash
cd android
./gradlew bundleRelease
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`

### Keystore Recovery

**If you lose your keystore:**
- ❌ **Cannot recover** - You'll need to create a new one
- ❌ **Cannot update existing app** - Must publish as new app
- ✅ **Can still access old app** - But cannot update it

**Prevention:**
- Always backup keystore
- Store password securely
- Use EAS Build (automatic backup)

### Troubleshooting Android Code Signing

#### Error: "Keystore file not found"
- **Solution**: Check keystore path
- **Or**: Use EAS Build (automatic)

#### Error: "Keystore password incorrect"
- **Solution**: Verify password
- **Note**: Password is case-sensitive

#### Error: "Key alias not found"
- **Solution**: Verify alias name (should be "finora")
- **Check**: `keytool -list -v -keystore finora-release.keystore`

#### Error: "Package name mismatch"
- **Solution**: Ensure package in `app.config.js` matches keystore
- Current: `com.finora.app`

## Best Practices

### Security

1. **Never Commit Credentials**
   - Keystores
   - Certificates
   - Passwords
   - API keys

2. **Use Secure Storage**
   - Password managers
   - Encrypted storage
   - EAS Build (recommended)

3. **Limit Access**
   - Only team members who need it
   - Use team credentials (EAS)

### Team Collaboration

1. **Use EAS Build**
   - Shared credentials
   - No local setup needed
   - Automatic management

2. **Document Process**
   - Keep this guide updated
   - Document any custom steps

3. **Version Control**
   - Track configuration changes
   - Document credential locations (not passwords!)

## EAS Build vs Manual

### EAS Build (Recommended)

**Pros:**
- ✅ Automatic management
- ✅ Secure storage
- ✅ Team collaboration
- ✅ No local setup
- ✅ Automatic renewal

**Cons:**
- ❌ Requires EAS account
- ❌ Less control

### Manual

**Pros:**
- ✅ Full control
- ✅ No EAS dependency
- ✅ Local builds

**Cons:**
- ❌ Manual certificate management
- ❌ Security risks (if not handled properly)
- ❌ Team coordination needed
- ❌ Renewal management

## Quick Reference

### iOS (EAS Build)
```bash
eas build:configure
eas build --platform ios --profile production
```

### Android (EAS Build)
```bash
eas credentials
eas build --platform android --profile production
```

### Check Credentials (EAS)
```bash
eas credentials
```

### View Build Status
```bash
eas build:list
```

## Next Steps

After code signing is configured:

1. **Test Build**: Create test build first
2. **Verify Signing**: Check build is properly signed
3. **Production Build**: Create production build
4. **Submit**: Upload to app stores

See [PRODUCTION_BUILD_CHECKLIST.md](./PRODUCTION_BUILD_CHECKLIST.md) for build steps.

