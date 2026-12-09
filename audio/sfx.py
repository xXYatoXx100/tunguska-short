# Every sound effect and ambience bed of "The Forest That Fell Without a Crater" as a cue list timed to the
# picture (timeline.py). Levels follow the standing mix rule: each EVENT is placed 6 dB under the voice stem
# (its "naive" level is the event's max momentary loudness relative to the voice); ambience BEDS are set by
# integrated loudness and are not reduced. Distance to the camera adds gain, a low-pass and reverb.
import os
import numpy as np
from dsp import (SR, ns, tt, rng, dbg, lp, hp, bp, peq, shelf, pan, st, place, fades, widen, make_ir, convolve_st,
                 momentary_max, integrated, colored, smooth_noise, modal, phase)
import sfx_gen as G
import timeline as T

N = ns(T.DUR)
SFX_DB = -6.0
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Cue:
    def __init__(self, t, name, desc, gen, naive, kind="event", p=0.0, extra=0.0, lpf=None, send=0.12, group=None, cut=None):
        self.t, self.name, self.desc, self.gen, self.naive = t, name, desc, gen, naive
        self.kind, self.p, self.extra, self.lpf, self.send, self.cut = kind, p, extra, lpf, send, cut
        self.group = group or name
        self.applied = naive + (SFX_DB if kind == "event" else 0.0) + extra
        self.measured = None


def _mix(*xs):
    ys = [np.asarray(x, float) for x in xs]
    ys = [np.stack([y, y]) if y.ndim == 1 else y for y in ys]
    n = max(y.shape[1] for y in ys)
    out = np.zeros((2, n))
    for y in ys:
        out[:, : y.shape[1]] += y
    return out


def _mono(x):
    x = np.asarray(x, float)
    return x.mean(0) if x.ndim == 2 else x


# ---------------------------------------------------------------- local generators
def boom(dur, r, f0=34.0, power=1.0, bright=1.0):
    """an airburst: a deep sub drop, a sharp pressure crack and a long low rumble"""
    n = ns(dur)
    t = tt(dur)
    sub = np.sin(phase(f0 * (1 + 1.8 * np.exp(-t / 0.06)))) * np.exp(-t / (0.55 * dur)) * 1.6
    crack = hp(r.standard_normal(n), 900) * np.exp(-t / 0.012) * 0.8
    mid = bp(r.standard_normal(n), 120, 900, 1) * np.exp(-t / 0.18) * 0.7
    rum = lp(colored(n, r, 1.1), 110, 2) * np.exp(-t / (0.9 * dur)) * 1.8
    rum *= (0.65 + 0.35 * smooth_noise(n, r, 3.0))
    return fades((sub + crack * bright + mid + rum) * power, 0.001, 0.12)


def fire_crackle(dur, r, rate=18.0, level=1.0):
    n = ns(dur)
    y = np.zeros(n)
    cnt = int(rate * dur) + 2
    for tm in np.sort(r.uniform(0, dur, cnt)):
        k = ns(tm)
        d = 0.018 + r.uniform(0, 0.035)
        m = min(n - k, ns(d))
        if m <= 0:
            continue
        seg = modal(d, [(r.uniform(700, 2400), 1.0, 0.004), (r.uniform(2400, 5200), 0.5, 0.003)], r)
        y[k:k + m] += seg[:m] * r.uniform(0.15, 0.8) * np.exp(-np.arange(m) / (0.006 * SR))
    hiss = bp(r.standard_normal(n), 900, 4500, 1) * (0.025 + 0.02 * smooth_noise(n, r, 7.0))
    return fades((y + hiss) * level, 0.02, 0.05)


def tree_crack(dur, r, power=1.0):
    """a trunk snapping: a dry gunshot crack, a woody groan and a rush of needles"""
    n = ns(dur)
    t = tt(dur)
    crack = hp(r.standard_normal(n), 1800) * np.exp(-t / 0.004) * 1.5
    wood = modal(0.7, [(r.uniform(120, 260), 1.0, 0.05), (r.uniform(300, 620), 0.7, 0.035),
                       (r.uniform(700, 1400), 0.4, 0.02)], r, glide=0.04)
    groan = G.wood_creak(min(1.5, dur), r, 50, 120, 1.2) * np.exp(-np.linspace(0, 3, ns(min(1.5, dur))))
    leaves = bp(r.standard_normal(n), 1800, 7000, 1) * np.exp(-t / 0.22) * 0.35
    y = np.zeros(n)
    for x, tm in ((crack, 0.0), (wood * 1.1, 0.0), (groan * 0.7, 0.04), (leaves, 0.02)):
        k = ns(tm)
        x = np.asarray(x, float)
        x = x if x.ndim == 1 else x.mean(0)
        m = min(n - k, len(x))
        if m > 0:
            y[k:k + m] += x[:m]
    return fades(y * power, 0.0, 0.15)


def whoosh(dur, r, peak=0.25, f_lo=250, f_hi=1600, width=0.7, tail=0.4, air=0.2):
    n = ns(dur)
    nz = colored(n, r, 0.8)
    t = np.arange(n) / SR
    env = np.exp(-((t / (dur * width) - peak) ** 2) * 4.0) + tail * (t / dur) ** 2 * np.exp(-t / (dur * tail))
    y = bp(nz, f_lo, f_hi, 1) * env * 1.2
    y += hp(r.standard_normal(n), 3000) * env * air * 0.25
    return fades(y, 0.02, 0.18)


def cloth_flap(dur, r, level=0.8):
    n = ns(dur)
    e = np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) ** 2
    return fades(hp(r.standard_normal(n), 700) * e * level, 0.01, 0.08)


def glass_shatter(dur, r, count=26):
    n = ns(dur)
    y = np.zeros(n)
    for tm in np.sort(r.uniform(0, dur * 0.7, count)):
        k = ns(tm)
        f = r.uniform(2200, 7800)
        c = modal(min(dur - tm, 0.55), [(f, 1.0, r.uniform(0.01, 0.04)),
                                        (f * r.uniform(1.5, 1.9), 0.5, 0.015),
                                        (f * r.uniform(2.3, 3.2), 0.25, 0.01)], r)
        c = np.asarray(c, float)
        c = c if c.ndim == 1 else c.mean(0)
        m = min(n - k, len(c))
        if m > 0:
            y[k:k + m] += c[:m] * r.uniform(0.2, 1.0)
    y += hp(r.standard_normal(n), 4200) * np.exp(-tt(dur) / 0.10) * 0.25
    return fades(y, 0.0, 0.12)


def city_rumble(dur, r, level=1.0):
    n = ns(dur)
    x = lp(colored(n, r, 1.2), 160, 2) * 0.8
    x += bp(r.standard_normal(n), 200, 1200, 1) * 0.06
    return fades(x * level, 0.5, 1.2)


def night_wind(dur, r, level=1.0):
    return _mix(G.breeze(dur, r, 0.55, 0.18, 720), G.breeze(dur, r, 0.4, 0.12, 2000) * 0.35) * level


def domino_clicks(dur, r, count=12, level=1.0):
    n = ns(dur)
    y = np.zeros(n)
    t = 0.0
    for k in range(count):
        d = 0.07
        c = modal(d, [(r.uniform(900, 1800), 1.0, 0.018), (r.uniform(2200, 3600), 0.5, 0.01),
                      (r.uniform(4000, 6000), 0.25, 0.006)], r)
        c = np.asarray(c, float)
        c = c if c.ndim == 1 else c.mean(0)
        i = ns(t)
        m = min(n - i, len(c))
        if m > 0:
            y[i:i + m] += c[:m] * r.uniform(0.35, 0.9)
        t += 0.09 * (0.75 + 0.5 * r.random())
    return fades(y * level, 0.0, 0.1)


def telescope_gear(dur, r):
    y = G.clink(r, 1800.0, 0.12, 0.8) * 0.4
    y = _mix(y, np.pad(G.creak(0.8, r, 90, 150, G.WOOD, rough=0.12, scale=1.1), (ns(0.05), 0)))
    return y


# ---------------------------------------------------------------- cue list
def cues(words_path=None):
    C = []
    R = rng(1908)
    rr = lambda: rng(int(R.integers(1 << 30)))
    add = C.append
    DUR = T.DUR

    path = words_path or os.path.join(ROOT, "voice", "words.json")
    W = {}
    for w in T.words(path):
        W.setdefault(w["word"].strip().lower().strip(".,:;!?"), []).append(float(w["start"]))

    def at(word, frames=2, nth=0):
        key = word.strip().lower().strip(".,:;!?")
        ts = W.get(key)
        if not ts:
            return 0.0
        return max(0.0, ts[min(nth, len(ts) - 1)] - frames / T.FPS)

    def far(t, cap=-10.0):
        g, lpf, send = T.dist_fx(T.ship_dist(t))
        return dict(extra=max(g, cap), lpf=lpf, send=send)

    # ---------------------------------------------------------------- ambience beds
    def bed_taiga(dur, seed=1):
        def g():
            r = rng(seed)
            x = G.breeze(dur, r, 0.65, 0.22, 780)
            x = _mix(x, G.water_lap(dur, r, 0.45) * 0.55)
            x = _mix(x, G.flag_flutter(dur, r) * 0.10)
            return fades(x, 0.8, 1.0), 0.0
        return g

    def bed_night(dur, seed=2):
        def g():
            r = rng(seed)
            x = night_wind(dur, r, 0.9)
            x = _mix(x, G.water_lap(dur, r, 0.25) * 0.30)
            return fades(x, 1.0, 1.2), 0.0
        return g

    def bed_expedition(dur, seed=3):
        def g():
            r = rng(seed)
            x = G.breeze(dur, r, 0.62, 0.25, 680)
            x = _mix(x, G.water_lap(dur, r, 0.5) * 0.42)
            x = _mix(x, G.deck_steps(r, max(2, int(dur * 0.9)), 1.2, spread=0.35) * 0.055)
            return fades(x, 0.8, 1.0), 0.0
        return g

    def bed_london(dur, seed=4):
        def g():
            r = rng(seed)
            x = G.crowd_murmur(dur, r, 4, 0.55)
            x = _mix(x, G.deck_steps(r, max(3, int(dur * 0.8)), 1.6, spread=0.3) * 0.07)
            x = _mix(x, city_rumble(dur, r, 0.45))
            return fades(x, 0.8, 1.0), 0.0
        return g

    def bed_city(dur, seed=5):
        def g():
            r = rng(seed)
            x = city_rumble(dur, r, 0.9)
            x = _mix(x, G.crowd_murmur(dur, r, 4, 0.45))
            return fades(x, 1.0, 1.2), 0.0
        return g

    add(Cue(0.0, "amb_taiga", "Siberian dawn: wind, the Tunguska River and a flag-like flutter (shots 1-5)",
            bed_taiga(22.0, 1), -30, "bed", send=0.0))
    add(Cue(32.4, "amb_after", "after the bang: wind over broken trees and the distant river (shots 7-9)",
            bed_taiga(9.8, 11), -28, "bed", send=0.0))
    add(Cue(42.1, "amb_night", "the bright night sky over the taiga (shots 10-12)",
            bed_night(10.8, 2), -27, "bed", send=0.0))
    add(Cue(52.3, "amb_expedition", "the 1927 expedition: marsh wind, boots and water (shot 13)",
            bed_expedition(6.4, 3), -28, "bed", send=0.0))
    add(Cue(58.6, "amb_table", "a light outdoor room tone for the domino table (shots 14-16)",
            bed_taiga(10.0, 12), -31, "bed", send=0.0))
    add(Cue(68.4, "amb_air", "wide, empty air over the forest after the airburst (shots 17-18)",
            bed_night(6.5, 13), -28, "bed", send=0.0))
    add(Cue(74.9, "amb_obs", "wind around the observatory dome (shot 19)",
            bed_night(4.6, 14), -27, "bed", send=0.0))
    add(Cue(79.2, "amb_city", "Chelyabinsk: traffic and a loose crowd (shots 20-22)",
            bed_city(12.8, 5), -28, "bed", send=0.0))

    # ---------------------------------------------------------------- 1 hook: the rock comes in
    add(Cue(1.30, "streak", "an incoming fireball tears across the sky (shot 1)",
            lambda: (whoosh(2.0, rng(101), 0.55, 220, 1400, 0.55, 0.9, 0.5), 0.0), -12, p=0.15, send=0.20, group="hook"))
    add(Cue(T.BURST_T - 1 / T.FPS, "burst", "THE AIRBURST: a deep crack and a long rumble (shot 1)",
            lambda: (boom(6.5, rng(102), 30.0, 1.25, 1.0), 0.0), -8, send=0.20, group="hook"))
    add(Cue(4.20, "burst_air", "the shock rolls out over the forest (shot 1)",
            lambda: (whoosh(2.8, rng(103), 0.7, 90, 700, 0.9, 1.4, 0.2), 0.0), -14, p=-0.25, lpf=2600, send=0.25, group="hook"))
    add(Cue(T.FALL_T, "forest_down", "eighty million trees go down in one long rush (shot 1)",
            lambda: (_mix(tree_crack(3.2, rng(104), 1.2), np.pad(tree_crack(2.6, rng(105), 0.9), (ns(0.45), 0)),
                          np.pad(tree_crack(2.9, rng(106), 1.0), (ns(0.9), 0))), 0.0), -10, p=0.1, send=0.22, group="hook"))

    # ---------------------------------------------------------------- 2-3 no crater, the camp
    add(Cue(9.6, "empty_wind", "wind over the flattened forest, no crater (shot 2)",
            lambda: (night_wind(2.6, rng(107), 0.7), 0.0), -24, p=0.2, send=0.22))
    add(Cue(11.6, "camp_fire", "the camp fire cracks in the morning (shot 3)",
            lambda: (fire_crackle(4.8, rng(108), 15.0, 0.8), 0.0), -21, p=-0.2, send=0.16))
    add(Cue(at("herders", 2), "reindeer", "reindeer shift and breathe beside the chum (shot 3-4)",
            lambda: (G.breeze(1.8, rng(109), 0.3, 0.5, 500) * 0.4, 0.0), -23, p=0.3, send=0.2))

    # ---------------------------------------------------------------- 4-5 fireball, the farmer
    add(Cue(21.30, "fireball_near", "the fireball flares above the trees (shot 5)",
            lambda: (boom(3.6, rng(110), 38.0, 0.75, 0.6), 0.0), -11, p=0.1, send=0.20, group="fireball"))
    add(Cue(21.45, "fireball_hiss", "a hot hiss and a pillar of smoke (shot 5)",
            lambda: (whoosh(3.0, rng(111), 0.25, 800, 5200, 0.35, 0.8, 0.7), 0.0), -17, p=-0.2, send=0.22, group="fireball"))
    add(Cue(24.88, "heat_wave", "the heat hits the farmer forty miles away (shot 6)",
            lambda: (whoosh(1.6, rng(112), 0.22, 300, 2600, 0.5, 0.8, 0.5), 0.0), -18, p=0.2, send=0.18, group="farmer"))
    add(Cue(29.7, "shirt_heat", "he feels his shirt might catch fire (shot 6)",
            lambda: (cloth_flap(1.2, rng(113), 0.7), 0.0), -22, p=-0.15, send=0.18, group="farmer"))

    # ---------------------------------------------------------------- 6-7 the bang and the chair
    add(Cue(T.BANG_T - 1 / T.FPS, "bang", "THE BANG: the shock reaches the izba (shot 7)",
            lambda: (boom(5.6, rng(114), 28.0, 1.05, 1.1), 0.0), -8, send=0.18, group="bang"))
    add(Cue(T.BANG_T + 0.08, "chair", "the chair goes over with him (shot 7)",
            lambda: (_mix(G.wood_crack(rng(115)) * 0.9, G.push_thump(rng(116)) * 0.8), 0.0), -12, p=0.2, send=0.14, group="bang"))
    add(Cue(T.BANG_T + 0.55, "izba_creak", "the log walls complain after the hit (shot 7)",
            lambda: (G.wood_creak(1.8, rng(117), 55, 130, 1.1), 0.0), -15, p=-0.2, send=0.18, group="bang"))

    # ---------------------------------------------------------------- 8-9 trees down, pointing away
    for k, t in enumerate((35.2, 35.55, 36.1, 36.7, 37.35, 38.05)):
        add(Cue(t, "tree_fall", f"a trunk snaps and the crown goes down ({k + 1}/6)",
                (lambda rr_=rr(), kk=k: (tree_crack(1.8 + 0.2 * (kk % 3), rr_, 0.8 + 0.1 * (kk % 2)), 0.0)), -13 + 0.3 * (k % 3),
                p=-0.35 + 0.14 * k, send=0.18, group="trees"))
    add(Cue(36.0, "trees_rumble", "the whole forest keeps falling (shot 8)",
            lambda: (boom(4.6, rng(118), 40.0, 0.55, 0.2), 0.0), -14, p=0.0, lpf=1800, send=0.24, group="trees"))
    add(Cue(at("pointing", 2), "wind_point", "wind moves through the radial trunks (shot 9)",
            lambda: (night_wind(2.4, rng(119), 0.6), 0.0), -23, p=0.2, send=0.24))

    # ---------------------------------------------------------------- 10-11 the flash, London
    add(Cue(42.22, "night_flash", "the sky glows over Siberia and Europe (shot 10)",
            lambda: (whoosh(3.2, rng(120), 0.18, 1800, 7000, 0.35, 1.2, 0.5), 0.0), -19, p=0.1, send=0.30, group="night"))
    add(Cue(at("London", 2), "london_paper", "newspapers rustle in the midnight street (shot 11)",
            lambda: (G.paper_rustle(rng(121), 0.8), 0.0), -18, p=0.2, send=0.16, group="london"))
    add(Cue(at("newspapers", 2), "london_steps", "a reader's boots on the cobbles (shot 11)",
            lambda: (G.deck_steps(rng(122), 4, 1.6, spread=0.2), 0.0), -20, p=-0.2, send=0.20, group="london"))

    # ---------------------------------------------------------------- 12-13 empty forest, expedition
    add(Cue(48.8, "hush", "only wind over the empty forest under 'Luckily' (shot 12)",
            lambda: (night_wind(3.2, rng(123), 0.45), 0.0), -25, send=0.22))
    add(Cue(52.5, "exp_steps", "boots squelch into the bog (shot 13)",
            lambda: (G.deck_steps(rng(124), 8, 1.9, spread=0.35), 0.0), -17, p=-0.15, send=0.20, group="expedition"))
    add(Cue(at("expedition", 2), "notebook", "Kulik's notebook opens (shot 13)",
            lambda: (G.paper_rustle(rng(125), 0.6), 0.0), -18, p=0.25, send=0.12, group="expedition"))
    add(Cue(at("crater", 2), "pen", "a pencil stops over the missing crater (shot 13)",
            lambda: (G.pen_scratch(rng(126)), 0.0), -21, p=0.15, send=0.10, group="expedition"))

    # ---------------------------------------------------------------- 14-16 the trick and the dominoes
    add(Cue(59.1, "table_set", "the table is set for the trick (shot 14)",
            lambda: (_mix(G.push_thump(rng(127)) * 0.7, G.paper_rustle(rng(128), 0.4)), 0.0), -20, p=0.1, send=0.14))
    add(Cue(T.POP_T - 1 / T.FPS, "popper_pop", "THE PARTY POPPER: a sharp pop above the dominoes (shot 15)",
            lambda: (_mix(whoosh(0.7, rng(129), 0.25, 500, 4200, 0.3, 0.5, 0.7), G.clink(rng(130), 2600.0, 0.3, 1.0)), 0.0),
            -11, p=0.2, send=0.16, group="pop"))
    add(Cue(T.POP_T + 0.08, "confetti", "a paper spray of confetti (shot 15)",
            lambda: (G.paper_rustle(rng(131), 1.2), 0.0), -18, p=-0.1, send=0.18, group="pop"))
    add(Cue(T.POP_T + 0.20, "dominoes", "the pressure wave knocks the dominoes flat (shot 16)",
            lambda: (domino_clicks(2.8, rng(132), 18, 1.0), 0.0), -13, p=-0.2, send=0.16, group="dominoes"))
    add(Cue(63.2, "pressure_wave", "the air moves over the table without touching it (shot 16)",
            lambda: (whoosh(1.6, rng(133), 0.18, 250, 1800, 0.7, 1.0, 0.2), 0.0), -20, p=0.15, send=0.18, group="dominoes"))
    add(Cue(65.4, "dominoes_two", "a second row goes over (shot 16)",
            lambda: (domino_clicks(1.9, rng(134), 14, 0.85), 0.0), -15, p=0.25, send=0.16, group="dominoes"))

    # ---------------------------------------------------------------- 17-18 airburst
    add(Cue(68.44, "airburst", "the rock breaks high: a soft, distant boom (shot 17)",
            lambda: (boom(4.6, rng(135), 36.0, 0.7, 0.5), 0.0), -13, p=0.1, send=0.30, group="airburst"))
    add(Cue(70.4, "shock_ground", "the shock does the work on the ground (shot 18)",
            lambda: (boom(4.0, rng(136), 42.0, 0.55, 0.2), 0.0), -15, p=-0.1, lpf=2400, send=0.28, group="airburst"))

    # ---------------------------------------------------------------- 19 astronomers
    add(Cue(74.9, "dome_open", "the observatory dome shifts on its track (shot 19)",
            lambda: (_mix(telescope_gear(1.4, rng(137)), G.rope_strain(rng(138), 0.6, 0.7)), 0.0), -18, send=0.22, group="obs"))
    add(Cue(T.OBS_TRACK_T, "telescope", "the telescope tracks the night sky (shot 19)",
            lambda: (telescope_gear(1.1, rng(139)), 0.0), -19, p=-0.2, send=0.22, group="obs"))
    add(Cue(at("hunting", 2), "obs_pen", "a pen scratches an observing log (shot 19)",
            lambda: (G.pen_scratch(rng(140)), 0.0), -21, p=0.25, send=0.10, group="obs"))

    # ---------------------------------------------------------------- 20-22 Chelyabinsk
    add(Cue(79.3, "city_hum", "the street comes up under 'In 2013' (shot 20)",
            lambda: (city_rumble(3.4, rng(141), 0.8), 0.0), -21, p=0.0, send=0.22))
    add(Cue(80.5, "car_pass", "a car passes the bus shelter (shot 20)",
            lambda: (whoosh(1.8, rng(142), 0.45, 110, 900, 0.55, 0.6, 0.2), 0.0), -20, p=-0.35, send=0.24))
    add(Cue(T.CHE_FLASH_T - 1 / T.FPS, "chelyabinsk_flash", "THE 2013 FLASH: a white airburst over the city (shot 20)",
            lambda: (boom(4.8, rng(143), 32.0, 0.95, 1.2), 0.0), -9, p=0.0, send=0.24, group="chel"))
    add(Cue(T.CHE_FLASH_T + 0.25, "chelyabinsk_wave", "the shock wave crosses the rooftops (shot 20-21)",
            lambda: (whoosh(3.0, rng(144), 0.55, 80, 1200, 0.6, 1.2, 0.3), 0.0), -12, p=0.15, send=0.26, group="chel"))
    add(Cue(T.CHE_GLASS_T - 1 / T.FPS, "glass", "THE WINDOWS BREAK: glass into the room (shot 21)",
            lambda: (_mix(glass_shatter(2.4, rng(145), 32), G.wood_crack(rng(146)) * 0.5), 0.0), -10, p=-0.1, send=0.18, group="glass"))
    add(Cue(T.CHE_GLASS_T + 0.15, "rush", "feet rush to the window (shot 21)",
            lambda: (G.deck_steps(rng(147), 10, 3.4, spread=0.4), 0.0), -15, p=0.2, send=0.16, group="glass"))
    add(Cue(85.4, "crowd", "voices in the street after the wave (shot 21)",
            lambda: (G.crowd_murmur(2.8, rng(148), 5, 0.8), 0.0), -19, p=-0.15, send=0.22))
    add(Cue(89.0, "last_wind", "the last windy hush under 'Nobody saw that one coming' (shot 22)",
            lambda: (night_wind(2.8, rng(149), 0.5), 0.0), -23, p=0.1, send=0.26))

    return C


# ---------------------------------------------------------------- render
def render(v_ref, on_event=None):
    C = cues()
    out = np.zeros((2, N))
    send = np.zeros(N)
    for c in C:
        x, anchor = c.gen()
        x = np.asarray(x, float)
        x = pan(x, c.p) if x.ndim == 1 else x
        if c.cut is not None:
            k = ns(c.cut - (c.t - anchor))
            if 0 < k < x.shape[1]:
                x = fades(x[:, :k], 0.0, 0.02)
        tgt = v_ref + c.applied
        cur = momentary_max(x) if c.kind == "event" else integrated(x)
        if np.isfinite(cur):
            x = x * dbg(tgt - cur)
        if c.lpf:
            x = lp(x, c.lpf, 1)
        c.measured = momentary_max(x) - v_ref if c.kind == "event" else integrated(x) - v_ref
        t0 = c.t - anchor
        place(out, x, t0)
        if on_event:
            on_event(c, x, t0)
        if c.send > 0:
            G._place_mono(send, c.send * x.mean(0), t0)
    valley = make_ir(1.8, 77, pre=0.012, hf=1.5, early=[(0.09, 0.45, -0.5), (0.14, 0.3, 0.6), (0.23, 0.2, -0.2)])
    out += 0.58 * convolve_st(send, valley)
    out = hp(out, 24, 2)
    end = ns(T.DUR - 0.12)
    out[:, end:] *= np.linspace(1, 0, N - end)[None, :] ** 2
    return out, C
