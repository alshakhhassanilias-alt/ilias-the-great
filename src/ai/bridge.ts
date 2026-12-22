/**
 * The live AI. When the game runs as a private page inside the owner's AI account, the page may ask the model behind
 * that account to think: read an order in plain words, answer as a foreign leader, or play the great powers for a
 * season. Everywhere else (a file on disk, the public link, the desktop app) there is no AI and the built-in brains do
 * the work, so nothing in the game may depend on it.
 *
 * Every call spends the owner's own usage, so calls are only ever made because the player pressed something: never
 * from a timer, never retried by the code.
 */
interface AskError { code?: string; reason?: string; message?: string }
type Ask = { json(input: string | { role: 'user' | 'assistant'; content: string }[], o?: { signal?: AbortSignal; cache?: boolean; modelTier?: string }): Promise<unknown> };
type Host = { use(name: string): Promise<unknown> };

export type AiState = 'checking' | 'on' | 'off' | 'denied';
export const ai: { state: AiState; note: string } = { state: 'checking', note: '' };
let ask: Ask | null = null;
let started: Promise<AiState> | null = null;
let changed: () => void = () => { /* set by the store */ };

/** Look for the AI once, at start-up. Asks nothing and costs nothing. */
export function connectAi(onChange: () => void): Promise<AiState> {
  changed = onChange;
  return (started ??= (async () => {
    const host = (globalThis as { claude?: Host }).claude;
    try { ask = host?.use ? ((await host.use('sample')) as Ask | null) : null; } catch { ask = null; }
    ai.state = ask ? 'on' : 'off';
    changed();
    return ai.state;
  })());
}
export const aiOn = () => ai.state === 'on' && !!ask;

const SAY: Record<string, string> = {
  not_granted: 'You did not allow the game to use your AI, so the built-in brains take over. Reload the page to be asked again.',
  sampling_disabled: 'AI is switched off for this account. The built-in brains take over.',
  rate_limited: 'Your AI plan has reached its limit for now. The game goes on with the built-in brains; try again later.',
  session_expired: 'You have been signed out. Sign in again to bring the live AI back.',
  refused: 'The AI would not answer that. Try saying it another way.',
  invalid_json: 'The AI answered in a way the game could not read. Try once more.',
  empty_completion: 'The AI had nothing to say to that. Try saying it another way.',
};
/** One question, one JSON answer; null (with `ai.note` set) when there is none. */
export async function think(prompt: string, signal?: AbortSignal): Promise<Record<string, unknown> | null> {
  if (!aiOn()) return null;
  ai.note = '';
  try {
    const r = await ask!.json(prompt, { signal, cache: false });
    if (r && typeof r === 'object' && !Array.isArray(r)) return r as Record<string, unknown>;
    ai.note = SAY.invalid_json;
  } catch (e) {
    const x = (e ?? {}) as AskError, code = x.code ?? '';
    if (code === 'cancelled') return null;
    ai.note = SAY[code] ?? 'The line to the AI dropped. Try again in a moment.';
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(code)) { ai.state = 'denied'; ask = null; }
  }
  changed();
  return null;
}
