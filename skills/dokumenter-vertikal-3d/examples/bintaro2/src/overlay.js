import { PHRASES, VO_OFFSET as O, DURATION } from './script.js';
import { clamp, smooth, ease } from './shared.js';
import { TC, CLEAN, storyClock } from './story.js';

export const W = 1080, H = 1920;
const SERIF = 'Fraunces', SANS = 'Inter';
const INK = '#f6efe2', AMB = '#f0b45a', RED = '#ff5a48', BLUE = '#a9c6e0';

export function makeOverlay(s = 1) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * s); cv.height = Math.round(H * s);
  const g = cv.getContext('2d');
  const font = (px, fam = SANS, wt = 500) => { g.font = `${wt} ${px}px ${fam}, ${fam === SERIF ? 'serif' : 'sans-serif'}`; };
  const text = (s, x, y, { px = 34, fam = SANS, wt = 500, c = INK, a = 1, al = 'center', sp = 0, sh = 18 } = {}) => {
    if (a <= 0.003) return;
    g.save(); g.globalAlpha = a; font(px, fam, wt); g.letterSpacing = sp + 'px'; g.textAlign = al; g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = sh; g.shadowOffsetY = 3; g.fillStyle = c;
    g.fillText(s, x + (al === 'center' ? sp / 2 : 0), y); g.restore();
  };
  const rule = (x, y, w, a, c = AMB, h = 3) => { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
  const win = (t, a, b, i = 0.35, o = 0.3) => Math.min(smooth(a, a + i, t), 1 - smooth(b - o, b, t));
  const rise = (t, a, d = 0.7) => (1 - ease((t - a) / d)) * 46;
  const hms = (s, sec = true) => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s) % 60, p = n => String(n).padStart(2, '0'); return `${p(h)}.${p(m)}` + (sec ? `.${p(x)}` : ''); };

  const scrim = (y, a) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(W / 2, y); g.scale(1, 0.5);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, 620); r.addColorStop(0, 'rgba(6,5,4,.6)'); r.addColorStop(1, 'rgba(6,5,4,0)');
    g.fillStyle = r; g.fillRect(-620, -620, 1240, 1240); g.restore(); };
  const pinMark = ([x, y, ok], label, sub, c, a) => {
    if (!ok || a <= 0.003) return;
    x = clamp(x, 110, W - 110); y = clamp(y, 260, 1180);
    g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 120); g.stroke();
    g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 20; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.restore();
    text(label, x, y - 140, { px: 64, fam: SERIF, wt: 600, a, c });
    text(sub, x, y - 212, { px: 22, wt: 700, sp: 4, a: a * 0.9 });
  };
  function draw(t, ctx) {
    const v = t - O, sv = ctx.sv;
    g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H);
    scrim(560, Math.max(win(v, 3.92, 10.25), win(v, 10.32, 13.6), win(v, 45.28, 48.05), win(v, 56.51, 58.75), win(v, 62.48, 64.95),
      win(v, 69.28, 74.85), win(v, 81.12, 84.9), win(v, 84.96, 99)));
    const dark = smooth(58.75, 58.95, v) * (1 - smooth(59.95, 60.15, v));

    // lapisan gelap agar teks terbaca
    let gr = g.createLinearGradient(0, 0, 0, 460); gr.addColorStop(0, 'rgba(6,5,4,.6)'); gr.addColorStop(1, 'rgba(6,5,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, 460);
    gr = g.createLinearGradient(0, 1220, 0, H); gr.addColorStop(0, 'rgba(6,5,4,0)'); gr.addColorStop(0.55, 'rgba(6,5,4,.55)'); gr.addColorStop(1, 'rgba(6,5,4,.8)');
    g.fillStyle = gr; g.fillRect(0, 1220, W, H - 1220);

    // kepala: lokasi + jam berjalan
    const head = smooth(13.7, 14.2, v) * (1 - smooth(74.6, 75.0, v)) * (1 - dark);
    rule(72, 118, 54, head);
    text('BINTARO · 2013', 72, 170, { px: 26, wt: 700, al: 'left', sp: 6, a: head });
    const crashed = v >= TC, ck = storyClock(Math.min(v, TC));
    text('PUKUL ±', W - 72, 128, { px: 20, wt: 700, al: 'right', sp: 4, c: '#c9bda8', a: head });
    text(hms(ck, false), W - 72, 190, { px: 60, fam: SERIF, wt: 600, al: 'right', c: crashed ? RED : INK, a: head });

    // hook: dua titik, dua ratus meter
    const pa = win(v, -0.3, 3.85, 0.4, 0.3);
    if (pa > 0) {
      pinMark(ctx.pins[0], '1987', 'TABRAKAN 2 KERETA', AMB, pa * smooth(0.1, 0.6, v));
      pinMark(ctx.pins[1], '2013', 'PERLINTASAN', RED, pa * smooth(1.5, 2.0, v));
      text('200 METER', W / 2, 1180, { px: 44, wt: 700, sp: 10, a: pa * smooth(0.3, 0.8, v) });
    }
    const ya = win(v, 3.92, 6.0, 0.3, 0.3);
    text('26', W / 2, 600 + rise(v, 3.92), { px: 260, fam: SERIF, wt: 600, a: ya, sh: 50 });
    text('TAHUN KEMUDIAN', W / 2, 680, { px: 34, wt: 700, sp: 10, c: AMB, a: ya });
    const la = win(v, 6.08, 10.25, 0.35, 0.3), ln = Math.round(24000 * ease((v - 6.2) / 1.4) / 100) * 100;
    text(ln.toLocaleString('id-ID'), W / 2, 590 + rise(v, 6.08), { px: 220, fam: SERIF, wt: 600, a: la, sh: 50 });
    text('LITER PREMIUM', W / 2, 668, { px: 34, wt: 700, sp: 10, c: AMB, a: la });
    text('di atas rel', W / 2, 730, { px: 40, fam: SERIF, wt: 500, a: la * smooth(8.0, 8.5, v), c: RED });

    // judul
    const ta = win(v, 10.32, 13.6, 0.5, 0.35);
    text('Tragedi', W / 2, 520 + rise(v, 10.32, 1.1), { px: 150, fam: SERIF, wt: 300, a: ta, sh: 40 });
    text('Bintaro II', W / 2, 680 + rise(v, 10.6, 1.1), { px: 180, fam: SERIF, wt: 600, a: ta, sh: 40 });
    rule(W / 2 - 150 * ease((v - 10.8) / 1.2), 730, 300 * ease((v - 10.8) / 1.2), ta);
    text('tiga orang di kabin paling depan', W / 2, 796, { px: 36, a: ta * smooth(11.3, 11.9, v) });

    // nama tempat / tokoh
    const tag = (a, b, main, sub, c = AMB) => { const k = win(v, a, b); if (k <= 0) return; rule(72, 1285, 90 * ease((v - a) / 0.7), k, c, 5); text(main, 72, 1366 + rise(v, a, 0.6), { px: 68, fam: SERIF, wt: 600, al: 'left', a: k }); text(sub, 72, 1416, { px: 30, al: 'left', a: k, c: '#e2d7c3' }); };
    tag(13.64, 16.85, 'Pondok Betung', 'Senin, 9 Desember 2013');
    tag(18.64, 21.35, 'KRL Serpong', 'menuju Tanah Abang', BLUE);
    tag(21.40, 23.75, 'Gerbong khusus wanita', 'kereta paling depan', BLUE);
    tag(25.84, 27.47, 'Darman Prasetyo', 'masinis');
    tag(27.52, 29.39, 'Agus Suroto', 'asisten masinis');
    tag(29.44, 31.5, 'Sofyan Hadi', 'teknisi KRL');
    tag(31.56, 34.9, 'Perlintasan Pondok Betung', 'truk tangki Pertamina menyeberang');
    tag(37.00, 40.0, 'Tertahan', 'tangki masih melintang di atas rel', RED);
    tag(43.60, 45.25, 'Palang pintu', 'tak sempat turun', RED);
    tag(49.92, 54.4, 'Menurut satu laporan', 'ilustrasi: penumpang diminta mundur');
    tag(77.56, 81.05, 'Darman Prasetyo', 'nama balai pelatihan masinis, Yogyakarta');

    // kecepatan
    const sa = win(v, 45.28, 48.05, 0.3, 0.3);
    text('±58', W / 2, 600 + rise(v, 45.28), { px: 250, fam: SERIF, wt: 600, a: sa, sh: 50 });
    text('KM/JAM', W / 2, 680, { px: 34, wt: 700, sp: 10, c: AMB, a: sa });
    text('menurut satu sumber', W / 2, 734, { px: 28, a: sa * 0.8 });

    // jam benturan
    const ka2 = win(v, 56.51, 58.75, 0.25, 0.2);
    text('11.15', W / 2, 600 + rise(v, 56.51, 0.6), { px: 250, fam: SERIF, wt: 600, a: ka2, sh: 50, c: RED });
    text('PUKUL ±', W / 2, 400, { px: 30, wt: 700, sp: 10, c: AMB, a: ka2 });

    // terpental
    const fa = win(v, 62.48, 64.95, 0.3, 0.3);
    text('20+', W / 2, 560 + rise(v, 62.48), { px: 230, fam: SERIF, wt: 600, a: fa, sh: 50 });
    text('METER TERPENTAL', W / 2, 640, { px: 34, wt: 700, sp: 10, c: AMB, a: fa });

    // korban
    const ka = win(v, 69.28, 72.5, 0.35, 0.3);
    text('≥7', W / 2, 600 + rise(v, 69.28), { px: 260, fam: SERIF, wt: 600, a: ka, sh: 40 });
    text('ORANG TEWAS', W / 2, 678, { px: 36, wt: 700, sp: 10, c: RED, a: ka });
    text('sumber berbeda: 7 – 9', W / 2, 730, { px: 28, a: ka * 0.8 });
    text('puluhan luka-luka', W / 2, 790, { px: 40, fam: SERIF, wt: 500, a: ka * smooth(71.2, 71.6, v) });

    // in memoriam
    const ma = win(v, 72.56, 74.85, 0.35, 0.3);
    text('IN MEMORIAM', W / 2, 430, { px: 26, wt: 700, sp: 12, c: AMB, a: ma });
    ['Darman Prasetyo', 'Agus Suroto', 'Sofyan Hadi'].forEach((n, i) => text(n, W / 2, 530 + i * 92 + rise(v, 72.7 + i * 0.25, 0.7), { px: 70, fam: SERIF, wt: 500, a: ma * smooth(72.7 + i * 0.25, 73.1 + i * 0.25, v), sh: 40 }));

    // tak ada yang bersalah
    const ga = win(v, 74.88, 77.5, 0.4, 0.35);
    text('Tak ada yang', W / 2, 520 + rise(v, 74.88), { px: 92, fam: SERIF, wt: 300, a: ga, sh: 40 });
    text('dinyatakan bersalah', W / 2, 630 + rise(v, 75.1), { px: 92, fam: SERIF, wt: 600, a: ga, sh: 40 });

    // jalan layang
    const ja = win(v, 81.12, 84.9, 0.3, 0.3);
    text('2018', W / 2, 560 + rise(v, 81.12), { px: 250, fam: SERIF, wt: 600, a: ja, sh: 40 });
    text('JALAN LAYANG', W / 2, 640, { px: 36, wt: 700, sp: 10, c: AMB, a: ja });
    text('perlintasan sebidang ditutup', W / 2, 696, { px: 30, a: ja * smooth(82.5, 83, v) * 0.9 });

    // penutup
    const ca = 1 - smooth(88.6, 89.1, v);
    const pe = smooth(84.96, 85.4, v) * ca;
    pinMark(ctx.pins[0], '1987', '', AMB, pe * 0.8); pinMark(ctx.pins[1], '2013', '', RED, pe * 0.8);
    text('Dua tragedi.', W / 2, 560 + rise(v, 84.96), { px: 112, fam: SERIF, wt: 600, a: smooth(84.96, 85.2, v) * ca, sh: 40 });
    text('Satu rel.', W / 2, 690 + rise(v, 86.16), { px: 112, fam: SERIF, wt: 600, a: smooth(86.16, 86.4, v) * ca, sh: 40 });
    text('200 meter.', W / 2, 820 + rise(v, 87.15), { px: 112, fam: SERIF, wt: 600, c: AMB, a: smooth(87.15, 87.4, v) * ca, sh: 40 });
    const end = smooth(88.8, 89.8, v);
    if (end > 0) {
      g.globalAlpha = end * 0.55; g.fillStyle = '#060504'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      text('Tragedi', W / 2, 600 + rise(v, 88.9, 1.2), { px: 140, fam: SERIF, wt: 300, a: end, sh: 40 });
      text('Bintaro II', W / 2, 760 + rise(v, 89.1, 1.2), { px: 170, fam: SERIF, wt: 600, a: end, sh: 40 });
      rule(W / 2 - 130, 810, 260, end);
      text('SENIN, 9 DESEMBER 2013', W / 2, 880, { px: 32, wt: 700, sp: 8, c: AMB, a: smooth(89.6, 90.4, v) });
      const da = smooth(90.0, 91.0, v) * 0.78;
      text('Visualisasi ilustratif, bukan rekonstruksi berskala.', W / 2, 1600, { px: 26, a: da });
      text('Jumlah korban dan jam kejadian berbeda antarsumber.', W / 2, 1644, { px: 26, a: da });
    }

    // teks narasi, kata aktif menyala
    const p = PHRASES.find((ph, i) => t >= ph.s - 0.12 && t < Math.min(ph.e + 0.5, (PHRASES[i + 1]?.s ?? 999) - 0.12));
    if (p) {
      font(58, SANS, 700); g.letterSpacing = '0px';
      const sp = g.measureText(' ').width, lines = [[]]; let lw = 0;
      for (const w of p.words) { const ww = g.measureText(w.w).width; if (lw + ww > 900 && lines.at(-1).length) { lines.push([]); lw = 0; } lines.at(-1).push([w, ww]); lw += ww + sp; }
      const y0 = 1535 - (lines.length - 1) * 38, ap = smooth(p.s - 0.12, p.s + 0.08, t);
      lines.forEach((ln, i) => {
        let x = W / 2 - (ln.reduce((s, [, w]) => s + w, 0) + sp * (ln.length - 1)) / 2;
        for (const [w, ww] of ln) {
          const on = t >= w.s - 0.03, cur = on && t < w.e + 0.08;
          text(w.w, x, y0 + i * 78, { px: 58, wt: 700, al: 'left', c: cur ? AMB : INK, a: ap * (on ? 1 : 0.42), sh: 22 });
          x += ww + sp;
        }
      });
    }

    // garis waktu
    rule(72, 1812, W - 144, 0.22, INK, 3); rule(72, 1812, (W - 144) * clamp(t / DURATION), 0.95, AMB, 3);
  }
  return { canvas: cv, draw };
}
