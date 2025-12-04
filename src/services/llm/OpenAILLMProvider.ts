/**
 * OpenAI LLM Provider
 * 
 * Integrates with OpenAI's GPT models for semantic receipt parsing
 * Supports GPT-4, GPT-3.5-turbo, and future models
 * 
 * Configuration via environment:
 * - EXPO_PUBLIC_OPENAI_API_KEY
 * - EXPO_PUBLIC_OPENAI_MODEL (default: gpt-4-turbo-preview)
 * - EXPO_PUBLIC_OPENAI_BASE_URL (optional: for proxies/Azure)
 */

import { ILLMProvider, LLMProviderConfig, LLMProviderAvailability, LLMCompletionRequest, LLMCompletionResponse } from './ILLMProvider';

export class OpenAILLMProvider implements ILLMProvider {
  readonly name = 'openai';
  
  private config: LLMProviderConfig | null = null;
  private initialized = false;

  async initialize(config: LLMProviderConfig): Promise<void> {
    console.log('🔧 [OpenAI] Initializing LLM provider...');
    
    if (!config.apiKey || config.apiKey === '') {
      console.warn('⚠️ [OpenAI] API key not configured');
    }
    
    this.config = config;
    this.initialized = true;
    
    console.log(`✅ [OpenAI] Initialized with model: ${config.model}`);
  }

  async isAvailable(): Promise<LLMProviderAvailability> {
    if (!this.config || !this.config.apiKey || this.config.apiKey === 'your_openai_api_key_here') {
      return {
        available: false,
        reason: 'API key not configured',
      };
    }

    // Check if we can reach the API (optional ping)
    // For now, assume available if key is set
    
    return {
      available: true,
      estimatedCost: 0.01, // Rough estimate per request
    };
  }

  async complete(request: LLMCompletionRequest): Promise<LLMCompletionResponse> {
    const startTime = Date.now();
    console.log('🤖 [OpenAI] Generating completion...');

    if (!this.config) {
      return {
        success: false,
        content: '',
        provider: this.name,
        processingTime: Date.now() - startTime,
        error: 'Provider not initialized',
      };
    }

    try {
      const availability = await this.isAvailable();
      if (!availability.available) {
        return {
          success: false,
          content: '',
          provider: this.name,
          processingTime: Date.now() - startTime,
          error: availability.reason,
        };
      }

      const baseURL = this.config.baseURL || 'https://api.openai.com/v1';
      const url = `${baseURL}/chat/completions`;

      const requestBody = {
        model: this.config.model,
        messages: request.messages,
        temperature: request.temperature ?? 0.1, // Low temp for structured output
        max_tokens: request.maxTokens ?? 2000,
        response_format: request.responseFormat === 'json_object' 
          ? { type: 'json_object' }
          : undefined,
      };

      const timeoutMs = request.timeout || this.config.timeout || 30000;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.config.apiKey}`,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          const errorText = await response.text();
          console.error('❌ [OpenAI] API error:', response.status, errorText);
          
          return {
            success: false,
            content: '',
            provider: this.name,
            processingTime: Date.now() - startTime,
            error: `API error: ${response.status}`,
          };
        }

        const data = await response.json();

        if (!data.choices || data.choices.length === 0) {
          return {
            success: false,
            content: '',
            provider: this.name,
            processingTime: Date.now() - startTime,
            error: 'No completion generated',
          };
        }

        const content = data.choices[0].message.content;
        const processingTime = Date.now() - startTime;

        console.log('✅ [OpenAI] Completion generated:');
        console.log(`   Model: ${data.model}`);
        console.log(`   Time: ${processingTime}ms`);
        console.log(`   Tokens: ${data.usage?.total_tokens || 'unknown'}`);

        return {
          success: true,
          content,
          usage: data.usage ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          } : undefined,
          model: data.model,
          provider: this.name,
          processingTime,
        };

      } catch (error) {
        clearTimeout(timeoutId);
        
        if (error instanceof Error && error.name === 'AbortError') {
          return {
            success: false,
            content: '',
            provider: this.name,
            processingTime: Date.now() - startTime,
            error: `Request timeout after ${timeoutMs}ms`,
          };
        }
        
        throw error;
      }

    } catch (error) {
      console.error('❌ [OpenAI] Completion failed:', error);
      
      return {
        success: false,
        content: '',
        provider: this.name,
        processingTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Completion failed',
      };
    }
  }

  async dispose(): Promise<void> {
    console.log('🔧 [OpenAI] Disposing LLM provider...');
    this.config = null;
    this.initialized = false;
  }
}

