/**
 * LLM Provider Interface
 * 
 * Defines the contract for pluggable LLM providers used in receipt parsing
 * Enables easy switching between providers (OpenAI, Anthropic, local models, etc.)
 */

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMCompletionRequest {
  messages: LLMMessage[];
  temperature?: number; // 0-1, lower = more deterministic
  maxTokens?: number;
  responseFormat?: 'text' | 'json_object';
  timeout?: number; // ms
}

export interface LLMCompletionResponse {
  success: boolean;
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model?: string;
  provider: string;
  processingTime: number;
  error?: string;
}

export interface LLMProviderConfig {
  apiKey: string;
  model: string;
  baseURL?: string;
  timeout?: number;
  maxRetries?: number;
}

export interface LLMProviderAvailability {
  available: boolean;
  reason?: string;
  quotaRemaining?: number;
  estimatedCost?: number;
}

/**
 * Base interface for all LLM providers
 */
export interface ILLMProvider {
  /**
   * Unique identifier for this provider
   */
  readonly name: string;

  /**
   * Initialize the provider
   */
  initialize(config: LLMProviderConfig): Promise<void>;

  /**
   * Check if provider is available
   */
  isAvailable(): Promise<LLMProviderAvailability>;

  /**
   * Generate completion
   */
  complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse>;

  /**
   * Clean up resources
   */
  dispose(): Promise<void>;
}

