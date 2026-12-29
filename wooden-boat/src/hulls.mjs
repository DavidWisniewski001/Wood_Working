/* Nine study hulls. x runs aft from the stem head; the drawing length of every boat is 300 units, and s turns units into inches.
   b half-breadth at the sheer, k bottom of the hull body, f sheer height amidships, w waterline. These are this lesson's own shapes. */
import { curve } from "./model.mjs";
export const BL = 300;
const U = [0, 0.15, 0.35, 0.55, 0.8, 1];
export const BOATS = {
  sloop: { feet: 39, b: [0, 21, 35, 38.46, 32, 18], k: [36, 20, 12.5, 10.5, 20, 33], f: 53, w: 30, bow: 11, aft: 3, e: 1.85, rb: 34, rs: 34, n: 17, frames: "bent", space: 12, deck: [[0.36, 0.62, 13, 10], [0.66, 0.86, 11]],
    dead: [[62, 19], [112, 14], [214, 17], [208, -4], [112, -4]], ballast: [[112, -4], [208, -4], [204, -12.3], [122, -10]], bw: 4, rudder: [[213, 16], [230, 23], [224, -8], [206, -10]], masts: [[112, 400]], sails: [[[118, 78], [272, 74], [115, 394]], [[108, 332], [6, 70], [106, 78]]] },
  friendship: { feet: 30, b: [0, 28, 45, 50, 41, 27], k: [36, 18, 12, 10.5, 19, 40], f: 54, w: 33, bow: 24, aft: 8, e: 2.05, rb: 18, rs: 24, n: 14, frames: "bent", space: 10, deck: [[0.34, 0.55, 15, 10], [0.6, 0.88, 16]],
    dead: [[52, 18], [246, 23], [240, -16], [118, -8]], rudder: [[245, 22], [262, 30], [260, -13], [240, -16]], stones: [100, 200, 9], masts: [[84, 296]], sprit: [[0, 79], [-70, 97]], sails: [[[90, 84], [304, 88], [226, 374], [88, 272]], [[80, 274], [-46, 92], [74, 86]]], gaff: [[88, 274], [230, 378]], boom: [[88, 82], [308, 86]] },
  catboat: { feet: 22, b: [0, 43, 62, 67, 61, 49], k: [22, 13, 9, 8, 13, 22], f: 46, w: 23, bow: 20, aft: 5, e: 2.25, rb: 6, rs: 4, n: 12, frames: "bent", space: 9, deck: [[0.2, 0.46, 26, 11], [0.5, 0.9, 30]],
    dead: [[36, 14], [284, 20], [280, -6], [60, -3]], board: [[108, 10], [172, 10], [178, -34], [140, -40]], trunk: [100, 176, 32], rudder: [[300, 46], [318, 43], [332, 10], [328, -6], [292, -6], [294, 18]], masts: [[26, 296, 3.6]], sails: [[[32, 76], [330, 80], [250, 350], [30, 232]]], gaff: [[30, 234], [254, 354]], boom: [[30, 74], [334, 78]] },
  ketch: { feet: 40, b: [0, 25, 40, 43, 37, 25], k: [36, 20, 11, 9, 19, 35], f: 53, w: 30, bow: 15, aft: 6, e: 1.95, rb: 26, rs: 24, n: 18, frames: "bent", space: 12, deck: [[0.32, 0.58, 14, 11], [0.64, 0.8, 13]],
    dead: [[60, 19], [228, 17], [220, -2], [112, -2]], ballast: [[112, -2], [220, -2], [216, -8], [122, -8]], bw: 6, board: [[122, -4], [196, -4], [196, -42], [168, -50]], trunk: [116, 200, 46], rudder: [[227, 16], [245, 24], [239, -4], [219, -6]], masts: [[98, 380], [236, 276]], sails: [[[103, 80], [222, 78], [101, 374]], [[240, 80], [310, 80], [238, 270]], [[95, 320], [2, 76], [92, 80]]] },
  power: { feet: 32, b: [0, 31, 45, 49, 47, 42], k: [24, 9, 5, 4.5, 8, 11], f: 42, w: 16, bow: 26, aft: 2, e: 2.45, rb: 22, rs: 0, n: 15, frames: "bent", space: 10, deck: [[0.26, 0.42, 24, 13], [0.46, 0.94, 32]], shelter: [96, 150],
    dead: [[46, 10], [262, 11], [262, -10], [90, -5]], rudder: [[284, 11], [298, 11], [298, -10], [284, -10]], floors: [0.5, 0.62, 0.74, 0.86], engine: [136, 172], shaft: [[172, 13], [274, -1]] },
  pinky: { feet: 40, b: [0, 31, 42, 45, 36, 0.5], k: [32, 15, 10.5, 9, 13, 28], f: 54, w: 32, bow: 20, aft: 22, e: 1.85, rb: 24, rs: 20, n: 15, frames: "sawn", space: 20, deck: [[0.6, 0.72, 12, 9], [0.76, 0.88, 11]],
    dead: [[38, 18], [279, 18], [276, -9], [56, -4]], keelson: [52, 262], rudder: [[279, 28], [296, 34], [294, -7], [276, -9]], masts: [[70, 286], [168, 304]], sprit: [[0, 76], [-56, 92]], sails: [[[74, 80], [158, 80], [146, 258], [72, 228]], [[172, 80], [318, 88], [252, 318], [170, 242]], [[66, 232], [-34, 88], [60, 80]]], gaff: [[72, 230], [148, 261]], gaff2: [[170, 244], [254, 322]], boom: [[172, 78], [322, 86]] },
  rowboat: { feet: 14, b: [0, 29, 43, 46, 38, 26], k: [12, 3, 0, 0, 4, 11], f: 30, w: 8.6, bow: 16, aft: 8, e: 2.3, rb: 8, rs: 8, n: 8, frames: "bent", space: 7, lap: true, thwarts: [0.24, 0.48, 0.72, 0.9], dead: [[22, 4], [282, 9], [282, -3], [30, -3]], oars: true },
  dory: { feet: 16, b: [0, 27, 42, 45, 32, 9], k: [14, 5, 1, 0, 4, 14], f: 34, w: 9.5, bow: 24, aft: 17, chine: 0.62, rb: 44, rs: 38, n: 4, frames: "knee", space: 24, thwarts: [0.24, 0.5, 0.74], lap: true, stones: [118, 182, 5], board: [[92, 4], [142, 3], [146, -30], [110, -32]], trunk: [88, 146, 20], rudder: [[297, 47], [312, 44], [294, -6], [256, -3], [262, 14]], masts: [[78, 302, 2]], sails: [[[82, 62], [246, 64], [80, 296]]], boom: [[80, 60], [249, 62]] },
  skiff: { feet: 12, b: [0, 32, 49, 54, 49, 40], k: [13, 6, 1, 0, 5, 11], f: 32, w: 10, bow: 15, aft: 5, chine: 0.84, rb: 14, rs: 8, n: 3, frames: "knee", space: 24, thwarts: [0.2, 0.5, 0.86], board: [[104, 5], [152, 3], [156, -32], [122, -34]], trunk: [100, 156, 22], rudder: [[300, 36], [315, 32], [320, -10], [290, -10], [292, 12]], masts: [[60, 278, 2]], sails: [[[64, 56], [234, 60], [206, 254], [62, 264]]], gaff: [[60, 104], [208, 256]] },
};
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
for (const q of Object.values(BOATS)) { const at = U.map((u) => u * BL); q.B = curve(at, q.b); q.K = curve(at, q.k); q.s = (q.feet * 12) / BL; }
export const sheerOf = (Q, x) => { const t = x / BL; return Q.f + (t < 0.6 ? Q.bow * ((0.6 - t) / 0.6) ** 2 : Q.aft * ((t - 0.6) / 0.4) ** 2); };
export function pointOf(Q, x, v, sign = 1) {
  const b = Q.B(x), zs = sheerOf(Q, x), zk = Math.min(Q.K(x), zs - 2); let y, z;
  if (Q.chine) { const yc = b * Q.chine, zc = zk + (zs - zk) * 0.07, w = 0.74; if (v < w) { y = mix(b, yc, v / w); z = mix(zs, zc, v / w); } else { y = mix(yc, 0, (v - w) / (1 - w)); z = mix(zc, zk, (v - w) / (1 - w)); } }
  else { const a = (v * Math.PI) / 2, p = 2 / Q.e; y = b * Math.max(0, Math.cos(a)) ** p; z = zs - (zs - zk) * Math.max(0, Math.sin(a)) ** p; }
  const d = (zs - z) / Math.max(1, zs - zk);
  return [x + Q.rb * d * (1 - smooth(x / 90)) - Q.rs * d * smooth((x - 200) / 100), sign * y, z];
}
/* Hull breadth at height z: list of [x, half-breadth] along the boat. */
export function waterline(Q, z, n = 60) {
  const out = [];
  for (let i = 0; i <= n; i++) { const x = (BL * i) / n; if (sheerOf(Q, x) < z || pointOf(Q, x, 1)[2] > z) continue; let lo = 0, hi = 1; for (let j = 0; j < 26; j++) { const m = (lo + hi) / 2; pointOf(Q, x, m)[2] > z ? (lo = m) : (hi = m); } const p = pointOf(Q, x, lo); out.push([p[0], p[1]]); }
  return out;
}
/* Principal dimensions in inches and pounds, measured from the drawn shape. */
export function principal(id) {
  const Q = BOATS[id], s = Q.s, wl = waterline(Q, Q.w, 600);
  let v = 0; const N = 50, low = Math.min(...Array.from({ length: 61 }, (_, i) => Q.K(i * 5))), dz = (Q.w - low) / N;
  for (let i = 0; i < N; i++) { const a = waterline(Q, low + (i + 0.5) * dz, 200); for (let j = 1; j < a.length; j++) v += (a[j][0] - a[j - 1][0]) * (a[j][1] + a[j - 1][1]) * dz; }
  const area = (p) => Math.abs(p.reduce((t, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * z; }, 0)) / 2, dead = Q.dead || [], below = dead.length ? area(dead) * 5 : 0, bal = Q.ballast ? area(Q.ballast) * 2 * Q.bw : 0;
  const fixed = [...dead, ...(Q.ballast || []), ...(Q.chine ? [] : Q.rudder || [])].map((p) => p[1]), bottom = Math.min(low, ...fixed), top = Q.masts ? Math.max(...Q.masts.map((m) => m[1])) : 0;
  const ft3 = (s / 12) ** 3;
  return { loa: Q.feet * 12, lwl: (wl[wl.length - 1][0] - wl[0][0]) * s, beam: 2 * Math.max(...Array.from({ length: 301 }, (_, i) => Q.B(i))) * s, draft: (Q.w - bottom) * s, down: Q.board ? (Q.w - Math.min(...Q.board.map((p) => p[1]))) * s : null,
    bow: (sheerOf(Q, 0) - Q.w) * s, mid: (Q.f - Q.w) * s, stern: (sheerOf(Q, BL) - Q.w) * s, air: top ? (top - Q.w) * s : null, lb: Math.round((v + below + bal) * ft3 * 64), ballast: bal ? Math.round(bal * ft3 * 450) : null, bottom };
}
