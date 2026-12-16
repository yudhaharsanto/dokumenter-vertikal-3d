import { ease, clamp, smooth } from './shared.js';

/* Geografi (dipadatkan): dua rel sepanjang sumbu x (KRL ke arah +x = Tanah Abang), jalan Bintaro Permai sepanjang z di x = 0.
   Lokasi tabrakan 1987 di x = -200. Semua waktu = detik narasi (v). */
export const TC = 61.0;              // "menghantam"
export const EXPLODE = 65.55;        // "ledakan"
export const BURN = 68.4;            // "terbakar"
export const CLEAN = 74.85;          // waktu melompat: perlintasan kosong
export const FLY = 81.2;             // "Tahun dua ribu delapan belas"
export const X87 = -200;
export const RAIL_Y = 0.75, TRACK_Z = -2.0, LANE_X = 1.9;
export const KRL_V = 16;             // ±58 km/jam
export const NOSE = 10.35, PITCH = 20.7, NCARS = 8;

/* jalan naik ke level rel di dekat perlintasan */
export const roadY = z => 0.72 * (1 - smooth(5, 20, Math.abs(z)));

/* pusat kereta pertama (x). Benturan saat hidung menyentuh tangki (x ≈ LANE_X - 1.3) */
const X_HIT = LANE_X - 1.3 - NOSE, STOP_A = 6;
export function krlX(v) {
  const t = v - TC;
  if (t <= 0) return X_HIT + KRL_V * t;
  const ts = KRL_V / STOP_A, tt = Math.min(t, ts);
  return X_HIT + KRL_V * tt - 0.5 * STOP_A * tt * tt;
}
/* gerbong pertama terguling (rad, ke arah +z) */
export const roll1 = v => 1.38 * ease((v - TC - 0.5) / 2.2);

/* truk: ujung depan (z) sebelum benturan; heading +z di lajur kiri */
export const TRUCK_FRONT = 5.6;
export function truckFrontZ(v) {
  return -16 + (TRUCK_FRONT + 16) * ease((v - 31.9) / 5.0);
}
/* setelah benturan: terpental ±22 m searah kereta, berputar, rebah */
export function truckThrow(v) {
  const k = clamp((v - TC) / 1.5), p = 1 - (1 - k) * (1 - k);
  return { x: LANE_X + 22 * p, z: 0.4 + 8 * p, y: 1.6 * Math.sin(Math.PI * k) * (1 - k * 0.3), yaw: 1.9 * p, roll: 1.25 * ease((v - TC - 0.3) / 1.4), k };
}

/* jam cerita (perkiraan): detik sejak tengah malam */
const CK = [[13.64, 10 * 3600 + 54 * 60], [56.5, 11 * 3600 + 15 * 60], [TC, 11 * 3600 + 15 * 60 + 4]];
export function storyClock(v) {
  if (v <= CK[0][0]) return CK[0][1];
  for (let i = 1; i < CK.length; i++) if (v <= CK[i][0]) { const [a, x] = CK[i - 1], [b, y] = CK[i]; return x + (y - x) * (v - a) / (b - a); }
  return CK[CK.length - 1][1];
}
