"""Campur SFX ke narasi dan tulis MP3 siap tanam. Waktu = detik narasi (VO), sama dengan src/story.js.
python3 mix_sfx.py <folder_sfx> <vo.mp3> <mix.mp3> [sfx_saja.wav]
Salin ke proyek, lalu ganti konstanta waktu dan blok CUES (contoh di bawah: Tragedi Bintaro II).
Durasi hasil = durasi VO, jadi cek panjang narasi di main.js tetap lolos.
SFX otomatis diredam (sidechain) saat narator bicara."""
import sys, subprocess, wave, numpy as np

SR = 44100
TC, EXPLODE, CLEAN = 61.0, 65.55, 74.85
d, vo, outp = sys.argv[1].rstrip('/'), sys.argv[2], sys.argv[3]
DUR = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', vo], capture_output=True, text=True).stdout)

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{d}/{name}', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
    return x / (np.abs(x).max() + 1e-9)
def onset(x):                    # awal transien terkeras (titik "duar")
    e = np.convolve(np.abs(x).mean(1), np.ones(441) / 441, 'same')
    return int(np.argmax(e > e.max() * 0.5)) / SR
def loop(x, sec):                # ulang dengan crossfade 0,3 dtk sampai sepanjang sec
    n, xf = int(sec * SR), int(0.3 * SR); out = x.copy()
    while len(out) < n:
        r = np.linspace(0, 1, xf)[:, None]
        out = np.concatenate([out[:-xf], out[-xf:] * (1 - r) + x[:xf] * r, x[xf:]])
    return out[:n]
out = np.zeros((int(SR * DUR), 2))
def put(x, at, gain, start=0.0, length=None, a=0.05, r=0.2, ramp=None):
    x = x[int(start * SR):][: int(length * SR) if length else None].copy()
    na, nr = int(a * SR), int(r * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[:, None]
    if nr: x[-nr:] *= np.linspace(1, 0, nr)[:, None]
    if ramp: x *= np.interp(np.arange(len(x)) / SR + at, *ramp)[:, None]
    i = int(at * SR); x = x[: max(0, len(out) - i)]; out[i:i + len(x)] += x * gain

# ---------- CUES: ganti per proyek ----------
# put(klip, detik_vo, gain, start=, length=, a=fade-in, r=fade-out, ramp=([detik...], [faktor...]))
# loop(klip, durasi) untuk latar panjang (api, hujan, lonceng); onset() menaruh transien "duar" tepat di detik kejadian
S = {n: load(n + '.mp3') for n in ['lonceng', 'klakson', 'tabrakan', 'ledakan', 'api', 'sirene', 'rel', 'rem', 'reruntuhan']}
put(loop(S['lonceng'], TC - 39.0), 39.0, 0.12, a=1.0, r=0.02, ramp=([39, 45, 56, TC], [0.6, 0.8, 1.0, 1.0]))   # lonceng perlintasan berbunyi
put(loop(S['rel'][int(1.0 * SR):], TC - 45.3), 45.3, 0.34, a=1.5, r=0.02, ramp=([45.3, 50, 56.5, TC], [0.3, 0.5, 0.85, 1.0]))  # derak KRL mendekat
put(S['klakson'], 56.9, 0.42, length=2.0, a=0.03, r=0.4)                    # klakson KRL
put(S['klakson'], 59.0, 0.5, start=0.2, length=1.25, a=0.03, r=0.15)        # klakson lagi di layar gelap
put(S['rem'], 59.3, 0.3, start=3.6, length=TC - 59.3 + 0.02, a=0.3, r=0.02)   # rem mencicit sampai benturan
k = onset(S['tabrakan']); pre = min(k, 0.06)
put(S['tabrakan'], TC - pre, 1.0, start=k - pre, a=0.005, r=1.2)            # hantaman + bensin tersulut
put(S['reruntuhan'], TC + 1.3, 0.4, length=7.0, a=0.8, r=2.5)
put(loop(S['api'], CLEAN - TC - 0.4), TC + 0.4, 0.26, a=0.6, r=1.6, ramp=([TC, EXPLODE, 68.4, CLEAN], [0.5, 0.7, 1.0, 1.0]))  # api berkobar
k = onset(S['ledakan']); pre = min(k, 0.06)
put(S['ledakan'], EXPLODE - pre, 1.0, start=k - pre, a=0.005, r=1.5)        # ledakan tangki
put(S['sirene'], 68.6, 0.22, length=CLEAN - 68.6 + 1.5, a=2.0, r=2.0)        # sirene mendekat
# ---------- akhir CUES ----------

tmp = '/tmp/sfx_mix2.wav' if len(sys.argv) < 5 else sys.argv[4]
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out / max(np.abs(out).max(), 1e-9) * 0.89 * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', vo, '-i', tmp, '-filter_complex',
    '[0:a]pan=stereo|c0=c0|c1=c0,asplit[v][vk];[1:a]volume=0.85[s0];[s0][vk]sidechaincompress=threshold=0.03:ratio=5:attack=8:release=300[s];'
    '[v][s]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.94:level=disabled', '-ar', str(SR), '-b:a', '192k', outp], check=True)
print('ok', outp, round(DUR, 2), 'dtk')
