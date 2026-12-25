// Minimal WebGL2 layer: context, programs, textures, framebuffers, meshes, matrices.
// distances are measured tens of thousands of times a frame, and the built-in is slow and leaves garbage behind
{ const slow = Math.hypot, root = Math.sqrt; Math.hypot = function (a, b, c, d) { return d !== undefined || b === undefined ? slow.apply(Math, arguments) : c === undefined ? root(a * a + b * b) : root(a * a + b * b + c * c); }; }
export let gl, caps = {};
export function initGL(canvas) {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const e = n => gl.getExtension(n);
  caps.float = !!e('EXT_color_buffer_float'); caps.half = caps.float || !!e('EXT_color_buffer_half_float'); caps.lin = !!e('OES_texture_float_linear'); caps.timer = e('EXT_disjoint_timer_query_webgl2'); caps.par = e('KHR_parallel_shader_compile'); caps.aniso = e('EXT_texture_filter_anisotropic');
  const d = e('WEBGL_debug_renderer_info'); caps.gpu = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); caps.maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  gl.enable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  return gl;
}
export const chunks = {};
const expand = s => s.replace(/#include <(\w+)>/g, (_, n) => { if (!(n in chunks)) throw new Error('chunk ' + n); return expand(chunks[n]); });
export const programs = [];
let cur = null;
export class Program {
  constructor(name, vs, fs, def = {}) {
    this.name = name; const D = Object.entries(def).filter(([, v]) => v !== false).map(([k, v]) => `#define ${k} ${v === true ? 1 : v}\n`).join('');
    const head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler3D;precision highp usampler2D;precision highp sampler2DArrayShadow;precision highp samplerCube;\n' + D;
    this.src = [head + expand(vs), head + expand(fs)]; programs.push(this); this.state = 0;
  }
  start() { if (this.state) return this; const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }; this.vs = mk(gl.VERTEX_SHADER, this.src[0]); this.fs = mk(gl.FRAGMENT_SHADER, this.src[1]); const p = this.p = gl.createProgram(); gl.attachShader(p, this.vs); gl.attachShader(p, this.fs); gl.linkProgram(p); this.state = 1; return this; }
  ready() { return this.state === 2 || this.state === 1 && (!caps.par || gl.getProgramParameter(this.p, caps.par.COMPLETION_STATUS_KHR)); }
  finish() {
    if (this.state === 2) return this; this.start(); const p = this.p;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { const l = (gl.getShaderInfoLog(this.vs) || '') + (gl.getShaderInfoLog(this.fs) || '') + gl.getProgramInfoLog(p); const m = /ERROR: 0:(\d+)/.exec(l), src = gl.getShaderInfoLog(this.vs) ? this.src[0] : this.src[1]; const L = m ? +m[1] : 0; throw new Error(`shader ${this.name}: ${l}\n` + src.split('\n').slice(Math.max(0, L - 3), L + 2).join('\n')); }
    this.u = {}; this.units = {}; let unit = 0; gl.useProgram(p); cur = this;
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), nm = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name); if (!l) continue; if ([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_2D_SHADOW, gl.UNSIGNED_INT_SAMPLER_2D].includes(a.type)) { this.units[nm] = unit; gl.uniform1i(l, unit++); } else this.u[nm] = [l, a.type, a.size]; }
    if (unit > 15) console.error(`${this.name} reads ${unit} textures: Direct3D allows 16, and uploads use the last one`);
    const b = gl.getUniformBlockIndex(p, 'Frame'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0);
    this.state = 2; return this;
  }
  use() { if (this.state !== 2) this.finish(); if (cur !== this) { gl.useProgram(this.p); cur = this; for (const k in Program.glob) if (this.units[k] !== undefined) this.tex(k, Program.glob[k]()); } return this; }
  tex(nm, t) { const u = this.units[nm]; if (u !== undefined && t) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(t.target, t.t); } return this; }
  set(nm, ...v) { const u = this.u[nm]; if (!u) return this; const [l, t] = u; const a = v[0]; switch (t) { case gl.FLOAT: a.length ? gl.uniform1fv(l, a) : gl.uniform1f(l, a); break; case gl.FLOAT_VEC2: a.length ? gl.uniform2fv(l, a) : gl.uniform2f(l, ...v); break; case gl.FLOAT_VEC3: a.length ? gl.uniform3fv(l, a) : gl.uniform3f(l, ...v); break; case gl.FLOAT_VEC4: a.length ? gl.uniform4fv(l, a) : gl.uniform4f(l, ...v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(l, false, a); break; case gl.INT: case gl.BOOL: gl.uniform1i(l, a); break; case gl.INT_VEC2: gl.uniform2i(l, ...v); break; case gl.UNSIGNED_INT: gl.uniform1ui(l, a); break; } return this; }
}
// random lattice behind every value-noise lookup in the shaders
const lattice = () => { const n = 256, d = new Uint8Array(n * n); let s = 7; for (let i = 0; i < d.length; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9E3779B1 | 0; d[i] = s >>> 13; } return texture({ w: n, h: n, fmt: 'r8', wrap: 'repeat', data: d }); };
let wn; Program.glob = { wnT: () => wn ??= lattice() }; // textures any shader may name without asking for them
export const resetProgram = () => { cur = null; };
const FMT = () => ({ rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], srgb8: [gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE], r8: [gl.R8, gl.RED, gl.UNSIGNED_BYTE], rg8: [gl.RG8, gl.RG, gl.UNSIGNED_BYTE], rgba16f: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], r11: [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT], rg16f: [gl.RG16F, gl.RG, gl.HALF_FLOAT], r16f: [gl.R16F, gl.RED, gl.HALF_FLOAT], rgba32f: [gl.RGBA32F, gl.RGBA, gl.FLOAT], r32f: [gl.R32F, gl.RED, gl.FLOAT], rgba16ui: [gl.RGBA16UI, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT], d24: [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT], d32f: [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT], d16: [gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT] });
let F_;
export function texture(o) { // {w,h,d?,cube?,fmt,mips,filter,wrap,data,cmp}
  F_ ??= FMT(); const f = F_[o.fmt || 'rgba8'], T = o.vol ? gl.TEXTURE_3D : o.d ? gl.TEXTURE_2D_ARRAY : o.cube ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D, t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(T, t); const lv = o.mips ? o.levels || Math.floor(Math.log2(Math.max(o.w, o.h))) + 1 : 1;
  if (o.d) gl.texStorage3D(T, lv, f[0], o.w, o.h, o.d); else gl.texStorage2D(T, lv, f[0], o.w, o.h);
  const lin = o.filter !== 'nearest'; gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, o.mips ? (lin ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST_MIPMAP_NEAREST) : lin ? gl.LINEAR : gl.NEAREST);
  const w = o.wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(T, gl.TEXTURE_WRAP_S, w); gl.texParameteri(T, gl.TEXTURE_WRAP_T, o.wrapT === 'clamp' ? gl.CLAMP_TO_EDGE : w); if (o.vol) gl.texParameteri(T, gl.TEXTURE_WRAP_R, w);
  if (o.cmp) { gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
  if (o.aniso && caps.aniso) gl.texParameterf(T, caps.aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.aniso, gl.getParameter(caps.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  const r = { t, target: T, w: o.w, h: o.h, d: o.d, f, lv, fmt: o.fmt }; if (o.data) upload(r, o.data); if (o.data && o.mips) mips(r); return r;
}
export function upload(t, data, x = 0, y = 0, w = t.w, h = t.h, z = 0, d = 1) { gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(t.target, t.t); if (t.d) gl.texSubImage3D(t.target, 0, x, y, z, w, h, d, t.f[1], t.f[2], data); else gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, t.f[1], t.f[2], data); }
export function mips(t) { gl.activeTexture(gl.TEXTURE0 + 15); gl.bindTexture(t.target, t.t); gl.generateMipmap(t.target); }
export function freeTex(t) { if (t) gl.deleteTexture(t.t); }
export function fbo(colors, depth, o = {}) { // colors: [tex | [tex,layer|face,mip]]
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const at = (p, a) => { const [t, l = 0, m = 0] = Array.isArray(a) ? a : [a]; if (t.target === gl.TEXTURE_2D) gl.framebufferTexture2D(gl.FRAMEBUFFER, p, gl.TEXTURE_2D, t.t, m); else if (t.target === gl.TEXTURE_CUBE_MAP) gl.framebufferTexture2D(gl.FRAMEBUFFER, p, gl.TEXTURE_CUBE_MAP_POSITIVE_X + l, t.t, m); else gl.framebufferTextureLayer(gl.FRAMEBUFFER, p, t.t, m, l); };
  colors.forEach((c, i) => at(gl.COLOR_ATTACHMENT0 + i, c)); if (depth) at(gl.DEPTH_ATTACHMENT, depth); gl.drawBuffers(colors.length ? colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]); if (!colors.length) gl.readBuffer(gl.NONE);
  const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fbo incomplete ' + s + ' ' + colors.map(c => (c.fmt || c[0].fmt)).join()); const q = colors[0] || depth, b = Array.isArray(q) ? q[0] : q, m = Array.isArray(q) ? q[2] || 0 : 0; return { f, w: Math.max(1, b.w >> m), h: Math.max(1, b.h >> m) };
}
export function bind(f) { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); const w = f ? f.w : gl.drawingBufferWidth, h = f ? f.h : gl.drawingBufferHeight; gl.viewport(0, 0, w, h); }
export function buffer(data, usage = gl.STATIC_DRAW, target = gl.ARRAY_BUFFER) { gl.bindVertexArray(null); const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, usage); return b; }
// attrs: [loc, buffer, size, type, norm, stride, offset, divisor, integer]
export function vao(attrs, index) { const v = gl.createVertexArray(); gl.bindVertexArray(v); for (const [l, b, n, t, norm, st, of, div, int] of attrs) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, n, t, st, of) : gl.vertexAttribPointer(l, n, t, !!norm, st, of); if (div) gl.vertexAttribDivisor(l, div); } if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index); gl.bindVertexArray(null); return v; }
let tri; export function fullscreen() { tri ??= gl.createVertexArray(); gl.bindVertexArray(tri); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); }
export class DynBuf { // growable per-frame vertex buffer
  constructor(stride, n = 256) { this.stride = stride; this.cap = n; this.ab = new ArrayBuffer(stride * n); this.f = new Float32Array(this.ab); this.u8 = new Uint8Array(this.ab); this.b = gl.createBuffer(); this.gcap = 0; this.n = 0; }
  need(n) { if (n > this.cap) { while (this.cap < n) this.cap *= 2; const a = new ArrayBuffer(this.stride * this.cap); new Uint8Array(a).set(this.u8); this.ab = a; this.f = new Float32Array(a); this.u8 = new Uint8Array(a); } }
  flush(n = this.n) { if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.b); if (this.gcap < this.cap) { gl.bufferData(gl.ARRAY_BUFFER, this.ab, gl.DYNAMIC_DRAW); this.gcap = this.cap; } else gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.u8, 0, n * this.stride); }
}
// ---------- math (column-major) ----------
export const M4 = {
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(o, a, b) { const r = o === a || o === b ? new Float32Array(16) : o; for (let c = 0; c < 4; c++) for (let i = 0; i < 4; i++) r[c * 4 + i] = a[i] * b[c * 4] + a[4 + i] * b[c * 4 + 1] + a[8 + i] * b[c * 4 + 2] + a[12 + i] * b[c * 4 + 3]; if (r !== o) o.set(r); return o; },
  persp(o, fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  ortho(o, l, r, b, t, n, f) { o.fill(0); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; },
  look(o, e, d, up) { let zx = -d[0], zy = -d[1], zz = -d[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l; let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l; const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx; o.set([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]); return o; },
  inv(o, m) { const [a, b, c, d, e, f, g, h, i, j, k, l, n, p, q, r] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * p - j * n, H = i * q - k * n, I = i * r - l * n, J = j * q - k * p, K = j * r - l * p, L = k * r - l * q; let t = A * L - B * K + C * J + D * I - E * H + F * G; if (!t) return o; t = 1 / t; o.set([(f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (p * F - q * E + r * D) * t, (k * E - j * F - l * D) * t, (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (q * C - n * F - r * B) * t, (i * F - k * C + l * B) * t, (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - p * C + r * A) * t, (j * C - i * E - l * A) * t, (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (p * B - n * D - q * A) * t, (i * D - j * B + k * A) * t]); return o; },
  // world matrix from position, forward f and up u (car space: +X forward, +Y up, +Z right)
  frame(o, p, f, u, r) { o[0] = f[0]; o[1] = f[1]; o[2] = f[2]; o[3] = 0; o[4] = u[0]; o[5] = u[1]; o[6] = u[2]; o[7] = 0; o[8] = r[0]; o[9] = r[1]; o[10] = r[2]; o[11] = 0; o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1; return o; }
};
export function frustum(m) { const p = []; for (const [s, k] of [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, 2], [-1, 2]]) { const v = [m[3] + s * m[k], m[7] + s * m[4 + k], m[11] + s * m[8 + k], m[15] + s * m[12 + k]], l = Math.hypot(v[0], v[1], v[2]); p.push(v[0] / l, v[1] / l, v[2] / l, v[3] / l); } return new Float32Array(p); }
export function boxIn(f, a, b, c, d, e, g, n = 6) { for (let i = 0; i < n * 4; i += 4) if (f[i] * (f[i] > 0 ? d : a) + f[i + 1] * (f[i + 1] > 0 ? e : b) + f[i + 2] * (f[i + 2] > 0 ? g : c) + f[i + 3] < 0) return false; return true; }
export function sphIn(f, x, y, z, r, n = 6) { for (let i = 0; i < n * 4; i += 4) if (f[i] * x + f[i + 1] * y + f[i + 2] * z + f[i + 3] < -r) return false; return true; }
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const angd = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
