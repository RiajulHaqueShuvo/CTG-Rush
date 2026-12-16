# Real map tools (for `cng-run/map-data.js`)
1. Send `q.txt` (roads) and `q2.txt` (places) to the Overpass API (`https://overpass-api.de/api/interpreter`, POST field `data`) and save `roads.json` and `pois.json` here.
2. `an2.py` draws `map.png` (0.4 px per metre; used to pick junction positions). `net.py` traces each road between the junctions, joins the two one-way sides into one centre line, and writes `net.json`.
3. `mk.py` scales everything to 60% and writes `cng-run/map-data.js`.
Data: (c) OpenStreetMap contributors, ODbL. The credit must stay visible in the game.

## Second step (2026-12-16): the new areas
`q3.txt` gives the extra roads and places; put all replies into `all.json` (roads) in a folder `map2/` next to `net.json`. `net2.py` traces the new roads and joins them to `net.json`; `mk2.py <folder>` writes the final `map-data.js`. South of Barik Building the length is squeezed more.
