import { askClaude } from './claude';

function mockFetch(body: object) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init! });
    return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return { fn: fn as typeof fetch, calls };
}

const ok = {
  id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-5', stop_reason: 'end_turn', stop_sequence: null,
  content: [{ type: 'text', text: 'Hallo!' }], usage: { input_tokens: 1, output_tokens: 1 },
};

it('sends a messages request with system prompt, model and fallbacks', async () => {
  const m = mockFetch(ok);
  const text = await askClaude({ apiKey: 'sk-test', model: 'claude-opus-5-5', system: 'SYS', messages: [{ role: 'user', content: 'Hi' }], fetchImpl: m.fn });
  expect(text).toBe('Hallo!');
  expect(m.calls[0].url).toMatch(/^https:\/\/api\.anthropic\.com\/v1\/messages/);
  const body = JSON.parse(String(m.calls[0].init.body));
  expect(body).toMatchObject({ model: 'claude-opus-5-5', system: 'SYS', messages: [{ role: 'user', content: 'Hi' }], fallbacks: 'default' });
  const h = m.calls[0].init.headers as unknown as { get?: (k: string) => string | null } & Record<string, string>;
  const get = (k: string) => (typeof h.get === 'function' ? h.get(k) : h[k]);
  expect(get('authorization')).toBe('Bearer sk-test');
  expect(get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
});

it('throws a German error without key', async () => {
  await expect(askClaude({ apiKey: '', system: '', messages: [{ role: 'user', content: 'x' }] })).rejects.toThrow(/API-Schlüssel/);
});

it('reports refusals clearly', async () => {
  const m = mockFetch({ ...ok, stop_reason: 'refusal', content: [] });
  await expect(askClaude({ apiKey: 'k', system: '', messages: [{ role: 'user', content: 'x' }], fetchImpl: m.fn })).rejects.toThrow(/abgelehnt/);
});
