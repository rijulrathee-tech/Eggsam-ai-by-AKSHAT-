/**
 * Shared OpenRouter client with comma-separated API key rotation.
 * Reads OPENROUTER_API_KEYS (comma-separated) or falls back to OPENROUTER_API_KEY.
 * On 429/credit-limit, rotates to next key and retries once.
 */

let keyRotationIndex = 0;
let availableKeys: string[] = [];

function loadKeys(): string[] {
  if (availableKeys.length > 0) return availableKeys;

  const keysEnv = process.env.OPENROUTER_API_KEYS;
  const singleKey = process.env.OPENROUTER_API_KEY;

  if (keysEnv) {
    availableKeys = keysEnv.split(',').map(k => k.trim()).filter(k => k.length > 0);
  } else if (singleKey) {
    availableKeys = [singleKey.trim()];
  }

  return availableKeys;
}

function getCurrentKey(): string | undefined {
  const keys = loadKeys();
  if (keys.length === 0) return undefined;
  return keys[keyRotationIndex % keys.length];
}

function rotateKey(): void {
  const keys = loadKeys();
  if (keys.length > 1) {
    keyRotationIndex = (keyRotationIndex + 1) % keys.length;
  }
}

export interface CallOpenRouterOptions {
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export async function callOpenRouter(options: CallOpenRouterOptions): Promise<string> {
  const keys = loadKeys();

  if (keys.length === 0) {
    throw new Error('No OpenRouter API key configured. Set OPENROUTER_API_KEYS or OPENROUTER_API_KEY.');
  }

  const model = options.model || 'openai/gpt-4o-mini';
  const maxTokens = options.maxTokens ?? 4000;
  const temperature = options.temperature ?? 0.4;

  let lastError: Error | null = null;

  // Try each key at most once (rotate through all keys)
  for (let attempt = 0; attempt < keys.length; attempt++) {
    const apiKey = getCurrentKey();
    if (!apiKey) break;

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://eggsam.ai',
          'X-Title': 'Akshsam AI',
        },
        body: JSON.stringify({
          model,
          messages: options.messages,
          max_tokens: maxTokens,
          temperature,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorMsg = `OpenRouter API error: ${response.status}`;
        try {
          const errJson = JSON.parse(errorText);
          errorMsg = errJson.error?.message || errorMsg;
        } catch {}

        // Check for rate limit / credit limit errors that warrant key rotation
        const isRateLimited = response.status === 429 ||
          /credit|limit|quota|exhausted|insufficient/i.test(errorMsg);

        if (isRateLimited && keys.length > 1) {
          console.warn(`OpenRouter key rate limited (${response.status}), rotating to next key...`);
          rotateKey();
          lastError = new Error(errorMsg);
          continue; // Try next key
        }

        throw new Error(errorMsg);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error('Empty response from OpenRouter');
      }

      return content;

    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));

      // If it's a rate limit error and we have more keys, rotate and retry
      if (keys.length > 1 && /429|credit|limit|quota|exhausted|insufficient/i.test(lastError.message)) {
        console.warn(`OpenRouter error, rotating key: ${lastError.message}`);
        rotateKey();
        continue;
      }

      // For other errors, don't retry with other keys
      throw lastError;
    }
  }

  throw lastError || new Error('All OpenRouter keys exhausted');
}

// Reset rotation index (useful for testing)
export function resetKeyRotation(): void {
  keyRotationIndex = 0;
}

// Get number of available keys (for debugging/status)
export function getKeyCount(): number {
  return loadKeys().length;
}