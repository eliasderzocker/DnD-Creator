import Anthropic from '@anthropic-ai/sdk';

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

export interface AskOptions {
  apiKey: string;
  model?: string;
  system: string;
  messages: ChatMessage[];
  maxTokens?: number;
  effort?: 'low' | 'medium' | 'high';
  fetchImpl?: typeof fetch;
}

/**
 * Calls the Claude Messages API directly from the browser with the user's own key.
 * Uses server-side refusal fallbacks so a declined request is re-run on a fallback model.
 */
export async function askClaude(o: AskOptions): Promise<string> {
  if (!o.apiKey) throw new Error('Kein API-Schlüssel hinterlegt (Einstellungen → KI-Begleiter).');
  const client = new Anthropic({ apiKey: o.apiKey, baseURL: 'https://api.anthropic.com', dangerouslyAllowBrowser: true, fetch: o.fetchImpl, maxRetries: 1 });
  try {
    const res = await client.beta.messages.create({
      model: o.model || 'claude-opus-5-5',
      max_tokens: o.maxTokens ?? 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: o.effort ?? 'medium' },
      system: o.system,
      messages: o.messages,
    });
    if (res.stop_reason === 'refusal') throw new Error('Die Anfrage wurde vom Modell abgelehnt. Formuliere sie anders und versuche es erneut.');
    return res.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim();
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('API-Schlüssel ungültig.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('Zu viele Anfragen – bitte kurz warten.');
    if (e instanceof Anthropic.APIError) throw new Error(`API-Fehler ${e.status ?? ''}: ${e.message}`);
    throw e;
  }
}
