# 🔥 Firebase Setup Guide for Expense Tracker App

## **Overview**
This guide will help you set up Firebase for your Expense Tracker application. Follow these steps carefully to ensure proper configuration and security.

## **🚨 CRITICAL: Environment Variables Setup**

### **Step 1: Create Environment File**
1. Copy the example environment file:
   ```bash
   cp env.example .env
   ```

2. Open `.env` and replace the placeholder values with your actual Firebase configuration.

### **Step 2: Firebase Configuration Values**
Replace these values in your `.env` file:

```env
# Firebase Configuration
EXPO_PUBLIC_FIREBASE_API_KEY=your_actual_api_key_here
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789:web:abcdef123456
EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID=G-ABCDEF1234
```

## **🔧 Firebase Project Setup**

### **Step 1: Create Firebase Project**
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project"
3. Enter project name (e.g., "expense-tracker-app")
4. Enable Google Analytics (recommended)
5. Choose analytics account or create new one

### **Step 2: Add Web App**
1. In your Firebase project, click the web icon (</>)
2. Register app with nickname (e.g., "expense-tracker-web")
3. Copy the configuration object
4. Use these values in your `.env` file

### **Step 3: Enable Services**
Enable these Firebase services in your project:

#### **Authentication**
1. Go to Authentication > Sign-in method
2. Enable Email/Password authentication
3. Enable Phone authentication (optional)
4. Configure authorized domains

#### **Firestore Database**
1. Go to Firestore Database
2. Click "Create database"
3. Choose "Start in test mode" (we'll secure it later)
4. Select location closest to your users
5. Deploy the security rules from `firestore.rules`

#### **Storage**
1. Go to Storage
2. Click "Get started"
3. Choose "Start in test mode" (we'll secure it later)
4. Select location closest to your users
5. Deploy the security rules from `storage.rules`

## **🔒 Security Rules Deployment**

### **Deploy Firestore Rules**
```bash
firebase deploy --only firestore:rules
```

### **Deploy Storage Rules**
```bash
firebase deploy --only storage
```

### **Deploy All Rules**
```bash
firebase deploy --only firestore:rules,storage
```

## **📱 App Configuration**

### **Step 1: Install Firebase CLI**
```bash
npm install -g firebase-tools
```

### **Step 2: Login to Firebase**
```bash
firebase login
```

### **Step 3: Initialize Firebase in Project**
```bash
firebase init
```

Select these options:
- Firestore: Rules
- Storage: Rules
- Functions: JavaScript (optional)

### **Step 4: Configure Firebase**
The `firebase.json` file should look like this:
```json
{
  "firestore": {
    "rules": "firestore.rules",
    "indexes": "firestore.indexes.json"
  },
  "functions": {
    "source": "functions",
    "predeploy": ["npm --prefix \"$RESOURCE_DIR\" run build"]
  },
  "storage": {
    "rules": "storage.rules"
  }
}
```

## **🧪 Testing Configuration**

### **Step 1: Test Firebase Connection**
Run the app and check the console for:
```
✅ Firebase configuration validated successfully
✅ Firebase app initialized successfully
✅ Firebase Auth initialized successfully
```

### **Step 2: Test Authentication**
1. Try to sign up with a test account
2. Check if user is created in Firestore
3. Verify authentication state changes

### **Step 3: Test Firestore Access**
1. Create a test expense
2. Check if it appears in Firestore
3. Verify security rules are working

## **🚨 Common Issues & Solutions**

### **Issue: "Missing required Firebase configuration"**
**Solution**: Ensure all environment variables are set in `.env` file

### **Issue: "Firebase initialization failed"**
**Solution**: Check if Firebase project exists and API key is correct

### **Issue: "Permission denied" errors**
**Solution**: Deploy updated security rules to Firebase

### **Issue: Environment variables not loading**
**Solution**: 
1. Restart Expo development server
2. Check if `.env` file is in root directory
3. Verify variable names start with `EXPO_PUBLIC_`

## **🔐 Security Best Practices**

### **Environment Variables**
- ✅ Never commit `.env` files to version control
- ✅ Use different Firebase projects for development/staging/production
- ✅ Rotate API keys regularly
- ✅ Use Firebase App Check for additional security

### **Security Rules**
- ✅ Always validate user authentication
- ✅ Implement proper data ownership checks
- ✅ Use least privilege principle
- ✅ Test rules thoroughly before deployment

### **API Keys**
- ✅ Keep API keys secure
- ✅ Use Firebase App Check
- ✅ Monitor API usage
- ✅ Set up proper domain restrictions

## **📊 Monitoring & Analytics**

### **Firebase Console**
- Monitor authentication attempts
- Track database usage
- Monitor storage usage
- View error logs

### **App Performance**
- Monitor app performance
- Track user engagement
- Monitor crash reports
- Analyze user behavior

## **🚀 Production Deployment**

### **Environment Separation**
1. **Development**: Use development Firebase project
2. **Staging**: Use staging Firebase project  
3. **Production**: Use production Firebase project

### **Security Hardening**
1. Deploy production security rules
2. Enable Firebase App Check
3. Set up proper domain restrictions
4. Configure backup and recovery

### **Monitoring Setup**
1. Enable Firebase Performance Monitoring
2. Set up Firebase Crashlytics
3. Configure alerting rules
4. Set up log aggregation

## **📞 Support**

If you encounter issues:
1. Check Firebase Console for errors
2. Review Firebase documentation
3. Check app console logs
4. Verify environment variables
5. Test with Firebase emulators

## **🔗 Useful Links**

- [Firebase Console](https://console.firebase.google.com/)
- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase Security Rules](https://firebase.google.com/docs/rules)
- [Firebase CLI](https://firebase.google.com/docs/cli)
- [Expo Environment Variables](https://docs.expo.dev/guides/environment-variables/)

---

**⚠️ IMPORTANT**: Never commit your `.env` file or expose Firebase API keys in public repositories!
