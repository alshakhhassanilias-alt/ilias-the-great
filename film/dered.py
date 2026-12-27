"""dered.py in.mkv out.mkv [first frame]: takes the red film glow out of the small dark holes of a finished clip (the same thing bloom(hal=.03, hue=1.) does for shots whose plates still exist).
Only dark pixels are touched, and only where they are redder than anything the stone's own shade can be."""
import sys, subprocess, numpy as np, cv2
W, H = 1920, 804; src, dst = sys.argv[1:3]; F0 = int(sys.argv[3]) if len(sys.argv) > 3 else 0
if __name__ == '__main__':
    r = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-vf', 'scale=in_color_matrix=bt709:in_range=tv', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-'], stdout=subprocess.PIPE)
    w = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', f'{W}x{H}', '-r', '24', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '6', '-pix_fmt', 'yuv444p10le', '-threads', '2', '-colorspace', 'bt709', '-color_range', 'tv', dst], stdin=subprocess.PIPE)          # as conform.py writes them
    k = 0
    while len(b := r.stdout.read(W * H * 6)) == W * H * 6:
        a = np.frombuffer(b, np.uint16).reshape(H, W, 3)
        if k >= F0:
            o = a.astype(np.float32) / 65535; s = cv2.GaussianBlur(o, (0, 0), 1.2); L = s.mean(-1); d = np.clip((.30 - L) / .12, 0, 1); x = np.maximum(s[..., 0] - 1.28 * s[..., 1], 0) * d * min(1, (k - F0) / 12); o[..., 0] -= x * .85; o[..., 1] += x * .15; o[..., 2] += x * .10; a = (np.clip(o, 0, 1) * 65535 + .5).astype(np.uint16)
        w.stdin.write(a.tobytes()); k += 1
    w.stdin.close(); w.wait(); print(k, 'frames')
