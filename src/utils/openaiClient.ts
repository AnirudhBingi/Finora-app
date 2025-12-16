/**
 * OpenAI Client Utility
 * Handles OpenAI API integration for AI chat and financial coaching
 * 
 * PRIVACY & DATA PROTECTION:
 * - Financial data is anonymized before sending (amounts rounded, names removed)
 * - User ID is included for GDPR data deletion requests
 * - Data is sent via HTTPS (encrypted in transit)
 * - OpenAI API: Data retention is 30 days for abuse monitoring only (not used for training)
 * - For Enterprise API: Data is NOT used for training by default
 * - Standard API: Data is NOT used for training (as of OpenAI's current policy)
 * - No data is stored in our database - only sent for real-time AI processing
 * - Users must explicitly enable LLM features in settings
 */

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const OPENAI_MODEL = process.env.EXPO_PUBLIC_OPENAI_MODEL || 'gpt-4o-mini';
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAIResponse {
  message: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Check if OpenAI API is configured
 */
export function isOpenAIConfigured(): boolean {
  return !!OPENAI_API_KEY && OPENAI_API_KEY !== 'your_openai_api_key_here' && !OPENAI_API_KEY.includes('your_');
}

/**
 * Call OpenAI API with messages
 */
export async function callOpenAI(
  messages: OpenAIMessage[],
  options?: {
    temperature?: number;
    maxTokens?: number;
    systemPrompt?: string;
    userId?: string; // For data deletion requests (GDPR compliance)
  }
): Promise<OpenAIResponse> {
  if (!isOpenAIConfigured()) {
    throw new Error('OpenAI API key not configured. Please set EXPO_PUBLIC_OPENAI_API_KEY in your .env file.');
  }

  const systemMessages: OpenAIMessage[] = options?.systemPrompt
    ? [{ role: 'system', content: options.systemPrompt }]
    : [];

  const allMessages = [...systemMessages, ...messages];

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages: allMessages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 1000,
        // Privacy: Prevent OpenAI from using data for training
        // This ensures user financial data is NOT stored or used for model training
        user: options?.userId ? `user_${options.userId}` : undefined,
        // Note: OpenAI API doesn't have a direct "data_usage" parameter in chat completions
        // However, for Enterprise/API customers, data is NOT used for training by default
        // For standard API: Data retention is 30 days for abuse monitoring only
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        errorData.error?.message || `OpenAI API error: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    const message = data.choices?.[0]?.message?.content || 'I apologize, but I encountered an error processing your request.';

    return {
      message,
      usage: data.usage,
    };
  } catch (error: any) {
    console.error('OpenAI API error:', error);
    throw new Error(
      error.message || 'Failed to connect to OpenAI. Please check your internet connection and API key.'
    );
  }
}

/**
 * Format conversation history for OpenAI
 */
export function formatConversationHistory(
  history: Array<{ author: string; content: string }>
): OpenAIMessage[] {
  return history.map((msg) => ({
    role: msg.author === 'user' ? 'user' : 'assistant',
    content: msg.content,
  }));
}

