# The Forest That Fell Without a Crater — short script (v1, for user-generated VO)

Topic: the Tunguska airburst of 30 June 1908 — a space rock exploded high over Siberia, flattened
~2,000 km² of forest with no crater, and the same physics shattered windows over Chelyabinsk in 2013.

## Facts (with sources)
- 30 June 1908, about 7:15 a.m. local time, over the Podkamennaya Tunguska River in central Siberia.
  Eyewitnesses saw a fireball and a flash brighter than the Sun, then heard a huge explosion.
  — NASA History, “115 Years Ago: The Tunguska Asteroid Impact Event” (2023);
  Britannica, “Tunguska event.”
- The blast flattened on the order of 2,000–2,150 km² and about 80 million trees. The trees lay
  radially, pointing away from the epicentre; near the centre, bare “telegraph pole” trunks were left
  standing and stripped of branches. — NASA Earth Observatory; Britannica; BBC News (2008).
- The object was probably an asteroid or comet fragment a few tens of metres across. It broke up and
  detonated roughly 5–10 km above the ground, so the shock wave did the damage and no impact crater
  formed. — NASA Earth Observatory; NASA History; BBC News.
- A trader at Vanavara, about 40 miles (60 km) from the blast, reported the heat felt “as if his shirt
  was on fire,” then a bang that threw him from his chair. — NASA/JPL via SpaceNews (2008);
  Royal Observatory Greenwich.
- The blast was seen and heard far away: the flash and glowing night skies were reported across Europe;
  in London, people could read newspapers at midnight. — BBC News (2008); Royal Observatory Greenwich.
- The first scientific expedition reached the site in 1927, 19 years later, led by Leonid Kulik. It
  found the radial fallen forest and a marshy bog, but no crater. — NASA History; Britannica; APS News.
- Analogy: a party popper fired above a row of dominoes never touches them; its pressure wave knocks
  them flat, all pointing away. That is an airburst: the rock breaks high and the shock does the work.
- After Tunguska, interest in finding and tracking near-Earth objects grew; NASA’s Planetary Defense
  Coordination Office now coordinates the search. — NASA History; NASA Planetary Defense.
- 15 February 2013: a smaller asteroid exploded over Chelyabinsk, Russia. The shock wave shattered
  windows and most injuries came from flying glass, often to people who went to windows to watch.
  — NASA; Nature/Chelyabinsk studies.

Sources consulted:
- https://www.nasa.gov/history/115-years-ago-the-tunguska-asteroid-impact-event/
- https://science.nasa.gov/earth/earth-observatory/a-cosmic-explosion-over-siberia-154488
- https://www.nasa.gov/solar-system/tunguska-revisited-111-year-old-mystery-impact-inspires-new-more-optimistic-asteroid-predictions
- https://www.britannica.com/event/Tunguska-event
- https://www.rmg.co.uk/stories/space-astronomy/tunguska-event
- https://www.aps.org/apsnews/2018/06/tunguska-event
- https://spacenews.com/100-years-of-space-rock-the-tunguska-impact
- http://news.bbc.co.uk/2/hi/science/nature/7470283.stm

## Beats (bridge formula)
- Hook: a rock explodes in mid-air, flattens 2,000 km² of forest — and leaves no crater.
- Setting: 7 a.m., 30 June 1908, Podkamennaya Tunguska River; only reindeer herders and a few settlers.
- Action: fireball brighter than the Sun → heat → bang throws a farmer out of his chair → 80 million
  trees fall outward, all pointing away from the same spot.
- Scale: flash seen 500 miles away; Londoners read newspapers at midnight.
- Deadpan double: “Luckily, it happened over empty forest. / Unluckily, when the first expedition
  arrived 19 years later, they found no crater at all.”
- Explanation: the party-popper-over-dominoes analogy; pressure wave, not contact; airburst.
- Consequence: astronomers start hunting for rocks before they arrive.
- Callback twist: Chelyabinsk 2013 — smaller, but the shock broke windows and most injuries came
  from people rushing to watch. “Nobody saw that one coming either.”

## VO / delivery
- English only. No captions. One steady tone. 229 words ≈ 91.9 s at the recorded pace.
- Script text: `voice/script.txt` (one paragraph per beat; read straight through at a steady pace).
- User generates the VO; drop it in as `voice/voice.mp3`, then hand-fix word timings into
  `voice/words.json`. Everything is timed to the words.
- Final export 2K vertical 1440x2560, `--scale 4/3`. Render on GitHub Actions, never locally.
