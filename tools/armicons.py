# Draws the little pictures of the weapon wheel from the very models the game uses: python tools/armicons.py (writes assets/arms.webp and prints the order)
import gzip, struct, json, os, re, sys, numpy as np, cv2
R0 = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
W, H, S, COLS = 176, 72, 4, 8
VT = np.dtype([('p', '<i2', 3), ('k', '<u2'), ('n', 'i1', 3), ('_', 'i1'), ('u', '<u2', 2), ('c', 'u1', 4)])
A = gzip.decompress(open(R0 + 'assets/arms.bin', 'rb').read()); An = struct.unpack('<I', A[4:8])[0]; AH = {h['id']: h for h in json.loads(A[8:8 + An])}
V = gzip.decompress(open(R0 + 'assets/vehicles.bin', 'rb').read()); Vn = struct.unpack('<I', V[4:8])[0]; VH = {h['id']: h for h in json.loads(V[8:8 + Vn])}
def mesh(k):
    if k in AH:
        o = 8 + An + AH[k]['off']; nv, nt, s = AH[k]['parts']['b0']
        b = np.cumsum(np.frombuffer(A, np.uint8, nv * 20, o).reshape(20, nv), 1, dtype=np.uint8).T.copy().reshape(-1).view(VT); lo = np.frombuffer(A, np.uint8, nt * 3, o + nv * 20).astype(int); hi = np.frombuffer(A, np.uint8, nt * 3, o + nv * 20 + nt * 3).astype(int); z = lo | hi << 8; ix = np.cumsum((z >> 1) ^ -(z & 1)) & 65535
    else:
        h = VH[k]; b, ix, s = old(h)
    return b['p'] / s, b['n'] / 127., b['u'] / 65535., b['c'][:, :3] / 255., ix.reshape(-1, 3)
def old(h):
    o = (8 + Vn + 3 & ~3) + h['off']; nv, nt, s = h['parts']['b0']
    return np.frombuffer(V, VT, nv, o), np.frombuffer(V, '<u2', nt * 3, o + nv * 20).astype(int), s
def icon(k, G):
    v, nr, u, c, t = mesh(k); f = R0 + f'assets/{"arm" if k in AH else "veh"}/{k}.webp'; T = cv2.imread(f) if os.path.exists(f) else None; T = np.full((4, 4, 3), 255, np.uint8) if T is None else T
    x, y, z = v[:, 0], v[:, 1], v[:, 2]
    if G == 'throw': m = .8
    else: m = .95
    w, h = W * S, H * S; sc = min(w * m / np.ptp(x), h * m / np.ptp(y)); px = w / 2 + (x - (x.min() + x.max()) / 2) * sc; py = h / 2 - (y - (y.min() + y.max()) / 2) * sc
    q = (u[t].mean(1) % 1); tc = T[(q[:, 1] * (T.shape[0] - 1)).astype(int), (q[:, 0] * (T.shape[1] - 1)).astype(int)] / 255. * c[t].mean(1)[:, ::-1]
    N = nr[t].mean(1); L = .5 + .6 * np.clip(N @ np.array([.15, .62, .77]), 0, 1); g = tc ** .55; g = .22 + .78 * g; col = np.clip(g * L[:, None] * 255, 0, 255)
    I = np.zeros((h, w, 3), np.uint8); M = np.zeros((h, w), np.uint8); P = np.stack([px, py], 1)
    for i in np.argsort(z[t].mean(1)): cv2.fillConvexPoly(I, (P[t[i]] * 8).astype(np.int32), col[i].tolist(), shift=3); cv2.fillConvexPoly(M, (P[t[i]] * 8).astype(np.int32), 255, shift=3)
    a = cv2.resize(M, (W, H), interpolation=cv2.INTER_AREA).astype(float); rgb = cv2.resize(I.astype(float), (W, H), interpolation=cv2.INTER_AREA); rgb = np.where(a[..., None] > 0, rgb * 255 / np.maximum(a[..., None], 1), 0)
    return np.dstack([np.clip(rgb, 0, 255), a]).astype(np.uint8)
src = open(R0 + 'js/armory.js').read(); L = [(m[1], m[2]) for m in re.finditer(r"(\w+): \{ \.\.\.(ME|PI|SM|SH|RI|SN|MG|LA|TH),", src)]
rows = -(-len(L) // COLS); out = np.zeros((rows * H, COLS * W, 4), np.uint8)
for i, (k, c) in enumerate(L): out[i // COLS * H:(i // COLS + 1) * H, i % COLS * W:(i % COLS + 1) * W] = icon(k, 'throw' if c == 'TH' else c)
cv2.imwrite(R0 + 'assets/arms.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(len(L), ' '.join(k for k, _ in L), os.path.getsize(R0 + 'assets/arms.webp'))
if len(sys.argv) > 1: a = out[..., 3:] / 255.; cv2.imwrite(sys.argv[1], (out[..., :3] * a + 60 * (1 - a)).astype(np.uint8))
