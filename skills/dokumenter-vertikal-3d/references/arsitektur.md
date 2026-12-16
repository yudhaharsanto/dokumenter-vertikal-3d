# Arsitektur contoh `examples/lapindo/src`

| File | Isi | Yang diganti untuk topik baru |
|---|---|---|
| `shared.js` | util (`lerp`, `smooth`, `ease`, `rng`), uniform bersama `U` (waktu, radius & tinggi genangan, matahari, langit, kabut), GLSL `NOISE`, `MUDFIELD`, `SKYFN`, dan `mudStain(material, {sway, hide})` | `MUDFIELD` (bentuk penyebaran), warna noda di `mudStain` |
| `world.js` | tanah bertekstur kanvas (petak sawah), padi instanced bergoyang, rumah (6 varian instanced), rumah utama, sekolah, masjid, pabrik, menara bor, jalan, jalan raya, rel, kereta, mobil, pohon kelapa & semak, orang (kaki/lengan berayun), tanggul, ekskavator, gunung jauh. `PLACES` = koordinat subjek. `W.update(t, st)` | hampir semua isinya; pertahankan helper `box/cyl/sph/beam/gable/paint/mesh` |
| `fx.js` | `makeSky`, `makeMud` (plane 560×400 segmen, vertex naik sesuai `mudThick`, fragment: aliran, riak, gelembung, kerak retak, fresnel ke langit, spekular), `makeSteam` (billboard instanced, dua jenis: kolom pusat & kabut tipis), `makeJet` (gumpalan balistik + pilar bergolak), `makeMotes`, `makeGhost` (garis jejak bangunan bercahaya), `makeCutaway` (diorama penampang di `CUT_Y = -600`) | warna & perilaku material; label lapisan penampang |
| `script.js` | `VO_OFFSET`, `DURATION`, `PHRASES` (per kata, detik video) | dibuat oleh `scripts/words_to_script.py` |
| `overlay.js` | kanvas 2D 1080×1920 di atas 3D: gradien gelap atas/bawah, kepala (lokasi + chip babak), judul pembuka, tag tempat, tanggal besar, angka berjalan, daftar "yang hilang", label penampang (diproyeksikan dari 3D lewat `ctx.project`), angka dampak, penutup, teks narasi dengan kata aktif, garis waktu | semua teks & timing; pertahankan helper `text`, `rule`, `win`, `rise`, `label` |
| `main.js` | renderer, cahaya & bayangan 4096, kurva keadaan, `MOOD` + keyframe `MK`, `SHOTS`, pasca-proses (MSAA, DOF dari depth, bloom 5 mip, ACES, saturasi, split-tone, kurva S, vignette, aberasi, grain, fade antar-potongan), `renderAt(t)`, pemutar tersinkron audio, ekspor WebCodecs + mp4-muxer (H.264 → VP9; AAC → Opus) | kurva, `MOOD`, `SHOTS`, `CUT_SHOT`, daftar `cutAt` di fade, isi `world.update(...)` |

## Contoh `examples/bintaro2/src` (kecelakaan)
Pola sama dengan Lapindo, dengan tambahan:
| File | Isi |
|---|---|
| `story.js` | konstanta waktu kejadian (`TC`, `EXPLODE`, `BURN`, `CLEAN`, `FLY`), geometri rel/jalan, `krlX`, `truckThrow`, `roll1`, `storyClock`. Dipakai `world.js`, `main.js`, `overlay.js` |
| `world.js` | `loadGLB` (setelan material), properti instanced dari satu GLB (`place`), `crushable`, `burnable`, `fire()`/`setFire()`, kereta 8 gerbong dengan gerbong pertama sebagai pivot terguling, awak & penumpang, antrean motor/mobil, jalan layang yang tumbuh dan perlintasan yang ditutup. `buildWorld` async |
| `fx.js` | `makeSky`, `makeFire` (nyala/asap/bola api/bara), `makeMotes` |
| `main.js` | `MOOD` siang → tegang → asap → senja, shot dengan `fol`/`sv`/`dof`, penanda peta `pin(x, z)` ke overlay, gempa & lonjakan eksposur di benturan/ledakan, layar gelap sebelum benturan |
| `overlay.js` | penanda lokasi 1987/2013, angka besar, tag nama, jam cerita, IN MEMORIAM, kartu akhir dengan catatan sumber |
Model ada di `examples/bintaro2/models/*.glb`.

## Kurva keadaan
`curve([[detik_vo, nilai], ...])` = interpolasi linear antar keyframe. Contoh: `mudR` (radius genangan) naik dari 0 di detik 22,1 ("tanah menyemburkan") ke 185 m di detik 63. Kunci keyframe ke timestamp kata, bukan ke angka bulat.

## Suasana (`MOOD`)
Tiap babak punya `[arah matahari, warna matahari, zenith, horizon, awan, kabut, intensitas, eksposur, saturasi]`. `MK` memetakan detik → nama mood; transisi halus otomatis. Pola Lapindo: pagi hangat → senja di menara bor (firasat) → mendung kelabu saat bencana → siang pucat → senja jingga di penutup.

## Diorama sisipan
Grup terpisah di `y = -600` dengan latar gelap sendiri. Shot yang memakainya menambahkan `oy = CUT_Y` ke kamera dan menyembunyikan dunia atas. Label overlay diproyeksikan dari koordinat diorama dengan `project(x, y, z)`.

## Parameter URL
- `?render=1` kanvas 1080×1920 penuh tanpa UI (untuk Playwright)
- `?scale=0.25` resolusi internal lebih kecil (uji cepat); `1` / `1.3333333333` / `2` = 1080p / 2K / 4K (dipilih lewat menu resolusi, halaman dimuat ulang). Overlay ikut dirender di skala ini supaya teks tetap tajam
- `?msaa=0|2|4` sampel antialias
- `?t=12.5` frame awal
- `?limit=2` batasi durasi ekspor (uji)

## Ekspor
Menu `#res` (1080p/2K/4K) dan `#fps` (30/60/120; 120 dihapus saat 4K) dibuat oleh `build.py` dan dibaca `exportMP4()`. H.264 High level 5.2 → 4.2 → Main → Baseline, lalu VP9; AAC → Opus. Keyframe tiap 2 dtk. Nama file: `<Judul> <W>x<H> <fps>fps.mp4`.
