#!/usr/bin/env python3
"""Render chosen moments of the film as JPEG stills, and print page errors.

Usage: python3 shot.py <file.html> <out_dir> <scale> <t1> <t2> ...
  scale 0.4 is enough to judge framing; use 1 for a final look.
Then make a contact sheet:
  ffmpeg -y -loglevel error -pattern_type glob -i '<out_dir>/*.jpg' -vf "scale=360:640,tile=4x2" -frames:v 1 sheet.jpg
"""
import asyncio, base64, os, pathlib, sys, time
from playwright.async_api import async_playwright

ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

async def main():
    html, out, scale, times = sys.argv[1], sys.argv[2], sys.argv[3], [float(x) for x in sys.argv[4:]]
    os.makedirs(out, exist_ok=True)
    async with async_playwright() as p:
        try:    # Chrome asli memakai GPU: jauh lebih cepat dan sama dengan yang dilihat pengguna
            b = await p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist'])
        except Exception:   # tanpa Chrome terpasang (server): SwiftShader, lambat tapi jalan
            b = await p.chromium.launch(args=ARGS)
        pg = await b.new_page(viewport={'width': 1080, 'height': 1920})
        errs = []
        pg.on('console', lambda m: errs.append(m.text[:900]) if m.type == 'error' and 'GPU stall' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(pathlib.Path(html).resolve().as_uri() + f'?render=1&scale={scale}&msaa=2', timeout=180000)
        await pg.evaluate('window.ready')
        for t in times:
            t0 = time.time()
            url = await pg.evaluate(f'(()=>{{renderAt({t});return document.getElementById("c").toDataURL("image/jpeg",.9)}})()')
            pathlib.Path(f'{out}/{t:05.1f}.jpg').write_bytes(base64.b64decode(url.split(',')[1]))
            print(t, f'{time.time() - t0:.1f}s', flush=True)
        for e in errs[:8]:
            print('ERR', e)
        await b.close()

asyncio.run(main())
