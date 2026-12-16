# Model 3D nyata dan efek kehancuran

Contoh kerja lengkap: `examples/bintaro2/` (KRL livery KCJ 2013, truk tangki Pertamina, properti perlintasan dan jalan layang).

## 1. Model kendaraan/bangunan dari foto

**Rujukan dulu.** Riset livery dan bentuk di tahun kejadian (bukan tahun sekarang), lalu minta foto dari pengguna. Satu foto depan dan satu dari samping sudah cukup. Saat membandingkan, letakkan render dan foto berdampingan dalam satu gambar dan kirim ke pengguna.

**Yang paling sering dikoreksi pengguna**
- Muka kereta/bus tidak rata: kaca depan dan panel miring ke belakang, sudut membulat.
- Bagian bawah depan (rok, kopler, lampu bawah, anti-climber) — detail kecil tapi langsung terlihat beda.
- Proporsi kaca vs badan, lebar strip livery, posisi logo.
- Kabin mobil kecil: buat inti kaca lalu atap + pilar berwarna badan di atasnya; perhatikan arah depan (sempat terbalik 180°).

**Pilih jalur pembuatan model** — cek alat yang tersedia di sesi, ambil yang pertama cocok. Semua jalur berakhir sama: sebuah `THREE.Object3D` dengan material bernama, jadi `burnable`, `crushable`, dan api di bawah bekerja untuk model dari jalur mana pun.

| Jalur | Kapan | Hasil |
|---|---|---|
| **A. Three.js prosedural** (selalu tersedia) | default bila tidak ada alat 3D lain; juga cocok untuk properti sederhana | fungsi `makeKRL()` dsb. di `src/models.js` yang mengembalikan `Group` |
| **B. Sculta** (MCP `sculta`) | tersedia di sesi dan bentuknya rumit (muka miring, lekuk badan) | file `.glb` di `models/` |
| **C. Blender** (MCP Blender atau `blender --background --python`) | pengguna punya Blender | `.glb` lewat `bpy.ops.export_scene.gltf` |
| **D. GLB dari pengguna/marketplace** | pengguna punya model sendiri | `.glb`; pastikan lisensinya boleh dipakai dan sebutkan sumbernya |

**Jalur A — prosedural Three.js (tanpa alat tambahan)**
- Satu fungsi per kendaraan di `src/models.js`, satuan meter, depan ke arah +x, dasar di y = 0. Pakai helper `box/cyl/sph/beam/paint/mesh` yang sudah ada di `world.js`.
- Badan: `ExtrudeGeometry` dari profil samping (`Shape` dengan `quadraticCurveTo` untuk sudut atap dan muka miring), lalu `bevelEnabled` kecil. Ini yang membuat muka kereta/bus tidak kotak.
- Kaca: bentuk terpisah sedikit menonjol (0,01 m) dengan material bernama `glass` (transparan, gelap). Strip livery: `box` tipis atau warna per-vertex lewat `paint()` di pita ketinggian tertentu.
- Detail yang menjual kemiripan: rok depan, kopler, lampu, wiper, pantograf, bogie dengan roda, cermin, pegangan pintu. Detail kecil yang banyak > bentuk besar yang sempurna.
- Material diberi nama (`glass`, `lamp`, `alu`, `body`) dan dibagikan antar-bagian supaya mudah disetel.
- Model besar bisa dibangun sekali lalu `clone()` (gerbong tengah ×6). Pilihan: simpan ke GLB dengan `GLTFExporter` bila ingin dipakai ulang di proyek lain — tidak wajib.

**Jalur B — Sculta**
- Z ke atas, satuan meter. Saat diekspor ke Three.js: y Sculta → −z Three.js.
- `def` dan list tidak bertahan antar-`eval`: tulis ulang helper di setiap panggilan.
- Nama sumbu dikutip: `axis="x"`. `del("nama")` menerima string.
- `bevel(...)` gagal setelah `intersect` — bevel dulu, atau lewati bevel.
- Bila riwayat berisi boolean perkiraan (`SCULTA_BOOLEAN_APPROXIMATE`), panggil `eval` dengan `strict=false`.
- `export(scene=true)` menulis GLB multi-node; nama node = nama bagian. Satu GLB berisi banyak properti (palang, sinyal, pos jaga, mobil, motor, ruko, rumah, tiang, pilar & dek jalan layang) lalu dipasang sebagai instanced mesh per nama.
- Beri nama material yang bermakna (`glass`, `alu`, `lamp`, `wiremesh`, `p_siglamp`) supaya bisa disetel setelah dimuat.

**Jalur C — Blender**
- Blender juga Z ke atas; eksportir glTF otomatis mengubah ke Y ke atas (biarkan opsi "+Y Up" aktif).
- Terapkan skala/rotasi (`Ctrl+A`) sebelum ekspor, satuan meter, depan ke +X.
- Nama objek dan material dipertahankan di GLB — beri nama seperti di atas.
- Tanpa antarmuka: `blender --background file.blend --python-expr "import bpy; bpy.ops.export_scene.gltf(filepath='models/x.glb', export_format='GLB', export_apply=True)"`.

**Jalur D — GLB dari pengguna**
- Cek skala (meter), arah depan, dan titik pusat; perbaiki di `loadGLB` dengan `scale`/`rotation` bila perlu.
- Jaga jumlah segitiga wajar (±300 ribu per kendaraan) supaya ekspor 4K tidak terlalu lambat.
- Pastikan lisensi mengizinkan dipakai di video yang diunggah, dan cantumkan kreditnya di caption.

**Memuat GLB di bundle satu file** (jalur B–D)
- `build.py` sudah memakai `--loader:.glb=binary`; `import kabBin from '../models/krl_kabin.glb'` menghasilkan `Uint8Array`.
- `new GLTFLoader().parseAsync(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), '')`.
- Dunia jadi async: `window.ready = buildWorld(scene).then(w => { world = w; })…` — `shot.py` dan ekspor menunggu `window.ready`.
- Setelah dimuat: kaca `depthWrite=false`, tanpa bayangan, opasitas ±0,55 gelap; emissive ×1,6; aluminium metalness 0,45 / roughness 0,32; kawat jaring diberi UV planar + alphaMap.
- Saat memusatkan properti berdasarkan bounding box, jangan menurunkan benda yang memang melayang (dek jalan layang sempat jatuh ke tanah).

## 2. Kinematika di `story.js`
Semua waktu kejadian dalam detik narasi (`TC` benturan, `EXPLODE`, `BURN`, `CLEAN` lompatan waktu, `FLY` jalan layang) dan fungsi posisi murni: `krlX(v)` (melaju lalu mengerem 6 m/s² setelah benturan), `truckThrow(v)` (terpental ±22 m sambil berputar dan rebah), `roll1(v)` (gerbong terguling), `storyClock(v)` (jam di layar). Hitung titik benturan dari geometri (hidung kereta menyentuh tangki), bukan dikira-kira, supaya kontak terlihat di frame.

## 3. Penyok — `crushable(root, fn)`
Menyalin geometri setiap bagian dan menyiapkan versi penyok sekali di awal; `fn(p)` mengubah titik di ruang `root`. Hasilnya fungsi `on => …` yang menukar geometri tepat di detik benturan (deterministik, murah). Contoh: hidung kabin x > 7,2 dipadatkan ±50% plus noise; tangki truk dilekuk di sisi yang tertabrak.

## 4. Gosong dan berlubang — `burnable(root)`
Shader tambahan lewat `onBeforeCompile` di setiap material (disalin), memakai koordinat **lokal** supaya pola tidak "berenang" saat benda bergerak. Fungsi `(burn, hole, glow, t)`:
- `burn` 0..1: hangus menjalar dari titik acak (fbm), warna arang/abu, roughness → 0,97, metalness → 0.
- `hole` 0..1: panel terbakar tembus (`discard`); bagian dalam terlihat karena material dibuat `DoubleSide`.
- `glow`: tepi bara dan retakan menyala berkedip.
- Kaca pecah bertahap begitu panas; lampu padam.
Urutan yang meyakinkan: sedikit hangus segera setelah benturan → menjalar besar di kata "terbakar" → lubang menyusul 1–6 dtk kemudian. Saat lompatan waktu ("hari ini") semua kembali 0 dan kendaraan disembunyikan.

## 5. Api, asap, bola api, bara — `makeFire(seed, kind, N, size)`
Billboard instanced, satu shader, empat jenis: 0 nyala (additive), 1 asap (normal blending, gelap), 2 bola api (sekali), 3 bara. `uExt` menyebar titik lahir sepanjang benda yang terbakar (tangki 2,6×2,2; gerbong 7,5×1,2; genangan 4×3). Satu "api" = nyala 260 + asap 170 + bola 90 + bara 160 + PointLight.

Angka yang akhirnya tidak membuat layar putih:
| Parameter | Nilai |
|---|---|
| alpha nyala | ×0,2 di fragment, ukuran mengecil seiring umur |
| bola api | alpha 0,08, warna ×0,5, radius 3×size |
| asap | alpha 0,95, gelap, naik sampai ±48 m, hanyut ke samping (`ph²·16`) |
| PointLight | `pow·(70 + kedip)` + kilat 700 yang meluruh dalam 1,2 dtk |
| tambahan eksposur | benturan 0,9, ledakan 0,5 |

**Logika api:** benda berisi bahan bakar menyala **di detik benturan** — bola api + genangan bensin di titik tabrakan, truk terbakar saat melayang, kabin menyala kecil 0,2 dtk kemudian lalu membesar. Jangan menunda api sampai kata "ledakan"; pengguna langsung mengoreksi hal ini.

## 6. Orang di adegan kecelakaan
Awak dan penumpang terlihat sebelum benturan (memberi wajah pada cerita: awak di kabin, penumpang berjalan ke gerbong belakang). Tepat di `TC` mereka disembunyikan. Sesudahnya hanya api, asap, kerangka gosong, dan kerumunan dari jauh.
