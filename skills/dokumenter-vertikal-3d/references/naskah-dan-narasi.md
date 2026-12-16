# Naskah dan narasi

## Contoh naskah (Lumpur Lapindo, 68,9 detik, 150 kata)
> Porong, Sidoarjo. Sawah hijau, kampung yang rapat, anak-anak berangkat sekolah. Kereta melintas, seperti hari-hari biasa.
> Di dekat permukiman, berdiri sebuah menara bor. Sumur eksplorasi gas Banjar Panji Satu, milik Lapindo Brantas.
> Dua puluh sembilan Mei, dua ribu enam. Di tengah sawah, tak jauh dari sumur itu, tanah menyemburkan lumpur panas.
> Mula-mula hanya menggenangi sawah. Tetapi ia tidak berhenti. Pada puncaknya, sekitar seratus delapan puluh ribu meter kubik keluar setiap hari.
> Lumpur masuk ke halaman, lalu ke dalam rumah. Warga pergi, membawa apa yang masih bisa dibawa.
> Sekolah. Pabrik. Tempat ibadah. Jalan. Satu demi satu, hilang.
> Tanggul ditinggikan, lagi dan lagi. Rel dan jalan raya bertahan di tepinya.
> Penyebabnya diperdebatkan. Banyak ilmuwan menunjuk pengeboran. Pihak lain, termasuk perusahaan, menunjuk gempa Yogyakarta, dua hari sebelumnya.
> Belasan desa tenggelam. Puluhan ribu orang kehilangan rumah.
> Dua puluh tahun kemudian, lumpur itu masih keluar. Dan Porong yang lama, ada di bawahnya.

## Aturan menulis untuk TTS
- Tulis angka dan tanggal sebagai kata ("dua ribu enam", "seratus delapan puluh ribu"), dan nama dengan angka juga ("Banjar Panji Satu"). Di layar tetap tampil sebagai angka.
- Koma = jeda pendek, titik = jeda panjang. Paragraf kosong memberi napas antar-babak.
- Hindari singkatan dan tanda kurung.
- Satu tag arah di awal cukup: `[calm, serious documentary narrator]`. Tag ikut terbaca di transkrip sebagai kata pertama; `words_to_script.py` membuangnya.
- ±150 kata ≈ 68 detik dengan suara narator tenang.

## Durasi film
`DURATION = VO_OFFSET + durasi_vo + 6` (1,2 dtk napas pembuka; 6 dtk untuk kartu penutup dan fade).

## Pemetaan kata → visual (contoh)
| Kata | Visual |
|---|---|
| "Kereta melintas" | potongan ke rel, kereta lewat dekat kamera |
| "menara bor" | kamera crane naik menyusuri menara |
| "Dua puluh sembilan Mei" | tanggal besar, mood berubah senja |
| "menyemburkan" | gempa kamera, semburan mulai di kata ini |
| "seratus delapan puluh ribu" | angka berjalan |
| "Sekolah. Pabrik. Tempat ibadah. Jalan." | empat potongan 0,8–1 dtk, bangunan miring tenggelam |
| "Penyebabnya diperdebatkan" | pindah ke diorama penampang |
| "pengeboran" / "gempa" | label & cahaya muncul di masing-masing |
| "ada di bawahnya" | garis jejak kampung menyala di bawah permukaan |

---

## Hook dan retensi

Penonton memutuskan skip di 1–3 detik pertama. Standar yang diminta pengguna: hook 10/10, retensi di atas 80%.

**Hook (0–10 detik)**
- Kalimat pertama berisi fakta paling mengejutkan yang konkret — angka plus hubungan — bukan "Pada tahun…". Contoh: *"Dua ratus meter dari tabrakan kereta terburuk di Indonesia."*
- Frame pertama sudah bergerak dan memperlihatkan subjek di saat paling tegang. Pakai kilas maju (`sv` di shot) untuk menampilkan detik-detik sebelum puncak; jangan mulai dengan kartu judul.
- Angka besar di layar dalam detik pertama ("26 TAHUN KEMUDIAN", "24.000 LITER").
- Sebelum detik 10, buka satu pertanyaan yang baru terjawab di akhir: *"Ini kisah tiga orang di kabin paling depan."*
- Judul film muncul **setelah** hook (±10–14 dtk).

**Menjaga retensi**
- Visual baru setiap 2–4 detik; tidak ada shot statis.
- Manusiakan: sebut nama dan peran ("Masinis Darman Prasetyo. Asistennya, Agus Suroto.").
- Jam cerita berjalan di pojok layar menjelang puncak memberi rasa hitung mundur.
- Satu "tarikan napas" sebelum puncak: layar gelap ±1,4 dtk berisi suara (klakson, rem), lalu benturan.
- Kalimat penutup menggemakan hook: *"Dua tragedi. Satu rel. Dua ratus meter."*
- Untuk video lanjutan, kaitkan ke video sebelumnya di hook (penanda lokasi 1987 dan 2013 di peta), lalu pasang "Part 1" di caption.

## Struktur untuk kecelakaan / momen tunggal
**hook** (15%) → **latar & orang-orangnya** (20%) → **bahaya terbentuk** (20%) → **detik-detik terakhir** (15%) → **benturan** (10%) → **sesudahnya + angka** (10%) → **warisan / hari ini + gema hook** (10%).

## Contoh naskah (Tragedi Bintaro II, 88 detik, ±190 kata)
> Dua ratus meter dari tabrakan kereta terburuk di Indonesia. Dua puluh enam tahun kemudian. Dua puluh empat ribu liter bensin, tertahan di tengah rel yang sama. Ini kisah tiga orang di kabin paling depan.
> Bintaro, Senin, sembilan Desember dua ribu tiga belas. Pukul sebelas kurang. KRL Serpong menuju Tanah Abang melaju. Gerbong terdepannya, khusus wanita. Di kabin masinis, tiga orang. Masinis Darman Prasetyo. Asistennya, Agus Suroto. Dan teknisi, Sofyan Hadi.
> Di perlintasan Pondok Betung, truk tangki Pertamina menyeberang. Di depannya, dua sepeda motor. Truk tertahan. Tangkinya masih di atas rel. Kondektur truk sempat memperingatkan sopirnya: ada kereta. Palang tak sempat turun.
> KRL melaju hampir enam puluh kilometer per jam. Terlalu dekat untuk berhenti. Menurut satu laporan, awak kabin sempat meminta penumpang mundur ke gerbong belakang. Mereka sendiri tidak melompat.
> Sekitar pukul sebelas lewat seperempat. Kabin masinis menghantam tangki. Truk terpental lebih dari dua puluh meter. Lalu, ledakan. Gerbong pertama terguling, dan terbakar.
> Sedikitnya tujuh orang tewas. Puluhan luka-luka. Termasuk tiga orang di kabin depan. Tak satu pihak pun dinyatakan bersalah. Nama Darman kini diabadikan di balai pelatihan masinis.
> Tahun dua ribu delapan belas, perlintasan itu diganti jalan layang. Dua tragedi. Satu rel. Dua ratus meter.

| Kata | Visual |
|---|---|
| "Dua ratus meter…" | aerial dari penanda 1987 ke lokasi 2013, kereta melaju (kilas maju) |
| "Dua puluh empat ribu liter" | truk tangki dari samping, angka besar |
| "Ini kisah tiga orang" | muka kabin dari luar, kamera mengikuti kereta |
| "Pukul sebelas kurang" | jam cerita muncul di kepala layar |
| "meminta penumpang mundur" | penumpang berjalan ke belakang di dalam gerbong |
| (layar gelap) | klakson + rem, 1,4 dtk |
| "menghantam" | benturan, langsung bola api dan genangan bensin menyala, gempa kamera |
| "terpental" | truk terlempar ±22 m, terbakar saat melayang |
| "ledakan" | bola api tangki, kilat cahaya |
| "terbakar" | gerbong gosong dan berlubang, asap hitam membubung |
| "jalan layang" | jalan layang tumbuh; palang, sinyal, pos jaga hilang; perlintasan ditutup |

---

## Efek suara (SFX)

1. **Daftar dulu, generate kemudian.** Susun tabel detik narasi → bunyi → klip. Contoh Bintaro II: lonceng perlintasan (39 → benturan, makin keras), derak KRL mendekat (45 →), klakson (57 dan 59 di layar gelap), rem mencicit (59,3 → benturan), hantaman + bensin tersulut (61,0), reruntuhan (62,3), api berkobar (61,4 → 74,9, membesar di "terbakar"), ledakan (65,55), sirene (68,6 →). Babak "hari ini" sengaja tanpa SFX.
2. **Pakai ulang** klip dari proyek sebelumnya (rel, rem, reruntuhan) — gratis dan konsisten antar-part.
3. **Generate** sisanya: `creative_generate_in_flow`, `node_type: sfx`, `model_id: eleven_text_to_sound_v3`, `generations_count: 1`, semua di satu `flow_id`. ±8 kredit per klip (estimate_only menampilkan angka lebih tinggi). Prompt dalam bahasa Inggris, sebutkan sumber bunyi, lingkungan, dan durasi. Unduh langsung dengan `curl` ke `audio/sfx/<nama>.mp3`.
4. **Mix:** salin `scripts/mix_sfx.py`, ganti konstanta waktu dan blok CUES, jalankan `python3 mix_sfx.py audio/sfx audio/vo.mp3 audio/mix.mp3`. Skrip menaruh transien "duar" tepat di detik kejadian (`onset`), mengulang latar panjang dengan crossfade (`loop`), meredam SFX saat narator bicara (sidechain), dan menjaga durasi = VO.
5. **Cek keseimbangan** dengan RMS per 0,5 dtk (VO vs SFX vs mix): SFX tidak boleh menenggelamkan narasi kecuali di detik benturan/ledakan. Turunkan gain latar (lonceng ±0,12, derak ±0,34, api ±0,26, sirene ±0,22 di contoh) bila perlu.
6. Potong cuplikan ±40 dtk di sekitar puncak untuk pengguna: `ffmpeg -ss 38 -t 40 -i mix.mp3 cuplikan-sfx.mp3`.

## Caption untuk upload

**TikTok** — baris pertama = hook (≤ 80 karakter, boleh 1 emoji), 2–3 paragraf pendek kronologi, ajakan "tonton sampai habis", tautan "Part 1" bila sekuel, catatan "Visualisasi ilustratif… jumlah korban berbeda antarsumber", 8–10 hashtag (topik, tahun, lokasi, `#sejarahindonesia #dokumenter #fyp`). Tambahkan 2 pilihan teks sampul dan 1 komentar pin yang memancing jawaban ("Masih ingat kejadian ini?").

**YouTube Shorts** — 2 pilihan judul ≤ 100 karakter dengan `#shorts`, deskripsi faktual (tanggal, jam, lokasi, angka sebagai rentang, kondisi hari ini, gema penutup, tautan Part 1, catatan ilustratif), 3–5 hashtag, daftar tag dipisah koma.

**Pengingat:** centang "Konten yang diubah atau sintetis" (YouTube) dan label konten AI (TikTok) karena narasi memakai suara AI. Angka di caption harus sama persis dengan di video.
