// Error Logging Service for VibeCode iOS app
// This service provides configurable error logging that can work with or without console

interface ErrorLogEntry {
  timestamp: number;
  level: "error" | "warn" | "info" | "debug";
  message: string;
  error?: Error;
  context?: any;
  stack?: string;
}

class ErrorLoggingService {
  private logs: ErrorLogEntry[] = [];
  private maxLogs = 1000; // Keep only last 1000 logs in memory
  private isEnabled = __DEV__; // Only enabled in development by default
  private shouldUseConsole = __DEV__; // Only use console in development

  constructor() {
    // Check environment variables for configuration
    this.isEnabled = process.env.EXPO_PUBLIC_ENABLE_ERROR_LOGGING === "true" || __DEV__;
    this.shouldUseConsole = process.env.EXPO_PUBLIC_USE_CONSOLE === "true" || __DEV__;
  }

  // Main error logging method
  error(message: string, error?: Error, context?: any): void {
    if (!this.isEnabled) return;

    const logEntry: ErrorLogEntry = {
      timestamp: Date.now(),
      level: "error",
      message,
      error,
      context,
      stack: error?.stack,
    };

    this.addLog(logEntry);
    this.outputToConsole(logEntry);
  }

  // Warning logging method
  warn(message: string, context?: any): void {
    if (!this.isEnabled) return;

    const logEntry: ErrorLogEntry = {
      timestamp: Date.now(),
      level: "warn",
      message,
      context,
    };

    this.addLog(logEntry);
    this.outputToConsole(logEntry);
  }

  // Info logging method
  info(message: string, context?: any): void {
    if (!this.isEnabled) return;

    const logEntry: ErrorLogEntry = {
      timestamp: Date.now(),
      level: "info",
      message,
      context,
    };

    this.addLog(logEntry);
    this.outputToConsole(logEntry);
  }

  // Debug logging method
  debug(message: string, context?: any): void {
    if (!this.isEnabled) return;

    const logEntry: ErrorLogEntry = {
      timestamp: Date.now(),
      level: "debug",
      message,
      context,
    };

    this.addLog(logEntry);
    this.outputToConsole(logEntry);
  }

  // Add log to internal storage
  private addLog(logEntry: ErrorLogEntry): void {
    this.logs.push(logEntry);

    // Keep only the last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }
  }

  // Output to console if enabled
  private outputToConsole(logEntry: ErrorLogEntry): void {
    if (!this.shouldUseConsole) return;

    try {
      const prefix = "[VIBECODE]";
      const timestamp = new Date(logEntry.timestamp).toISOString();

      switch (logEntry.level) {
        case "error":
          if (typeof console !== "undefined" && console.error) {
            console.error(`${prefix} [ERROR] ${timestamp} - ${logEntry.message}`, logEntry.error, logEntry.context);
          }
          break;
        case "warn":
          if (typeof console !== "undefined" && console.warn) {
            console.warn(`${prefix} [WARN] ${timestamp} - ${logEntry.message}`, logEntry.context);
          }
          break;
        case "info":
          if (typeof console !== "undefined" && console.info) {
            console.info(`${prefix} [INFO] ${timestamp} - ${logEntry.message}`, logEntry.context);
          }
          break;
        case "debug":
          if (typeof console !== "undefined" && console.debug) {
            console.debug(`${prefix} [DEBUG] ${timestamp} - ${logEntry.message}`, logEntry.context);
          }
          break;
      }
    } catch (e) {
      // Silently fail if console is not available
    }
  }

  // Get all logs
  getLogs(): ErrorLogEntry[] {
    return [...this.logs];
  }

  // Get logs by level
  getLogsByLevel(level: ErrorLogEntry["level"]): ErrorLogEntry[] {
    return this.logs.filter((log) => log.level === level);
  }

  // Clear all logs
  clearLogs(): void {
    this.logs = [];
  }

  // Export logs as JSON
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  // Enable/disable logging
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  // Enable/disable console output
  setConsoleOutput(enabled: boolean): void {
    this.shouldUseConsole = enabled;
  }

  // Check if logging is enabled
  isLoggingEnabled(): boolean {
    return this.isEnabled;
  }

  // Check if console output is enabled
  isConsoleOutputEnabled(): boolean {
    return this.shouldUseConsole;
  }
}

// Create singleton instance
const errorLoggingService = new ErrorLoggingService();

// Export the service instance and class
export default errorLoggingService;
export { ErrorLoggingService };

// Convenience functions for easy use throughout the app
export const logError = (message: string, error?: Error, context?: any) => {
  errorLoggingService.error(message, error, context);
};

export const logWarn = (message: string, context?: any) => {
  errorLoggingService.warn(message, context);
};

export const logInfo = (message: string, context?: any) => {
  errorLoggingService.info(message, context);
};

export const logDebug = (message: string, context?: any) => {
  errorLoggingService.debug(message, context);
};
