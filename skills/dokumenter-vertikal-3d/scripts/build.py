#!/usr/bin/env python3
"""Bundle a project's src/main.js into ONE self-contained HTML file (fonts + optional narration embedded).

Usage: python3 build.py <project_dir> "<Title>" [narration.mp3]
Needs in <project_dir>: node_modules with three, esbuild, mp4-muxer, @fontsource/fraunces, @fontsource/inter
  (npm i three@0.170.0 esbuild mp4-muxer@5 @fontsource/fraunces @fontsource/inter)
Writes <project_dir>/<Title>.html
"""
import base64, pathlib, subprocess, sys

proj = pathlib.Path(sys.argv[1]).resolve()
title = sys.argv[2]
audio = pathlib.Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else None

subprocess.run(['npx', 'esbuild', 'src/main.js', '--bundle', '--minify', '--format=iife',
                '--loader:.glb=binary', '--outfile=dist/app.js', '--log-level=warning'], check=True, cwd=proj)
js = (proj / 'dist/app.js').read_text().replace('</script', '<\\/script')

faces = ''
for fam, pkg, weights in [('Fraunces', 'fraunces', [300, 500, 600]), ('Inter', 'inter', [500, 600, 700])]:
    for w in weights:
        f = proj / f'node_modules/@fontsource/{pkg}/files/{pkg}-latin-{w}-normal.woff2'
        faces += f"@font-face{{font-family:'{fam}';font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(f.read_bytes()).decode()}) format('woff2')}}\n"

vo = f'<script>window.VO_B64="{base64.b64encode(audio.read_bytes()).decode()}";</script>' if audio else ''
status = ('Narasi sudah tertanam. Tekan Putar, atau Ekspor MP4 untuk merender dengan suara.' if audio
          else 'Muat MP3 narasi, lalu putar atau ekspor.')

html = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title>
<style>
{faces}
*{{margin:0;padding:0;box-sizing:border-box}}
body{{background:#0b0908;color:#eee5d5;font:500 14px Inter,sans-serif;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:10px}}
canvas{{display:block;width:min(96vw,calc((100vh - 130px)*.5625));aspect-ratio:9/16;background:#000;border-radius:14px;box-shadow:0 20px 80px #000}}
#ui{{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:640px}}
button,label,select{{background:#231d17;color:#eee5d5;border:1px solid #4a3d2c;border-radius:999px;padding:8px 16px;cursor:pointer;font:600 13px Inter,sans-serif}}
button:disabled{{opacity:.5}} #export{{background:#f0b45a;color:#1a1209;border-color:#f0b45a}}
#seek{{width:min(90vw,520px);accent-color:#f0b45a}} #status{{width:100%;text-align:center;color:#a99c86;font-size:12px}} #vo{{display:none}}
body.render{{padding:0;background:#000;display:block}} body.render #ui{{display:none}} body.render canvas{{width:1080px;height:1920px;border-radius:0}}
</style></head><body>
<canvas id="c" width="1080" height="1920"></canvas>
<div id="ui">
<input id="seek" type="range" min="0" step="0.033" value="0" aria-label="Posisi waktu">
<button id="play">Putar</button><label for="vo">{'Ganti narasi' if audio else 'Muat narasi (MP3)'}</label><input id="vo" type="file" accept="audio/*">
<select id="res" aria-label="Resolusi"><option value="1">1080p</option><option value="1.3333333333">2K</option><option value="2">4K</option></select><select id="fps" aria-label="Frame rate"><option>30</option><option selected>60</option><option>120</option></select><button id="export">Ekspor MP4 1080×1920</button><span id="time"></span>
<div id="status">{status}</div>
</div>
{vo}
<script>{js}</script>
</body></html>"""
out = proj / f'{title}.html'
out.write_text(html)
print(out, len(html) // 1024, 'KB')
