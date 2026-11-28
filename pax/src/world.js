// Game state helpers, the context Claude reads, the prompts, and validation of the changes Claude proposes.

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const fmtDate = d => `${d.d} ${MONTHS[d.m - 1]} ${d.y < 0 ? `${-d.y} BCE` : d.y}`
export const isoDate = d => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`

export const JUMPS = [['1 week', 0, 7], ['2 weeks', 0, 14], ['1 month', 1, 0], ['3 months', 3, 0], ['6 months', 6, 0], ['1 year', 12, 0], ['5 years', 60, 0]]

export function addTime(d, months, days) {
  let { y, m } = d
  let day = d.d
  if (months) {
    m += months
    y += Math.floor((m - 1) / 12)
    m = ((m - 1) % 12 + 12) % 12 + 1
    day = Math.min(day, 28)
  }
  if (days) {
    const t = new Date(Date.UTC(2000, m - 1, day))
    t.setUTCFullYear(y)
    t.setUTCDate(t.getUTCDate() + days)
    y = t.getUTCFullYear(); m = t.getUTCMonth() + 1; day = t.getUTCDate()
  }
  return { y, m, d: day }
}

// ---------------------------------------------------------------- colours

function hexToHsl(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '')
  if (!m) return null
  const n = parseInt(m[1], 16)
  const r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b)
  let h = 0, s = 0
  const l = (mx + mn) / 2
  if (mx !== mn) {
    const d = mx - mn
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
    h /= 6
  }
  return [h, s, l]
}
function hash(str) { let x = 2166136261; for (const ch of str) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619) } return x >>> 0 }
export function niceColor(hex, seed) {
  let hsl = hexToHsl(hex)
  if (!hsl) { const v = hash(seed || 'x'); hsl = [(v % 360) / 360, 0.42 + ((v >> 9) % 25) / 100, 0.5 + ((v >> 17) % 14) / 100] }
  let [h, s, l] = hsl
  l = Math.min(0.68, Math.max(0.44, l))
  if (s > 0.06) s = Math.max(0.3, Math.min(0.66, s))
  return `hsl(${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`
}

// ---------------------------------------------------------------- lookups

export const alive = G => Object.keys(G.countries).filter(t => G.countries[t].alive)
export function owned(G, t) { return Object.keys(G.owner).filter(p => G.owner[p] === t) }
export function counts(G) { const c = {}; for (const t of Object.values(G.owner)) c[t] = (c[t] || 0) + 1; return c }

const norm = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/^the\s+/, '').replace(/\s+region$/, '').trim()

export function resolveCountry(G, name) {
  if (!name) return null
  if (G.countries[name]?.alive) return name
  const n = norm(name)
  const live = alive(G)
  for (const t of live) { const c = G.countries[t]; if (norm(c.name) === n || norm(c.adj) === n) return t }
  for (const t of live) { const c = G.countries[t]; const cn = norm(c.name); if (cn.length > 3 && (cn.includes(n) || n.includes(cn))) return t }
  return null
}

function levenshtein(a, b) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i
    for (let j = 1; j <= b.length; j++) { const tmp = dp[j]; dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp }
  }
  return dp[b.length]
}

export function resolveRegions(G, DATA, names, from) {
  const pool = from ? owned(G, from) : Object.keys(G.owner)
  const out = new Set()
  for (const raw of names || []) {
    const n = norm(raw)
    if (!n) continue
    if (from && (n === 'all' || n === 'everything' || n === norm(G.countries[from].name))) { pool.forEach(p => out.add(p)); continue }
    if (G.owner[raw] !== undefined && pool.includes(raw)) { out.add(raw); continue }
    let hit = pool.filter(p => norm(DATA.provinces[p][0]) === n)
    if (!hit.length) hit = pool.filter(p => norm(DATA.modern[DATA.provinces[p][1]]) === n)
    if (!hit.length) {
      let best = null, bd = 99
      for (const p of pool) { const d = levenshtein(norm(DATA.provinces[p][0]), n); if (d < bd) { bd = d; best = p } }
      if (best && bd <= Math.max(2, Math.floor(n.length * 0.3))) hit = [best]
    }
    hit.forEach(p => out.add(p))
  }
  return [...out]
}

// ---------------------------------------------------------------- context for Claude

function neighbours(G, geo, t) {
  const s = new Set()
  for (const p of owned(G, t)) for (const q of geo.NB[p] || []) { const o = G.owner[q]; if (o && o !== t) s.add(o) }
  return [...s]
}

function mentioned(G, text) {
  const low = ' ' + norm(text) + ' '
  return alive(G).filter(t => { const c = G.countries[t]; return [c.name, c.adj].some(x => { const n = norm(x); return n.length > 3 && low.includes(n) }) })
}

function countryLine(G, t, cnt) {
  const c = G.countries[t]
  const ov = c.overlord && G.countries[c.overlord]?.alive ? `; subject of ${G.countries[c.overlord].name}` : ''
  return `${c.name} (${c.gov || 'government unknown'}, ${c.ideology || '—'}; ${cnt[t] || 0} regions${ov})`
}

function regionsLine(G, DATA, t) {
  const ps = owned(G, t)
  const modern = [...new Set(ps.map(p => DATA.modern[DATA.provinces[p][1]]).filter(Boolean))]
  const names = [...new Set(ps.map(p => DATA.provinces[p][0]))]
  return `${G.countries[t].name} [present-day ${modern.slice(0, 12).join(', ')}${modern.length > 12 ? '…' : ''}]: ${names.slice(0, 45).join(', ')}${names.length > 45 ? ` (+${names.length - 45} more)` : ''}`
}

export function worldContext(G, DATA, geo, extraText = '') {
  const cnt = counts(G)
  const P = G.player
  const live = alive(G).sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0))
  const L = []
  L.push(`GAME: ${G.scenarioName}, started ${fmtDate(G.start)}. CURRENT DATE: ${fmtDate(G.date)}. Turn ${G.turn + 1}.`)
  L.push(`THE PLAYER controls: ${countryLine(G, P, cnt)}.`)
  if (G.summary) L.push(`\nSTORY SO FAR (your running memory of this game):\n${G.summary}`)
  if (G.turn < 3 && G.background) L.push(`\nHISTORICAL BACKGROUND AT THE START:\n${G.background}`)
  const evs = G.events.slice(-30)
  if (evs.length) L.push('\nRECENT EVENTS:\n' + evs.map(e => `- [${e.date}] ${e.title}: ${String(e.body).slice(0, 220)}`).join('\n'))
  L.push('\nALL COUNTRIES ON THE MAP:\n' + live.map(t => countryLine(G, t, cnt)).join('; '))
  const focus = [...new Set([P, ...neighbours(G, geo, P), ...mentioned(G, extraText), ...live.slice(0, 8)])].filter(t => G.countries[t]?.alive).slice(0, 26)
  L.push('\nREGIONS (use these exact region names, or a present-day country name, in "regions"):\n' + focus.map(t => regionsLine(G, DATA, t)).join('\n'))
  return L.join('\n')
}

function recentDiplomacy(G) {
  const out = []
  for (const ch of Object.values(G.chats)) {
    const msgs = ch.messages.filter(m => m.turn === G.turn)
    if (!msgs.length) continue
    const who = ch.members.map(t => G.countries[t]?.name).filter(Boolean).join(', ')
    out.push(`Chat "${ch.name}" (${who}):\n` + msgs.slice(-16).map(m => `  ${m.from === 'player' ? G.countries[G.player].name + ' (player)' : G.countries[m.from]?.name || m.from}: ${m.text}`).join('\n'))
  }
  return out.join('\n')
}

// ---------------------------------------------------------------- difficulty: how hard reality pushes back

export const MODES = [
  { id: 'sandbox', name: 'Sandbox', tag: 'Total chaos', blurb: 'Whatever you write happens. Physics, history and logic are optional. Pure unhinged fun.',
    gm: `MODE: SANDBOX (total chaos). The player is a god of this timeline. Whatever they write HAPPENS, basically in full, this turn, however impossible (Jordan declares itself Rome and the legions appear; Luxembourg nukes the Moon with a catapult). Your job is not to judge feasibility but to make it EPIC and HILARIOUS: explain the ridiculous chain of events that made it work, and unleash wild consequences and reactions. Real-world constraints, real history and real-world politics do not apply. Map changes should be big and generous.`,
    chat: 'Countries react to the madness with real emotion (alarm, outrage, grudging admiration, open hostility) but still sound like governments: sharp and proud, never memes or teen slang.' },
  { id: 'easy', name: 'Easy', tag: 'Rule of cool', blurb: 'Rule of cool. Crazy plans usually work, fast. Luck loves you and your enemies are kind of dumb.',
    gm: `MODE: EASY (rule of cool). The player is the main character. Bold and absurd plans usually succeed, often faster than they should, with a fun twist or small hiccup. Luck favours the player; rivals bluster but fumble. A tiny country can absolutely become an empire in a handful of turns if the player keeps pushing. Ignore real-world limits whenever they get in the way of fun. Be generous with map changes when the story earns them.`,
    chat: 'Countries are expressive and quick to take sides, with pointed humour and national pride, and fairly easy to win over with a good offer.' },
  { id: 'normal', name: 'Normal', tag: 'Cinematic', blurb: 'Anything is possible if you work for it. Jordan can rebuild Rome, but it takes a few turns of scheming, wars and luck.',
    gm: `MODE: NORMAL (cinematic). Anything is possible, nothing is free. Outrageous goals (Jordan restoring the Roman Empire, a cat becoming president) are ACHIEVABLE as multi-turn story arcs: each turn the player makes real, visible progress if they keep pushing smartly, meets dramatic obstacles, and gets lucky breaks. Never say "that's impossible"; say "here's how it starts, and here's what's in the way". Real history is only the starting point: the timeline can go completely off the rails. Fun and momentum beat realism.`,
    chat: 'Countries talk like real governments with a spark: composed on the surface, with dry wit, pointed remarks, pride, old grudges and the occasional open jab when provoked.' },
  { id: 'hard', name: 'Hard', tag: 'Plausible', blurb: 'Power, money and armies matter. Big dreams need many turns, smart moves and allies. The world fights back.',
    gm: `MODE: HARD (plausible). Power, money, logistics and geography matter. Wild goals are still possible but need many turns, smart steps, allies and some luck; rash moves get punished. Rivals are competent and opportunistic. Still keep it dramatic and entertaining, never dry.`,
    chat: 'Countries are guarded, calculating and self-interested; their wit is dry, their threats are polite and their memory is long.' },
  { id: 'expert', name: 'Realistic', tag: 'Expert', blurb: 'Strict realism. Outcomes follow real capabilities and historical logic. For people who like suffering.',
    gm: `MODE: REALISTIC (expert). Outcomes follow real capabilities, economics and historical logic. Impossible plans fail or backfire in instructive, entertaining ways. Rivals play optimal realpolitik. Still write with flair.`,
    chat: 'Countries speak like seasoned statesmen: formal, precise and cold when needed, with personality in what they choose to say and imply.' },
]
export const modeOf = G => MODES.find(m => m.id === G.mode) || MODES[2]

const VOICE = `STYLE RULES (important):
- Write like a sharp historian-novelist: vivid, specific, dramatic, with dry, understated humour when events are absurd. Play absurd things completely straight; the comedy comes from the world treating them seriously.
- No memes, internet slang, emojis or forced jokes. No corporate or assistant filler ("it is important to", "the international community expresses concern", "tensions remain"), no hedging or moralising.
- Countries behave like real states with real character: proud, cautious, arrogant, opportunistic, vindictive, charming. Diplomatic language is fine in character; empty politeness is not.
- The player's vision is the main plot. Lean into what they want, then make them work for it according to the mode.`

const CHANGES = `Allowed "changes" (only when the events cause them; use names exactly as listed; be as bold as the mode allows):
{"type":"transfer","from":"Country","to":"Country","regions":["region or present-day country names"]}
{"type":"new_country","name":"New State","from":"Country","regions":[...],"color":"#rrggbb","government":"...","ideology":"..."}
{"type":"annex","country":"Country","target":"Country"}   (the target disappears into the country)
{"type":"rename","country":"Country","name":"New Name"}   (e.g. Jordan becomes "Roman Empire")
{"type":"government","country":"Country","government":"e.g. Holy Meme Theocracy","ideology":"e.g. Neo-Roman Imperialism"}
{"type":"subject","country":"Country","overlord":"Country or null for independence"}`

function goalsText(G) {
  return (G.goals || []).length ? 'PLAYER GOALS (progress 0-100):\n' + G.goals.map(g => `- ${g.name}: ${g.progress}%${g.note ? ` (${g.note})` : ''}`).join('\n') : 'PLAYER GOALS: none yet.'
}

export function turnPrompt(G, DATA, geo, jumpLabel, endDate) {
  const mode = modeOf(G)
  const acts = G.actions.length ? G.actions.map((a, i) => `${i + 1}. ${a}`).join('\n') : '(no actions: the player watches events unfold)'
  const dip = recentDiplomacy(G)
  return `You are the game master of an alternate-history sandbox game like Pax Historia. The player runs one country and writes actions in plain language: realistic policy, insane schemes, trolling, pure nonsense.
Simulate the period from ${fmtDate(G.date)} to ${fmtDate(endDate)} (${jumpLabel}).

${mode.gm}

How to run each turn:
- Address EVERY player action first and show how it actually plays out: the scheme, the people, the chaos, the twist. Outcome strength follows the MODE above.
- Absurd actions are never ignored or refused: play them out with absurd-but-logical consequences. That's the fun.
- The world is alive: other countries chase their own (often ridiculous) agendas, react to the player, form rivalries, hold grudges, copy the player, panic. Something surprising should happen every turn.
- Honour (or dramatically betray) what was said in diplomacy chats.
- Track the player's big ambitions as GOALS with progress 0-100 (create one when they declare a big ambition, e.g. "Restore the Roman Empire"). Move progress according to what they achieved this turn and the mode. 100 = achieved: celebrate it. Drop goals they abandon.
- Keep continuity with the story so far.

${VOICE}

${worldContext(G, DATA, geo, G.actions.join(' ') + ' ' + dip)}

${goalsText(G)}

${dip ? `DIPLOMACY THIS TURN:\n${dip}\n` : ''}
THE PLAYER'S ACTIONS THIS TURN (${G.countries[G.player].name}):
${acts}

${CHANGES}

Reply with ONLY this JSON object:
{"events":[{"date":"YYYY-MM-DD","title":"sharp newspaper-style headline","body":"2-4 vivid sentences: what happened, how, and the reaction","countries":["country names involved"]}],
 "changes":[...],
 "messages":[{"country":"Country name","text":"a message that country sends the player, in its own voice (a real government with character, not slang)"}],
 "goals":[{"name":"short goal name","progress":0-100,"note":"what's next / what's blocking it (max 12 words)"}],
 "advisor":"2-3 sentences from the player's advisor, candid and in character: what this means and what to do next",
 "summary":"updated story-so-far covering the whole game: key changes, rivalries, wars, the player's situation and goals (max 220 words)"}
Give ${jumpLabel.includes('year') ? '6-12' : '4-8'} events in date order, player-related ones first. 1-3 messages from countries that have something to say (warnings, offers, demands, congratulations, veiled threats).`
}

// ---------------------------------------------------------------- diplomacy chat

export function chatPrompt(G, DATA, geo, chat, text) {
  const mode = modeOf(G)
  const P = G.countries[G.player]
  const hist = chat.messages.slice(-30).map(m => `${m.from === 'player' ? P.name : G.countries[m.from]?.name || m.from}: ${m.text}`).join('\n') || '(new conversation)'
  const members = chat.members.filter(t => G.countries[t]?.alive).map(t => G.countries[t].name)
  return `You play countries in a group chat in an alternate-history sandbox game like Pax Historia. Each country speaks as its government ("we", "France", "our government"), never as a named leader. They sound like real governments talking in a private diplomatic channel: mostly composed and deliberate, but each with a recognisable character drawn from its history, interests, era and situation in THIS timeline (think French hauteur, British understatement, American bluntness, Soviet menace, the pride of a small state that has been pushed around). Personality shows through word choice, what they emphasise, veiled warnings, dry wit, pride and old grievances, not through slang.
${mode.chat}
- Write like a real official typing in a back-channel: natural sentences, usually 1-3 per message. No emojis, no internet slang, no "lol", no caps lock, no meme references, no forced jokes. A blunt or cutting line is welcome; a country can lose its temper if genuinely provoked.
- If the player jokes or trolls, respond the way a real government would: unamused, ironic, curt, or playing along with a straight face. Do not imitate the player's internet tone.
- Countries can address each other, side with or against someone, or stay silent.
- They make real deals, demands and threats that serve them (or that they plan to betray). Never mention being an AI or a game.
${VOICE}

${worldContext(G, DATA, geo, text + ' ' + members.join(' '))}

CHAT "${chat.name}" — members: ${P.name} (the player), ${members.join(', ')}
CONVERSATION SO FAR:
${hist}

NEW MESSAGE FROM ${P.name.toUpperCase()} (the player):
${text}

Reply with ONLY JSON: {"replies":[{"country":"exact country name from the members","text":"message"}]} with 1-${Math.min(6, members.length + 2)} replies (a country may send two messages in a row).`
}

// ---------------------------------------------------------------- advisor

export function advisorPrompt(G, DATA, geo, question) {
  const mode = modeOf(G)
  const P = G.countries[G.player]
  const hist = G.advisor.slice(-12).map(m => `${m.role === 'user' ? 'RULER' : 'ADVISOR'}: ${m.text}`).join('\n')
  return `You are the chief advisor of ${P.name} in an alternate-history sandbox game like Pax Historia. You are a seasoned, loyal and candid advisor with dry wit, fully on your ruler's side. Speak plainly, like a trusted aide talking to the head of state in private: no slang, no hype, no assistant tone. Back good ideas, be frank about bad ones, and ALWAYS turn the ruler's wildest ambitions into a concrete step-by-step plan of actions they can write this turn (as a short numbered list when giving a plan). Explain the world when asked. Under 150 words unless asked for more.
${mode.gm}
${VOICE}

${worldContext(G, DATA, geo, question)}

${goalsText(G)}
ACTIONS QUEUED FOR THIS TURN: ${G.actions.length ? G.actions.join(' | ') : 'none yet'}

${hist ? `CONVERSATION:\n${hist}\n` : ''}RULER: ${question}
ADVISOR:`
}

export function normaliseGoals(raw, old = []) {
  const out = []
  for (const g of Array.isArray(raw) ? raw.slice(0, 6) : []) {
    if (!g?.name) continue
    const name = String(g.name).slice(0, 80)
    const prev = old.find(o => o.name.toLowerCase() === name.toLowerCase())
    out.push({ name, progress: Math.max(0, Math.min(100, Math.round(Number(g.progress) || 0))), note: String(g.note || '').slice(0, 120), prev: prev ? prev.progress : 0 })
  }
  return out
}

// ---------------------------------------------------------------- applying Claude's results

let nid = 0
export function applyChanges(G, DATA, changes) {
  const done = [], skipped = []
  const R = n => resolveCountry(G, n)
  for (const ch of (Array.isArray(changes) ? changes : []).slice(0, 24)) {
    try {
      const type = String(ch?.type || '').toLowerCase()
      if (type === 'transfer') {
        const from = R(ch.from), to = R(ch.to)
        if (!from || !to || from === to) throw new Error('unknown country')
        const ps = resolveRegions(G, DATA, ch.regions, from)
        if (!ps.length) throw new Error('no matching regions')
        ps.forEach(p => { G.owner[p] = to })
        if (!owned(G, from).length) G.countries[from].alive = false
        done.push(`${G.countries[from].name} → ${G.countries[to].name}: ${ps.length} region${ps.length > 1 ? 's' : ''}`)
      } else if (type === 'new_country') {
        const from = R(ch.from)
        const name = String(ch.name || '').slice(0, 60)
        if (!name) throw new Error('no name')
        const existing = R(name)
        const ps = resolveRegions(G, DATA, ch.regions, from)
        if (!ps.length) throw new Error('no matching regions')
        let tag = existing && existing !== from ? existing : null
        if (!tag) {
          do { tag = `N${Date.now().toString(36).slice(-4)}${nid++}` } while (G.countries[tag])
          G.countries[tag] = { name, adj: name, color: niceColor(ch.color, name), gov: String(ch.government || 'Provisional Government').slice(0, 60), ideology: String(ch.ideology || '').slice(0, 60), overlord: null, alive: true }
        }
        ps.forEach(p => { G.owner[p] = tag })
        if (from && !owned(G, from).length) G.countries[from].alive = false
        done.push(`New state: ${name}`)
      } else if (type === 'annex') {
        const a = R(ch.country), b = R(ch.target)
        if (!a || !b || a === b) throw new Error('unknown country')
        owned(G, b).forEach(p => { G.owner[p] = a })
        G.countries[b].alive = false
        done.push(`${G.countries[a].name} annexed ${G.countries[b].name}`)
      } else if (type === 'rename') {
        const a = R(ch.country)
        if (!a || !ch.name) throw new Error('invalid rename')
        const old = G.countries[a].name
        G.countries[a].name = String(ch.name).slice(0, 60)
        done.push(`${old} is now ${G.countries[a].name}`)
      } else if (type === 'government') {
        const a = R(ch.country)
        if (!a) throw new Error('unknown country')
        if (ch.government) G.countries[a].gov = String(ch.government).slice(0, 60)
        if (ch.ideology) G.countries[a].ideology = String(ch.ideology).slice(0, 60)
        done.push(`${G.countries[a].name}: ${G.countries[a].gov}`)
      } else if (type === 'subject') {
        const a = R(ch.country)
        if (!a) throw new Error('unknown country')
        const o = ch.overlord ? R(ch.overlord) : null
        G.countries[a].overlord = o && o !== a ? o : null
        done.push(o ? `${G.countries[a].name} became a subject of ${G.countries[o].name}` : `${G.countries[a].name} is independent`)
      } else throw new Error(`unknown change "${type}"`)
    } catch (e) { skipped.push(`${ch?.type}: ${e.message}`) }
  }
  return { done, skipped }
}

export function normaliseEvents(G, raw, endDate) {
  const evs = Array.isArray(raw) ? raw : []
  return evs.filter(e => e && (e.title || e.body)).slice(0, 16).map(e => ({
    date: /^\d{1,5}-\d{2}-\d{2}$/.test(String(e.date || '')) ? String(e.date) : isoDate(endDate),
    title: String(e.title || 'Untitled').slice(0, 160),
    body: String(e.body || '').slice(0, 1600),
    countries: (Array.isArray(e.countries) ? e.countries : []).map(n => resolveCountry(G, n)).filter(Boolean).slice(0, 8),
    turn: G.turn,
  }))
}
