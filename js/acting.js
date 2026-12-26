// How people act in the scenes: which recorded performance fits a line, and what the others do while they listen.
import { tone } from './talk.js';
// the way somebody carries themselves when a line says nothing special
const WAY = { gleb: 'sure', belsky: 'sure', viktor: 'sure', buyer: 'sure', morozova: 'sure', vera: 'sure', seven: 'sure', sergeant: 'sure', tamaz: 'easy', borya: 'easy', ruslan: 'easy', timur: 'easy', racer: 'easy', mama: 'easy', zina: 'easy', valya: 'easy', professor: 'easy', kostya: 'edgy', lyosha: 'edgy', igor: 'edgy', edik: 'edgy', soldier: 'edgy', arkady: 'edgy' };
const T = {
  angry: ['talk_angry', 'talk_angry_02'], sad: ['talk_sad'], edgy: ['talk_nervous', 'talk_neutral_03'], sure: ['talk_sure', 'talk_sure_02', 'talk_neutral_02'], easy: ['talk_relaxed', 'talk_relaxed_02', 'talk_cool', 'talk_neutral_04'],
  loud: ['talk_excited', 'talk_excited_02'], plain: ['talk_neutral', 'talk_neutral_02', 'talk_neutral_03', 'talk_neutral_04'], laugh: ['laugh_low', 'laugh_loud'], shrug: ['shrug', 'shrug_02']
};
const YES = /^(yes|yeah|yep|okay|ok|all right|alright|sure|fine|right|of course|good|deal|exactly|agreed|i know|i will|thank)\b/, NO = /^(no|nope|never|don't|i don't|i can't|i won't|not|nothing|nobody|absolutely not|you can't|stop)\b/, bare = t => t.replace(/\s*\[[a-z ]+\]\s*/g, ' ').trim().toLowerCase();
const HUM = /\b(please|i swear|careful|hurry|quick|they're coming|he's coming|run|wait|listen to me|i didn't|i wasn't|quiet|shh|what if)\b/;
export class Acting {
  constructor(g) { this.g = g; this.last = new Map(); }
  one(a, L) { const C = this.g.chars.clips, k = a.f ? 'f_' : 'm_', H = L.map(n => k + n).filter(n => n in C); if (!H.length) return null; const was = this.last.get(a), N = H.length > 1 ? H.filter(n => n !== was) : H, r = N[Math.random() * N.length | 0]; this.last.set(a, r); return r; }
  speak(a, who, t) {
    const { m, n, joy, sad, bad } = tone(t), low = bare(t), len = low.length; if (joy && len < 60) return this.one(a, T.laugh);
    if (bad && m <= -.6 || n > 1 && m < 0) return this.one(a, T.angry); if (sad) return this.one(a, T.sad) || this.one(a, T.plain);
    if (len < 48 && /^(i don't know|who knows|maybe|what do i know|how should i know|i have no idea|so what|whatever)/.test(low)) return this.one(a, T.shrug);
    if (n && len > 26) return this.one(a, T.loud); if (HUM.test(low) || /^(\.\.\.|…)/.test(low)) return this.one(a, T.edgy); return this.one(a, T[WAY[who]] || T.plain) || this.one(a, T.plain);
  }
  // while a line is spoken: q hears it from a; `next` is what q answers, if it is their turn after this
  hear(q, a, t, d, next) {
    const { m, joy, sad, bad } = tone(t), mine = next ? tone(next) : null, L = joy ? ['listen_relaxed'] : bad && m < -.5 ? [mine && mine.m < -.4 ? 'listen_angry' : 'listen_nervous'] : sad ? ['listen_sad'] : mine?.sad ? ['listen_sad', 'thoughtful'] : mine && mine.bad ? ['listen_angry'] : d > 5 ? ['listen_neutral', 'listen_relaxed', 'thoughtful'] : ['listen_neutral', 'listen_relaxed'];
    q.hear = this.one(q, L); q.rct = null; if (!next || d < 1.4) return; const n = bare(next), r = YES.test(n) ? ['listen_accept', 'listen_accept_02', 'listen_accept_03'] : NO.test(n) ? ['listen_deny', 'listen_deny_03'] : null; if (!r) return;
    const c = this.one(q, r), D = c && this.g.chars.clips[c].dur; if (c) q.rct = { c, at: Math.max(.3, d - Math.min(1.5, D * .6)), d: D, t: 0 };
  }
  // what a listener shows right now, or null
  now(q, dt) { const r = q.rct; if (r) { r.t += dt; if (r.t > r.at) { if (r.t < r.at + r.d - .15) return r.c; q.rct = null; } } return q.hear || null; }
  rest(L) { for (const q of L) if (q) { q.hear = null; q.rct = null; } }
}
