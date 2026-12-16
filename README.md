# Dokumenter Vertikal 3D (Three.js)

Skill Claude Code untuk membuat **motion graphic dokumenter vertikal 9:16** di Three.js — satu file HTML yang bisa diputar dan diekspor ke MP4 bersuara (1080p / 2K / 4K, 30 / 60 / 120 fps) langsung dari browser.

Hasil akhirnya: film dokumenter 9:16 (Reels/TikTok/Shorts) dengan satu dunia 3D yang berubah sepanjang cerita, narasi VO bahasa Indonesia yang dikunci per kata, kamera sinematik, shader material, dan teks narasi bertiming.

## Isi repo

```
.claude-plugin/plugin.json          # manifest plugin
skills/dokumenter-vertikal-3d/
  SKILL.md                          # instruksi & alur kerja skill
  references/
    arsitektur.md                   # struktur file, renderAt(t), ekspor
    gaya-visual.md                  # kamera, cahaya, shader, daftar kesalahan
    naskah-dan-narasi.md            # riset, hook & retensi, VO, SFX, caption
    model-dan-fx.md                 # model nyata (Three.js/Sculta/Blender/GLB), api, gosong, penyok
  scripts/
    build.py                        # gabung src/*.js (+ .glb) menjadi satu HTML
    render.py                       # render frame / ekspor di server
    shot.py                         # cek komposisi per shot
    words_to_script.py              # timestamp kata -> script.js
    mix_sfx.py                      # campur SFX ke narasi (ducking, onset, loop)
  examples/lapindo/src/             # bencana menyebar: Lumpur Lapindo, Porong
  examples/bintaro2/                # kecelakaan: Tragedi Bintaro II (2013)
    src/  story.js world.js main.js fx.js overlay.js script.js shared.js
    models/  krl_kabin.glb krl_tengah.glb truk_tangki.glb props.glb
```

## Cara pakai

Repo ini adalah plugin/skill Claude Code. Pasang foldernya sebagai plugin, lalu minta:

> Buat video dokumenter 3D tentang [TOPIK] di [LOKASI]

Skill mulai dari contoh yang paling mirip (`lapindo` atau `bintaro2`), menyalin foldernya, lalu mengganti dunia, naskah, dan shot sesuai topik. Skill berhenti untuk minta persetujuan setelah naskah dan setelah model 3D.

Alat yang dipakai bila tersedia: ElevenLabs (narasi + SFX), Sculta atau Blender (model). Tanpa Sculta/Blender, model dibuat prosedural di Three.js.

## Prinsip utama

1. **Satu dunia, satu tempat** — set 3D yang sama berubah sepanjang film, bukan ganti set per adegan.
2. **Suara dulu, gambar menyusul** — VO dan timestamp per kata ditentukan sebelum shot.
3. **Deterministik dari `t`** — `renderAt(t)` menggambar frame tanpa state, sehingga seek, preview, dan ekspor identik.
4. **Subjek besar** — objek utama mengisi 40–70% frame vertikal.
5. **Faktual dan berimbang** — riset dulu, sajikan dua sisi bila diperdebatkan, tutup dengan "Visualisasi ilustratif".
6. **Hook 10/10, retensi > 80%** — fakta paling mengejutkan di kalimat pertama, kilas maju ke puncak, kalimat penutup menggemakan hook.
7. **Dramatis, tidak grafis** — api, asap, kendaraan gosong dan penyok; tidak ada tubuh terluka.

## Contoh

- `examples/lapindo/` — Lumpur Lapindo, Porong: sawah dan kampung yang perlahan tertelan lumpur, lengkap dengan shader lumpur basah, gelembung, uap, dan kamera sinematik.
- `examples/bintaro2/` — Tragedi Bintaro II, 9 Desember 2013: KRL menghantam truk tangki di perlintasan Pondok Betung, 200 m dari lokasi tragedi 1987. Model kendaraan GLB, api–asap–ledakan, gosong dan berlubang, penyok, jalan layang 2018 menggantikan perlintasan.

---

Visualisasi ilustratif, bukan rekonstruksi berskala.
