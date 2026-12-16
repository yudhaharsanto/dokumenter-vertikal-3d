import { PHRASES, VO_OFFSET as O, DURATION } from './script.js';
import { clamp, smooth, ease } from './shared.js';

export const W = 1080, H = 1920;
const SERIF = 'Fraunces', SANS = 'Inter';
const INK = '#f6efe2', AMB = '#f0b45a', RED = '#ff7a55';

export function makeOverlay(s = 1) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * s); cv.height = Math.round(H * s);
  const g = cv.getContext('2d');
  const font = (px, fam = SANS, wt = 500) => { g.font = `${wt} ${px}px ${fam}, ${fam === SERIF ? 'serif' : 'sans-serif'}`; };
  const text = (s, x, y, { px = 34, fam = SANS, wt = 500, c = INK, a = 1, al = 'center', sp = 0, sh = 18 } = {}) => {
    if (a <= 0.003) return;
    g.save(); g.globalAlpha = a; font(px, fam, wt); g.letterSpacing = sp + 'px'; g.textAlign = al; g.textBaseline = 'alphabetic';
    g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = sh; g.shadowOffsetY = 3; g.fillStyle = c;
    g.fillText(s, x + (al === 'center' ? sp / 2 : 0), y); g.restore();
  };
  const rule = (x, y, w, a, c = AMB, h = 3) => { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
  const win = (t, a, b, i = 0.45, o = 0.4) => Math.min(smooth(a, a + i, t), 1 - smooth(b - o, b, t));
  const rise = (t, a, d = 0.8) => (1 - ease((t - a) / d)) * 46;

  const label = (pt, title, sub, a, dx, dy, c = AMB) => {
    if (a <= 0.003 || !pt) return;
    const [x, y] = pt, ex = x + dx, ey = y + dy;
    g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 3; g.fillStyle = c;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx * 0.35, ey); g.lineTo(ex, ey); g.stroke();
    g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.globalAlpha = a * 0.5; g.beginPath(); g.arc(x, y, 18, 0, 7); g.stroke(); g.restore();
    const al = dx < 0 ? 'left' : 'right';
    g.save(); g.globalAlpha = a * 0.82; g.fillStyle = '#0d0a08'; g.beginPath(); g.roundRect(dx < 0 ? ex - 22 : ex - 372, ey - 60, 394, 114, 14); g.fill(); g.restore();
    g.globalAlpha = a; g.fillStyle = c; g.fillRect(x + dx * 0.35, ey - 2, dx * 0.65, 3); g.globalAlpha = 1;
    text(title, ex, ey - 16, { px: 34, wt: 700, al, a });
    text(sub, ex, ey + 38, { px: 27, al, a, c: '#d8cdba' });
  };

  function draw(t, ctx) {
    const v = t - O;
    g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H);

    // lapisan gelap agar teks terbaca
    let gr = g.createLinearGradient(0, 0, 0, 420); gr.addColorStop(0, 'rgba(6,5,4,.55)'); gr.addColorStop(1, 'rgba(6,5,4,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, 420);
    gr = g.createLinearGradient(0, 1220, 0, H); gr.addColorStop(0, 'rgba(6,5,4,0)'); gr.addColorStop(0.55, 'rgba(6,5,4,.55)'); gr.addColorStop(1, 'rgba(6,5,4,.8)');
    g.fillStyle = gr; g.fillRect(0, 1220, W, H - 1220);

    // kepala
    const head = smooth(O + 4.2, O + 5, t) * (1 - smooth(O + 68.6, O + 69.4, t));
    rule(72, 118, 54, head);
    text('PORONG · SIDOARJO', 72, 170, { px: 26, wt: 700, al: 'left', sp: 6, a: head });
    const chips = [[-2, 'SEBELUM 2006'], [16.95, '29 MEI 2006'], [24.2, '2006'], [45.2, '2006 – KINI'], [50.55, 'PENYEBAB'], [59.1, 'DAMPAK'], [63.1, '2026']];
    let ci = 0; chips.forEach((c, i) => { if (v >= c[0]) ci = i; });
    text(chips[ci][1], W - 72, 170, { px: 26, wt: 700, al: 'right', sp: 5, c: AMB, a: head * smooth(chips[ci][0], chips[ci][0] + 0.4, v) });

    // judul pembuka
    const ta = win(t, 0.25, O + 4.5, 0.9, 0.6);
    text('SEBUAH DOKUMENTER PENDEK', W / 2, 400, { px: 27, wt: 600, sp: 9, c: AMB, a: ta });
    text('Lumpur', W / 2, 575 + rise(t, 0.3, 1.4), { px: 188, fam: SERIF, wt: 600, a: ta, sh: 40 });
    text('Lapindo', W / 2, 755 + rise(t, 0.55, 1.4), { px: 188, fam: SERIF, wt: 600, a: ta, sh: 40 });
    rule(W / 2 - 150 * ease((t - 0.6) / 1.4), 800, 300 * ease((t - 0.6) / 1.4), ta);
    text('Porong, Sidoarjo · Jawa Timur', W / 2, 862, { px: 36, a: ta * smooth(0.9, 1.6, t) });

    // nama tempat
    const tag = (a, b, main, sub) => { const k = win(v, a, b); if (k <= 0) return; rule(72, 1285, 90 * ease((v - a) / 0.8), k, AMB, 5); text(main, 72, 1366 + rise(v, a, 0.7), { px: 70, fam: SERIF, wt: 600, al: 'left', a: k }); text(sub, 72, 1416, { px: 30, al: 'left', a: k, c: '#e2d7c3' }); };
    tag(4.6, 6.35, 'Jalan ke sekolah', 'pagi hari di kampung');
    tag(12.4, 16.9, 'Banjar Panji-1', 'sumur eksplorasi gas · Lapindo Brantas');

    // tanggal besar
    const da = win(v, 17.0, 21.9, 0.5, 0.5);
    text('29', W / 2, 620 + rise(v, 17.0), { px: 380, fam: SERIF, wt: 600, a: da, sh: 50 });
    text('MEI 2006', W / 2, 735 + rise(v, 17.6), { px: 82, wt: 700, sp: 20, c: AMB, a: da * smooth(17.6, 18.2, v) });

    // angka debit
    const na = win(v, 29.3, 33.15, 0.4, 0.35);
    const n = Math.round(180000 * ease((v - 29.5) / 2.2) / 1000) * 1000;
    text('±' + n.toLocaleString('id-ID'), W / 2, 480, { px: 168, fam: SERIF, wt: 600, a: na, sh: 40 });
    text('METER KUBIK LUMPUR PER HARI', W / 2, 550, { px: 31, wt: 700, sp: 6, c: AMB, a: na });
    text('pada puncaknya', W / 2, 600, { px: 30, a: na });

    // empat yang hilang
    [[39.34, 40.2, 'Sekolah'], [40.2, 40.99, 'Pabrik'], [40.99, 42.08, 'Tempat ibadah'], [42.08, 43.0, 'Jalan']].forEach(([a, b, s], i) => {
      if (v < a || v >= b) return;
      const k = smooth(a, a + 0.16, v);
      text('0' + (i + 1), W / 2, 395, { px: 34, wt: 700, c: AMB, sp: 6, a: k });
      text(s, W / 2, 515 + (1 - k) * 30, { px: s.length > 8 ? 116 : 160, fam: SERIF, wt: 600, a: k, sh: 40 });
    });
    text('hilang.', W / 2, 500, { px: 170, fam: SERIF, wt: 300, a: win(v, 44.35, 45.2, 0.25, 0.2), sh: 40 });

    // penampang
    if (v >= 50.55 && v < 59.1) {
      const a = win(v, 50.6, 59.1, 0.5, 0.3);
      text('Apa pemicunya?', W / 2, 330, { px: 82, fam: SERIF, wt: 600, a });
      text('ilustrasi penampang, tidak berskala', W / 2, 385, { px: 27, a: a * 0.8, c: '#c9bda8' });
      const pr = ctx.project;
      label(pr(-6, -43, 0.4), 'PENGEBORAN', 'sumur Banjar Panji-1', win(v, 52.3, 59.1), 230, -150);
      label(pr(8, -33, 0.4), 'GEMPA YOGYA', '27 Mei 2006 · M 6,3', win(v, 56.2, 59.1), 130, -100, RED);
      label(pr(5.5, -15, 0.4), 'LUMPUR NAIK', 'lapisan bertekanan', win(v, 51.3, 56.0), 200, -90);
      text('Masih diperdebatkan.', W / 2, 455, { px: 44, fam: SERIF, wt: 500, c: AMB, a: win(v, 57.6, 59.1, 0.4, 0.2) });
    }

    // dampak
    const b1 = win(v, 59.15, 63.05, 0.4, 0.35);
    text('16', 300, 560 + rise(v, 59.15), { px: 260, fam: SERIF, wt: 600, a: b1, sh: 40 });
    text('DESA & KELURAHAN', 300, 630, { px: 29, wt: 700, sp: 3, c: AMB, a: b1 });
    const b2 = win(v, 60.65, 63.05, 0.4, 0.35);
    text('±640', 780, 520 + rise(v, 60.65), { px: 156, fam: SERIF, wt: 600, a: b2, sh: 40 });
    text('HEKTARE TERENDAM', 780, 590, { px: 29, wt: 700, sp: 3, c: AMB, a: b2 });

    // penutup
    const c1 = win(v, 63.2, 66.5, 0.5, 0.5);
    text('20 tahun', W / 2, 520 + rise(v, 63.2), { px: 170, fam: SERIF, wt: 600, a: c1, sh: 40 });
    text('MASIH MENYEMBUR', W / 2, 600, { px: 36, wt: 700, sp: 10, c: AMB, a: c1 });
    const end = smooth(69.3, 70.4, v);
    if (end > 0) {
      g.globalAlpha = end * 0.34; g.fillStyle = '#060504'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      text('Porong', W / 2, 640 + rise(v, 69.4, 1.4), { px: 190, fam: SERIF, wt: 600, a: end, sh: 40 });
      text('masih ada di bawahnya.', W / 2, 735, { px: 52, fam: SERIF, wt: 300, a: smooth(70.0, 71.0, v) });
      rule(W / 2 - 130, 790, 260, end);
      text('29 MEI 2006 — 2026', W / 2, 860, { px: 32, wt: 700, sp: 8, c: AMB, a: smooth(70.6, 71.6, v) });
      text('Visualisasi ilustratif, bukan rekonstruksi berskala.', W / 2, 1610, { px: 26, a: smooth(71, 72, v) * 0.75 });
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
