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
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.expensetracker.app.dev"
    },
    plugins: []
  }
};
