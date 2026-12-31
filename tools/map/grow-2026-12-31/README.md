# Map tools for CNG Run

How the 2026-12-31 map growth (IIUC, Bhatiari, Chattogram University, railway) was made. Data (c) OpenStreetMap contributors, ODbL.

1. `q1.txt`, `q2.txt`: Overpass queries. Save the answers as `r1.json`, `r2.json`.
2. `orig-map-data.js`: a copy of `cng-run/map-data.js` before the growth (take it from git, commit 8d966a6).
3. `mk4.py` finds the roads and rail lines and shortens everything outside the city (`warp` in `lib4.py`); `rail4.py` keeps the rails off the roads; `emit.py` writes `cng-run/map-data.js`.
