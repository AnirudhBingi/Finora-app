module.exports = {
  expo: {
    name: "Finora",
    slug: "finora",
    scheme: "finora",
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
      bundleIdentifier: "com.finora.app",
      infoPlist: {
        NSCameraUsageDescription: "We need access to your camera to capture photos of receipts and upload profile pictures.",
        NSPhotoLibraryUsageDescription: "We need access to your photo library to select and upload images for receipts and profile pictures.",
        NSLocationWhenInUseUsageDescription: "We need your location to track rides and calculate distances for the ride share feature. Location is only used when you actively use the ride tracking feature.",
        NSContactsUsageDescription: "We need access to your contacts to help you find and add friends. This is optional and you can add friends manually if you prefer.",
        NSCalendarsUsageDescription: "We need access to your calendar to schedule chores and events. This is optional.",
        NSUserTrackingUsageDescription: "We use this to improve your app experience with personalized content. You can opt out in Settings."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.finora.app",
      permissions: [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "READ_CONTACTS",
        "READ_CALENDAR",
        "WRITE_CALENDAR"
      ]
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
