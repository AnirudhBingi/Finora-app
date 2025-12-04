module.exports = {
  expo: {
    name: "expense-tracker",
    slug: "expense-tracker",
    scheme: "expense-tracker",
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
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.expensetracker.app"
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.expensetracker.app"
    },
    platforms: ["ios", "android"],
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
      eas: {
        projectId: "88fea681-6449-43c7-a64c-8749b26990d4"
      }
    }
  }
};
