# The Forest That Fell Without a Crater - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 4,411,200 samples = 91.900 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-15.0 LUFS**, true peak **-1.2 dBTP**, LRA 4.2 LU, max momentary -9.0 LUFS, max short-term -12.4 LUFS
- Stems: voice -15.1 LUFS, music -26.3 LUFS, sfx -36.4 LUFS (voice gain +0.66 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 0.97 dB, active (>0.1 dB) on 3.14 % of samples, >0.5 dB on 0.40 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -15.0 LUFS
    Threshold: -25.5 LUFS
  Loudness range:
    LRA:         4.2 LU
    Threshold: -35.4 LUFS
    LRA low:   -17.8 LUFS
    LRA high:  -13.6 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| 1 hook | 0.00-8.33 | -15.7 | -24.7 | -33.0 | -24.2 | 8.5 | 7.7 | 3.0 |
| 2 no crater | 8.33-11.33 | -18.7 | -32.4 | -40.1 | -31.8 | 13.0 | 13.4 | 8.6 |
| 3 the camp | 11.33-17.00 | -15.0 | -27.6 | -42.1 | -27.5 | 12.5 | 12.0 | 4.3 |
| 4 herders | 17.00-21.57 | -16.0 | -27.4 | -42.9 | -27.3 | 11.2 | 11.9 | 7.2 |
| 5 fireball | 21.57-26.00 | -13.8 | -22.8 | -39.0 | -22.7 | 8.9 | 9.0 | 4.0 |
| 6 the farmer | 26.00-31.97 | -16.5 | -27.7 | -47.1 | -27.7 | 11.2 | 11.2 | 5.7 |
| 7 the bang | 31.97-35.20 | -13.1 | -23.6 | -31.7 | -23.0 | 9.9 | 8.8 | 5.0 |
| 8 trees fall | 35.20-39.00 | -13.1 | -24.0 | -33.0 | -23.4 | 10.3 | 9.6 | 2.9 |
| 9 pointing away | 39.00-42.13 | -14.0 | -25.0 | -41.0 | -24.9 | 10.9 | 10.4 | 5.8 |
| 10 the flash | 42.13-45.33 | -14.6 | -27.2 | -40.6 | -27.0 | 12.4 | 11.8 | 9.4 |
| 11 London | 45.33-48.70 | -15.4 | -26.5 | -39.4 | -26.2 | 10.9 | 10.6 | 3.6 |
| 12 empty forest | 48.70-52.33 | -16.0 | -32.8 | -41.0 | -32.1 | 16.2 | 14.7 | 12.2 |
| 13 expedition | 52.33-58.60 | -17.1 | -29.3 | -38.8 | -28.9 | 11.8 | 12.1 | 7.9 |
| 14 the trick | 58.60-60.07 | -16.2 | -25.1 | -42.9 | -25.1 | 8.8 | 8.0 | 5.6 |
| 15 party popper | 60.07-63.17 | -14.0 | -24.0 | -34.0 | -23.6 | 9.6 | 9.7 | 3.4 |
| 16 dominoes | 63.17-68.43 | -14.1 | -25.4 | -40.7 | -25.2 | 11.2 | 10.7 | 4.7 |
| 17 airburst | 68.43-70.27 | -15.9 | -28.9 | -35.5 | -28.0 | 12.1 | 11.2 | 7.9 |
| 18 the shock | 70.27-74.83 | -15.0 | -28.0 | -37.8 | -27.6 | 12.6 | 11.6 | 4.9 |
| 19 astronomers | 74.83-79.27 | -15.8 | -27.8 | -41.0 | -27.6 | 11.8 | 11.1 | 5.8 |
| 20 Chelyabinsk | 79.27-82.77 | -14.6 | -24.0 | -32.7 | -23.4 | 8.9 | 9.3 | 4.0 |
| 21 windows | 82.77-88.73 | -14.7 | -29.3 | -33.5 | -28.0 | 13.2 | 13.1 | 9.4 |
| 22 nobody saw | 88.73-91.90 | -18.3 | -31.6 | -41.9 | -31.7 | 13.4 | 18.7 | 8.6 |

## Music map (original Siberian mystery-march, D minor, 104 bpm)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.0, no_crater -13.0, camp -12.0, fireball -9.0, farmer -11.0, bang -10.5, trees -11.0, night -12.0, luckily -16.0, expedition -12.0, trick -10.5, airburst -13.0, chelyabinsk -12.0. Applied section gains (dB): hook -6.7, no_crater -9.9, camp -6.0, fireball -2.8, farmer -4.3, bang -5.1, trees -4.9, night -6.1, luckily -9.6, expedition -9.2, trick -3.2, airburst -6.7, chelyabinsk -4.2.

Rides (music only, dB): 8.00-8.33 s -2.5, 10.18-11.44 s -2.5, 31.00-31.96 s -3.0, 34.84-35.20 s -3.0, 48.70-49.20 s -2.0, 51.34-52.32 s -3.0, 57.92-58.60 s -2.5, 74.60-74.84 s -2.0, 79.20-79.26 s -2.0, 89.14-89.60 s -2.5 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: low D pedal and a heartbeat timpani; burst at 3.2, forest down at 5.8 |
| 8.33 | 250 | no crater: a hollow D-minor room, a single high glock |
| 11.33 | 340 | camp: a warm F-major fife morning, then a fireball hit at 21.3 |
| 21.56 | 647 | fireball/farmer: heat shimmer, a dissonant D pedal and a snare roll into the bang |
| 31.97 | 959 | bang: the chair-throwing hit at 32.35 |
| 35.20 | 1056 | trees: a low marching ostinato under the radial fall |
| 42.14 | 1264 | night: a music-box nocturne for the 500-mile flash and London at midnight |
| 48.70 | 1461 | luckily: almost nothing, just a music box |
| 52.33 | 1570 | expedition: a cold march; the harmony sours on 'no crater at all' |
| 58.60 | 1758 | trick: playful plucks, a party-popper pop at 60.35 and a domino spray |
| 68.44 | 2053 | airburst: a soft hit, wide D pedal and high stars as the shock does the work |
| 74.84 | 2245 | Chelyabinsk: observatory stars, flash at 81.25, glass at 84.0, then the music-box motif |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -15.1 LUFS integrated). Column sounds also get the camera-distance low-pass and more valley reverb.

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_taiga (bed, integrated) | Siberian dawn: wind, the Tunguska River and a flag-like flutter (shots 1-5) | -30 | -30.0 | -45.1 | +0.00 |
| 2 | 1.300 | 39.0 | streak | an incoming fireball tears across the sky (shot 1) | -12 | -18.0 | -33.1 | +0.15 |
| 3 | 3.167 | 95.0 | burst | THE AIRBURST: a deep crack and a long rumble (shot 1) | -8 | -14.0 | -29.1 | +0.00 |
| 4 | 4.200 | 126.0 | burst_air | the shock rolls out over the forest (shot 1) | -14 | -20.0 | -35.1 | -0.25 |
| 5 | 5.800 | 174.0 | forest_down | eighty million trees go down in one long rush (shot 1) | -10 | -16.0 | -31.1 | +0.10 |
| 6 | 9.600 | 288.0 | empty_wind | wind over the flattened forest, no crater (shot 2) | -24 | -30.0 | -45.1 | +0.20 |
| 7 | 10.113 | 303.4 | pen | a pencil stops over the missing crater (shot 13) | -21 | -27.0 | -42.1 | +0.15 |
| 8 | 11.600 | 348.0 | camp_fire | the camp fire cracks in the morning (shot 3) | -21 | -27.0 | -42.1 | -0.20 |
| 9 | 19.233 | 577.0 | reindeer | reindeer shift and breathe beside the chum (shot 3-4) | -23 | -29.0 | -44.1 | +0.30 |
| 10 | 21.300 | 639.0 | fireball_near | the fireball flares above the trees (shot 5) | -11 | -17.0 | -32.1 | +0.10 |
| 11 | 21.450 | 643.5 | fireball_hiss | a hot hiss and a pillar of smoke (shot 5) | -17 | -23.0 | -38.1 | -0.20 |
| 12 | 24.880 | 746.4 | heat_wave | the heat hits the farmer forty miles away (shot 6) | -18 | -24.0 | -39.1 | +0.20 |
| 13 | 29.700 | 891.0 | shirt_heat | he feels his shirt might catch fire (shot 6) | -22 | -28.0 | -43.1 | -0.15 |
| 14 | 32.317 | 969.5 | bang | THE BANG: the shock reaches the izba (shot 7) | -8 | -14.0 | -29.1 | +0.00 |
| 15 | 32.400 | 972.0 | amb_after (bed, integrated) | after the bang: wind over broken trees and the distant river (shots 7-9) | -28 | -28.0 | -43.1 | +0.00 |
| 16 | 32.430 | 972.9 | chair | the chair goes over with him (shot 7) | -12 | -18.0 | -33.1 | +0.20 |
| 17 | 32.900 | 987.0 | izba_creak | the log walls complain after the hit (shot 7) | -15 | -21.0 | -36.1 | -0.20 |
| 18 | 35.200 | 1056.0 | tree_fall | a trunk snaps and the crown goes down (1/6) | -13 | -19.0 | -34.1 | -0.35 |
| 19 | 35.550 | 1066.5 | tree_fall | a trunk snaps and the crown goes down (2/6) | -13 | -18.7 | -33.8 | -0.21 |
| 20 | 36.000 | 1080.0 | trees_rumble | the whole forest keeps falling (shot 8) | -14 | -20.0 | -35.1 | +0.00 |
| 21 | 36.100 | 1083.0 | tree_fall | a trunk snaps and the crown goes down (3/6) | -12 | -18.4 | -33.5 | -0.07 |
| 22 | 36.700 | 1101.0 | tree_fall | a trunk snaps and the crown goes down (4/6) | -13 | -19.0 | -34.1 | +0.07 |
| 23 | 37.350 | 1120.5 | tree_fall | a trunk snaps and the crown goes down (5/6) | -13 | -18.7 | -33.8 | +0.21 |
| 24 | 38.050 | 1141.5 | tree_fall | a trunk snaps and the crown goes down (6/6) | -12 | -18.4 | -33.5 | +0.35 |
| 25 | 39.613 | 1188.4 | wind_point | wind moves through the radial trunks (shot 9) | -23 | -29.0 | -44.1 | +0.20 |
| 26 | 42.100 | 1263.0 | amb_night (bed, integrated) | the bright night sky over the taiga (shots 10-12) | -27 | -27.0 | -42.1 | +0.00 |
| 27 | 42.220 | 1266.6 | night_flash | the sky glows over Siberia and Europe (shot 10) | -19 | -25.0 | -40.1 | +0.10 |
| 28 | 45.393 | 1361.8 | london_paper | newspapers rustle in the midnight street (shot 11) | -18 | -24.0 | -39.1 | +0.20 |
| 29 | 46.593 | 1397.8 | london_steps | a reader's boots on the cobbles (shot 11) | -20 | -26.0 | -41.1 | -0.20 |
| 30 | 48.800 | 1464.0 | hush | only wind over the empty forest under 'Luckily' (shot 12) | -25 | -31.0 | -46.1 | +0.00 |
| 31 | 52.300 | 1569.0 | amb_expedition (bed, integrated) | the 1927 expedition: marsh wind, boots and water (shot 13) | -28 | -28.0 | -43.1 | +0.00 |
| 32 | 52.500 | 1575.0 | exp_steps | boots squelch into the bog (shot 13) | -17 | -23.0 | -38.1 | -0.15 |
| 33 | 53.713 | 1611.4 | notebook | Kulik's notebook opens (shot 13) | -18 | -24.0 | -39.1 | +0.25 |
| 34 | 58.600 | 1758.0 | amb_table (bed, integrated) | a light outdoor room tone for the domino table (shots 14-16) | -31 | -31.0 | -46.1 | +0.00 |
| 35 | 59.100 | 1773.0 | table_set | the table is set for the trick (shot 14) | -20 | -26.0 | -41.1 | +0.10 |
| 36 | 60.317 | 1809.5 | popper_pop | THE PARTY POPPER: a sharp pop above the dominoes (shot 15) | -11 | -17.0 | -32.1 | +0.20 |
| 37 | 60.430 | 1812.9 | confetti | a paper spray of confetti (shot 15) | -18 | -24.0 | -39.1 | -0.10 |
| 38 | 60.550 | 1816.5 | dominoes | the pressure wave knocks the dominoes flat (shot 16) | -13 | -19.0 | -34.1 | -0.20 |
| 39 | 63.200 | 1896.0 | pressure_wave | the air moves over the table without touching it (shot 16) | -20 | -26.0 | -41.1 | +0.15 |
| 40 | 65.400 | 1962.0 | dominoes_two | a second row goes over (shot 16) | -15 | -21.0 | -36.1 | +0.25 |
| 41 | 68.400 | 2052.0 | amb_air (bed, integrated) | wide, empty air over the forest after the airburst (shots 17-18) | -28 | -28.0 | -43.1 | +0.00 |
| 42 | 68.440 | 2053.2 | airburst | the rock breaks high: a soft, distant boom (shot 17) | -13 | -19.0 | -34.1 | +0.10 |
| 43 | 70.400 | 2112.0 | shock_ground | the shock does the work on the ground (shot 18) | -15 | -21.0 | -36.1 | -0.10 |
| 44 | 74.900 | 2247.0 | amb_obs (bed, integrated) | wind around the observatory dome (shot 19) | -27 | -27.0 | -42.1 | +0.00 |
| 45 | 74.900 | 2247.0 | dome_open | the observatory dome shifts on its track (shot 19) | -18 | -24.0 | -39.1 | +0.00 |
| 46 | 76.000 | 2280.0 | telescope | the telescope tracks the night sky (shot 19) | -19 | -25.0 | -40.1 | -0.20 |
| 47 | 76.573 | 2297.2 | obs_pen | a pen scratches an observing log (shot 19) | -21 | -27.0 | -42.1 | +0.25 |
| 48 | 79.200 | 2376.0 | amb_city (bed, integrated) | Chelyabinsk: traffic and a loose crowd (shots 20-22) | -28 | -28.0 | -43.1 | +0.00 |
| 49 | 79.300 | 2379.0 | city_hum | the street comes up under 'In 2013' (shot 20) | -21 | -27.0 | -42.1 | +0.00 |
| 50 | 80.500 | 2415.0 | car_pass | a car passes the bus shelter (shot 20) | -20 | -26.0 | -41.1 | -0.35 |
| 51 | 81.217 | 2436.5 | chelyabinsk_flash | THE 2013 FLASH: a white airburst over the city (shot 20) | -9 | -15.0 | -30.1 | +0.00 |
| 52 | 81.500 | 2445.0 | chelyabinsk_wave | the shock wave crosses the rooftops (shot 20-21) | -12 | -18.0 | -33.1 | +0.15 |
| 53 | 83.967 | 2519.0 | glass | THE WINDOWS BREAK: glass into the room (shot 21) | -10 | -16.0 | -31.1 | -0.10 |
| 54 | 84.150 | 2524.5 | rush | feet rush to the window (shot 21) | -15 | -21.0 | -36.1 | +0.20 |
| 55 | 85.400 | 2562.0 | crowd | voices in the street after the wave (shot 21) | -19 | -25.0 | -40.1 | -0.15 |
| 56 | 89.000 | 2670.0 | last_wind | the last windy hush under 'Nobody saw that one coming' (shot 22) | -23 | -29.0 | -44.1 | +0.10 |
