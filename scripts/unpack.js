/* The game travels packed (scripts/make-single-file.py): this unpacks it and starts it. `inflate` is only for browsers of before 2023, which cannot unpack by themselves. */
(async () => {
  const inflate = (b) => {
    let p = 10, bit = 0, n = 0; const flags = b[3];
    if (flags & 8) while (b[p++]);
    const size = new DataView(b.buffer).getUint32(b.length - 4, true), out = new Uint8Array(size); let o = 0;
    const take = (k) => { while (n < k) { bit |= b[p++] << n; n += 8; } const v = bit & ((1 << k) - 1); bit >>>= k; n -= k; return v; };
    const book = (len) => { const count = new Uint16Array(16), first = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) count[l]++; count[0] = 0; for (let i = 1; i < 16; i++) first[i] = first[i - 1] + count[i - 1]; const at = first.slice(); len.forEach((l, s) => { if (l) sym[at[l]++] = s; }); return { count, sym }; };
    const read = (h) => { let code = 0, first = 0, index = 0; for (let l = 1; l < 16; l++) { code |= take(1); const c = h.count[l]; if (code - c < first) return h.sym[index + (code - first)]; index += c; first = (first + c) << 1; code <<= 1; } throw new Error('damaged file'); };
    const L = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], X = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
    const D = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
    for (let last = 0; !last;) {
      last = take(1); const kind = take(2);
      if (kind === 0) { bit = n = 0; const len = b[p] | (b[p + 1] << 8); p += 4; out.set(b.subarray(p, p + len), o); p += len; o += len; continue; }
      let lit, dist;
      if (kind === 1) { const l = new Uint8Array(288); l.fill(8); l.fill(9, 144, 256); l.fill(7, 256, 280); lit = book(l); dist = book(new Uint8Array(30).fill(5)); }
      else {
        const a = take(5) + 257, d = take(5) + 1, c = take(4) + 4, cl = new Uint8Array(19), len = new Uint8Array(a + d);
        for (let i = 0; i < c; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = take(3);
        const h = book(cl);
        for (let i = 0; i < a + d;) { const s = read(h); if (s < 16) len[i++] = s; else { const v = s === 16 ? len[i - 1] : 0; let r = s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7); while (r--) len[i++] = v; } }
        lit = book(len.slice(0, a)); dist = book(len.slice(a));
      }
      for (;;) { const s = read(lit); if (s < 256) out[o++] = s; else if (s === 256) break; else { const len = L[s - 257] + take(X[s - 257]), q = read(dist), back = D[q] + take(q < 2 ? 0 : (q >> 1) - 1); for (let i = 0; i < len; i++, o++) out[o] = out[o - back]; } }
    }
    return out;
  };
  const text = async (id) => {
    const raw = atob(document.getElementById(id).textContent), b = new Uint8Array(raw.length); for (let i = 0; i < b.length; i++) b[i] = raw.charCodeAt(i);
    if (self.DecompressionStream) return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return new TextDecoder().decode(inflate(b));
  };
  const add = (tag, content, type) => { const e = document.createElement(tag); if (type) e.type = type; e.textContent = content; document.head.append(e); };
  const [css, js] = await Promise.all([text('wo-css'), text('wo-js')]);
  const [style, ...files] = css.split('\u0001'); add('style', style.replace(/@@(\d+)@@/g, (_, i) => files[i]));
  document.getElementById('wo-css').remove(); document.getElementById('wo-js').remove(); add('script', js, 'module');
})();
