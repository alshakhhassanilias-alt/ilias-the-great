import { createGeo, WorldMap } from './map.js'
import { askJSON, askText, explain, getSample, isDead, openPermissions, unavailableReason } from './claude.js'
import {
  JUMPS, MODES, modeOf, normaliseGoals, addTime, advisorPrompt, alive, applyChanges, chatPrompt, counts, fmtDate, isoDate, niceColor, normaliseEvents, owned, resolveCountry, turnPrompt,
} from './world.js'

const DATA = JSON.parse(document.getElementById('pax-data').textContent)
const TOPO = JSON.parse(document.getElementById('pax-topo').textContent)
const geo = createGeo(TOPO, DATA)

// ---------------------------------------------------------------- tiny DOM helper
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag)
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v)
    else if (k === 'style') el.style.cssText = v
    else if (k === 'value') el.value = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k instanceof Node ? k : String(k))
  return el
}
const $ = id => document.getElementById(id)
function put(el, ...kids) { el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false)) }
const swatch = (color, size = 12) => h('span', { class: 'sw', style: `background:${color};width:${size}px;height:${size}px` })

// ---------------------------------------------------------------- storage (per-browser; export/import for safety)
const store = {
  ok: true,
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null } catch { this.ok = false; return null } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { this.ok = false; return false } },
  del(k) { try { localStorage.removeItem(k) } catch { /* ignore */ } },
}
const INDEX = 'ih-pax-index'
function listGames() { return store.get(INDEX) || [] }
function saveGame() {
  if (!G) return
  G.updated = Date.now()
  store.set('ih-pax-game-' + G.id, G)
  const idx = listGames().filter(x => x.id !== G.id)
  idx.unshift({ id: G.id, name: G.countries[G.player]?.name, scenario: G.scenarioName, date: fmtDate(G.date), turn: G.turn, updated: G.updated, color: G.countries[G.player]?.color })
  store.set(INDEX, idx.slice(0, 30))
}

// ---------------------------------------------------------------- state
let G = null
const ui = { modeSel: 'normal', mode: 'menu', leftTab: 'advisor', chat: null, newChat: false, selected: null, scenario: DATA.scenarios[1]?.id || DATA.scenarios[0].id, pick: null,
  actionDraft: '', advisorDraft: '', chatDraft: {}, jump: 2, busy: false, claude: 'checking', mobile: 'left', search: '', chatSearch: '', chatPick: [], chatName: '' }

function scenarioState(id) {
  const sc = DATA.scenarios.find(s => s.id === id)
  const countries = {}
  for (const [t, c] of Object.entries(sc.countries)) countries[t] = { name: c.name, adj: c.adj, color: niceColor(c.color, t), gov: c.gov, ideology: c.ideology, overlord: c.overlord, capital: c.capital, alive: true }
  return { scenario: sc.id, scenarioName: sc.name, countries, owner: { ...sc.owner }, background: sc.background, start: { y: sc.year, m: sc.month, d: 1 } }
}

function newGame(scenario, player) {
  const base = scenarioState(scenario)
  G = {
    ...base, id: 'g' + Date.now().toString(36), player, mode: ui.modeSel, goals: [], date: { ...base.start }, turn: 0, actions: [], events: [], summary: '',
    advisor: [{ role: 'advisor', text: `Welcome. It is ${fmtDate(base.start)} and ${base.countries[player].name} awaits your orders. Write what you want done in the box under the map: anything at all. Message other countries on the right. Ask me anything here. When you are ready, advance time.${ui.modeSel === 'sandbox' || ui.modeSel === 'easy' ? ' This world is more flexible than the history books suggest. Aim high.' : ui.modeSel === 'normal' ? ' Tell me what you want to achieve and I will tell you how we get there.' : ''}` }],
    chats: {}, created: Date.now(),
  }
  ui.mode = 'game'; ui.selected = null; ui.chat = null; ui.leftTab = 'advisor'; ui.mobile = 'map'
  saveGame()
  renderAll()
  map.focusOn(player)
}

function loadGame(id) {
  const g = store.get('ih-pax-game-' + id)
  if (!g) { toast('That save could not be read.'); return }
  G = g; ui.mode = 'game'; ui.selected = null; ui.chat = null; ui.mobile = 'map'
  renderAll()
  map.focusOn(G.player)
}

// ---------------------------------------------------------------- map
const map = new WorldMap($('mapwrap'), geo, {
  onPick: pid => {
    const st = mapState()
    const t = pid ? st.owner[pid] : null
    if (ui.mode === 'menu') { if (t) { ui.pick = t; renderLeft() } }
    else { ui.selected = t; renderCard() }
    map.render(st, { selected: ui.mode === 'menu' ? ui.pick : ui.selected, player: ui.mode === 'game' ? G.player : null })
  },
  onHover: (pid, e) => {
    const tip = $('tooltip')
    if (!pid || !e) { tip.hidden = true; return }
    const st = mapState()
    const t = st.owner[pid]
    put(tip, h('b', null, st.countries[t]?.name || 'Unclaimed'), h('span', null, DATA.provinces[pid][0]))
    const r = $('center').getBoundingClientRect()
    tip.style.left = Math.min(r.width - 180, e.clientX - r.left + 14) + 'px'
    tip.style.top = (e.clientY - r.top + 14) + 'px'
    tip.hidden = false
  },
})
const mapState = () => (ui.mode === 'game' ? G : (menuWorld ||= scenarioState(ui.scenario)))
let menuWorld = null
function drawMap() { map.render(mapState(), { selected: ui.mode === 'menu' ? ui.pick : ui.selected, player: ui.mode === 'game' ? G.player : null }) }

// ---------------------------------------------------------------- top bar
function renderTop() {
  const top = $('top')
  const pill = h('span', { class: `pill ${ui.claude === 'yes' ? 'ok' : ui.claude === 'no' ? 'bad' : ''}`, title: 'Claude runs the world, the countries and your advisor' },
    ui.claude === 'yes' ? '● Claude connected' : ui.claude === 'no' ? '● Claude unavailable' : '● Connecting…')
  if (ui.mode === 'menu') {
    put(top, h('div', { class: 'brand' }, 'INFINITE HISTORY'), h('div', { class: 'grow' }), pill,
      h('button', { class: 'btn ghost sm', onclick: async () => { if (!(await openPermissions())) toast('Use the Permissions item in the page menu on claude.ai.') } }, 'Permissions'))
    return
  }
  const P = G.countries[G.player]
  put(top, 
    h('div', { class: 'brand', onclick: () => menu() , title: 'Main menu' }, 'INFINITE HISTORY'),
    h('div', { class: 'me', onclick: () => { ui.selected = G.player; renderCard(); drawMap(); map.focusOn(G.player) } }, swatch(P.color, 16), h('div', null, h('div', { class: 'me-name' }, P.name), h('div', { class: 'me-sub' }, `${P.gov}${P.ideology ? ' · ' + P.ideology : ''}`))),
    h('div', { class: 'date' }, h('div', { class: 'date-main' }, fmtDate(G.date)), h('div', { class: 'me-sub' }, `Turn ${G.turn + 1} · ${counts(G)[G.player] || 0} regions`)),
    h('div', { class: 'grow' }),
    h('button', { class: 'pill modepill', title: 'Change mode', onclick: () => menu() }, modeOf(G).name),
    pill,
    h('button', { class: 'btn ghost sm', onclick: () => menu() }, 'Menu'),
  )
}

// ---------------------------------------------------------------- left: advisor / events (game) or new game (menu)
function renderLeft() {
  const L = $('left')
  if (ui.mode === 'menu') return renderNewGame(L)
  const tabs = h('div', { class: 'tabs' },
    ['advisor', 'events'].map(t => h('button', { class: `tab ${ui.leftTab === t ? 'on' : ''}`, onclick: () => { ui.leftTab = t; renderLeft() } }, t === 'advisor' ? 'Advisor' : `Events${G.events.length ? ` (${G.events.length})` : ''}`)))
  put(L, goalsView(), tabs, ui.leftTab === 'advisor' ? advisorView() : eventsView())
  const log = L.querySelector('.scroll'); if (log) log.scrollTop = ui.leftTab === 'advisor' ? log.scrollHeight : 0
}

function goalBar(g, showPrev) {
  return h('div', { class: 'goal' },
    h('div', { class: 'goal-h' }, h('span', { class: 'grow' }, g.progress >= 100 ? '🏆 ' + g.name : g.name), h('b', null, `${g.progress}%`), showPrev && g.progress !== g.prev ? h('span', { class: g.progress > g.prev ? 'up' : 'down' }, ` ${g.progress > g.prev ? '+' : ''}${g.progress - g.prev}`) : null),
    h('div', { class: 'bar' }, showPrev ? h('div', { class: 'fill prev', style: `width:${Math.min(g.prev, g.progress)}%` }) : null, h('div', { class: `fill ${g.progress >= 100 ? 'done' : ''} ${showPrev ? 'anim' : ''}`, style: `width:${g.progress}%;--from:${showPrev ? g.prev : g.progress}%` })),
    g.note ? h('div', { class: 'muted small' }, g.note) : null)
}

function goalsView() {
  if (!G.goals?.length) return h('div', { class: 'goals empty-goals muted small' }, 'Goals appear here once you declare a big ambition. Try writing something outrageous.')
  return h('div', { class: 'goals' }, h('div', { class: 'goals-h' }, 'Goals'), G.goals.map(g => goalBar(g, false)))
}

function advisorView() {
  const log = h('div', { class: 'scroll msgs' }, G.advisor.map(m => h('div', { class: `msg ${m.role === 'user' ? 'mine' : 'adv'}` }, m.role === 'user' ? null : h('div', { class: 'who' }, 'Advisor'), h('div', { class: 'txt' }, m.text))))
  const input = h('textarea', { class: 'input', rows: 2, placeholder: 'Ask your advisor anything…', value: ui.advisorDraft, oninput: e => { ui.advisorDraft = e.target.value },
    onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); askAdvisor() } } })
  return h('div', { class: 'col' }, log,
    h('div', { class: 'chips' }, ['What should I do now?', 'How do I take over the world?', 'Who hates us?', 'Explain the last turn'].map(q => h('button', { class: 'chip', onclick: () => { ui.advisorDraft = q; askAdvisor() } }, q))),
    h('div', { class: 'compose' }, input, h('button', { class: 'btn', onclick: askAdvisor, disabled: ui.busy }, 'Ask')))
}

async function askAdvisor() {
  const q = ui.advisorDraft.trim()
  if (!q || ui.advisorBusy) return
  ui.advisorBusy = true
  ui.advisorDraft = ''
  G.advisor.push({ role: 'user', text: q })
  renderLeft()
  const log = $('left').querySelector('.msgs')
  const bubble = h('div', { class: 'txt' }, h('span', { class: 'typing' }, 'thinking…'))
  log.append(h('div', { class: 'msg adv' }, h('div', { class: 'who' }, 'Advisor'), bubble))
  log.scrollTop = log.scrollHeight
  try {
    const text = await askText(advisorPrompt(G, DATA, geo, q), { onText: t => { bubble.textContent = t; log.scrollTop = log.scrollHeight } })
    G.advisor.push({ role: 'advisor', text: text.trim() })
  } catch (e) {
    G.advisor.pop()
    ui.advisorDraft = q
    claudeFailed(e)
  } finally {
    ui.advisorBusy = false
    saveGame(); renderLeft()
  }
}

function eventsView() {
  const byTurn = {}
  for (const e of G.events) (byTurn[e.turn] ||= []).push(e)
  const turns = Object.keys(byTurn).map(Number).sort((a, b) => b - a)
  return h('div', { class: 'scroll' }, !turns.length ? h('div', { class: 'empty' }, 'Nothing has happened yet. Write some actions and advance time.') : null,
    turns.map(t => h('div', { class: 'turn' }, h('div', { class: 'turn-h' }, `Turn ${t + 1}`), byTurn[t].map(eventCard))))
}

function eventCard(e) {
  return h('div', { class: 'ev' },
    h('div', { class: 'ev-date' }, e.date),
    h('div', { class: 'ev-title' }, e.title),
    h('div', { class: 'ev-body' }, e.body),
    e.countries?.length ? h('div', { class: 'ev-c' }, e.countries.map(t => G.countries[t] ? h('button', { class: 'cchip', onclick: () => selectCountry(t) }, swatch(G.countries[t].color, 9), G.countries[t].name) : null)) : null)
}

// ---------------------------------------------------------------- menu: new game & saves
function renderNewGame(L) {
  const st = mapState()
  const cnt = counts(st)
  const q = ui.search.toLowerCase()
  const list = Object.keys(st.countries).filter(t => cnt[t] && st.countries[t].name.toLowerCase().includes(q)).sort((a, b) => cnt[b] - cnt[a])
  const listEl = h('div', { class: 'scroll clist' }, list.map(t => h('button', { class: `crow ${ui.pick === t ? 'on' : ''}`, onclick: () => { ui.pick = t; renderLeft(); drawMap(); map.focusOn(t) } },
    swatch(st.countries[t].color), h('span', { class: 'cname' }, st.countries[t].name), h('span', { class: 'muted' }, cnt[t]))))
  const search = h('input', { class: 'input', placeholder: 'Search countries…', value: ui.search, oninput: e => { ui.search = e.target.value; const pos = e.target.selectionStart; renderLeft(); const i = $('left').querySelector('input'); i.focus(); i.setSelectionRange(pos, pos) } })
  put(L, h('div', { class: 'col pad' },
    h('div', { class: 'h' }, 'New game'),
    h('div', { class: 'scen' }, DATA.scenarios.map(s => h('button', { class: `scard ${ui.scenario === s.id ? 'on' : ''}`, onclick: () => { ui.scenario = s.id; ui.pick = null; menuWorld = null; renderLeft(); drawMap(); map.reset() } },
      h('div', { class: 'syear' }, s.year), h('div', { class: 'sname' }, s.name)))),
    h('div', { class: 'muted small' }, DATA.scenarios.find(s => s.id === ui.scenario)?.desc),
    h('div', { class: 'h2' }, 'Mode'),
    h('div', { class: 'modes' }, MODES.map(m => h('button', { class: `mode ${ui.modeSel === m.id ? 'on' : ''}`, onclick: () => { ui.modeSel = m.id; renderLeft() } }, h('div', { class: 'mname' }, m.name), h('div', { class: 'mtag' }, m.tag)))),
    h('div', { class: 'muted small' }, MODES.find(m => m.id === ui.modeSel).blurb),
    h('div', { class: 'h2' }, 'Choose your country', h('span', { class: 'muted small' }, ' (or click the map)')),
    search, listEl,
    h('button', { class: 'btn primary big', disabled: !ui.pick, onclick: () => newGame(ui.scenario, ui.pick) }, ui.pick ? `Play as ${st.countries[ui.pick].name}` : 'Pick a country')))
}

function renderSaves(R) {
  const games = listGames()
  put(R, h('div', { class: 'col pad' },
    h('div', { class: 'h' }, 'Continue'),
    !store.ok ? h('div', { class: 'warn' }, 'This browser blocks saving. Use Export in the in-game menu to keep your progress.') : null,
    games.length ? null : h('div', { class: 'empty' }, 'No saved games yet.'),
    h('div', { class: 'scroll' }, games.map(g => h('div', { class: 'save' },
      h('button', { class: 'save-main', onclick: () => loadGame(g.id) }, swatch(g.color || '#888'), h('div', null, h('div', { class: 'cname' }, g.name), h('div', { class: 'muted small' }, `${g.scenario} · ${g.date} · turn ${g.turn + 1}`))),
      h('button', { class: 'x', title: 'Delete', onclick: e => { const b = e.currentTarget; if (b.dataset.armed) { store.del('ih-pax-game-' + g.id); store.set(INDEX, listGames().filter(x => x.id !== g.id)); renderSaves(R) } else { b.dataset.armed = 1; b.textContent = 'Delete?' } } }, '×')))),
    h('div', { class: 'h2' }, 'Import a save'),
    h('textarea', { class: 'input', rows: 3, placeholder: 'Paste an exported game here…', id: 'import-box' }),
    h('button', { class: 'btn', onclick: () => { try { const g = JSON.parse($('import-box').value); if (!g.owner || !g.countries) throw 0; g.id = 'g' + Date.now().toString(36); G = g; ui.mode = 'game'; saveGame(); renderAll(); map.focusOn(G.player) } catch { toast('That is not a valid saved game.') } } }, 'Import'),
    ui.claude === 'no' ? h('div', { class: 'warn' }, claudeHelp()) : null))
}

function claudeHelp() {
  const r = unavailableReason()
  return r === 'no-viewer'
    ? 'Claude is not connected: this page must be opened on claude.ai (signed in) for Claude to run the world.'
    : 'Claude is not available on this page yet. Click Permissions at the top and allow it to use Claude, then reload.'
}

// ---------------------------------------------------------------- right: diplomacy
function renderRight() {
  const R = $('right')
  if (ui.mode === 'menu') return renderSaves(R)
  if (ui.newChat) return put(R, newChatView())
  if (ui.chat && G.chats[ui.chat]) return put(R, chatView(G.chats[ui.chat]))
  const chats = Object.values(G.chats).sort((a, b) => (b.updated || 0) - (a.updated || 0))
  put(R, h('div', { class: 'col' },
    h('div', { class: 'rhead' }, h('div', { class: 'h' }, 'Diplomacy'), h('button', { class: 'btn sm primary', onclick: () => { ui.newChat = true; ui.chatPick = []; ui.chatName = ''; ui.chatSearch = ''; renderRight() } }, '+ New chat')),
    h('div', { class: 'muted small pad-x' }, 'Message any country, or several at once. Deals made here shape what happens when you advance time.'),
    h('div', { class: 'scroll' }, chats.length ? chats.map(ch => {
      const last = ch.messages[ch.messages.length - 1]
      return h('button', { class: 'chatrow', onclick: () => openChat(ch.id) },
        h('div', { class: 'dots' }, ch.members.slice(0, 4).map(t => swatch(G.countries[t]?.color || '#666', 10))),
        h('div', { class: 'grow min0' }, h('div', { class: 'cname' }, ch.name), h('div', { class: 'muted small ell' }, last ? `${last.from === 'player' ? 'You' : G.countries[last.from]?.name}: ${last.text}` : 'No messages yet')),
        ch.unread ? h('span', { class: 'badge' }, ch.unread) : null)
    }) : h('div', { class: 'empty' }, 'No conversations yet. Click a country on the map or start a new chat.'))))
}

function openChat(id) {
  ui.chat = id; ui.newChat = false
  if (G.chats[id]) G.chats[id].unread = 0
  ui.mobile = 'right'
  renderRight(); renderMobile(); saveGame()
}

function ensureChat(members, name) {
  members = [...new Set(members)].filter(t => t !== G.player && G.countries[t])
  const key = members.slice().sort().join(',')
  let ch = Object.values(G.chats).find(c => c.members.slice().sort().join(',') === key)
  if (!ch) {
    const id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4)
    ch = G.chats[id] = { id, name: name || members.map(t => G.countries[t].name).join(', '), members, messages: [], unread: 0, updated: Date.now() }
  }
  return ch
}

function newChatView() {
  const cnt = counts(G)
  const q = ui.chatSearch.toLowerCase()
  const list = alive(G).filter(t => t !== G.player && G.countries[t].name.toLowerCase().includes(q)).sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0))
  const toggle = t => { ui.chatPick = ui.chatPick.includes(t) ? ui.chatPick.filter(x => x !== t) : [...ui.chatPick, t].slice(0, 10); renderRight() }
  return h('div', { class: 'col' },
    h('div', { class: 'rhead' }, h('button', { class: 'btn ghost sm', onclick: () => { ui.newChat = false; renderRight() } }, '←'), h('div', { class: 'h' }, 'New chat')),
    h('div', { class: 'pad-x' },
      h('input', { class: 'input', placeholder: 'Group name (optional)', value: ui.chatName, oninput: e => { ui.chatName = e.target.value } }),
      h('div', { class: 'picked' }, ui.chatPick.length ? ui.chatPick.map(t => h('button', { class: 'cchip', onclick: () => toggle(t) }, swatch(G.countries[t].color, 9), G.countries[t].name, ' ×')) : h('span', { class: 'muted small' }, 'Pick one country for a private chat, or several for a group.')),
      h('input', { class: 'input', placeholder: 'Search countries…', value: ui.chatSearch, oninput: e => { ui.chatSearch = e.target.value; const pos = e.target.selectionStart; renderRight(); const i = $('right').querySelectorAll('input')[1]; i.focus(); i.setSelectionRange(pos, pos) } })),
    h('div', { class: 'scroll clist' }, list.map(t => h('button', { class: `crow ${ui.chatPick.includes(t) ? 'on' : ''}`, onclick: () => toggle(t) }, swatch(G.countries[t].color), h('span', { class: 'cname' }, G.countries[t].name)))),
    h('div', { class: 'pad-x pad-b' }, h('button', { class: 'btn primary big', disabled: !ui.chatPick.length, onclick: () => { const ch = ensureChat(ui.chatPick, ui.chatName.trim()); saveGame(); openChat(ch.id) } }, 'Open chat')))
}

function chatView(ch) {
  const color = t => G.countries[t]?.color || '#888'
  const log = h('div', { class: 'scroll msgs' },
    ch.messages.length ? null : h('div', { class: 'empty' }, `Say something to ${ch.members.map(t => G.countries[t]?.name).join(', ')}.`),
    ch.messages.map(m => m.from === 'player'
      ? h('div', { class: 'msg mine' }, h('div', { class: 'txt' }, m.text))
      : h('div', { class: 'msg them', style: `border-left-color:${color(m.from)}` }, h('div', { class: 'who', style: `color:${color(m.from)}` }, G.countries[m.from]?.name || m.from), h('div', { class: 'txt' }, m.text))))
  const input = h('textarea', { class: 'input', rows: 2, placeholder: `Message as ${G.countries[G.player].name}…`, value: ui.chatDraft[ch.id] || '',
    oninput: e => { ui.chatDraft[ch.id] = e.target.value }, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(ch) } } })
  setTimeout(() => { log.scrollTop = log.scrollHeight }, 0)
  return h('div', { class: 'col' },
    h('div', { class: 'rhead' }, h('button', { class: 'btn ghost sm', onclick: () => { ui.chat = null; renderRight() } }, '←'),
      h('div', { class: 'grow min0' }, h('div', { class: 'cname ell' }, ch.name), h('div', { class: 'muted small ell' }, ch.members.map(t => G.countries[t]?.name).join(', ')))),
    log,
    h('div', { class: 'compose' }, input, h('button', { class: 'btn primary', onclick: () => sendChat(ch), disabled: !!ui.chatBusy }, 'Send')))
}

async function sendChat(ch) {
  const text = (ui.chatDraft[ch.id] || '').trim()
  if (!text || ui.chatBusy) return
  ui.chatBusy = ch.id
  ui.chatDraft[ch.id] = ''
  const prompt = chatPrompt(G, DATA, geo, ch, text)
  ch.messages.push({ from: 'player', text, turn: G.turn, date: isoDate(G.date) })
  ch.updated = Date.now()
  renderRight()
  const log = $('right').querySelector('.msgs')
  const typing = h('div', { class: 'typing' }, `${ch.members.slice(0, 3).map(t => G.countries[t]?.name).join(', ')} typing…`)
  log.append(typing); log.scrollTop = log.scrollHeight
  try {
    const r = await askJSON(prompt)
    const replies = (Array.isArray(r?.replies) ? r.replies : Array.isArray(r) ? r : []).slice(0, 8)
    let n = 0
    for (const m of replies) {
      const t = resolveCountry(G, m?.country)
      if (!t || !ch.members.includes(t) || !m.text) continue
      ch.messages.push({ from: t, text: String(m.text).slice(0, 2000), turn: G.turn, date: isoDate(G.date) })
      n++
    }
    if (!n) ch.messages.push({ from: ch.members[0], text: '…', turn: G.turn, date: isoDate(G.date) })
  } catch (e) {
    ch.messages.pop()
    ui.chatDraft[ch.id] = text
    claudeFailed(e)
  } finally {
    ui.chatBusy = null
    ch.updated = Date.now()
    saveGame()
    if (ui.chat === ch.id) renderRight()
  }
}

// ---------------------------------------------------------------- centre: country card & action dock
function selectCountry(t) {
  ui.selected = t
  renderCard(); drawMap(); map.focusOn(t)
  ui.mobile = 'map'; renderMobile()
}

function renderCard() {
  const card = $('card')
  const t = ui.selected
  if (ui.mode !== 'game' || !t || !G.countries[t]) { card.hidden = true; return }
  const c = G.countries[t]
  const cnt = counts(G)
  const mine = t === G.player
  card.hidden = false
  put(card, 
    h('div', { class: 'card-h' }, swatch(c.color, 18), h('div', { class: 'grow min0' }, h('div', { class: 'cname' }, c.name), h('div', { class: 'muted small' }, mine ? 'Your country' : `${cnt[t] || 0} regions`)), h('button', { class: 'x', onclick: () => { ui.selected = null; renderCard(); drawMap() } }, '×')),
    h('div', { class: 'small' }, c.gov, c.ideology ? ` · ${c.ideology}` : ''),
    c.overlord && G.countries[c.overlord]?.alive ? h('div', { class: 'small muted' }, `Subject of ${G.countries[c.overlord].name}`) : null,
    mine ? null : h('div', { class: 'row' },
      h('button', { class: 'btn primary sm', onclick: () => { const ch = ensureChat([t]); saveGame(); openChat(ch.id) } }, 'Message'),
      h('button', { class: 'btn sm', onclick: () => { ui.newChat = true; ui.chatPick = [t]; ui.chatName = ''; ui.chatSearch = ''; ui.mobile = 'right'; renderRight(); renderMobile() } }, 'Group chat…'),
      h('button', { class: 'btn ghost sm', onclick: () => { ui.actionDraft = (ui.actionDraft ? ui.actionDraft + ' ' : '') + c.name; renderDock(); $('action-input')?.focus() } }, 'Use in action')))
}

function renderDock() {
  const D = $('dock')
  if (ui.mode !== 'game') { D.hidden = true; return }
  D.hidden = false
  const input = h('textarea', { id: 'action-input', class: 'input', rows: 2, placeholder: 'Write an action for this turn… anything goes. Enter to add it.', value: ui.actionDraft,
    oninput: e => { ui.actionDraft = e.target.value }, onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addAction() } } })
  put(D, 
    G.actions.length ? h('div', { class: 'actions' }, G.actions.map((a, i) => h('div', { class: 'action' }, h('span', { class: 'anum' }, i + 1), h('span', { class: 'grow' }, a),
      h('button', { class: 'x', title: 'Remove', onclick: () => { G.actions.splice(i, 1); saveGame(); renderDock() } }, '×')))) : null,
    h('div', { class: 'dock-row' }, input, h('button', { class: 'btn', onclick: addAction }, 'Add')),
    h('div', { class: 'dock-row' },
      h('span', { class: 'muted small grow' }, G.actions.length ? `${G.actions.length} action${G.actions.length > 1 ? 's' : ''} queued` : 'No actions queued: the world will move on without you.'),
      h('select', { class: 'input sel', onchange: e => { ui.jump = Number(e.target.value) } }, JUMPS.map(([l], i) => { const o = h('option', { value: i }, l); if (i === ui.jump) o.selected = true; return o })),
      h('button', { class: 'btn primary', onclick: advance, disabled: ui.busy, id: 'advance' }, 'Advance ▸')))
}

function addAction() {
  const a = ui.actionDraft.trim()
  if (!a) return
  G.actions.push(a.slice(0, 1500))
  ui.actionDraft = ''
  saveGame(); renderDock()
  $('action-input')?.focus()
}

// ---------------------------------------------------------------- advancing time
let turnCtl = null
async function advance() {
  if (ui.busy) return
  if (ui.actionDraft.trim()) addAction()
  const [label, months, days] = JUMPS[ui.jump]
  const end = addTime(G.date, months, days)
  ui.busy = true
  renderDock()
  const titles = h('div', { class: 'stream' })
  const QUIPS = ['Bribing historians…', 'Consulting the butterfly effect…', 'Waking up every head of state…', 'Rolling the dice of fate…', 'Leaking documents to the press…', 'Redrawing borders with a crayon…']
  const status = h('div', { class: 'muted small' }, QUIPS[Math.floor(Math.random() * QUIPS.length)])
  const cancel = h('button', { class: 'btn ghost sm', onclick: () => turnCtl?.abort() }, 'Cancel')
  modal(h('div', { class: 'turnbox' }, h('div', { class: 'h' }, `${fmtDate(G.date)} → ${fmtDate(end)}`), h('div', { class: 'spinner' }), status, titles, cancel), { closable: false })
  turnCtl = new AbortController()
  try {
    const r = await askJSON(turnPrompt(G, DATA, geo, label, end), {
      signal: turnCtl.signal,
      onText: raw => {
        const ts = [...raw.matchAll(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/g)].map(m => m[1].replace(/\\"/g, '"'))
        if (ts.length) status.textContent = 'Breaking news:'
        put(titles, ...ts.map(t => h('div', { class: 'stream-t' }, '• ' + t)))
      },
    })
    if (!r || !Array.isArray(r.events)) throw { code: 'invalid_json', message: 'No events in the reply.' }
    const events = normaliseEvents(G, r.events, end)
    const { done, skipped } = applyChanges(G, DATA, r.changes)
    if (skipped.length) console.info('Skipped map changes:', skipped)
    G.events.push(...events)
    for (const m of (Array.isArray(r.messages) ? r.messages : []).slice(0, 4)) {
      const t = resolveCountry(G, m?.country)
      if (!t || t === G.player || !m.text) continue
      const ch = ensureChat([t])
      ch.messages.push({ from: t, text: String(m.text).slice(0, 2000), turn: G.turn + 1, date: isoDate(end) })
      ch.unread = (ch.unread || 0) + 1
      ch.updated = Date.now()
    }
    if (r.advisor) G.advisor.push({ role: 'advisor', text: String(r.advisor).slice(0, 1500) })
    if (r.summary) G.summary = String(r.summary).slice(0, 3000)
    const goals = Array.isArray(r.goals) ? normaliseGoals(r.goals, G.goals || []) : (G.goals || [])
    G.goals = goals.map(({ prev, ...g }) => g)
    const done2 = { events, done, goals, from: fmtDate(G.date), to: fmtDate(end) }
    G.date = end
    G.turn++
    G.actions = []
    if (!G.countries[G.player]?.alive || !owned(G, G.player).length) G.fallen = true
    saveGame()
    renderAll()
    showTurn(done2)
  } catch (e) {
    closeModal()
    claudeFailed(e)
  } finally {
    ui.busy = false
    turnCtl = null
    renderDock()
  }
}

function showTurn({ events, done, goals, from, to }) {
  modal(h('div', { class: 'turnres' },
    h('div', { class: 'muted small' }, `${from} → ${to}`),
    h('div', { class: 'h big' }, 'What happened'),
    goals?.length ? h('div', { class: 'goals inmodal' }, goals.map(g => goalBar(g, true))) : null,
    h('div', { class: 'scroll evs' }, events.map(eventCard)),
    done.length ? h('div', { class: 'changes' }, h('div', { class: 'muted small' }, 'Map changes'), done.map(d => h('span', { class: 'cchip' }, d))) : null,
    G.fallen ? h('div', { class: 'warn' }, `${G.countries[G.player]?.name || 'Your country'} no longer controls any territory. Your story may be over, unless you write your way back.`) : null,
    h('button', { class: 'btn primary big', onclick: closeModal }, 'Continue')))
}

// ---------------------------------------------------------------- menu, modal, toasts
function menu() {
  if (ui.mode === 'menu') return
  modal(h('div', { class: 'menubox' },
    h('div', { class: 'h' }, 'Menu'),
    h('div', { class: 'muted small' }, 'Mode (how hard reality fights back). You can change it any time.'),
    h('div', { class: 'modes' }, MODES.map(m => h('button', { class: `mode ${G.mode === m.id ? 'on' : ''}`, title: m.blurb, onclick: () => { G.mode = m.id; saveGame(); closeModal(); renderTop(); toast(`Mode: ${m.name}. ${m.blurb}`) } }, h('div', { class: 'mname' }, m.name), h('div', { class: 'mtag' }, m.tag)))),
    h('button', { class: 'btn big', onclick: () => { closeModal(); saveGame(); toast('Game saved in this browser.') } }, 'Save'),
    h('button', { class: 'btn big', onclick: () => { const ta = h('textarea', { class: 'input', rows: 8, readonly: true }); ta.value = JSON.stringify(G); modal(h('div', { class: 'menubox' }, h('div', { class: 'h' }, 'Export'), h('div', { class: 'muted small' }, 'Copy this text and keep it somewhere safe. Paste it into Import on the main menu to continue anywhere.'), ta,
      h('button', { class: 'btn primary', onclick: () => { ta.select(); navigator.clipboard?.writeText(ta.value).then(() => toast('Copied.'), () => toast('Select the text and copy it.')) } }, 'Copy'), h('button', { class: 'btn ghost', onclick: closeModal }, 'Close'))); setTimeout(() => ta.select(), 50) } }, 'Export save'),
    h('button', { class: 'btn big', onclick: () => { closeModal(); saveGame(); G = null; ui.mode = 'menu'; ui.mobile = 'left'; ui.pick = null; menuWorld = null; renderAll(); map.reset() } }, 'Main menu'),
    h('button', { class: 'btn ghost', onclick: closeModal }, 'Back')))
}

function modal(content, { closable = true } = {}) {
  const M = $('modal')
  put(M, h('div', { class: 'backdrop', onclick: e => { if (closable && e.target === e.currentTarget) closeModal() } }, h('div', { class: 'dialog' }, content)))
  M.hidden = false
}
function closeModal() { $('modal').hidden = true; put($('modal'), ) }

function toast(text) {
  const t = h('div', { class: 'toast' }, text)
  $('toasts').append(t)
  setTimeout(() => t.remove(), 6000)
}

function claudeFailed(e) {
  if (e?.code === 'cancelled') return
  if (isDead(e) || e?.code === 'unavailable') { ui.claude = 'no'; renderTop() }
  toast(explain(e))
}

// ---------------------------------------------------------------- mobile tabs
function renderMobile() {
  document.body.dataset.mobile = ui.mode === 'game' ? ui.mobile : ui.mobile === 'map' ? 'map' : ui.mobile
  const N = $('mnav')
  const items = ui.mode === 'game' ? [['left', 'Advisor'], ['map', 'Map'], ['right', 'Diplomacy']] : [['left', 'New game'], ['map', 'Map'], ['right', 'Saves']]
  put(N, ...items.map(([k, l]) => {
    const unread = k === 'right' && ui.mode === 'game' ? Object.values(G.chats).reduce((s, c) => s + (c.unread || 0), 0) : 0
    return h('button', { class: ui.mobile === k ? 'on' : '', onclick: () => { ui.mobile = k; renderMobile() } }, l, unread ? h('span', { class: 'badge' }, unread) : null)
  }))
}

function renderAll() { renderTop(); renderLeft(); renderRight(); renderCard(); renderDock(); renderMobile(); drawMap() }

$('zin').onclick = () => map.zoomBy(1.6)
$('zout').onclick = () => map.zoomBy(1 / 1.6)
$('zreset').onclick = () => map.reset()

renderAll()
getSample().then(s => { ui.claude = s ? 'yes' : 'no'; renderTop(); if (ui.mode === 'menu') renderRight() })
