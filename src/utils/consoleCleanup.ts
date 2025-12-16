/**
 * Console Cleanup Utility
 * 
 * This utility helps clean up console statements from production code
 * while keeping them for development builds.
 */

import { Platform } from 'react-native';

// Development flag - set to false for production builds
const IS_DEVELOPMENT = __DEV__;

/**
 * Enhanced console wrapper that only logs in development
 */
export const devConsole = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log(...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn(...args);
    }
  },
  error: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.error(...args);
    }
  },
  info: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.info(...args);
    }
  },
  debug: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.debug(...args);
    }
  },
};

/**
 * Production-safe logging utility
 * Only logs errors in production, everything in development
 */
export const logger = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log(...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn(...args);
    }
  },
  error: (...args: any[]) => {
    // Always log errors, even in production
    console.error(...args);
  },
  info: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.info(...args);
    }
  },
  debug: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.debug(...args);
    }
  },
};

/**
 * Performance logging utility
 * Only logs in development
 */
export const perfLogger = {
  time: (label: string) => {
    if (IS_DEVELOPMENT) {
      console.time(label);
    }
  },
  timeEnd: (label: string) => {
    if (IS_DEVELOPMENT) {
      console.timeEnd(label);
    }
  },
  timeLog: (label: string, ...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.timeLog(label, ...args);
    }
  },
};

/**
 * Conditional logging utility
 * Logs based on conditions
 */
export const conditionalLogger = {
  logIf: (condition: boolean, ...args: any[]) => {
    if (condition && IS_DEVELOPMENT) {
      console.log(...args);
    }
  },
  warnIf: (condition: boolean, ...args: any[]) => {
    if (condition && IS_DEVELOPMENT) {
      console.warn(...args);
    }
  },
  errorIf: (condition: boolean, ...args: any[]) => {
    if (condition) {
      console.error(...args);
    }
  },
};

/**
 * Feature-specific logging utilities
 */
export const authLogger = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log('[AUTH]', ...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn('[AUTH]', ...args);
    }
  },
  error: (...args: any[]) => {
    console.error('[AUTH]', ...args);
  },
};

export const dataLogger = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log('[DATA]', ...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn('[DATA]', ...args);
    }
  },
  error: (...args: any[]) => {
    console.error('[DATA]', ...args);
  },
};

export const communityLogger = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log('[COMMUNITY]', ...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn('[COMMUNITY]', ...args);
    }
  },
  error: (...args: any[]) => {
    console.error('[COMMUNITY]', ...args);
  },
};

export const expenseLogger = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log('[EXPENSE]', ...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn('[EXPENSE]', ...args);
    }
  },
  error: (...args: any[]) => {
    console.error('[EXPENSE]', ...args);
  },
};

export const uiLogger = {
  log: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.log('[UI]', ...args);
    }
  },
  warn: (...args: any[]) => {
    if (IS_DEVELOPMENT) {
      console.warn('[UI]', ...args);
    }
  },
  error: (...args: any[]) => {
    console.error('[UI]', ...args);
  },
};

/**
 * Remove all console statements from production builds
 * This function should be called at the app entry point
 */
export const cleanupConsole = () => {
  if (!IS_DEVELOPMENT) {
    // Override console methods in production
    console.log = () => {};
    console.warn = () => {};
    console.info = () => {};
    console.debug = () => {};
    // Keep console.error for critical errors
  }
};

/**
 * Get logging configuration for current environment
 */
export const getLoggingConfig = () => {
  return {
    isDevelopment: IS_DEVELOPMENT,
    platform: Platform.OS,
    shouldLog: IS_DEVELOPMENT,
    shouldLogErrors: true, // Always log errors
    shouldLogWarnings: IS_DEVELOPMENT,
    shouldLogInfo: IS_DEVELOPMENT,
    shouldLogDebug: IS_DEVELOPMENT,
  };
};
