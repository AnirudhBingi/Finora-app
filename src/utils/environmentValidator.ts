/**
 * Environment Variable Validator
 * Validates that all required Firebase environment variables are properly configured
 */

interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

/**
 * Validates that all required Firebase environment variables are present
 */
export const validateFirebaseConfig = (): { isValid: boolean; errors: string[]; config: FirebaseConfig } => {
  const errors: string[] = [];
  const config: FirebaseConfig = {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    measurementId: ''
  };

  // Validate Firebase configuration
  const firebaseVars = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID
  };

  Object.entries(firebaseVars).forEach(([key, value]) => {
    if (!value && key !== 'measurementId') { // measurementId is optional
      errors.push(`Missing Firebase configuration: EXPO_PUBLIC_FIREBASE_${key.toUpperCase()}`);
    } else if (value) {
      config[key as keyof FirebaseConfig] = value;
    }
  });

  // Check for common configuration issues
  if (config.apiKey && config.apiKey.includes('your_')) {
    errors.push('Firebase API key appears to be a placeholder value. Please set your actual Firebase configuration.');
  }

  if (config.projectId && config.projectId.includes('your_')) {
    errors.push('Firebase project ID appears to be a placeholder value. Please set your actual Firebase configuration.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    config
  };
};

/**
 * Logs Firebase configuration validation results
 */
export const logFirebaseConfig = (): void => {
  const validation = validateFirebaseConfig();
  
  if (validation.isValid) {
    console.log('✅ Firebase configuration validated successfully');
    console.log('🔧 Project ID:', validation.config.projectId);
    console.log('🔧 Auth Domain:', validation.config.authDomain);
  } else {
    console.error('❌ Firebase configuration validation failed:');
    validation.errors.forEach(error => {
      console.error(`  - ${error}`);
    });
    console.error('📖 Please check FIREBASE_SETUP.md for setup instructions');
  }
};

/**
 * Gets a specific environment variable with fallback
 */
export const getEnvVar = (key: string, fallback?: string): string => {
  const value = process.env[key];
  if (!value && fallback !== undefined) {
    console.warn(`⚠️ Environment variable ${key} not set, using fallback: ${fallback}`);
    return fallback;
  }
  if (!value) {
    console.error(`❌ Required environment variable ${key} is not set`);
    throw new Error(`Required environment variable ${key} is not set`);
  }
  return value;
};

/**
 * Checks if the app is running in development mode
 */
export const isDevelopment = (): boolean => {
  return __DEV__ === true;
};

/**
 * Checks if the app is running in production mode
 */
export const isProduction = (): boolean => {
  return __DEV__ === false;
};

export default {
  validateFirebaseConfig,
  logFirebaseConfig,
  getEnvVar,
  isDevelopment,
  isProduction
};
