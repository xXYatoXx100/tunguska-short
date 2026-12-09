# Original score for "The Forest That Fell Without a Crater": a cold Siberian mystery-march in D minor.
# Low tuba pulse and timpani, sparse parlour piano, horn chords, glock/vibes stars, field snare and fife for the
# 1908 camp, a small music-box night theme, and a playful plucked figure for the domino analogy. No lyrics, no
# sampled tunes. 104 bpm (Q = 0.577 s). Sections follow the picture 1:1 (timeline.py):
#   hook | no crater | camp | fireball | farmer | bang | trees | night | luckily | expedition | trick | airburst | Chelyabinsk
import numpy as np
from dsp import SR, ns, rng, pan, place, fades, dbg, make_ir, convolve_st, integrated, lp, hp
import instruments as I
import timeline as T

N = ns(T.DUR)
Q = 0.577
F = I.m2f

# D minor material (midi): D2 38, A2 45, Bb2 46, C3 48, D3 50, F3 53, G3 55, A3 57, C4 60, D4 62, E4 64, F4 65, G4 67, A4 69, Bb4 70, D5 74, F5 77
DM = (50, 53, 57)
BB = (46, 50, 53)
FF = (41, 48, 53)
GM = (43, 50, 55)
AM = (45, 49, 52)
CM = (48, 52, 55)

FR = T.fr
SECTIONS = [
    ("hook", FR(0), FR(250)),
    ("no_crater", FR(250), FR(340)),
    ("camp", FR(340), FR(647)),
    ("fireball", FR(647), FR(780)),
    ("farmer", FR(780), FR(959)),
    ("bang", FR(959), FR(1056)),
    ("trees", FR(1056), FR(1264)),
    ("night", FR(1264), FR(1461)),
    ("luckily", FR(1461), FR(1570)),
    ("expedition", FR(1570), FR(1758)),
    ("trick", FR(1758), FR(2053)),
    ("airburst", FR(2053), FR(2245)),
    ("chelyabinsk", FR(2245), T.DUR),
]


class Band:
    def __init__(self):
        self.tr = {}
        self.send = {}
        self.cues = []

    def track(self, name, send):
        if name not in self.tr:
            self.tr[name] = np.zeros((2, N))
            self.send[name] = send
        return self.tr[name]

    def add(self, name, x, t, p=0.0, g=1.0, send=0.15):
        buf = self.track(name, send)
        place(buf, pan(x, p) if np.ndim(x) == 1 else x, t, g)


R = rng(1908)


def _r():
    return rng(int(R.integers(1 << 30)))


# ---------------------------------------------------------------- voices
def drone(b, t0, dur, notes, vel=0.4, att=0.8, rel=1.2, p=0.0):
    b.add("pad", I.pad([F(m) for m in notes], dur, vel, _r(), att=att, rel=rel, warm=760.0, detune=5.0), t0, p)


def bass(b, ts, m, vel, dur=0.5, p=-0.12):
    vals = vel if isinstance(vel, (list, tuple)) else [vel] * len(ts)
    notes = list(m) if isinstance(m, (list, tuple)) else None
    for i, (t, v) in enumerate(zip(ts, vals)):
        mm = notes[i % len(notes)] if notes else m
        b.add("bass", I.brass(F(mm), dur, v, _r(), "tuba", scoop=-28.0), t, p)


def oompah(b, t0, t1, root, chord, vel=0.45, step=Q, p=0.0):
    """a grave march: tuba on the strong beat, muted horn chord on the weak one"""
    t, k = t0, 0
    while t < t1 - 1e-6:
        if k % 2 == 0:
            b.add("bass", I.brass(F(root), step * 0.9, vel * 0.82, _r(), "tuba", scoop=-26.0), t, -0.12)
        else:
            for j, m in enumerate(chord):
                b.add("horn", I.brass(F(m), step * 0.68, vel * 0.30, _r(), "horn", scoop=-12.0), t + 0.004 * j, p - 0.18 + 0.12 * j)
        t += step
        k += 1


def stab(b, t, notes, vel=0.55, dur=0.42, kind="horn", p=0.0, fall=0.0):
    for k, m in enumerate(notes):
        b.add("stab", I.brass(F(m), dur, vel, _r(), kind, scoop=-10.0, fall=fall), t + 0.006 * k, p + 0.28 - 0.12 * k)


def piano_fig(b, notes, vel=0.26, p=0.0):
    for t, m, v in notes:
        if 0 <= t <= T.DUR - 0.05:
            b.add("piano", I.piano(F(m), vel * v, _r(), dur=0.8, bright=0.5), t, p)


def motif(t0, step=Q / 2, shift=0):
    """the little seven-note 'forest' figure: D F A G F E D"""
    return [(t0 + i * step, m + shift, v) for i, (m, v) in enumerate(
        [(62, 0.9), (65, 0.45), (69, 0.7), (67, 0.4), (65, 0.8), (64, 0.45), (62, 0.6)])]


def snare_fig(b, ts, vel, p=0.05):
    for i, t in enumerate(ts):
        if t <= T.DUR - 0.05:
            b.add("snare", I.snare(vel * (0.82 + 0.2 * (i % 2)), _r()), t, p)


def roll_to(b, t0, t1, v0, v1, accent=0.0):
    for t, v in I.snare_roll(t0, t1, v0, v1, _r()):
        b.add("snare", I.snare(v, _r(), dur=0.13, buzz=True), t, 0.05)
    if accent:
        b.add("snare", I.snare(accent, _r()), t1, 0.05)


def glock_fig(b, ts, notes, vel=0.28, p=0.2):
    for i, t in enumerate(ts):
        b.add("glock", I.glock(F(notes[i % len(notes)]), vel, _r(), dur=1.8), t, p)


def vibes_fig(b, ts, notes, vel=0.26, p=-0.1):
    for i, t in enumerate(ts):
        b.add("vibes", I.vibes(F(notes[i % len(notes)]), vel, _r(), dur=2.2), t, p)


def fife_tune(b, notes, vel=0.45):
    for t, d, m, v in notes:
        b.add("fife", I.fife(F(m), d, vel * v, _r()), t, 0.15)


def cym(b, t, vel=0.5, dur=2.2, p=0.15):
    b.add("cymbal", I.cymbal(vel, _r(), dur=dur), t, p)


def timp(b, t, m=38, vel=0.6, dur=2.4, p=-0.1):
    b.add("timpani", I.timpani(F(m), vel, _r(), dur=dur), t, p)


# ---------------------------------------------------------------- the score
def build():
    b = Band()
    for name, send in [("pad", 0.34), ("bass", 0.10), ("horn", 0.18), ("stab", 0.18), ("piano", 0.18),
                       ("snare", 0.12), ("cymbal", 0.20), ("musicbox", 0.30), ("glock", 0.24), ("fife", 0.20),
                       ("pluck", 0.18), ("triangle", 0.26), ("brush", 0.12), ("timpani", 0.20), ("vibes", 0.24)]:
        b.track(name, send)

    # ---- 1 hook 0-8.33: a low, patient march under the incoming rock; the burst and the falling forest
    drone(b, 0.0, 9.2, (38, 45), 0.30, att=1.1, rel=1.4)
    for k, t in enumerate(np.arange(0.55, 3.1, 1.05)):
        timp(b, float(t), 38, 0.26 + 0.05 * k, 1.1, -0.1)
    piano_fig(b, motif(0.35, Q, -12)[:5], 0.22, -0.05)
    for t, m in ((1.7, 74), (2.8, 77), (4.4, 74), (6.6, 72)):
        b.add("glock", I.glock(F(m), 0.20, _r(), dur=2.4), t, 0.22)
    cym(b, 3.20, 0.58, 3.2)
    timp(b, 3.20, 38, 0.95, 3.4)
    stab(b, 3.20, (38, 45, 50), 0.72, 1.0, "stab", fall=-22.0)
    drone(b, 3.2, 4.8, (38, 45, 50, 53), 0.34, att=0.1, rel=1.8)
    timp(b, 5.80, 38, 0.82, 3.0)
    cym(b, 5.80, 0.42, 2.6, -0.1)
    b.add("bass", I.brass(F(38), 3.0, 0.64, _r(), "tuba", scoop=-40.0, fall=-35.0), 5.80, -0.1)
    for k in range(3):
        piano_fig(b, motif(6.3 + k * 0.35, Q / 2, -12)[:3], 0.19, 0.1)
    b.cues.append((0.0, "hook: low D pedal and a heartbeat timpani; burst at 3.2, forest down at 5.8"))

    # ---- 2 no crater 8.33-11.33: bare, cold, one high star
    drone(b, 8.45, 3.1, (38, 46, 53), 0.24, att=0.8, rel=1.0)
    for k, (t, m) in enumerate(((8.9, 62), (9.6, 65), (10.5, 69), (11.0, 65))):
        b.add("piano", I.piano(F(m), 0.20, _r(), dur=1.1, bright=0.4), t, -0.15 + 0.1 * k)
    b.add("glock", I.glock(F(81), 0.13, _r(), dur=2.6), 9.3, 0.3)
    b.cues.append((8.33, "no crater: a hollow D-minor room, a single high glock"))

    # ---- 3 camp 11.33-21.56: a warm morning, then the fireball
    drone(b, 11.5, 5.4, (41, 48, 53), 0.28, att=0.8, rel=1.0)
    drone(b, 14.2, 3.4, (46, 53, 58), 0.26, att=0.6, rel=0.9)
    fife_tune(b, [(12.0, 0.42, 69, 0.50), (12.6, 0.36, 72, 0.42), (13.2, 0.48, 69, 0.48),
                  (14.0, 0.36, 65, 0.40), (14.7, 0.44, 67, 0.44), (15.4, 0.50, 69, 0.50)])
    for k, m in enumerate((62, 65, 69, 72, 69, 65)):
        b.add("piano", I.piano(F(m), 0.18, _r(), dur=0.7, bright=0.45), 12.2 + k * Q, -0.2 + 0.06 * k)
    glock_fig(b, [13.9, 15.6, 17.4], (74, 77, 74), 0.18, 0.25)
    for t in (12.4, 14.4, 16.4):
        b.add("brush", I.brush(0.34, _r(), dur=0.5, swish=True), t, -0.2)
    # the herders' close shot: a held breath
    drone(b, 17.0, 4.5, (38, 46, 53), 0.27, att=0.5, rel=1.0)
    for t, m in ((17.3, 74), (18.3, 78), (19.3, 81)):
        b.add("glock", I.glock(F(m), 0.16, _r(), dur=2.8), t, 0.30)
    # 21.3: the fireball
    roll_to(b, 19.6, 21.28, 0.12, 0.52)
    cym(b, 21.30, 0.62, 3.0)
    timp(b, 21.30, 38, 0.88, 3.0)
    stab(b, 21.30, (38, 46, 50, 53), 0.75, 1.2, "stab", fall=-20.0)
    b.cues.append((11.33, "camp: a warm F-major fife morning, then a fireball hit at 21.3"))

    # ---- 4 fireball / 5 farmer 21.56-31.97: heat, shock, the long wait for the bang
    drone(b, 21.4, 4.6, (38, 46, 49, 53), 0.34, att=0.4, rel=1.0)
    vibes_fig(b, [21.7, 22.3, 22.9, 23.5, 24.1], (69, 70, 74, 70, 69), 0.22, 0.2)
    for t, m in ((24.9, 65), (25.8, 64), (26.8, 62), (28.0, 60)):
        b.add("piano", I.piano(F(m), 0.24, _r(), dur=1.3, bright=0.55), t, -0.1)
    for k, t in enumerate(np.arange(27.0, 32.0, 0.9)):
        timp(b, float(t), 38 if k % 2 == 0 else 41, 0.25 + 0.02 * k, 1.2, -0.05)
    roll_to(b, 30.2, 32.2, 0.12, 0.55)
    b.cues.append((21.56, "fireball/farmer: heat shimmer, a dissonant D pedal and a snare roll into the bang"))

    # ---- 6 bang 31.97-35.2: the hit, then a stunned half-beat
    cym(b, 32.35, 0.78, 3.4)
    timp(b, 32.35, 38, 1.0, 3.2)
    stab(b, 32.35, (38, 45, 50, 52), 0.85, 1.2, "stab", fall=-34.0)
    b.add("bass", I.brass(F(38), 2.6, 0.70, _r(), "tuba", scoop=-44.0, fall=-44.0), 32.35, -0.1)
    drone(b, 32.5, 2.8, (38, 45, 50), 0.30, att=0.1, rel=1.0)
    b.cues.append((31.97, "bang: the chair-throwing hit at 32.35"))

    # ---- 7 trees 35.2-42.14: a grim little march for eighty million trees
    timp(b, 35.20, 38, 0.86, 3.0)
    cym(b, 35.20, 0.48, 2.6)
    b.add("bass", I.brass(F(38), 3.0, 0.58, _r(), "tuba", scoop=-34.0, fall=-30.0), 35.20, -0.1)
    drone(b, 35.3, 6.8, (38, 45), 0.28, att=0.5, rel=1.2)
    oompah(b, 35.6, 41.8, 38, (50, 53, 57), vel=0.40, step=Q)
    for k in range(3):
        piano_fig(b, motif(35.9 + k * 1.8, Q / 2, -12), 0.21, 0.1)
    snare_fig(b, [35.8 + k * Q for k in range(10)], 0.17)
    b.cues.append((35.2, "trees: a low marching ostinato under the radial fall"))

    # ---- 8 night 42.14-48.7: the flash seen far away, London at midnight
    drone(b, 42.2, 6.7, (46, 53, 58), 0.30, att=0.9, rel=1.4)
    drone(b, 45.1, 3.8, (41, 48, 53), 0.28, att=0.6, rel=1.0)
    for t, m in ((42.4, 74), (43.4, 77), (44.4, 81), (45.6, 74), (47.0, 72)):
        b.add("musicbox", I.musicbox(F(m), 0.20, _r(), dur=2.4), t, 0.15)
    glock_fig(b, [43.0, 44.8, 46.6], (86, 81, 77), 0.14, 0.3)
    for t in (45.5, 46.8):
        b.add("pluck", I.pluck(F(62), 0.22, _r(), dur=1.0, bright=0.4), t, -0.25)
    b.cues.append((42.14, "night: a music-box nocturne for the 500-mile flash and London at midnight"))

    # ---- 9 luckily 48.7-52.33: hush
    drone(b, 48.8, 3.4, (46, 53), 0.18, att=0.6, rel=1.0)
    for t, m in ((48.9, 69), (49.6, 65), (50.8, 62)):
        b.add("musicbox", I.musicbox(F(m), 0.16, _r(), dur=2.0), t, 0.1)
    b.add("triangle", I.triangle(0.18, _r(), dur=2.8), 51.0, -0.2)
    b.cues.append((48.7, "luckily: almost nothing, just a music box"))

    # ---- 10 expedition 52.33-58.6: the cold 1927 march and the missing crater
    drone(b, 52.5, 5.9, (38, 45), 0.30, att=0.7, rel=1.2)
    oompah(b, 52.7, 58.2, 38, (50, 53, 57), vel=0.45, step=Q)
    snare_fig(b, [52.8 + k * Q for k in range(8)], 0.17)
    for k in range(2):
        piano_fig(b, motif(53.2 + k * 2.2, Q / 2, -12), 0.22, 0.1)
    # 56.5: no crater
    stab(b, 56.55, (38, 46, 49, 50), 0.50, 0.9, "horn", fall=-12.0)
    timp(b, 56.55, 38, 0.42, 2.2)
    b.cues.append((52.33, "expedition: a cold march; the harmony sours on 'no crater at all'"))

    # ---- 11 trick 58.6-68.44: the party popper and the domino row
    drone(b, 58.7, 4.2, (41, 48, 53), 0.24, att=0.5, rel=1.0)
    for k in range(5):
        b.add("pluck", I.pluck(F((62, 65, 69, 65, 62)[k]), 0.26, _r(), dur=0.8, bright=0.45), 58.9 + k * Q / 2, -0.15 + 0.06 * k)
    # popper
    cym(b, 60.35, 0.34, 1.6, 0.25)
    timp(b, 60.35, 50, 0.30, 1.2)
    # domino clicks: plucks tightening
    for k, t in enumerate((60.55, 60.72, 60.88, 61.02, 61.14, 61.24, 61.33, 61.41)):
        b.add("pluck", I.pluck(F((74, 72, 69, 67, 65, 64, 62, 60)[k]), 0.22, _r(), dur=0.5, bright=0.6), t, 0.3 - 0.06 * k)
    drone(b, 60.4, 4.7, (38, 45, 50), 0.26, att=0.4, rel=0.8)
    oompah(b, 62.8, 68.2, 38, (50, 53, 57), vel=0.38, step=Q)
    for k in range(2):
        piano_fig(b, motif(63.1 + k * 2.6, Q / 2, -12), 0.20, 0.1)
    b.cues.append((58.6, "trick: playful plucks, a party-popper pop at 60.35 and a domino spray"))

    # ---- 12 airburst 68.44-74.84: the rock breaks high
    drone(b, 68.5, 6.4, (38, 45, 50), 0.30, att=0.8, rel=1.4)
    timp(b, 68.44, 38, 0.54, 2.8)
    for t, m in ((68.8, 81), (70.3, 74), (71.6, 77), (73.0, 74)):
        b.add("glock", I.glock(F(m), 0.17, _r(), dur=2.8), t, 0.28)
    vibes_fig(b, [70.4, 72.0, 73.6], (69, 65, 62), 0.18, -0.2)
    b.cues.append((68.44, "airburst: a soft hit, wide D pedal and high stars as the shock does the work"))

    # ---- 13 Chelyabinsk 74.84-91.9: observatory, flash, glass, and the last joke
    drone(b, 74.9, 5.4, (46, 53), 0.24, att=0.8, rel=1.0)
    for k, t in enumerate(np.arange(75.4, 79.1, 0.9)):
        b.add("glock", I.glock(F((74, 77, 81, 77, 74)[k % 5]), 0.13, _r(), dur=2.0), float(t), 0.24)
    b.add("triangle", I.triangle(0.16, _r(), dur=2.0), 76.0, -0.2)
    # approach
    roll_to(b, 78.8, 81.2, 0.12, 0.58)
    drone(b, 79.4, 2.4, (38, 45, 49), 0.28, att=0.4, rel=0.6)
    # flash
    cym(b, 81.25, 0.76, 3.0)
    timp(b, 81.25, 38, 0.92, 3.0)
    stab(b, 81.25, (38, 45, 49, 50), 0.80, 1.1, "stab", fall=-28.0)
    # glass and rush
    cym(b, 84.0, 0.44, 1.8, 0.25)
    stab(b, 84.0, (50, 53, 57, 60), 0.46, 0.7, "horn", fall=-15.0)
    drone(b, 84.1, 3.8, (38, 46, 53), 0.26, att=0.4, rel=1.2)
    for k, t in enumerate(np.arange(85.0, 89.0, 0.55)):
        b.add("pluck", I.pluck(F((62, 60, 57, 55)[k % 4]), 0.18, _r(), dur=0.6, bright=0.35), float(t), -0.25 + 0.08 * (k % 3))
    # the last deadpan: the motif returns, then a low D chord and silence
    for t, m, v in motif(89.15, Q, -12):
        b.add("musicbox", I.musicbox(F(m), 0.20 * v, _r(), dur=1.7), t, 0.04)
    stab(b, 91.15, (38, 45, 50), 0.38, 1.3, "soft")
    timp(b, 91.15, 38, 0.34, 2.2)
    b.cues.append((74.84, "Chelyabinsk: observatory stars, flash at 81.25, glass at 84.0, then the music-box motif"))

    a = ns(T.DUR - 2.4)
    end = np.ones(N)
    end[a:] = np.linspace(1, 0, N - a) ** 1.5
    for k in b.tr:
        b.tr[k] *= end[None, :]
    return b


TARGET = {
    "pad": -2.0, "bass": -3.0, "horn": -3.5, "stab": -3.5, "piano": -3.0, "snare": -6.0, "cymbal": -12.0,
    "musicbox": -3.0, "glock": -6.0, "fife": -7.0, "pluck": -5.0, "triangle": -15.0, "brush": -14.0,
    "timpani": -5.0, "vibes": -5.0,
}


def render(b, ref=-20.0):
    hall = make_ir(2.2, 19, pre=0.022, hf=1.3)
    room = make_ir(0.9, 8, pre=0.008, hf=1.8, early=[(0.10, 0.5, -0.4), (0.17, 0.35, 0.5)])
    dry = np.zeros((2, N))
    wet_hall = np.zeros((2, N))
    wet_room = np.zeros((2, N))
    levels = {}
    for k, x in b.tr.items():
        if not np.any(x):
            continue
        L = integrated(x)
        g = dbg(ref + TARGET.get(k, -6) - L)
        levels[k] = (round(L, 1), round(ref + TARGET.get(k, -6), 1))
        x = x * g
        b.tr[k] = x
        dry += x
        wet_hall += b.send[k] * x
        wet_room += 0.4 * b.send[k] * x
    out = dry + 0.60 * convolve_st(wet_hall.mean(0), hall) + 0.50 * convolve_st(wet_room.mean(0), room)
    out = hp(out, 28, 2)
    return out, levels
