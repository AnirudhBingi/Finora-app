// Development configuration for Expense Tracker app
module.exports = {
  expo: {
    name: "expense-tracker-dev",
    slug: "expense-tracker-dev",
    scheme: "expense-tracker-dev",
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
      bundleIdentifier: "com.expensetracker.app.dev"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.expensetracker.app.dev"
    },
    plugins: [],
    updates: {
      url: "https://u.expo.dev/88fea681-6449-43c7-a64c-8749b26990d4"
    },
    runtimeVersion: {
      policy: "appVersion"
    },
    extra: {
      eas: {
        projectId: "88fea681-6449-43c7-a64c-8749b26990d4"
      }
    }
  }
};
