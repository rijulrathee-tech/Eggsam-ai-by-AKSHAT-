// Shared OpenRouter client with multi-key rotation
// Reads OPENROUTER_API_KEYS (comma-separated) from env, falls back to OPENROUTER_API_KEY

let keyList: string[] = [];
let currentKeyIndex = 0;

function initKeys() {
  if (keyList.length > 0) return;
  const keysEnv = process.env.OPENROUTER_API_KEYS || process.env.OPENROUTER_API_KEY || '';
  keyList = keysEnv.split(',').map(k => k.trim()).filter(Boolean);
  if (keyList.length === 0) {
    console.warn('[OpenRouter] No API keys found in OPENROUTER_API_KEYS or OPENROUTER_API_KEY');
  } else {
    console.log(`[OpenRouter] Loaded ${keyList.length} API key(s)`);
  }
}

export function getKeyCount(): number {
  initKeys();
  return keyList.length;
}

export function getCurrentKeyLabel(): string {
  initKeys();
  if (keyList.length === 0) return 'none';
  const key = keyList[currentKeyIndex];
  // Show first 8 and last 4 chars for identification
  return key.length > 12 ? `${key.slice(0, 8)}...${key.slice(-4)}` : key;
}

function advanceKey(): boolean {
  if (keyList.length <= 1) return false;
  currentKeyIndex = (currentKeyIndex + 1) % keyList.length;
  console.log(`[OpenRouter] Rotated to key ${currentKeyIndex + 1}/${keyList.length} (${getCurrentKeyLabel()})`);
  return true;
}

export interface CallOpenRouterOptions {
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  model?: string;
  maxTokens?: number;
  temperature?: number;
  responseFormat?: { type: 'json_object' };
}

export async function callOpenRouter(opts: CallOpenRouterOptions): Promise<string> {
  initKeys();

  if (keyList.length === 0) {
    throw new Error('No OpenRouter API keys configured. Set OPENROUTER_API_KEYS in environment.');
  }

  const model = opts.model || 'openai/gpt-4o-mini';
  const maxTokens = opts.maxTokens || 2000;
  const temperature = opts.temperature ?? 0.2;

  let lastError: Error | null = null;
  const maxAttempts = keyList.length;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const key = keyList[currentKeyIndex];

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          'X-Title': 'Eggsam AI',
        },
        body: JSON.stringify({
          model,
          messages: opts.messages,
          max_tokens: maxTokens,
          temperature,
          response_format: opts.responseFormat,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData: any = {};
        try { errorData = JSON.parse(errorText); } catch { errorData = { message: errorText }; }

        const status = response.status;
        const errorMessage = errorData.error?.message || errorData.message || `HTTP ${status}`;

        // Rotate on rate limit or auth errors
        if (status === 429 || status === 401 || status === 403 || status === 400) {
          console.warn(`[OpenRouter] Key ${getCurrentKeyLabel()} returned ${status}: ${errorMessage}`);
          const rotated = advanceKey();
          if (!rotated) {
            throw new Error(`OpenRouter error (${status}): ${errorMessage}`);
          }
          lastError = new Error(errorMessage);
          continue; // retry with next key
        }

        throw new Error(`OpenRouter error (${status}): ${errorMessage}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;

      if (!content) {
        throw new Error('OpenRouter returned empty content');
      }

      return content;
    } catch (err: any) {
      lastError = err;
      // If it's a network error, try next key
      if (err.name === 'TypeError' || err.message?.includes('fetch')) {
        console.warn(`[OpenRouter] Network error with key ${getCurrentKeyLabel()}: ${err.message}`);
        const rotated = advanceKey();
        if (!rotated) throw err;
        continue;
      }
      // For other errors, don't rotate - throw immediately
      throw err;
    }
  }

  throw lastError || new Error('All OpenRouter keys exhausted');
}