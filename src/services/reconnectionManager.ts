/**
 * Reconnection Manager
 * 
 * Manages automatic reconnection for real-time services with exponential backoff.
 * Provides connection health monitoring and failover strategies.
 * 
 * @module services/reconnectionManager
 */

import { EventEmitter } from 'events';

/**
 * Reconnection state
 */
export type ReconnectionState = 
  | 'connected'
  | 'disconnected'
  | 'reconnecting'
  | 'failed';

/**
 * Reconnection configuration
 */
export interface ReconnectionConfig {
  maxAttempts: number;          // Max reconnection attempts (default: 10)
  initialDelay: number;         // Initial delay in ms (default: 1000)
  maxDelay: number;             // Max delay in ms (default: 60000)
  backoffMultiplier: number;    // Backoff multiplier (default: 2)
  jitterEnabled: boolean;       // Add random jitter to delays (default: true)
  jitterMax: number;            // Max jitter in ms (default: 1000)
}

/**
 * Reconnection status
 */
export interface ReconnectionStatus {
  state: ReconnectionState;
  attempt: number;
  maxAttempts: number;
  nextRetryIn: number;          // ms until next retry
  lastError?: string;
  connectionUptime: number;     // ms since last successful connection
  totalDowntime: number;        // ms of total downtime
}

/**
 * Reconnection Manager
 * 
 * Handles automatic reconnection with exponential backoff and jitter.
 * 
 * Features:
 * - Exponential backoff: 1s, 2s, 4s, 8s, 16s, 32s, 60s (max)
 * - Random jitter to prevent thundering herd
 * - Connection health monitoring
 * - Automatic failover after max attempts
 * - Downtime tracking
 * 
 * @example
 * ```typescript
 * const manager = new ReconnectionManager({
 *   maxAttempts: 10,
 *   initialDelay: 1000,
 *   maxDelay: 60000
 * });
 * 
 * // Set reconnection handler
 * manager.setReconnectHandler(async () => {
 *   await connectToWebSocket();
 * });
 * 
 * // Set fallback handler
 * manager.setFallbackHandler(async () => {
 *   await connectToFirebase();
 * });
 * 
 * // Start reconnection on disconnect
 * manager.onDisconnect();
 * 
 * // Listen for events
 * manager.on('reconnecting', (attempt) => {
 *   console.log(`Reconnecting... attempt ${attempt}`);
 * });
 * 
 * manager.on('reconnected', () => {
 *   console.log('Reconnected successfully!');
 * });
 * ```
 */
export class ReconnectionManager extends EventEmitter {
  private config: ReconnectionConfig;
  private state: ReconnectionState = 'disconnected';
  private attemptCount = 0;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private reconnectHandler: (() => Promise<void>) | null = null;
  private fallbackHandler: (() => Promise<void>) | null = null;
  
  // Connection tracking
  private lastConnectedAt: number = 0;
  private lastDisconnectedAt: number = 0;
  private totalDowntime: number = 0;
  private lastError: string | undefined;

  constructor(config?: Partial<ReconnectionConfig>) {
    super();
    
    this.config = {
      maxAttempts: config?.maxAttempts || 10,
      initialDelay: config?.initialDelay || 1000,
      maxDelay: config?.maxDelay || 60000,
      backoffMultiplier: config?.backoffMultiplier || 2,
      jitterEnabled: config?.jitterEnabled !== false,
      jitterMax: config?.jitterMax || 1000
    };
  }

  /**
   * Set reconnection handler
   * 
   * This function will be called on each reconnection attempt.
   * 
   * @param handler - Async function that attempts to reconnect
   */
  setReconnectHandler(handler: () => Promise<void>): void {
    this.reconnectHandler = handler;
  }

  /**
   * Set fallback handler
   * 
   * This function will be called if max reconnection attempts are reached.
   * 
   * @param handler - Async function to switch to fallback connection
   */
  setFallbackHandler(handler: () => Promise<void>): void {
    this.fallbackHandler = handler;
  }

  /**
   * Called when connection is lost
   * 
   * Starts the reconnection process with exponential backoff.
   */
  onDisconnect(error?: string): void {
    if (this.state === 'reconnecting') {
      return; // Already reconnecting
    }

    this.state = 'disconnected';
    this.lastError = error;
    this.lastDisconnectedAt = Date.now();
    
    // Calculate downtime if was previously connected
    if (this.lastConnectedAt > 0) {
      const downtime = this.lastDisconnectedAt - this.lastConnectedAt;
      this.totalDowntime += downtime;
    }

    this.emit('disconnected', { error });
    console.log(`🔌 Connection lost${error ? `: ${error}` : ''}`);

    // Start reconnection
    this.startReconnection();
  }

  /**
   * Called when connection is successful
   */
  onConnect(): void {
    this.state = 'connected';
    this.attemptCount = 0;
    this.lastConnectedAt = Date.now();
    this.lastError = undefined;

    // Clear any pending reconnection
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.emit('connected');
    console.log('✅ Connection established');
  }

  /**
   * Start reconnection process
   */
  private startReconnection(): void {
    if (!this.reconnectHandler) {
      console.error('❌ No reconnect handler set');
      return;
    }

    this.attemptReconnection();
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  private async attemptReconnection(): Promise<void> {
    this.attemptCount++;
    this.state = 'reconnecting';

    const delay = this.calculateDelay();
    
    this.emit('reconnecting', {
      attempt: this.attemptCount,
      maxAttempts: this.config.maxAttempts,
      nextRetryIn: delay
    });

    console.log(
      `🔄 Reconnecting in ${(delay / 1000).toFixed(1)}s ` +
      `(attempt ${this.attemptCount}/${this.config.maxAttempts})`
    );

    this.reconnectTimeout = setTimeout(async () => {
      try {
        if (!this.reconnectHandler) {
          throw new Error('No reconnect handler');
        }

        // Attempt reconnection
        await this.reconnectHandler();
        
        // Success
        this.onConnect();
        this.emit('reconnected', {
          attempt: this.attemptCount
        });
        
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        this.lastError = errorMsg;
        
        console.error(`❌ Reconnection attempt ${this.attemptCount} failed: ${errorMsg}`);
        
        if (this.attemptCount < this.config.maxAttempts) {
          // Retry with exponential backoff
          this.attemptReconnection();
        } else {
          // Max attempts reached
          this.onMaxAttemptsReached();
        }
      }
    }, delay);
  }

  /**
   * Calculate reconnection delay with exponential backoff and jitter
   * 
   * Formula: min(maxDelay, initialDelay * (multiplier ^ attempt)) + jitter
   * 
   * @returns Delay in milliseconds
   */
  private calculateDelay(): number {
    const { initialDelay, maxDelay, backoffMultiplier, jitterEnabled, jitterMax } = this.config;

    // Exponential backoff
    const exponentialDelay = initialDelay * Math.pow(backoffMultiplier, this.attemptCount - 1);
    
    // Cap at max delay
    const cappedDelay = Math.min(exponentialDelay, maxDelay);

    // Add random jitter to prevent thundering herd
    const jitter = jitterEnabled ? Math.random() * jitterMax : 0;

    return cappedDelay + jitter;
  }

  /**
   * Called when max reconnection attempts are reached
   */
  private async onMaxAttemptsReached(): Promise<void> {
    this.state = 'failed';
    
    this.emit('max_attempts_reached', {
      attempts: this.attemptCount,
      totalDowntime: this.totalDowntime
    });

    console.warn(
      `⚠️ Max reconnection attempts (${this.config.maxAttempts}) reached. ` +
      `Total downtime: ${(this.totalDowntime / 1000).toFixed(1)}s`
    );

    // Try fallback handler if available
    if (this.fallbackHandler) {
      console.log('🔄 Attempting fallback connection...');
      
      try {
        await this.fallbackHandler();
        this.onConnect();
        this.emit('fallback_success');
        console.log('✅ Fallback connection successful');
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        console.error(`❌ Fallback connection failed: ${errorMsg}`);
        this.emit('fallback_failed', { error: errorMsg });
      }
    } else {
      console.warn('⚠️ No fallback handler configured');
    }
  }

  /**
   * Manually trigger reconnection
   * 
   * Resets attempt count and starts reconnection.
   */
  async reconnect(): Promise<void> {
    console.log('🔄 Manual reconnection triggered');
    
    // Reset attempt count
    this.attemptCount = 0;
    
    // Clear any pending reconnection
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    // Start reconnection
    this.startReconnection();
  }

  /**
   * Cancel ongoing reconnection attempts
   */
  cancel(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.state = 'disconnected';
    this.attemptCount = 0;
    
    console.log('✓ Reconnection cancelled');
    this.emit('cancelled');
  }

  /**
   * Get current reconnection status
   * 
   * @returns Current status
   */
  getStatus(): ReconnectionStatus {
    const nextRetryIn = this.state === 'reconnecting' && this.attemptCount > 0
      ? this.calculateDelay()
      : 0;

    const connectionUptime = this.state === 'connected' && this.lastConnectedAt > 0
      ? Date.now() - this.lastConnectedAt
      : 0;

    return {
      state: this.state,
      attempt: this.attemptCount,
      maxAttempts: this.config.maxAttempts,
      nextRetryIn,
      lastError: this.lastError,
      connectionUptime,
      totalDowntime: this.totalDowntime
    };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.totalDowntime = 0;
    this.attemptCount = 0;
    this.lastError = undefined;
    console.log('✓ Reconnection stats reset');
  }

  /**
   * Update configuration
   * 
   * @param config - Partial configuration to update
   */
  updateConfig(config: Partial<ReconnectionConfig>): void {
    this.config = {
      ...this.config,
      ...config
    };
    console.log('✓ Reconnection config updated');
  }

  /**
   * Check if currently reconnecting
   * 
   * @returns True if reconnection in progress
   */
  isReconnecting(): boolean {
    return this.state === 'reconnecting';
  }

  /**
   * Check if connected
   * 
   * @returns True if connected
   */
  isConnected(): boolean {
    return this.state === 'connected';
  }

  /**
   * Clean up resources
   */
  destroy(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    this.removeAllListeners();
    this.state = 'disconnected';
    
    console.log('✓ Reconnection manager destroyed');
  }
}

/**
 * Create preconfigured reconnection manager for WebSocket
 * 
 * @returns Configured ReconnectionManager instance
 */
export function createWebSocketReconnectionManager(): ReconnectionManager {
  return new ReconnectionManager({
    maxAttempts: 10,
    initialDelay: 1000,       // 1 second
    maxDelay: 60000,          // 60 seconds
    backoffMultiplier: 2,     // 1s, 2s, 4s, 8s, 16s, 32s, 60s...
    jitterEnabled: true,
    jitterMax: 1000           // 0-1 second random jitter
  });
}

/**
 * Create preconfigured reconnection manager for Firebase
 * 
 * @returns Configured ReconnectionManager instance
 */
export function createFirebaseReconnectionManager(): ReconnectionManager {
  return new ReconnectionManager({
    maxAttempts: 5,
    initialDelay: 2000,       // 2 seconds (Firebase is slower)
    maxDelay: 30000,          // 30 seconds
    backoffMultiplier: 1.5,   // Slower backoff
    jitterEnabled: true,
    jitterMax: 2000
  });
}

