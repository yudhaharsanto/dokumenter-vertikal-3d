---
name: dokumenter-vertikal-3d
description: Membuat motion graphic dokumenter vertikal 9:16 di Three.js (satu file HTML, ekspor MP4 1080p/2K/4K bersuara) tentang suatu tempat atau peristiwa — bencana, kecelakaan, tragedi, sejarah kota — dengan riset, naskah ber-hook kuat, narasi VO ElevenLabs yang dikunci per kata, model 3D kendaraan/bangunan nyata (Three.js prosedural, Sculta, Blender, atau GLB pengguna), efek api/asap/ledakan/hancur, SFX, dan caption TikTok/YouTube. Pakai setiap kali diminta video dokumenter 3D, explainer sejarah atau bencana untuk Reels/TikTok/Shorts, lanjutan "part 2" dari video sebelumnya, atau "seperti video Lumpur Lapindo / Tragedi Bintaro", meski pengguna tidak menyebut Three.js.
---

# Dokumenter Vertikal 3D (Three.js)

Satu file HTML yang memutar film dokumenter 9:16 dan bisa mengekspor MP4 bersuara langsung dari browser. Ada dua contoh lengkap; **mulai dari yang paling mirip dengan topik**, jangan menulis dari nol:

| Contoh | Cocok untuk | Yang bisa dicontek |
|---|---|---|
| `examples/lapindo/` — Lumpur Lapindo | bencana yang **menyebar** pelan (lumpur, banjir, abu, kekeringan) | shader genangan + noda, diorama penampang, uap, kurva keadaan |
| `examples/bintaro2/` — Tragedi Bintaro II (2013) | **kecelakaan / momen tunggal** dengan kendaraan nyata | model kendaraan GLB (sudah jadi, tidak butuh Sculta untuk menjalankan), kinematika tabrakan (`story.js`), api–asap–ledakan, gosong & berlubang, penyok, kilas maju di hook, kaitan ke video sebelumnya, SFX |

## Prinsip

1. **Satu dunia, satu tempat.** Satu set 3D tetap sepanjang film; ceritanya adalah perubahan tempat itu. Boleh satu sisipan diorama di posisi Y terpisah.
2. **Suara dulu, gambar menyusul.** Naskah → VO → timestamp per kata → baru shot. Potongan kamera di awal kalimat; kejadian visual tepat di kata yang menyebutnya.
3. **Deterministik dari `t`.** `renderAt(t)` tanpa keadaan tersimpan, tanpa `Math.random()` saat render. Inilah yang membuat seek, pratinjau, dan ekspor (berapa pun fps-nya) identik.
4. **Subjek besar.** Objek utama mengisi 40–70% frame vertikal. Wide shot hanya untuk skala.
5. **Teks dibaca, bukan dihias.** Narasi di sepertiga bawah dengan kata aktif menyala; satu angka/judul besar per momen di atas.
6. **Faktual dan berimbang.** Angka yang sumbernya beda ditulis sebagai rentang ("7–9", "menurut satu laporan"). Klaim diperdebatkan disajikan dua sisi. Tutup dengan "Visualisasi ilustratif, bukan rekonstruksi berskala."
7. **Dunia ikut fakta, sampai hari ini.** Setiap perubahan di dunia harus benar secara sejarah, termasuk yang *hilang* belakangan. Contoh: setelah jalan layang 2018 dibangun, palang pintu, sinyal, dan pos jaga sudah tidak ada dan perlintasan ditutup — riset kondisi sekarang, jangan biarkan properti lama tetap tampil.
8. **Dramatis, tidak grafis.** Tabrakan langsung terbakar (logika: isinya bensin), kendaraan penyok, gosong, berlubang — tapi tidak ada tubuh terbakar atau terluka. Sembunyikan awak/penumpang tepat saat benturan; evakuasi, api, dan asap yang bercerita.

## Gerbang persetujuan

Pengguna ingin mengecek di setiap tahap mahal. Berhenti dan minta konfirmasi setelah: **(1) riset + naskah**, **(2) model 3D** (render dibandingkan dengan foto rujukan), lalu lanjutkan VO → dunia → SFX → ekspor sambil mengirim hasil tiap tahap. Jangan memakai kredit ElevenLabs sebelum naskah disetujui.

## Alur kerja

### 1. Riset dan naskah
- Web search: tanggal, jam, lokasi, kronologi, penyebab (dan perdebatannya), angka dampak, nama korban/awak bila publik, dan **kondisi lokasi hari ini**. Simpan sumbernya.
- Naskah 70–90 detik (150–200 kata). Hook dan retensi adalah syarat, bukan bonus — target pengguna: hook 10/10, retensi > 80%. Formula hook, struktur, dan contoh naskah lengkap: `references/naskah-dan-narasi.md`.
- Kirim naskah + tabel sumber ke pengguna dan tunggu persetujuan.

### 2. Model 3D (bila objek nyata harus dikenali)
Kendaraan atau bangunan yang dikenal penonton (KRL, truk tangki, bus, pesawat) dibuat sebagai model terpisah, bukan kotak dari `world.js`:
- Riset livery tahun kejadian, dan minta foto rujukan dari pengguna. Foto pengguna lebih penting dari ingatan.
- Pilih jalur sesuai alat di sesi: **Three.js prosedural** (selalu bisa, tanpa alat tambahan), **Sculta** atau **Blender** (→ GLB) bila tersedia, atau **GLB milik pengguna**. Hasil semua jalur dipakai dengan cara yang sama, termasuk efek gosong/penyok/api.
- Render pratinjau berdampingan dengan foto, kirim ke pengguna, perbaiki sampai mirip. Bagian yang paling sering dikoreksi: bentuk muka (miring, bukan rata), bagian bawah depan, proporsi kaca.
Cara tiap jalur dan jebakannya: `references/model-dan-fx.md`.

### 3. Narasi (ElevenLabs)
- `account_get_usage` dulu; panggil dengan `estimate_only: true` untuk melihat biaya; `generations_count: 1`.
- **Satu panggilan = satu tagihan.** Jangan memanggil ulang untuk "mencoba lagi"; cek status dengan `creative_get_flow_run_status`.
- Suara: `creative_list_voices` (bahasa naskah, `search="documentary narrator"`), dalam dan tenang. `creative_generate_speech`, `model_id: eleven_v4`, tag `[calm, serious documentary narrator]`.
- Unduh hasilnya langsung dengan `curl` dari URL hasil (di aplikasi desktop ini berhasil). Hanya kalau host diblokir, minta pengguna mengunduh.
- Timestamp: `creative_transcribe_audio` → `words.json` → `python3 scripts/words_to_script.py words.json 1.2 <durasi_vo+7> > src/script.js`. Cocokkan jeda: `ffmpeg -i vo.mp3 -af silencedetect=noise=-38dB:d=0.25 -f null - 2>&1 | grep silence_end`.

### 4. Bangun dunia
Salin contoh yang dipilih, `npm i three@0.170.0 esbuild mp4-muxer@5 @fontsource/fraunces @fontsource/inter`. Struktur file dan apa yang diganti: `references/arsitektur.md`.
- Taruh semua waktu kejadian dan kinematika (posisi kereta, lemparan truk, jam cerita) di `src/story.js`, dipakai bersama oleh `world.js`, `main.js`, dan `overlay.js`.
- Kehancuran (api, gosong, penyok, ledakan): `references/model-dan-fx.md`.

### 5. Shot list
`S(mulai_vo, posA, posB, targetA, targetB, [fovA, fovB], goyang, {fol, sv, dof})`. `fol` membuat kamera mengikuti objek bergerak; `sv: [a, b]` menampilkan detik cerita lain (kilas maju) — dipakai hook untuk memperlihatkan puncak di 3 detik pertama. 2,5–8 dtk per shot, daftar cepat 0,8–1 dtk, kamera selalu bergerak.

### 6. Periksa frame, lalu perbaiki
`python3 scripts/build.py <proyek> "<Judul>"` → `python3 scripts/shot.py "<Judul>.html" r1 0.4 <detik...>` → contact sheet. Lihat 8–16 frame di momen terpadat. Folder baru tiap putaran (r2, r3…). Daftar kesalahan yang sudah pernah terjadi: `references/gaya-visual.md` — cek setiap putaran. Baris `ERR` dari `shot.py` = shader/JS error, perbaiki dulu.

### 7. Efek suara
Setelah gambar disetujui: daftar SFX per detik narasi, generate di ElevenLabs (`eleven_text_to_sound_v3`, ±8 kredit per klip), pakai ulang klip dari proyek sebelumnya bila cocok, lalu `scripts/mix_sfx.py`. Kirim cuplikan audio di sekitar puncak supaya pengguna bisa dengar tanpa membuka HTML. Detail: `references/naskah-dan-narasi.md` → Efek suara.

### 8. Tanam suara dan uji ekspor
`python3 scripts/build.py <proyek> "<Judul>" mix.mp3`. HTML punya pilihan resolusi (1080p / 2K / 4K, halaman dimuat ulang dengan `?scale=`) dan fps (30 / 60 / 120; 120 disembunyikan di 4K karena tidak bisa diputar real-time). Uji: buka dengan `?limit=2`, pilih resolusi/fps, klik ekspor lewat Playwright, lalu `ffprobe` — cek **durasi**, `nb_frames`, `r_frame_rate`, dan ada stream audio.

### 9. Serahkan + caption
Serahkan HTML: buka di Chrome/Edge komputer → pilih resolusi & fps → Ekspor MP4. Sarankan **4K 60 fps** untuk upload. Tawarkan caption TikTok + YouTube (template di `references/naskah-dan-narasi.md`). Render di server (`scripts/render.py`) hanya bila diminta; tanpa GPU makan 1,5–2,5 jam.

## Yang harus disampaikan ke pengguna
- Sumber setiap angka, dan mana yang diperdebatkan atau berbeda antarsumber.
- Apa yang sudah dicek (frame diam, uji ekspor, angka loudness) dan yang belum (gerak penuh, mendengar mix, pelafalan nama di VO).
- Gaya diorama sinematik, bukan fotorealistis; jarak dan skala dipadatkan.
- Kredit ElevenLabs yang terpakai dan sisanya. Untuk upload: centang label konten AI/sintetis (suara narator AI).
