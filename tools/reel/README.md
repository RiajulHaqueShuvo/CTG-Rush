# Intro reel tools

Makes `CTG-Rush-Intro-Reel.mp4` (1080×1920, 30 fps, about 38 s).

1. Copy the game to a folder and, in its `render3d.js`, add `if(R3.camHook)R3.camHook(R3.cam);` right after `updateCamera();` inside `R3.render`. Serve it on port 8790.
2. `node render2.mjs PROFILE_DIR OUT_DIR [from to]` runs `director2.js` inside the game and saves `f0000.jpg`… (it needs `cdp.mjs` from `tools/tests`).
3. `node pv.mjs PROFILE_DIR OUT_DIR 30,200,500` renders a few preview frames quickly.
4. `python music2.py CUT_TIMES TOTAL` writes `music2.wav` (original music, whoosh on each cut). The cut times are the shot start times in seconds.
5. `ffmpeg -framerate 30 -i OUT_DIR/f%04d.jpg -i music2.wav -c:v libx264 -crf 21 -pix_fmt yuv420p -c:a aac -shortest out.mp4`
