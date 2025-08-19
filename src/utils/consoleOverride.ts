// Console override utility for Vibecode iOS app
// This disables console logging in production to prevent console errors from showing

// Check if we're in production or if console should be disabled
const isProduction = __DEV__ === false;
const shouldDisableConsole = isProduction || process.env.EXPO_PUBLIC_DISABLE_CONSOLE === "true";

// Store original console methods
const originalConsole = {
  log: console.log,
  warn: console.warn,
  error: console.error,
  info: console.info,
  debug: console.debug,
};

// Override console methods based on environment
if (shouldDisableConsole) {
  // Disable all console methods in production or when explicitly disabled
  console.log = () => {};
  console.warn = () => {};
  console.error = () => {};
  console.info = () => {};
  console.debug = () => {};
} else {
  // In development, keep original console methods but add Vibecode prefix
  console.log = (...args: any[]) => {
    originalConsole.log("[VIBECODE DEV]", ...args);
  };
  console.warn = (...args: any[]) => {
    originalConsole.warn("[VIBECODE DEV]", ...args);
  };
  console.error = (...args: any[]) => {
    originalConsole.error("[VIBECODE DEV]", ...args);
  };
  console.info = (...args: any[]) => {
    originalConsole.info("[VIBECODE DEV]", ...args);
  };
  console.debug = (...args: any[]) => {
    originalConsole.debug("[VIBECODE DEV]", ...args);
  };
}

// Export for manual control if needed
export const enableConsole = () => {
  console.log = originalConsole.log;
  console.warn = originalConsole.warn;
  console.error = originalConsole.error;
  console.info = originalConsole.info;
  console.debug = originalConsole.debug;
};

export const disableConsole = () => {
  console.log = () => {};
  console.warn = () => {};
  console.error = () => {};
  console.info = () => {};
  console.debug = () => {};
};

// Function to check if console is currently disabled
export const isConsoleDisabled = () => {
  return console.log === (() => {});
};

export default console;
