// Development configuration for VibeCode iOS app
// This suppresses TypeScript errors and console output during development

module.exports = {
  expo: {
    name: "vibecode",
    slug: "vibecode",
    scheme: "vibecode",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "light",
    newArchEnabled: true,

    // Development-specific settings
    extra: {
      // Enable console logging but suppress TypeScript errors
      disableConsole: false,
      enableErrorLogging: true,
      useConsole: true,
      suppressTypeScriptErrors: true,
    },

    ios: {
      supportsTablet: true,
      // Development iOS settings
      bundleIdentifier: "com.vibecode.app.dev",
    },

    android: {
      edgeToEdgeEnabled: true,
      // Development Android settings
      package: "com.vibecode.app.dev",
    },

    plugins: [
      "expo-build-properties",
      "expo-font",
      "expo-mail-composer",
      "expo-sqlite",
      "expo-video",
      "expo-web-browser",
    ],

    // Build properties for development
    buildProperties: {
      ios: {
        // Enable console logging in development
        enableConsoleLogging: true,
        // Suppress TypeScript errors
        suppressTypeScriptErrors: true,
      },
      android: {
        // Enable console logging in development
        enableConsoleLogging: true,
        // Suppress TypeScript errors
        suppressTypeScriptErrors: true,
      },
    },
  },
};
