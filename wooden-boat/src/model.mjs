/* Pure models. Inches, pounds. Inputs in, all outputs out. */
export const STOCK = 1.625;
export const KERF = 0.125;
export function frame({ n, R }) {
  const t = n === 1 ? STOCK : n === 2 ? (STOCK - KERF) / 2 : 0.375;
  return { t, total: t * n, strain: (100 * t) / (2 * R), effort: (100 * n * t ** 3) / STOCK ** 3 };
}
export const BAYS = [46, 50, 49.5, 48.5, 48, 48, 49.5, 50, 53];
export const STATIONS = BAYS.reduce((a, b) => [...a, a[a.length - 1] + b], [0]);
export const LENGTH = STATIONS[STATIONS.length - 1];
/* Smooth curve through points (monotone cubic), used for the hull shape. */
export function curve(xs, ys) {
  const n = xs.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], s = Math.min(1, Math.max(0, (x - xs[i]) / h)), a = s * s, b = a * s;
    return (2 * b - 3 * a + 1) * ys[i] + (b - 2 * a + s) * h * m[i] + (3 * a - 2 * b) * ys[i + 1] + (b - a) * h * m[i + 1];
  };
}
/* Girth at each station as a share of the girth at station 5. The book prints only station 5; the rest are made up for the drawing. */
export const girthShare = curve(STATIONS, [0.6, 0.72, 0.84, 0.93, 0.985, 1, 0.985, 0.93, 0.83, 0.68]);
export function planks({ n, G, th, x }) {
  const w5 = G / n, share = girthShare(x), at4 = STATIONS[4];
  return { w5, ratio: w5 / th, wx: (G * share) / n, least: Math.ceil(G / (5 * th) - 1e-9), most: Math.floor(G / (4 * th) + 1e-9), board: x / 8, from4: (at4 - x) / 8, lo: 4 * th, hi: 5 * th };
}
export const MOLD = 120;
export function beam({ W, C, own }) {
  const span = own ? W : MOLD;
  const R = ((span / 2) ** 2 + C * C) / (2 * C);
  const h = R - Math.sqrt(R * R - (W * W) / 4);
  return { R, h, share: (100 * h) / C, slope: (Math.asin(W / 2 / R) * 180) / Math.PI };
}
export function spar({ D, t }) {
  const s = Math.max(0, D - 2 * t), corner = D / 2 - s / Math.SQRT2;
  const area = (Math.PI * D * D) / 4, I = (Math.PI * D ** 4) / 64, broken = corner <= 0.02;
  return { s, corner, share: corner / D, need: D * (0.5 - 0.3 / Math.SQRT2), broken, solid: s === 0,
    saved: broken ? null : (100 * s * s) / area, kept: broken ? null : 100 * (1 - s ** 4 / 12 / I) };
}
export function tiller({ T, L, two }) {
  const F = T / L;
  return { F, each: two ? F / 2 : F, side: two ? 0 : F, T };
}
