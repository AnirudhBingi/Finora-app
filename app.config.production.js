// Production configuration for VibeCode iOS app
// This ensures console logging is disabled in production builds

module.exports = {
  expo: {
    name: "vibecode",
    slug: "vibecode",
    scheme: "vibecode",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    newArchEnabled: true,

    // Production-specific settings
    extra: {
      // Disable console logging in production
      disableConsole: true,
      enableErrorLogging: false,
      useConsole: false,
    },

    ios: {
      supportsTablet: true,
      // Production iOS settings
      bundleIdentifier: "com.vibecode.app",
    },

    android: {
      edgeToEdgeEnabled: true,
      // Production Android settings
      package: "com.vibecode.app",
    },

    plugins: [
      "expo-build-properties",
      "expo-font",
      "expo-mail-composer",
      "expo-sqlite",
      "expo-video",
      "expo-web-browser",
    ],

    // Build properties for production
    buildProperties: {
      ios: {
        // Disable console logging in iOS builds
        enableConsoleLogging: false,
      },
      android: {
        // Disable console logging in Android builds
        enableConsoleLogging: false,
      },
    },
  },
};
