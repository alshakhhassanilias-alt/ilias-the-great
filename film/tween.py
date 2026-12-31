"""In-betweens: optical-flow interpolation (RIFE) of the linear plates, done on a log-encoded copy, distance carried along."""
import numpy as np, os, cv2
WORK = os.environ.get('SPOLIA_WORK', '/tmp/claude-0/s/085673141659/scratchpad')
_s = None
def sess(th=2):
    global _s
    if _s is None:
        import onnxruntime as ort; o = ort.SessionOptions(); o.intra_op_num_threads = th; o.log_severity_level = 3; _s = ort.InferenceSession(f'{WORK}/dl/rife/rife49.onnx', o, providers=['CPUExecutionProvider'])
    return _s
K = 5.5
enc = lambda x: np.log2(1 + np.maximum(x, 0) * 24) / K / 1.8          # 0..~40 linear -> 0..1
dec = lambda y: (np.exp2(y * K * 1.8) - 1) / 24
def tween(a, b, t):
    """a, b: encoded HxWx3 float32"""
    H, W = a.shape[:2]; ph, pw = -H % 64, -W % 64; f = lambda q: np.pad(q, ((0, ph), (0, pw), (0, 0)), mode='edge').transpose(2, 0, 1)[None].astype(np.float32)
    s = sess(); n = [i.name for i in s.get_inputs()]; r = s.run(None, {n[0]: f(a), n[1]: f(b), n[2]: np.array([t], np.float32)})[0]; return np.clip(r[0].transpose(1, 2, 0)[:H, :W], 0, 1)
