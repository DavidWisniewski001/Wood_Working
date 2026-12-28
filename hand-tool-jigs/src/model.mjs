/* Pure models. Inches, pounds, degrees. Inputs in, all outputs out. */
const rad = Math.PI / 180;
/* A board end pushed into a V. a is the full angle of the V, F the push along the board, mu the friction. */
export function vblock({ a, t, F, mu }) {
  const h = (a / 2) * rad, s = Math.sin(h), c = Math.cos(h);
  const N = F / (2 * (s + mu * c)), raw = 2 * N * (mu * c - s);
  return { N, split: N * (c - mu * s), hold: Math.max(0, raw), holds: raw > 0, need: Math.tan(h), stop: t / (2 * Math.tan(h)) };
}
/* Two sticks of length L across a board W wide whose far corner is g out of flat. */
export function winding({ L, W, g }) {
  const angle = Math.asin(g / W);
  return { gap: L * Math.sin(angle), times: L / W, angle: angle / rad, plane: g };
}
/* A box of n equal sides, each leaning t degrees from upright. The board lies flat in the miter box. */
export function hopper({ t, n }) {
  const f = Math.tan(Math.PI / n), across = Math.atan(f * Math.sin(t * rad)) / rad, down = Math.atan(f * Math.cos(t * rad)) / rad;
  return { across, down, top: 90 - across, side: 90 - down };
}
/* Miters for a square frame. e is the error of the stop, w the width of the molding. */
export function miter({ e, w, turned }) {
  const s1 = 45 + e, s2 = turned ? 45 - e : 45 + e, face = w / Math.sin(s1 * rad);
  const sum = s1 + s2, off = sum - 90, other = w / Math.sin(s2 * rad);
  return { s1, s2, sum, off, gap: Math.min(face, other) * 2 * Math.sin((Math.abs(off) / 2) * rad), step: Math.abs(face - other), total: 4 * Math.abs(off) };
}
/* Holes bored by indexing a pin in the last hole. e is the guide's error per move, in 64ths of an inch. */
export const SPACE = 2;
export function bore({ e, h, two }) {
  const moves = h - 1, off = (moves * e) / 64;
  return { moves, at: moves * SPACE + off, off, rock: two ? off : 0 };
}
/* A frame of true lengths W and H leaning d inches out of square. */
export function rack({ W, H, d }) {
  const lean = Math.asin(d / H), long = Math.sqrt(W * W + H * H + 2 * W * H * Math.sin(lean)), short = Math.sqrt(W * W + H * H - 2 * W * H * Math.sin(lean));
  return { long, short, diff: long - short, corner: 90 - Math.abs(lean) / rad, point: Math.atan(Math.min(W, H) / Math.max(W, H)) / rad };
}
export function bevel({ b, T }) {
  return { len: T / Math.sin(b * rad), times: 1 / Math.sin(b * rad), behind: Math.min(T, Math.tan(b * rad) / 32) };
}
