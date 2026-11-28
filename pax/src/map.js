// SVG world map: provinces coloured by owner, country borders, labels, pan/zoom and picking.
import { geoNaturalEarth1, geoPath } from 'd3-geo'
import { feature, mesh, neighbors } from 'topojson-client'

const NS = 'http://www.w3.org/2000/svg'
export const W = 1600, H = 800

export function createGeo(TOPO, DATA) {
  const keep = TOPO.objects.provinces.geometries.filter(g => DATA.provinces[g.id] && DATA.provinces[g.id][1] !== 'ATA')
  const coll = { type: 'GeometryCollection', geometries: keep }
  const feats = feature(TOPO, coll).features
  const nb = neighbors(keep)
  const NB = {}
  keep.forEach((g, i) => { NB[g.id] = nb[i].map(j => keep[j].id) })
  const projection = geoNaturalEarth1().fitExtent([[8, 8], [W - 8, H - 8]], { type: 'FeatureCollection', features: feats })
  const path = geoPath(projection)
  const P = {}
  for (const f of feats) {
    const c = path.centroid(f)
    P[f.id] = { id: f.id, d: path(f), c: isFinite(c[0]) ? c : [0, 0], a: Math.max(0.01, path.area(f)), name: DATA.provinces[f.id][0], modern: DATA.provinces[f.id][1] }
  }
  return { TOPO, coll, keep, P, NB, path, ids: keep.map(g => g.id) }
}

function el(tag, attrs = {}) {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v)
  return e
}

export class WorldMap {
  constructor(container, geo, { onPick, onHover } = {}) {
    this.geo = geo
    this.onPick = onPick
    this.onHover = onHover
    this.t = { k: 1, x: 0, y: 0 }
    this.svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'map-svg', preserveAspectRatio: 'xMidYMid meet' })
    this.svg.append(el('rect', { x: -5000, y: -5000, width: 12000, height: 12000, class: 'ocean' }))
    this.vp = el('g')
    this.svg.append(this.vp)
    this.gProv = el('g', { class: 'provs' })
    this.inner = el('path', { class: 'inner-borders' })
    this.borders = el('path', { class: 'borders' })
    this.playerB = el('path', { class: 'player-border' })
    this.selB = el('path', { class: 'sel-border' })
    this.gLabels = el('g', { class: 'labels' })
    this.vp.append(this.gProv, this.inner, this.borders, this.playerB, this.selB, this.gLabels)
    this.paths = {}
    for (const id of geo.ids) {
      const p = el('path', { d: geo.P[id].d })
      p.dataset.id = id
      this.gProv.append(p)
      this.paths[id] = p
    }
    container.append(this.svg)
    this._events()
  }

  render(state, { selected = null, player = null } = {}) {
    this.state = state
    const own = state.owner
    const col = t => (state.countries[t] ? state.countries[t].color : '#3a4250')
    for (const id of this.geo.ids) {
      const c = own[id] ? col(own[id]) : '#4a4f57'
      const p = this.paths[id]
      p.setAttribute('fill', c)
      p.setAttribute('stroke', c)
    }
    const o = g => own[g.id] || '_'
    const { TOPO, coll } = this.geo
    this.borders.setAttribute('d', this._p(mesh(TOPO, coll, (a, b) => a === b || o(a) !== o(b))))
    this.inner.setAttribute('d', this._p(mesh(TOPO, coll, (a, b) => a !== b && o(a) === o(b))))
    this.playerB.setAttribute('d', player ? this._p(mesh(TOPO, coll, (a, b) => (a === b ? o(a) === player : (o(a) === player) !== (o(b) === player)))) : '')
    this.selB.setAttribute('d', selected && selected !== player ? this._p(mesh(TOPO, coll, (a, b) => (a === b ? o(a) === selected : (o(a) === selected) !== (o(b) === selected)))) : '')
    this._labels()
  }

  _p(g) { return this.geo.path(g) || '' }

  _labels() {
    const { P } = this.geo
    const byOwner = {}
    for (const [pid, t] of Object.entries(this.state.owner)) if (P[pid]) (byOwner[t] ||= []).push(P[pid])
    this.gLabels.replaceChildren()
    this.labels = []
    for (const [t, ps] of Object.entries(byOwner)) {
      const c = this.state.countries[t]
      if (!c) continue
      const cap = c.capital && this.state.owner[c.capital] === t ? P[c.capital] : null
      const anchor = cap || ps.reduce((a, b) => (b.a > a.a ? b : a))
      const near = ps.filter(p => Math.hypot(p.c[0] - anchor.c[0], p.c[1] - anchor.c[1]) < 170)
      const area = near.reduce((s, p) => s + p.a, 0)
      const x = near.reduce((s, p) => s + p.c[0] * p.a, 0) / area
      const y = near.reduce((s, p) => s + p.c[1] * p.a, 0) / area
      const name = c.name.toUpperCase()
      const span = Math.sqrt(area)
      const fs = Math.max(3, Math.min(30, span / 4.2, (span * 1.5) / (0.62 * name.length)))
      const tx = el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle' })
      tx.textContent = name
      this.gLabels.append(tx)
      this.labels.push({ tx, fs })
    }
    this._applyLabelZoom()
  }

  _applyLabelZoom() {
    const k = this.t.k
    for (const L of this.labels || []) {
      const shown = L.fs * k >= 7.5
      L.tx.style.display = shown ? '' : 'none'
      if (shown) {
        const size = Math.min(L.fs, 26 / Math.sqrt(k))
        L.tx.setAttribute('font-size', size.toFixed(2))
        L.tx.setAttribute('stroke-width', (size / 5).toFixed(2))
      }
    }
  }

  _apply() {
    const { k } = this.t
    this.t.x = Math.min(W * 0.3, Math.max(W - W * k - W * 0.3, this.t.x))
    this.t.y = Math.min(H * 0.3, Math.max(H - H * k - H * 0.3, this.t.y))
    this.vp.setAttribute('transform', `translate(${this.t.x},${this.t.y}) scale(${k})`)
    this._applyLabelZoom()
  }

  zoomBy(f, cx = W / 2, cy = H / 2) {
    const k2 = Math.min(40, Math.max(1, this.t.k * f))
    const r = k2 / this.t.k
    this.t.x = cx - (cx - this.t.x) * r
    this.t.y = cy - (cy - this.t.y) * r
    this.t.k = k2
    this._apply()
  }

  reset() { this.t = { k: 1, x: 0, y: 0 }; this._apply() }

  focusOn(tag) {
    const ps = Object.entries(this.state.owner).filter(([, t]) => t === tag).map(([p]) => this.geo.P[p]).filter(Boolean)
    if (!ps.length) return
    const c = this.state.countries[tag]
    const anchor = (c?.capital && this.state.owner[c.capital] === tag && this.geo.P[c.capital]) || ps.reduce((a, b) => (b.a > a.a ? b : a))
    const near = ps.filter(p => Math.hypot(p.c[0] - anchor.c[0], p.c[1] - anchor.c[1]) < 220)
    const area = near.reduce((s, p) => s + p.a, 0)
    const k = Math.min(9, Math.max(1.4, 260 / Math.sqrt(area)))
    this.t.k = k
    this.t.x = W / 2 - anchor.c[0] * k
    this.t.y = H / 2 - anchor.c[1] * k
    this._apply()
  }

  _pt(e) {
    const m = this.svg.getScreenCTM()
    if (!m) return [0, 0]
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [p.x, p.y]
  }

  _events() {
    const svg = this.svg
    svg.addEventListener('wheel', e => {
      e.preventDefault()
      const [x, y] = this._pt(e)
      this.zoomBy(Math.exp(-e.deltaY * 0.0016), x, y)
    }, { passive: false })
    const ptrs = new Map()
    let drag = null, moved = 0, pinch = null
    svg.addEventListener('pointerdown', e => {
      svg.setPointerCapture(e.pointerId)
      ptrs.set(e.pointerId, this._pt(e))
      if (ptrs.size === 1) { drag = { p: this._pt(e), x: this.t.x, y: this.t.y }; moved = 0 }
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]
        pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), k: this.t.k }
        drag = null
      }
    })
    svg.addEventListener('pointermove', e => {
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, this._pt(e))
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]
        const d = Math.hypot(a[0] - b[0], a[1] - b[1])
        this.zoomBy((pinch.k * d) / pinch.d / this.t.k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        moved = 99
        return
      }
      if (drag) {
        const p = this._pt(e)
        const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]
        moved = Math.max(moved, Math.hypot(dx, dy))
        if (moved > 3) {
          // the transform moves while dragging, so measure in screen-stable terms
          this.t.x = drag.x + dx
          this.t.y = drag.y + dy
          this._apply()
          drag.p = this._pt(e); drag.x = this.t.x; drag.y = this.t.y
        }
        return
      }
      const id = e.target?.dataset?.id
      this.onHover?.(id || null, e)
    })
    const end = e => {
      ptrs.delete(e.pointerId)
      if (ptrs.size < 2) pinch = null
      if (drag && moved <= 3 && ptrs.size === 0) {
        const id = e.target?.dataset?.id
        this.onPick?.(id || null)
      }
      if (ptrs.size === 0) drag = null
    }
    svg.addEventListener('pointerup', end)
    svg.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null })
    svg.addEventListener('pointerleave', () => this.onHover?.(null))
  }
}

