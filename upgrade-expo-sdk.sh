#!/bin/bash

echo "🚀 Upgrading Expo SDK from 53 to 54..."

# Clear node_modules and package-lock.json
echo "📦 Cleaning existing dependencies..."
rm -rf node_modules
rm -f package-lock.json
rm -f bun.lock

# Install dependencies
echo "📥 Installing updated dependencies..."
npm install

# Clear Expo cache
echo "🧹 Clearing Expo cache..."
npx expo install --fix

echo "✅ Expo SDK upgrade complete!"
echo ""
echo "📱 Next steps:"
echo "1. Run 'npx expo start' to start the development server"
echo "2. Scan the QR code with Expo Go on your device"
echo "3. The app should now launch successfully!"
echo ""
echo "🔧 If you encounter any issues:"
echo "- Run 'npx expo doctor' to check for any configuration issues"
echo "- Check the Expo documentation for SDK 54 migration guide"
