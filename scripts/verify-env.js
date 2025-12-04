#!/usr/bin/env node

/**
 * Environment Variables Verification Script
 * 
 * This script helps verify that all required environment variables are properly configured
 * for the Finora app, including Firebase, Google Vision API, and OpenAI API keys.
 * 
 * Usage: node scripts/verify-env.js
 */

const fs = require('fs');
const path = require('path');

// ANSI color codes for console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

function checkEnvFile() {
  const envPath = path.join(process.cwd(), '.env');
  const envExamplePath = path.join(process.cwd(), 'env.example');
  
  console.log(colorize('\n🔍 Checking Environment Configuration...\n', 'cyan'));
  
  // Check if .env file exists
  if (!fs.existsSync(envPath)) {
    console.log(colorize('❌ .env file not found!', 'red'));
    console.log(colorize('📝 Creating .env file from env.example...', 'yellow'));
    
    if (fs.existsSync(envExamplePath)) {
      fs.copyFileSync(envExamplePath, envPath);
      console.log(colorize('✅ .env file created!', 'green'));
      console.log(colorize('⚠️  Please edit .env file and add your actual API keys', 'yellow'));
      return false;
    } else {
      console.log(colorize('❌ env.example file not found!', 'red'));
      return false;
    }
  }
  
  console.log(colorize('✅ .env file found', 'green'));
  return true;
}

function validateEnvVariables() {
  const envPath = path.join(process.cwd(), '.env');
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  // Required Firebase variables
  const requiredFirebaseVars = [
    'EXPO_PUBLIC_FIREBASE_API_KEY',
    'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
    'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'EXPO_PUBLIC_FIREBASE_APP_ID'
  ];
  
  // Optional but important variables
  const optionalVars = [
    'EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID',
    'EXPO_PUBLIC_GOOGLE_VISION_API_KEY',
    'EXPO_PUBLIC_OPENAI_API_KEY',
    'EXPO_PUBLIC_OPENAI_MODEL'
  ];
  
  console.log(colorize('\n📋 Checking Required Firebase Variables:', 'blue'));
  let allRequiredPresent = true;
  
  requiredFirebaseVars.forEach(varName => {
    const regex = new RegExp(`^${varName}=(.+)$`, 'm');
    const match = envContent.match(regex);
    
    if (match && match[1] && match[1] !== 'your_' + varName.toLowerCase().replace('expo_public_', '').replace(/_/g, '_') + '_here') {
      console.log(colorize(`  ✅ ${varName}`, 'green'));
    } else {
      console.log(colorize(`  ❌ ${varName} - Missing or using placeholder value`, 'red'));
      allRequiredPresent = false;
    }
  });
  
  console.log(colorize('\n🔧 Checking Optional API Keys:', 'blue'));
  
  optionalVars.forEach(varName => {
    const regex = new RegExp(`^${varName}=(.+)$`, 'm');
    const match = envContent.match(regex);
    
    if (match && match[1]) {
      const value = match[1];
      const placeholderPattern = 'your_' + varName.toLowerCase().replace('expo_public_', '').replace(/_/g, '_') + '_here';
      
      if (value === placeholderPattern) {
        console.log(colorize(`  ⚠️  ${varName} - Using placeholder (demo mode)`, 'yellow'));
      } else {
        console.log(colorize(`  ✅ ${varName} - Configured`, 'green'));
      }
    } else {
      console.log(colorize(`  ❌ ${varName} - Not found`, 'red'));
    }
  });
  
  return allRequiredPresent;
}

function checkApiKeyFormats() {
  const envPath = path.join(process.cwd(), '.env');
  const envContent = fs.readFileSync(envPath, 'utf8');
  
  console.log(colorize('\n🔑 Validating API Key Formats:', 'blue'));
  
  // Check Google Vision API Key format
  const googleVisionMatch = envContent.match(/^EXPO_PUBLIC_GOOGLE_VISION_API_KEY=(.+)$/m);
  if (googleVisionMatch && googleVisionMatch[1] !== 'your_google_vision_api_key_here') {
    const key = googleVisionMatch[1];
    if (key.startsWith('AIza') && key.length >= 35) {
      console.log(colorize('  ✅ Google Vision API Key format looks correct', 'green'));
    } else {
      console.log(colorize('  ⚠️  Google Vision API Key format may be incorrect', 'yellow'));
      console.log(colorize('     Expected format: AIzaSy... (35+ characters)', 'yellow'));
    }
  }
  
  // Check OpenAI API Key format
  const openaiMatch = envContent.match(/^EXPO_PUBLIC_OPENAI_API_KEY=(.+)$/m);
  if (openaiMatch && openaiMatch[1] !== 'your_openai_api_key_here') {
    const key = openaiMatch[1];
    if ((key.startsWith('sk-') && key.length >= 20) || key.startsWith('sk-proj-')) {
      console.log(colorize('  ✅ OpenAI API Key format looks correct', 'green'));
    } else {
      console.log(colorize('  ⚠️  OpenAI API Key format may be incorrect', 'yellow'));
      console.log(colorize('     Expected format: sk-... or sk-proj-... (20+ characters)', 'yellow'));
    }
  }
}

function provideInstructions() {
  console.log(colorize('\n📚 Next Steps:', 'cyan'));
  console.log(colorize('1. If any variables are missing, edit your .env file', 'white'));
  console.log(colorize('2. Get Firebase config from: https://console.firebase.google.com', 'white'));
  console.log(colorize('3. Get Google Vision API key from: https://console.cloud.google.com/apis/credentials', 'white'));
  console.log(colorize('4. Get OpenAI API key from: https://platform.openai.com/api-keys', 'white'));
  console.log(colorize('5. Restart Metro bundler: npm start -- --reset-cache', 'white'));
  
  console.log(colorize('\n🎭 Demo Mode:', 'magenta'));
  console.log(colorize('You can run the app in demo mode by leaving API keys as placeholder values.', 'white'));
  console.log(colorize('The app will use mock data for OCR and LLM features.', 'white'));
  
  console.log(colorize('\n🚀 Production Mode:', 'green'));
  console.log(colorize('For full functionality, configure real API keys in your .env file.', 'white'));
}

function main() {
  console.log(colorize('🔧 Finora Environment Verification Script', 'bright'));
  console.log(colorize('==========================================', 'bright'));
  
  const envExists = checkEnvFile();
  if (!envExists) {
    provideInstructions();
    return;
  }
  
  const allRequiredPresent = validateEnvVariables();
  checkApiKeyFormats();
  
  console.log(colorize('\n📊 Summary:', 'cyan'));
  if (allRequiredPresent) {
    console.log(colorize('✅ All required Firebase variables are configured!', 'green'));
    console.log(colorize('🎉 Your app should work correctly.', 'green'));
  } else {
    console.log(colorize('❌ Some required variables are missing or using placeholder values.', 'red'));
    console.log(colorize('⚠️  Please configure your .env file before running the app.', 'yellow'));
  }
  
  provideInstructions();
}

// Run the verification
main();
