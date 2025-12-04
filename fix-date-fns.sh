#!/bin/bash

# Fix date-fns import warnings script
echo "🔧 Fixing date-fns import warnings..."

# Clean node_modules and package-lock.json
echo "🧹 Cleaning node_modules and package-lock.json..."
rm -rf node_modules
rm -f package-lock.json

# Install dependencies with the updated date-fns version
echo "📦 Installing dependencies with optimized date-fns..."
npm install

# Clear Metro cache
echo "🗑️ Clearing Metro cache..."
npx expo start --clear

echo "✅ Date-fns import warnings fix completed!"
echo "📝 Summary of changes:"
echo "   - Downgraded date-fns to v3.6.0 (stable with React Native)"
echo "   - Updated Metro config with proper resolver settings"
echo "   - Optimized all date-fns imports to use specific submodules"
echo "   - Disabled package exports to avoid Metro resolver conflicts"
echo ""
echo "🚀 You can now run your app without date-fns import warnings!"
