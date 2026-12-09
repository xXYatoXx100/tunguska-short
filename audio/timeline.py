# Picture timeline mirrored (read-only) from src/videos/tunguska/story.ts so every sound lands on the frame:
# 22 shots, 2757 frames at 30 fps = 91.9 s (last word ends 91.7 s). Story time tau = screen time t:
# the fireball, the bang, the radial forest, the night sky, the domino analogy, the airburst and the
# Chelyabinsk flash all sit at their spoken screen times.
import math
import numpy as np

FPS = 30
TOTAL = 2757
DUR = TOTAL / FPS
fr = lambda f: f / FPS

# story physics (tau == screen time t)
BURST_T = 3.2
FALL_T = 5.8
FALL2_T = 35.2
FALL3_T = 70.3
BANG_T = 32.35
POP_T = 60.35
CHE_FLASH_T = 81.25
CHE_GLASS_T = 84.0
OBS_TRACK_T = 76.0

# id: (first frame, end frame, light, crowd) - exactly the a/b frames of SHOTS in story.ts
SHOTS = {
    1: (0, 250, "golden", "none"), 2: (250, 340, "day", "none"),
    3: (340, 510, "golden", "camp"), 4: (510, 647, "golden", "closeCamp"),
    5: (647, 780, "golden", "watchSky"), 6: (780, 959, "golden", "farmerOut"),
    7: (959, 1056, "golden", "farmerIn"), 8: (1056, 1170, "day", "none"),
    9: (1170, 1264, "day", "none"), 10: (1264, 1360, "night", "village"),
    11: (1360, 1461, "night", "london"), 12: (1461, 1570, "day", "none"),
    13: (1570, 1758, "day", "expedition"), 14: (1758, 1802, "day", "domino"),
    15: (1802, 1895, "day", "domino"), 16: (1895, 2053, "day", "domino"),
    17: (2053, 2108, "golden", "none"), 18: (2108, 2245, "golden", "none"),
    19: (2245, 2378, "night", "observatory"), 20: (2378, 2483, "day", "street"),
    21: (2483, 2662, "day", "apartment"), 22: (2662, TOTAL, "night", "watchSky"),
}
XFADE = {}

SHOT_NAMES = {
    1: "hook", 2: "no crater", 3: "the camp", 4: "herders", 5: "fireball",
    6: "the farmer", 7: "the bang", 8: "trees fall", 9: "pointing away",
    10: "the flash", 11: "London", 12: "empty forest", 13: "expedition",
    14: "the trick", 15: "party popper", 16: "dominoes", 17: "airburst",
    18: "the shock", 19: "astronomers", 20: "Chelyabinsk", 21: "windows",
    22: "nobody saw",
}


def shot_t(i):
    a, b = SHOTS[i][:2]
    return fr(a), fr(b)


def shot_at(t):
    f = t * FPS
    for i, (a, b, *_r) in SHOTS.items():
        if a <= f < b:
            return i
    return 22


def tau_of(shot, t):
    return float(t)


# camera-to-subject distance (m) at each shot's first and last framing, read off the camera keys in story.ts.
DIST = {1: (150.0, 48.0), 2: (58.0, 28.0), 3: (34.0, 27.0), 4: (9.0, 5.0),
        5: (66.0, 58.0), 6: (7.0, 4.2), 7: (4.4, 2.4), 8: (48.0, 32.0),
        9: (24.0, 12.0), 10: (34.0, 25.0), 11: (7.5, 4.3), 12: (72.0, 46.0),
        13: (15.0, 5.0), 14: (6.0, 4.0), 15: (7.0, 4.0), 16: (7.0, 6.0),
        17: (34.0, 24.0), 18: (37.0, 22.0), 19: (25.0, 15.0), 20: (16.0, 9.0),
        21: (7.5, 5.0), 22: (24.0, 18.0)}


def ship_dist(t):
    """distance (m) from the camera to the subject at screen time t"""
    s = shot_at(t)
    a, b = shot_t(s)
    d0, d1 = DIST.get(s, (20.0, 20.0))
    u = float(np.clip((t - a) / max(b - a, 1e-6), 0, 1))
    return d0 + (d1 - d0) * u


def dist_fx(d):
    """distance -> (gain dB, low-pass Hz, reverb send)"""
    d = max(d, 3.5)
    g = -14.0 * math.log10(d / 3.5)
    lpf = float(np.clip(17000 * (3.5 / d) ** 0.55, 1500, 17000))
    send = 0.06 + 0.45 * float(np.clip(math.log(d / 3.5) / math.log(25), 0, 1))
    return g, lpf, send


def hh(i, s=0):
    v = math.sin(i * 127.1 + s * 311.7) * 43758.5453
    return v - math.floor(v)


def easeout(u):
    u = min(1.0, max(0.0, u))
    return 1 - (1 - u) ** 4


def words(path):
    import json
    return json.load(open(path, encoding="utf-8"))
