"""where bay 70 stands, for the compositor (no Blender needed)"""
import numpy as np
A_, B_, NB = 94., 78., 80
s = np.linspace(0, 2 * np.pi, 20001); p = np.stack([A_ * np.cos(s), B_ * np.sin(s)], 1); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
t = np.interp(70.5 / NB * d[-1], d, s); P0 = np.array([A_ * np.cos(t), B_ * np.sin(t), 0]); T0 = np.array([-A_ * np.sin(t), B_ * np.cos(t), 0]); T0 /= np.linalg.norm(T0); N0 = np.array([T0[1], -T0[0], 0])

def frame_of(i):
    """middle of bay i, along the wall, out of the wall"""
    u = np.interp((i + .5) / NB * d[-1], d, s); T = np.array([-A_ * np.sin(u), B_ * np.cos(u), 0]); T /= np.linalg.norm(T); return np.array([A_ * np.cos(u), B_ * np.sin(u), 0]), T, np.array([T[1], -T[0], 0])
