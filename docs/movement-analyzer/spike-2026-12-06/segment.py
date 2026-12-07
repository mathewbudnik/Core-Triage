import sys, json, math, statistics
frames = json.load(open(sys.argv[1]))
W, H = 1080, 1920
SETTLE_SPEED = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0   # torso lengths / s
SETTLE_MS = int(sys.argv[4]) if len(sys.argv)>4 else 200
VIS = float(sys.argv[3]) if len(sys.argv)>3 else 0.3
MIN_DISP = 0.3   # torso lengths
LIMBS = {'LH': 15, 'RH': 16, 'LF': 31, 'RF': 32}

def px(p): return (p[0] * W, p[1] * H)
torsos = []
for f in frames:
    if 'lm' not in f: continue
    l = f['lm']
    sm = ((l[11][0] + l[12][0]) / 2 * W, (l[11][1] + l[12][1]) / 2 * H)
    hm = ((l[23][0] + l[24][0]) / 2 * W, (l[23][1] + l[24][1]) / 2 * H)
    torsos.append(math.dist(sm, hm))
torso = statistics.median(torsos)
print('median torso px', round(torso))

def limb_events(idx):
    # smooth positions with a 5-frame moving average, gaps allowed up to 200ms
    pts = [(f['t'], px(f['lm'][idx])) for f in frames if 'lm' in f and f['lm'][idx][3] > VIS]
    sm = []
    for i in range(len(pts)):
        win = pts[max(0, i - 3): i + 4]
        sm.append((pts[i][0], (sum(p[1][0] for p in win) / len(win), sum(p[1][1] for p in win) / len(win))))
    # settled spans
    spans, cur = [], None
    for i in range(1, len(sm)):
        dt = (sm[i][0] - sm[i-1][0]) / 1000
        if dt <= 0 or dt > 0.4: cur = None; continue
        v = math.dist(sm[i][1], sm[i-1][1]) / torso / dt
        if v < SETTLE_SPEED:
            if cur is None: cur = [sm[i][0], sm[i][0], [sm[i][1]]]
            else: cur[1] = sm[i][0]; cur[2].append(sm[i][1])
        else:
            if cur and cur[1] - cur[0] >= SETTLE_MS: spans.append(cur)
            cur = None
    if cur and cur[1] - cur[0] >= SETTLE_MS: spans.append(cur)
    # merge consecutive spans at ~same place (re-placement / jitter)
    moves, adjust = [], []
    prev = None
    for s in spans:
        c = (sum(p[0] for p in s[2]) / len(s[2]), sum(p[1] for p in s[2]) / len(s[2]))
        if prev is not None:
            d = math.dist(c, prev[1]) / torso
            if d >= MIN_DISP: moves.append((prev[0], s[0], round(d, 2)))
            elif d >= 0.05: adjust.append(s[0])
        prev = (s[1], c)
    return moves, adjust

for name, idx in LIMBS.items():
    mv, adj = limb_events(idx)
    print(name, len(mv), 'moves', 'adjusts', len(adj))
    print('   ', ' '.join(f"{a/1000:.1f}-{b/1000:.1f}" for a, b, _ in mv))
