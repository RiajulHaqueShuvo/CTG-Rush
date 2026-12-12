# CTG Rush test scripts

These scripts open the game in headless Google Chrome, run JavaScript inside it and print the results as JSON. They use only Node.js (v18 or newer) and Chrome. Nothing needs to be installed with npm.

## Before you run them

1. Start a local web server in the `ctg-rush` folder on port 8765:
   `python -m http.server 8765`
   In the Claude desktop app, use the preview named "ctg-rush" in `.claude/launch.json`.
2. Every script takes a **profile folder** as its first argument. This is a throw-away Chrome profile, so delete it before each run (`rm -rf prof*`).
3. On Windows with Git Bash, give the folder as a Windows path. Use `cygpath -w` to convert it.
4. Chrome's path is set in `cdp.mjs`: `C:/Program Files/Google/Chrome/Application/chrome.exe`.

## Scripts

| Script | What it checks | Good result |
|---|---|---|
| `errload.mjs PROF [w h]` | Loads the game and collects every error and console warning (the 3D street build failing shows up as `WARN street ...`). It also counts the 3D scene objects. | `le:[]`, `kids` about 103 |
| `probe.mjs PROF "js expression"` | Loads the game and prints the value of any expression, for example `JSON.stringify([...COPS])`. | n/a |
| `perf2.mjs PROF [w h]` | Measures frame time (ms) at high and low quality, plus triangle and draw-call counts. | PC high below 16 ms |
| `traffic2.mjs PROF` | Runs 40 AI vehicles for a while and reports average speed and stuck cars. | `stuck` 0 or 1, avgSpeed about 1.5 to 1.9 |
| `turn3.mjs PROF` | Clears all traffic, then drives a car, bus and truck left and right through junctions and checks they turn. | heading about ±90 and longest stop below 10 |
| `boatpass.mjs PROF` | Sends a speedboat under every bridge, then drives a car over one bridge. | every bridge PASSED |
| `shots.mjs PROF tag list` | Takes screenshots from preset camera spots (air, army, garm, east, bridge, bus, truck, car, police, ...). The output is `s_<tag>_<name>.jpg`. | Look at them |
| `tcrop.mjs PROF tag x0 y0 x1 y1` | Renders the 2D top-down map for a tile rectangle, for example `tcrop.mjs PROF full 0 0 160 72`. | Look at it |

Syntax check for the big inline script:
`awk '/^<script>$/{f=1;next}/<\/script>/{f=0}f' index.html > x.js; node --check x.js`
