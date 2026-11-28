// Claude through the claude.ai artifact viewer (`sample` capability): runs on the viewer's own account.
let pending = null
let lastReason = ''

export function getSample() {
  if (!pending) {
    pending = (async () => {
      for (let i = 0; i < 50 && !window.claude?.use; i++) await new Promise(r => setTimeout(r, 100))
      if (!window.claude?.use) { lastReason = 'no-viewer'; return null }
      try {
        const s = await window.claude.use('sample')
        if (!s) lastReason = 'not-served'
        return s
      } catch (e) { lastReason = 'error'; return null }
    })()
  }
  return pending
}
export const unavailableReason = () => lastReason

const DEAD = new Set(['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'])
export const isDead = e => DEAD.has(e?.code)

export async function askJSON(prompt, { onText, signal, tier = 'default' } = {}) {
  const s = await getSample()
  if (!s) throw { code: 'unavailable', message: 'Claude is not available on this page.' }
  return s.json(prompt, { cache: false, modelTier: tier, signal, onText: onText ? u => onText(u.text || '') : undefined })
}

export async function askText(prompt, { onText, signal, tier = 'default' } = {}) {
  const s = await getSample()
  if (!s) throw { code: 'unavailable', message: 'Claude is not available on this page.' }
  const r = await s(prompt, { cache: false, modelTier: tier, signal, onText: onText ? u => onText(u.text || '') : undefined })
  return r.text
}

export function explain(e) {
  switch (e?.code) {
    case 'unavailable': return 'Claude is not connected on this page. Open the game on claude.ai while signed in.'
    case 'not_granted': return 'This page is not allowed to use Claude. Use the Permissions button (top right) to allow it, then try again.'
    case 'sampling_disabled': return 'Claude is not available for this account.'
    case 'rate_limited': return e.reason === 'usage_limit' ? 'You have hit your Claude usage limit for now. Try again later.' : 'Claude is busy right now. Wait a few seconds and try again.'
    case 'refused': return 'Claude would not write that one. Rephrase it and try again.'
    case 'invalid_json': return 'The reply came back garbled. Try again.'
    case 'session_expired': return 'Your claude.ai session expired. Sign in again and retry.'
    case 'cancelled': return 'Cancelled.'
    case 'prompt_too_large': return 'Too much history to send. Start a new chat or shorten your actions.'
    default: return (e?.message || String(e)) + (e?.code ? ` (${e.code})` : '')
  }
}

export async function openPermissions() {
  try { const p = await window.claude?.use?.('permissions'); if (p?.manage) { await p.manage(); return true } } catch { /* fall through */ }
  return false
}
