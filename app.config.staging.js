// Staging configuration for Expense Tracker app
// Used for testing before production deployment
module.exports = {
  expo: {
    name: "expense-tracker-staging",
    slug: "expense-tracker-staging",
    scheme: "expense-tracker-staging",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    platforms: ["ios", "android"],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.expensetracker.app.staging"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.expensetracker.app.staging"
    },
    plugins: [
      [
        "expo-notifications",
        {
          icon: "./assets/icon.png",
          color: "#ffffff",
          defaultChannel: "default"
        }
      ]
    ],
    updates: {
      url: "https://u.expo.dev/88fea681-6449-43c7-a64c-8749b26990d4"
    },
    runtimeVersion: {
      policy: "appVersion"
    },
    extra: {
      environment: "staging",
      eas: {
        projectId: "88fea681-6449-43c7-a64c-8749b26990d4"
      },
      // Staging-specific configs can be added here
      // These are accessible via Constants.expoConfig.extra
    }
  }
};

