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

// ---------------------------------------------------------------- turn

const CHANGES = `Allowed "changes" (only when the events above really cause them; use names exactly as listed):
{"type":"transfer","from":"Country","to":"Country","regions":["region or present-day country names"]}
{"type":"new_country","name":"New State","from":"Country","regions":[...],"color":"#rrggbb","government":"...","ideology":"..."}
{"type":"annex","country":"Country","target":"Country"}   (the target disappears into the country)
{"type":"rename","country":"Country","name":"New Name"}
{"type":"government","country":"Country","government":"e.g. Military Junta","ideology":"e.g. Anarcho-Syndicalism"}
{"type":"subject","country":"Country","overlord":"Country or null for independence"}`

export function turnPrompt(G, DATA, geo, jumpLabel, endDate) {
  const acts = G.actions.length ? G.actions.map((a, i) => `${i + 1}. ${a}`).join('\n') : '(no actions: the player watches events unfold)'
  const dip = recentDiplomacy(G)
  return `You are the game master and simulation engine of an alternate-history grand strategy game in the style of Pax Historia.
The player runs one country and writes actions in plain language: realistic policy, bold schemes, petty trolling, or complete nonsense.
Simulate the period from ${fmtDate(G.date)} to ${fmtDate(endDate)} (${jumpLabel}).

How to run the world:
- Address EVERY player action first. Show concretely how it plays out and why: who carries it out, how, what it costs, what goes wrong. Judge outcomes by the country's real power, position, era and the situation: success, partial success, failure, or backfire. Big things take time.
- Absurd or joke actions are never ignored or refused: play them out with absurd but internally logical consequences, explained step by step. That's the fun.
- The world is alive: other countries pursue their own interests and react to the player; history keeps moving (crises, elections, coups, wars, discoveries) even where the player isn't involved. Follow real historical tendencies unless the timeline has diverged, then follow the new logic.
- Respect what was agreed or said in diplomacy chats: honour deals or have countries betray them for a reason.
- Countries are the actors. Refer to nations and governments ("France", "the British government"), not personal chat personas.
- Keep continuity with the story so far. Be specific: places, numbers, dates. Era-appropriate tone. Vivid but tight.
- Change the map only when the events justify it (wars won, deals signed, secessions, annexations).

${worldContext(G, DATA, geo, G.actions.join(' ') + ' ' + dip)}

${dip ? `DIPLOMACY THIS TURN:\n${dip}\n` : ''}
THE PLAYER'S ACTIONS THIS TURN (${G.countries[G.player].name}):
${acts}

${CHANGES}

Reply with ONLY this JSON object:
{"events":[{"date":"YYYY-MM-DD","title":"punchy headline","body":"2-4 sentences explaining what happened and why","countries":["country names involved"]}],
 "changes":[...],
 "messages":[{"country":"Country name","text":"a diplomatic message that country sends the player, in its own voice"}],
 "advisor":"2-3 sentences from the player's advisor: what this means for us and what to watch next",
 "summary":"updated story-so-far covering the whole game: key changes, alliances, wars, the player's situation (max 220 words)"}
Give ${jumpLabel.includes('year') ? '6-12' : '3-8'} events in date order within the period, player-related ones first. 0-3 messages, only when a country has a real reason to write.`
}

// ---------------------------------------------------------------- diplomacy chat

export function chatPrompt(G, DATA, geo, chat, text) {
  const P = G.countries[G.player]
  const hist = chat.messages.slice(-30).map(m => `${m.from === 'player' ? P.name : G.countries[m.from]?.name || m.from}: ${m.text}`).join('\n') || '(new conversation)'
  const members = chat.members.filter(t => G.countries[t]?.alive).map(t => G.countries[t].name)
  return `You voice countries in a diplomatic group chat in an alternate-history grand strategy game (like Pax Historia).
Each country speaks AS THE NATION / its government ("we", "France", "our people"), never as a named individual. Stay true to each country's interests, ideology, era, history and its relationship with the player and the others in the chat.
It's a chat: short, natural, punchy messages. Countries can agree, refuse, bargain, demand, bluff, threaten, flatter, joke, roast, or troll back if trolled, and they can talk to each other, not only to the player. Not every country must answer. Never mention being an AI or a game.
Promises made here are real commitments the world will remember; countries only accept deals that serve them (or that they intend to betray).

${worldContext(G, DATA, geo, text + ' ' + members.join(' '))}

CHAT "${chat.name}" — members: ${P.name} (the player), ${members.join(', ')}
CONVERSATION SO FAR:
${hist}

NEW MESSAGE FROM ${P.name.toUpperCase()} (the player):
${text}

Reply with ONLY JSON: {"replies":[{"country":"exact country name from the members","text":"message"}]} with 1-${Math.min(6, members.length + 1)} replies.`
}

// ---------------------------------------------------------------- advisor

export function advisorPrompt(G, DATA, geo, question) {
  const P = G.countries[G.player]
  const hist = G.advisor.slice(-12).map(m => `${m.role === 'user' ? 'RULER' : 'ADVISOR'}: ${m.text}`).join('\n')
  return `You are the chief advisor to the government of ${P.name} in an alternate-history grand strategy game (like Pax Historia). Speak as a shrewd, candid, era-appropriate advisor addressing your ruler. Explain events and the world, judge the ruler's ideas honestly (including the crazy ones — help make them work or warn what will happen), and suggest concrete actions they could write this turn. Be concise: under 170 words unless asked for detail. Plain text, no markdown headings.

${worldContext(G, DATA, geo, question)}

ACTIONS QUEUED FOR THIS TURN: ${G.actions.length ? G.actions.join(' | ') : 'none yet'}

${hist ? `CONVERSATION:\n${hist}\n` : ''}RULER: ${question}
ADVISOR:`
}

// ---------------------------------------------------------------- applying Claude's results

let nid = 0
export function applyChanges(G, DATA, changes) {
  const done = [], skipped = []
  const R = n => resolveCountry(G, n)
  for (const ch of (Array.isArray(changes) ? changes : []).slice(0, 16)) {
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
