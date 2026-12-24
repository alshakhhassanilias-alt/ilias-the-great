/* Randomness. Every purpose gets its own stream, named by what it is for:
   stream(world.rngSeed, "youth", year, flag). Close seeds give unrelated streams. */
function makeRng(state){
  let s = state | 0;
  const next = () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.state = () => s; // makeRng(next.state()) carries on exactly here
  return next;
}
function stream(...keys){
  let h = 2166136261;
  for (const c of keys.join("|")) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13;
  return makeRng(h);
}
const gauss = rng => Math.sqrt(-2*Math.log(1-rng())) * Math.cos(2*Math.PI*rng());
const pick = (a, rng) => a[Math.floor(rng()*a.length)];
const clamp = (x, lo, hi) => x<lo ? lo : x>hi ? hi : x;
function poisson(lambda, rng){
  const L = Math.exp(-lambda); let k = 0, p = 1;
  do { k++; p *= rng(); } while (p > L);
  return k-1;
}
function shuffle(a, rng){
  const out = [...a];
  for (let i=out.length-1;i>0;i--){ const j = Math.floor(rng()*(i+1)); [out[i],out[j]] = [out[j],out[i]]; }
  return out;
}
export { makeRng, stream, gauss, pick, clamp, poisson, shuffle };
