# Real map tools (for `cng-run-map/map-data.js`)
1. Send `q.txt` (roads) and `q2.txt` (places) to the Overpass API (`https://overpass-api.de/api/interpreter`, POST field `data`) and save `roads.json` and `pois.json` here.
2. `an2.py` draws `map.png` (0.4 px per metre; used to pick junction positions). `net.py` traces each road between the junctions, joins the two one-way sides into one centre line, and writes `net.json`.
3. `mk.py` scales everything to 60% and writes `cng-run-map/map-data.js`.
Data: (c) OpenStreetMap contributors, ODbL. The credit must stay visible in the game.
