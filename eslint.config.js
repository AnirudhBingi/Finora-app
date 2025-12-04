const restrictedIndexPatterns = [
  "**/services/**/index",
  "**/services/index",
  "**/types/index",
  "**/state/**/index",
  "**/state/useExpenseStore",
  "**/services/facade/advancedFeatures/internal/notifications/pushNotificationsService",
];

const patternEntries = (patterns, message) =>
  patterns.map((pattern) => ({
    group: [pattern],
    message,
    allowTypeImports: false,
  }));

module.exports = [
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: "module",
      parser: require("@typescript-eslint/parser"),
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      "@typescript-eslint": require("@typescript-eslint/eslint-plugin"),
    },
    rules: {
      "import/first": "off",
      "no-unused-vars": "warn",
      "no-console": "warn",
      "@typescript-eslint/no-unused-vars": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            ...patternEntries(
              restrictedIndexPatterns,
              "Import the concrete module instead of barrel or internal paths."
            ),
            {
              group: ["**/services/facade/*/internal/**"],
              message:
                "Import from facade instead of internal services. Use facade API: advancedFeaturesService.* or profileService.* etc.",
              allowTypeImports: true,
            },
          ],
          paths: [
            {
              name: "../services/facade/advancedFeatures/internal/notifications/pushNotificationsService",
              message: "Import the notifications facade instead of pushNotificationsService directly.",
            },
            {
              name: "./services/facade/advancedFeatures/internal/notifications/pushNotificationsService",
              message: "Import the notifications facade instead of pushNotificationsService directly.",
            },
          ],
        },
      ],
    },
    ignores: ["/dist/*", "rootStore.example.ts", "nativewind-env.d.ts", "node_modules/**"],
  },
  // Override: Allow internal imports in test files and utilities
  {
    files: ["**/__tests__/**", "**/*.test.ts", "**/*.test.tsx", "**/utils/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: patternEntries(
            [
            "**/services/**/index",
            "**/services/index",
            "**/types/index",
            "**/state/**/index",
            "**/state/useExpenseStore",
          ],
            "Import the concrete module instead of barrel or internal paths."
          ),
        },
      ],
    },
  },
];
