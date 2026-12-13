# Intro reel tools

Makes `CTG-Rush-Intro-Reel.mp4` (1080×1920, 30 fps, about 38 s).

1. Copy the game to a folder and, in its `render3d.js`, add `if(R3.camHook)R3.camHook(R3.cam);` right after `updateCamera();` inside `R3.render`. Serve it on port 8790.
2. `node render2.mjs PROFILE_DIR OUT_DIR [from to]` runs `director2.js` inside the game and saves `f0000.jpg`… (it needs `cdp.mjs` from `tools/tests`).
3. `node pv.mjs PROFILE_DIR OUT_DIR 30,200,500` renders a few preview frames quickly.
4. `python music2.py CUT_TIMES TOTAL` writes `music2.wav` (original music, whoosh on each cut). The cut times are the shot start times in seconds.
5. `ffmpeg -framerate 30 -i OUT_DIR/f%04d.jpg -i music2.wav -c:v libx264 -crf 21 -pix_fmt yuv420p -c:a aac -shortest out.mp4`

## Gameplay reel v3 (`director3.js`, 55 s, with the game HUD)
- `render3.mjs` / `pv3.mjs` open Chrome at 540×960 with device scale 2 (`cdp.mjs` has a `dsf` option), so the HUD is drawn twice as big. The director sets the 3D pixel ratio to 2 and calls the game's own `render()`, then draws the WebGL canvas and the HUD canvas into the 1080×1920 frame.
- The director keeps `paused=true` between frames. Otherwise the page's own loop also runs `update()` in real time, and vehicles move at random speeds.
- It also clears toasts and missions each frame (`msgs`, `mission`) and stops random fires, so the HUD stays clean.
- Music: `python music3.py CUTS TOTAL` (the cut times are the shot starts in seconds).

