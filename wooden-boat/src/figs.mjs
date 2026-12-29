/* Isometric figures. Each takes the current state and returns SVG markup. Uses the anatomy kit (k) and lathe (G). */
import * as k from "../vendor/anatomy/iso-kit.mjs";
import * as G from "../vendor/anatomy/lathe.mjs";
import * as M from "./model.mjs";

const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg;
const n2 = (v) => v.toFixed(1);
const poly = (pts, P, close = true) => pts.map((p, i) => { const [a, b] = k.iso(p, P); return (i ? "L" : "M") + n2(a) + " " + n2(b); }).join("") + (close ? "Z" : "");
const shade = (d, t) => `<path class="${t > 3 ? "iso-top" : "iso-shade"}"${t > 3 ? "" : ` data-shade="${t}"`} d="${d}"/>`;
const group = (inner, lit, cls = "") => `<g class="iso-solid ${cls}" data-seamless${lit ? " data-lit" : ""}>${inner}</g>`;
const tag = (d, cls) => `<path class="${cls}" d="${d}"/>`;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const range = (n) => Array.from({ length: n }, (_, i) => i);
const box = (x, y, z, w, d, h, P, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 0.8 }, z, h, P, 3, o.bevel ?? 0), o);
const post = (a, b, r, P, o = {}) => { const F = G.frameAlong(a, G.sub3(b, a)), h = G.len3(G.sub3(b, a)); return S(G.prismOf(F, [[-r, -r], [r, -r], [r, r], [-r, r]], 0, h, P), o); };
const pin = (a, b, r, P, o = {}) => { const F = G.frameAlong(a, G.sub3(b, a)); return S(G.disc(0, G.len3(G.sub3(b, a)), r, F, P), o); };
const plate = (b, z, P, r = 6) => `<path class="iso-halo" d="${k.haloOf(b, z - 8, 8, P)}"/>` + k.corners(b, 14).map(([x, y]) => S(k.cylinder(x, y, 5, z - 13, 5, P, 24), { tone: "lo" })).join("") +
  S(k.slabOf(b, z - 8, 8, P, 6, 1.2), { tone: "mid", inner: L(k.sideSeam(b, z - 4, P, 6), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(b, 5), z, P), { tone: "faint" }) +
  L(k.corners(b, 9).map(([x, y]) => k.ring(x, y, 1.8, z, P, 14)).join(""), { tone: "lo" }) + D(k.pointsAt(k.corners(b, 9).map(([x, y]) => [x, y, z]), P));

/* A bent strip: outer and inner edges in the x-z plane, sided from y0 to y1. */
function strip(outer, inner, y0, y1, P, o = {}) {
  const V = G.viewOf(P), sides = [], edges = [], N = outer.length;
  const run = (line, other) => {
    let was = false;
    for (let i = 0; i < N - 1; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      let nx = bz - az, nz = -(bx - ax);
      const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      if ((other[i][0] - ax) * nx + (other[i][1] - az) * nz > 0) { nx = -nx; nz = -nz; }
      const seen = nx * V[0] + nz * V[2] > 1e-6;
      if (seen) {
        sides.push({ z: G.dot3([ax, y0, az], V), d: poly([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], P), t: G.toneOf([nx, 0, nz], P) });
        edges.push(poly([[ax, y0, az], [bx, y0, bz]], P, false));
      }
      if (seen !== was) edges.push(poly([[ax, y0, az], [ax, y1, az]], P, false));
      was = seen;
      if (i === N - 2 && seen) edges.push(poly([[bx, y0, bz], [bx, y1, bz]], P, false));
    }
  };
  run(outer, inner); run(inner, outer);
  for (const i of [0, N - 1]) {
    const a = outer[i], b = inner[i], c = outer[i ? N - 2 : 1];
    let nx = b[1] - a[1], nz = -(b[0] - a[0]);
    if ((c[0] - a[0]) * nx + (c[1] - a[1]) * nz > 0) { nx = -nx; nz = -nz; }
    if (nx * V[0] + nz * V[2] > 1e-6) { sides.push({ z: G.dot3([a[0], y1, a[1]], V), d: poly([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], P), t: G.toneOf([nx, 0, nz], P) }); edges.push(poly([[a[0], y1, a[1]], [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]], P, false)); }
  }
  sides.sort((a, b) => a.z - b.z);
  const front = [...outer, ...[...inner].reverse()].map(([x, z]) => [x, y1, z]);
  return group(sides.map((s) => shade(s.d, s.t)).join("") + shade(poly(front, P), G.toneOf([0, 1, 0], P)) + (o.inner || "") + L(edges.join(""), { tone: o.tone || "hi" }) + `<path class="iso-line iso-edge" data-tone="${o.tone || "hi"}" d="${poly(front, P)}"/>`, o.lit, o.cls);
}

/* 1. Bent frame against ribbands ------------------------------------------------ */
const P1 = k.fitProjection([[-24, 14, -10], [92, 14, -10], [-24, -66, -10], [92, -66, -10], [70, -52, 106], [-9, -52, 106]], 640, 520, { pad: 14, azimuth: 108, elevation: 21 });
const THICK = 2.6, HEEL = 34, A0 = (20 * Math.PI) / 180, FIT = 21, TOTAL = 104;
function framePath(R) { /* centre line of the bundle; returns point and angle at arc length s */
  const turn = ((R >= FIT ? 64 : mix(64, 112, (1 / R - 1 / FIT) / (1 / 4 - 1 / FIT))) * Math.PI) / 180, arc = R * turn;
  return { turn, arc, at(s) {
    if (s <= HEEL) return [4 + s * Math.cos(A0), 6 + s * Math.sin(A0), A0];
    const bx = 4 + HEEL * Math.cos(A0), bz = 6 + HEEL * Math.sin(A0), a = Math.min(turn, (s - HEEL) / R), e = A0 + a;
    let x = bx + R * (Math.sin(e) - Math.sin(A0)), z = bz + R * (Math.cos(A0) - Math.cos(e));
    const rest = s - HEEL - arc;
    if (rest > 0) { x += rest * Math.cos(e); z += rest * Math.sin(e); }
    return [x, z, e];
  } };
}
const off = ([x, z, a], d) => [x + d * Math.sin(a), z - d * Math.cos(a)]; /* + is outboard, the stretched side */
function sAt(path, s0, s1) { const a = HEEL, b = HEEL + path.arc; return [...new Set([s0, ...range(4).map((i) => mix(s0, a, i / 4)), ...range(25).map((i) => mix(a, b, i / 24)), ...range(5).map((i) => mix(b, s1, (i + 1) / 5)), s1].filter((s) => s >= s0 && s <= s1))].sort((x, y) => x - y); }
export function frameFig({ n, R }) {
  const P = P1, m = M.frame({ n, R }), out = [], fit = framePath(FIT), now = framePath(R), half = (M.STOCK * THICK) / 2, V = 14;
  const floor = { x: -24, y: -66, w: 116, d: 80, r: 4 };
  out.push(plate(floor, 0, P, 4));
  out.push(L(range(6).map((i) => k.lineOnTop([-19, -61 + (i + 1) * 10], [87, -61 + (i + 1) * 10], 0, P)).join(""), { tone: "faint" }));
  const side = (path, d0, d1, s0, s1) => { const s = sAt(path, s0, s1); return [s.map((q) => off(path.at(q), d1)), s.map((q) => off(path.at(q), d0))]; };
  const ribS = [20, 38, 52, 68, 84, 99], ribbands = (y0, y1) => ribS.map((s) => { const p = fit.at(s), c = off(p, half + 2.2), t = [Math.cos(p[2]), Math.sin(p[2])], nn = [Math.sin(p[2]), -Math.cos(p[2])];
    const q = (a, b) => [c[0] + t[0] * a + nn[0] * b, c[1] + t[1] * a + nn[1] * b];
    return S(G.prismOf(G.frameOf([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]), [q(-2.4, -2.2), q(2.4, -2.2), q(2.4, 2.2), q(-2.4, 2.2)].map(([x, z]) => [z, x]), y0, y1, P), { tone: "mid" }); }).join("");
  /* keel on blocks */
  for (const y of [-56, -20]) out.push(box(-12, y, 0, 18, 9, 3, P, { tone: "lo" }));
  const keel = (y0, y1) => S(G.prismOf(G.frameOf([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]), [[3, -9], [3, 3], [7, 3], [11, 1], [11, -9]], y0, y1, P), { tone: "mid" });
  out.push(keel(-62, 8));
  /* shores under the ribbands */
  const shore = (s, y) => { const p = off(fit.at(s), half + 4.6), x = p[0] + 12; return S(k.cylinder(x, y, 3.6, 0, 1.4, P, 20), { tone: "lo" }) + pin([x, y, 1.4], [p[0], y, p[1]], 1.5, P, { tone: "mid" }); };
  out.push(shore(68, -46));
  /* mold: two futtocks, a doubling piece, cross spall and post */
  const [mo, mi] = side(fit, -half - 9, half, 6, 101);
  out.push(box(-9, -53, 11, 6, 2.5, 90, P, { tone: "mid" }));
  out.push(strip([[-9, 92], [66, 92]], [[-9, 84], [66, 84]], -53, -50, P, { tone: "mid" }));
  out.push(strip(mo, mi, -56, -53, P, { tone: "mid" }));
  out.push(strip(...side(fit, -half - 7, half - 3, 46, 66), -53, -51, P, { tone: "mid", inner: "" }));
  out.push(D([48, 52, 58, 63].flatMap((s) => [-7, -2].map((d) => { const [x, z] = off(fit.at(s), d); return k.iso([x, -51, z], P); })), { size: 0.7, tone: "hi" }));
  out.push(D([[-6, 90], [-6, 86.5], [60, 90], [60, 86.5]].map(([x, z]) => k.iso([x, -50, z], P)), { size: 0.7, tone: "hi" }));
  out.push(ribbands(-62, -38));
  const bundle = (path, y0, y1, count, lit) => {
    const t = m.t * THICK, gap = count === 2 ? M.KERF * THICK * 0.8 : count === 4 ? 0.25 : 0, tot = t * count + gap * (count - 1), res = [];
    for (let i = 0; i < count; i++) {
      const d0 = -tot / 2 + i * (t + gap), d1 = d0 + t, slip = (d0 + d1) / 2 * path.turn;
      const [o, inn] = side(path, d0, d1, 0, TOTAL - slip);
      let inner = "";
      if (lit) { /* stretched half of each layer, over the bend only */
        const s = range(25).map((q) => HEEL + (path.arc * q) / 24), mid = (d0 + d1) / 2, a = Math.min(1, m.strain / 10);
        inner = `<path class="stretch" style="opacity:${(0.15 + 0.85 * a).toFixed(2)}" d="${poly([...s.map((q) => off(path.at(q), d1)), ...s.map((q) => off(path.at(q), mid)).reverse()].map(([x, z]) => [x, y1, z]), P)}"/>`;
      }
      res.push({ d0, svg: strip(o, inn, y0, y1, P, { tone: lit ? "hi" : "mid", lit, inner }) });
    }
    return res.map((r) => r.svg).join("");
  };
  const w = 1.875 * THICK;
  out.push(bundle(fit, -40, -40 + w, 2, false), ribbands(-40 + w, -22), bundle(fit, -24, -24 + w, 2, false), ribbands(-24 + w, -4));
  /* hot frame being bent now */
  out.push(bundle(now, -4, -4 + w, n, true));
  out.push(ribbands(-4 + w, 8));
  /* heel spikes and clamps on the lower ribbands */
  out.push(D([[7, 7.4], [12, 9.2]].map(([x, z]) => k.iso([x, -4 + w, z], P)), { size: 0.9, tone: "hi" }));
  const clampAt = (s) => { const p = fit.at(s), q = (a, b) => off([p[0] + a * Math.cos(p[2]), p[1] + a * Math.sin(p[2]), p[2]], b), y = -4 + w;
    return strip([q(-1.6, half + 7.5), q(1.6, half + 7.5)], [q(-1.6, -half - 3), q(1.6, -half - 3)], y, y + 2.4, P, { tone: "hi" }) + pin([...q(0, half + 7), 0].slice(0, 0).concat([q(0, half + 7)[0], y + 1, q(0, half + 7)[1]]), [q(0, half + 13)[0], y + 1, q(0, half + 13)[1]], 0.9, P, { tone: "hi" }); };
  out.push(clampAt(26)); if (R >= 17) out.push(clampAt(74), clampAt(93));
  return svg(640, 520, `A steam-bent frame in ${n} layer${n > 1 ? "s" : ""}, bent to a ${R.toFixed(1)} inch radius against the ribbands. The stretched side of each layer is red.`, out);
}
const svg = (w, h, label, body) => k.figureSvg({ width: w, height: h, label, body: body.join("") });

/* 2. Hull, planks and diminish board --------------------------------------------- */
const T = M.STATIONS, LEN = M.LENGTH;
const halfB = k_(T, [1, 17, 34, 47, 56, 60, 59.5, 55, 46, 34]), tuckB = k_(T, [0.6, 5, 12, 20, 26, 28, 27, 24, 20, 14]);
const keelZ = M.curve([0, 46, 95.5, 145, 194, 242, 291, 339, 354, 382, 412, LEN], [70, 42, 27, 18, 11.5, 6.5, 3, 0, 0.5, 38, 52, 62]);
function k_(a, b) { return M.curve(a, b); }
const sheerZ = (x) => { const t = x / LEN; return t < 0.6 ? 104 + 24 * ((0.6 - t) / 0.6) ** 2 : 104 + 9 * ((t - 0.6) / 0.4) ** 2; };
const rake = (x, d) => d * 0.42 * (1 - smooth(x / 120)) - d * 0.32 * smooth((x - 350) / (LEN - 350));
const SEG = 40;
function section(x, G5) {
  const g = M.girthShare(x) * G5, b = halfB(x), want = (b - tuckB(x)) / g;
  const run = (a) => { let sx = 0; const pts = [[0, 0, 0]]; let sz = 0; for (let i = 0; i < SEG; i++) { const th = a * smooth(((i + 0.5) / SEG - 0.22) / 0.6); sx += Math.sin(th) / SEG; sz += Math.cos(th) / SEG; pts.push([sx, sz, th]); } return pts; };
  let lo = 0, hi = 2.2; for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; run(mid)[SEG][0] < want ? (lo = mid) : (hi = mid); }
  const pts = run(lo), zs = sheerZ(x), scale = g;
  const at = (v) => { const q = v * SEG, i = Math.min(SEG - 1, Math.floor(q)), f = q - i, d = mix(pts[i][1], pts[i + 1][1], f) * scale; return [x + rake(x, d), b - mix(pts[i][0], pts[i + 1][0], f) * scale, zs - d]; };
  const end = at(1), th = pts[SEG][2], kz = Math.min(keelZ(x), end[2] - 1), len = Math.hypot(end[1] - 2.5, end[2] - kz);
  const c1 = [end[1] - Math.sin(th) * len * 0.45, end[2] - Math.cos(th) * len * 0.45], c2 = [2.5 + len * 0.02, kz + len * 0.35];
  const low = (v) => { const u = 1 - v, B = [u ** 3, 3 * u * u * v, 3 * u * v * v, v ** 3], y = B[0] * end[1] + B[1] * c1[0] + B[2] * c2[0] + B[3] * 2.5, z = B[0] * end[2] + B[1] * c1[1] + B[2] * c2[1] + B[3] * kz; return [x + rake(x, zs - z), Math.max(2.5, y), z]; };
  return { at, low };
}
const XS = [...new Set([...range(33).map((i) => (LEN * i) / 32), ...T])].sort((a, b) => a - b);
let cacheG = 0, cache = null;
const sections = (g) => (cacheG === g ? cache : ((cacheG = g), (cache = XS.map((x) => section(x, g)))));
const P2 = k.fitProjection([[-16, 176, -30], [470, 176, -30], [-10, -70, -30], [470, -60, 100], [0, 0, 140]], 900, 520, { pad: 14, azimuth: 66, elevation: 27 });
const P2h = k.fitProjection([[-2, 0, 128], [452, -34, 113], [440, 40, 70], [150, 0, -18], [372, 4, -18]], 900, 470, { pad: 6, azimuth: 62, elevation: 21 });
export function hullFig({ n, G: g, th, x: mark }, hero = false) {
  const P = hero ? P2h : P2, out = [], C = sections(g), V = G.viewOf(P), Z0 = -26;
  const floor = { x: -26, y: -74, w: 500, d: hero ? 146 : 256, r: 4 };
  if (!hero) { out.push(plate(floor, Z0, P)); out.push(L(range(12).map((i) => k.lineOnTop([-21, -74 + (i + 1) * 20], [469, -74 + (i + 1) * 20], Z0, P)).join(""), { tone: "faint" })); }
  const up = (s, sign = 1) => (v) => { const p = s.at(v); return [p[0], sign * p[1], p[2]]; };
  const patch = (a, b, c, d, flip = 1) => { let nn = G.cross3(G.sub3(b, a), G.sub3(d, a)); if (nn[1] * flip < 0) nn = G.mul3(nn, -1); return { d: poly([a, b, c, d], P), t: G.toneOf(nn, P), f: G.dot3(nn, V) }; };
  /* far side, seen from inside */
  { const q = []; for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < 5; j++) { const A = up(C[i], -1), B = up(C[i + 1], -1); q.push(patch(A(j / 5), B(j / 5), B((j + 1) / 5), A((j + 1) / 5), 1)); }
    out.push(group(q.map((f) => shade(f.d, Math.max(0, f.t - 1))).join("") + L(range(XS.length).filter((i) => i % 2 === 0).map((i) => poly(range(9).map((j) => up(C[i], -1)(j / 8)), P, false)).join(""), { tone: "lo" }) + L(poly(C.map((s) => up(s, -1)(0)), P, false), { tone: "hi" }))); }
  /* cross spalls on the molds */
  for (const i of range(8).map((q) => XS.indexOf(T[q + 1]))) { const a = up(C[i], -1)(0.09), b = up(C[i], 1)(0.09); out.push(box(a[0] - 1.6, a[1], a[2] - 3, 3.2, b[1] - a[1], 4, P, { tone: "mid", r: 0.2 })); }
  /* keel blocks, ballast keel */
  if (!hero) for (const x of [150, 232, 318]) for (const [z, w] of [[Z0, 26], [Z0 + 4, 20]]) out.push(box(x - w / 2, -14, z, w, 28, 4, P, { tone: "lo" }));
  const kx = range(13).map((i) => mix(128, 356, i / 12)), top = kx.map((x) => [x + rake(x, 90), keelZ(x)]), bot = kx.map((x, i) => [x + (i === 0 ? 8 : i === 12 ? 8 : 0) + rake(x, 90), i === 0 ? keelZ(x) - 1 : mix(keelZ(x), -18, smooth((x - 122) / 70))]);
  out.push(strip(top, bot, -3.2, 3.2, P, { tone: "mid", inner: L(poly(kx.map((x, i) => [mix(top[i][0], bot[i][0], 0.3), 3.2, mix(top[i][1], bot[i][1], 0.3)]), P, false), { tone: "lo" }) + D(kx.slice(2, 11).map((x, i) => k.iso([x, 3.2, mix(top[i + 2][1], bot[i + 2][1], 0.16)], P)), { size: 0.7, tone: "mid" }) }));
  /* near side below the tuck: frames and ribbands, not planked yet */
  { const q = []; for (let i = 0; i < XS.length - 1; i++) for (let j = 0; j < 5; j++) q.push(patch(C[i].low(j / 5), C[i + 1].low(j / 5), C[i + 1].low((j + 1) / 5), C[i].low((j + 1) / 5)));
    const line = (v) => poly(C.map((s) => s.low(v)), P, false);
    out.push(group(q.map((f) => shade(f.d, Math.max(0, f.t - 2))).join("") + L(XS.map((x, i) => poly(range(7).map((j) => C[i].low(j / 6)), P, false)).join(""), { tone: "mid" }) + L([0.25, 0.5, 0.75].map(line).join(""), { tone: "lo" }) + L(line(1) + poly(range(7).map((j) => C[0].low(j / 6)), P, false), { tone: "hi" }), false, "bare")); }
  /* planks */
  const litOne = Math.floor(n / 2), mi = Math.max(0, XS.findIndex((x) => x >= mark)), quads = range(n).map((j) => {
    let body = ""; const v0 = j / n, v1 = (j + 1) / n, sub = 2;
    for (let i = 0; i < XS.length - 1; i++) for (let s = 0; s < sub; s++) { const a = mix(v0, v1, s / sub), b = mix(v0, v1, (s + 1) / sub), f = patch(C[i].at(a), C[i + 1].at(a), C[i + 1].at(b), C[i].at(b)); body += shade(f.d, f.t); }
    const seam = (v) => poly(C.map((c) => c.at(v)), P, false);
    return group(body + L(seam(v0) + (j === n - 1 ? seam(v1) : ""), { tone: j === 0 || j === litOne || j === litOne + 1 ? "hi" : "mid" }), j === litOne);
  });
  out.push(...quads);
  out.push(L(poly(range(13).map((j) => C[0].at(j / 12)), P, false) + poly(C.map((c) => c.at(1)), P, false), { tone: "hi" }));
  /* fastenings, two per plank on every other frame */
  out.push(D(range(XS.length).filter((i) => i % 2 && i > 1 && i < XS.length - 2).flatMap((i) => range(n).flatMap((j) => [0.3, 0.7].map((f) => k.iso(C[i].at((j + f) / n), P)))), { size: 0.45, tone: "mid" }));
  /* transom */
  { const c = C[XS.length - 1], e = [...range(13).map((j) => c.at(j / 12)), ...range(7).map((j) => c.low((j + 1) / 7))], ring = [...e, ...[...e].reverse().map(([a, b, z]) => [a, -b, z])];
    out.push(group(shade(poly(ring, P), 1) + L([0.3, 0.6].map((v) => { const p = c.at(v); return poly([p, [p[0], -p[1], p[2]]], P, false); }).join(""), { tone: "lo" }) + `<path class="iso-line iso-edge" data-tone="hi" d="${poly(ring, P)}"/>`)); }
  /* sheer line cap */
  out.push(L(poly(C.map((c) => c.at(0)), P, false), { tone: "hi" }));
  if (hero) return svg(900, 470, "A wooden hull on the building stocks, planked from the sheer down to the tuck.", out);
  /* shores */
  for (const x of [120, 210, 300]) { const c = section(x, g), p = c.at(0.97); out.push(pin([p[0] + 3, p[1] + 26, Z0 + 1.5], [p[0], p[1] + 1.4, p[2] - 1], 1.7, P, { tone: "mid" }), S(k.cylinder(p[0] + 3, p[1] + 26, 5, Z0, 1.5, P, 20), { tone: "lo" })); }
  /* marked place on the hull */
  { const c = section(mark, g); out.push(`<path class="iso-line mark" d="${poly(range(25).map((j) => c.at(j / 24)), P, false)}"/>`); out.push(D([k.iso(c.at(litOne / n), P), k.iso(c.at((litOne + 1) / n), P)], { size: 1.8, tone: "hi" })); }
  /* diminish board, drawn eight times over */
  const by = 106, bw = 58, bz = -10;
  for (const x of [30, 220, 412]) { out.push(box(x - 3, by + 4, Z0, 6, 5, 12, P, { tone: "lo" }), box(x - 3, by + bw - 9, Z0, 6, 5, 12, P, { tone: "lo" }), box(x - 4, by - 1, Z0 + 12, 8, bw + 2, 2.4, P, { tone: "lo" })); }
  out.push(S(k.slabOf({ x: -10, y: by, w: LEN + 20, d: bw, r: 0.6 }, bz - 2, 5, P, 2, 0.6), { tone: "hi" }));
  const zt = bz + 3, wy = (x) => by + 8 * M.planks({ n, G: g, th, x }).wx, xs = range(49).map((i) => (LEN * i) / 48);
  out.push(tag(poly([[0, by, zt], ...xs.map((x) => [x, wy(x), zt]), [LEN, by, zt]], P), "ideal"));
  out.push(L(T.map((x) => k.segment([x, by, zt], [x, by + bw, zt], P)).join(""), { tone: "lo" }));
  out.push(L(poly(xs.map((x) => [x, wy(x), zt]), P, false), { tone: "hi" }));
  out.push(D(T.map((x) => k.iso([x, wy(x), zt], P)), { size: 1.3, tone: "hi" }));
  T.forEach((x, i) => out.push(k.faceTextSvg(k.topMatrix([x + 3, by + bw - 3], zt, P, "x"), i === 0 ? "stem" : i === 9 ? "" : String(i), { size: 8.5, tone: "hi" })));
  out.push(k.faceTextSvg(k.topMatrix([LEN - 34, by + bw - 3], zt, P, "x"), "transom", { size: 8.5, tone: "hi" }));
  out.push(`<path class="iso-line mark" d="${k.segment([mark, by, zt], [mark, wy(mark), zt], P)}"/>`, D([k.iso([mark, by, zt], P), k.iso([mark, wy(mark), zt], P)], { size: 1.8, tone: "hi" }));
  return svg(900, 520, `A hull with ${n} planks a side between the sheer and the tuck. In front lies the diminish board with the plank width marked at each station.`, out);
}

/* 3. Deck beams from one mold ------------------------------------------------------ */
const EX = 2, P3 = k.fitProjection([[-84, 66, -60], [84, 66, -60], [-60, -238, -10], [84, -240, -56], [0, -238, 14]], 760, 500, { pad: 14, azimuth: 62, elevation: 30 });
const halfDeck = (d) => 66 * (1 - Math.max(0, d / 232) ** 2.3), dOf = (W) => 232 * Math.max(0, 1 - W / 132) ** (1 / 2.3);
export function beamFig({ W, C, own }) {
  const P = P3, out = [], Z0 = -48;
  out.push(plate({ x: -84, y: -240, w: 168, d: 306, r: 5 }, Z0, P));
  const m = M.beam({ W, C, own }), R1 = M.beam({ W: 120, C, own: false }).R, dl = dOf(W);
  const arc = (w, c, hang = 0) => { const r = own ? ((w / 2) ** 2 + c * c) / (2 * c) : R1; return range(25).map((i) => { const x = mix(-w / 2, w / 2, i / 24); return [x, (Math.sqrt(r * r - x * x) - Math.sqrt(r * r - (w * w) / 4)) * EX + hang]; }); };
  const ds = range(12).map((i) => i * 20).filter((d) => Math.abs(d - dl) > 11), xs = range(41).map((i) => (232 * i) / 40);
  /* keelson and floor blocks */
  for (const d of [30, 110, 190]) out.push(box(-12, -d - 6, Z0, 24, 12, 6, P, { tone: "lo" }));
  out.push(box(-3, -238, Z0 + 6, 6, 7, 42, P, { tone: "mid" }), box(-5, -230, Z0 + 6, 10, 230, 7, P, { tone: "lo" }));
  /* topsides: far (left) seen inside, then beams, then near side */
  const wall = (sign) => { const V = G.viewOf(P), q = [], foot = (d) => sign * halfDeck(d) * (0.93 - 0.35 * (d / 232)), low = -30;
    for (let i = 0; i < 40; i++) { const a = xs[i], b = xs[i + 1], A = [sign * halfDeck(a), -a, 0], B = [sign * halfDeck(b), -b, 0], A2 = [foot(a), -a, low], B2 = [foot(b), -b, low]; let nn = G.cross3(G.sub3(B, A), G.sub3(A2, A)); if (G.dot3(nn, V) < 0) nn = G.mul3(nn, -1); q.push(shade(poly([A, B, B2, A2], P), G.toneOf(nn, P))); }
    const ln = (f) => poly(xs.map((d) => [mix(sign * halfDeck(d), foot(d), f), -d, low * f]), P, false);
    return group(q.join("") + L([0.2, 0.4, 0.6, 0.8].map(ln).join(""), { tone: "lo" }) + L(ln(0) + ln(1) + poly([[sign * 66, 0, 0], [foot(0), 0, low]], P, false) + poly([[0, -232, 0], [foot(232), -232, low]], P, false), { tone: "hi" })); };
  const heads = (sign) => ds.concat(dl).sort((a, b) => b - a).filter((d) => halfDeck(d) > 8).map((d) => box(sign * (halfDeck(d) - 3) - 1.5, -d - 5.4, -17, 3, 2.4, 17, P, { tone: "mid", r: 0.2 })).join("");
  const clamp = (sign) => { const f = (d) => sign * Math.max(0.5, halfDeck(d) - 6), V = xs; return group(V.slice(0, -1).map((a, i) => { const b = V[i + 1]; return shade(poly([[f(a), -a, -7], [f(b), -b, -7], [f(b), -b, -14], [f(a), -a, -14]], P), 2) + shade(poly([[f(a), -a, -7], [f(b), -b, -7], [f(b) + sign * 3, -b, -7], [f(a) + sign * 3, -a, -7]], P), 4); }).join("") + L(poly(V.map((d) => [f(d), -d, -7]), P, false) + poly(V.map((d) => [f(d), -d, -14]), P, false) + poly(V.map((d) => [f(d) + sign * 3, -d, -7]), P, false) + poly([[f(0), 0, -7], [f(0), 0, -14]], P, false), { tone: "mid" })); };
  out.push(wall(-1), heads(-1), clamp(-1));
  out.push(heads(1), clamp(1));
  /* beams from the bow aft */
  const all = [...ds.map((d) => ({ d, w: 2 * halfDeck(d) })), { d: dl, w: W, lit: true }].filter((b) => b.lit || b.w > (own ? Math.max(14, 2.6 * C) : 14)).sort((a, b) => b.d - a.d);
  for (const b of all) { const line = arc(b.w, C, 0); out.push(strip(line, line.map(([x, z]) => [x * (1 - (7 / 30) * (0.09 + 0.38 * (b.d / 232))), z - 7]), -b.d - 2.6, -b.d + 2.6, P, { tone: b.lit ? "hi" : "mid", lit: b.lit, inner: "" }));
    out.push(D([-1, 1].map((s) => k.iso([s * (b.w / 2 - 3.4), -b.d + 2.6, line[1][1] - 3], P)), { size: 0.8, tone: "hi" })); }
  out.push(wall(1));
  /* batten along the middle of the deck */
  { const pts = all.map((b) => [0, -b.d, arc(b.w, C)[12][1] + 0.6]); const e = (dx, dz) => pts.map(([x, y, z]) => [x + dx, y, z + dz]);
    out.push(group(shade(poly([...e(-1.6, 1.4), ...e(1.6, 1.4).reverse()], P), 4) + shade(poly([...e(1.6, 1.4), ...e(1.6, 0).reverse()], P), 1) + L(poly([...e(-1.6, 1.4), ...e(1.6, 1.4).reverse()], P) + poly(e(1.6, 0), P, false), { tone: "hi" }))); }
  /* stem head */
  out.push(box(-3, -238, -3, 6, 7, 12, P, { tone: "mid" }));
  /* the mold on two horses */
  for (const x of [-42, 42]) out.push(box(x - 3, 27, Z0, 6, 4, 20, P, { tone: "lo" }), box(x - 3, 43, Z0, 6, 4, 20, P, { tone: "lo" }), box(x - 4, 25, Z0 + 20, 8, 24, 3, P, { tone: "lo" }));
  out.push(box(-64, 33, Z0 + 23, 128, 8, 2.4, P, { tone: "mid" }));
  const mw = own ? W : 120, a = arc(mw, C, 0), mz = Z0 + 34.5, y0 = 35, y1 = 38;
  const mo = a.map(([x, z]) => [x, z + mz]), mi = a.map(([x]) => [x, mz - 9]);
  let inner = "";
  if (!own) { const w = Math.min(W, 120), z = (x) => (Math.sqrt(R1 * R1 - x * x) - Math.sqrt(R1 * R1 - 3600)) * EX + mz, q = range(25).map((i) => mix(-w / 2, w / 2, i / 24)); inner = tag(poly([...q.map((x) => [x, y1, z(x)]), ...q.map((x) => [x, y1, z(w / 2)]).reverse()], P), "ideal") + `<path class="iso-line mark" d="${poly([[-w / 2, y1, z(w / 2)], [w / 2, y1, z(w / 2)]], P, false)}"/>` + L(poly([[-w / 2, y1, z(w / 2)], [-w / 2, y1, mz - 9]], P, false) + poly([[w / 2, y1, z(w / 2)], [w / 2, y1, mz - 9]], P, false), { tone: "lo" }); }
  else { const e = a[0][1] + mz; inner = tag(poly([...mo.map(([x, z]) => [x, y1, z]), ...mo.map(([x]) => [x, y1, e]).reverse()], P), "ideal"); }
  out.push(strip(mo, mi, y0, y1, P, { tone: "hi", inner }));
  return svg(760, 500, `Deck beams laid across a hull from amidships to the bow. The beam that is ${(W / 12).toFixed(1)} feet long is red. The beam mold stands on two horses in front.`, out);
}

/* 4. Hollow spar --------------------------------------------------------------------- */
const P4 = k.fitProjection([[-150, 30, -8], [110, 40, -8], [-150, -34, -8], [110, -34, -8], [96, 0, 90], [-150, 0, 96]], 760, 480, { pad: 14, azimuth: 36, elevation: 24 });
export function sparFig({ D: dia, t }) {
  const P = P4, q = 7.4, r = (dia * q) / 2, m = M.spar({ D: dia, t }), s = (m.s * q) / 2, zc = 54, out = [], F = G.frameOf([0, 0, zc], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  out.push(plate({ x: -156, y: -40, w: 262, d: 84, r: 5 }, -8, P));
  out.push(L(range(5).map((i) => k.lineOnTop([-151, -26 + i * 14], [101, -26 + i * 14], -8, P)).join(""), { tone: "faint" }));
  for (const x of [-126, -34, 52]) { const top = zc - r - 3; for (const y of [-26, 22]) out.push(post([x, y * 1.05, -8], [x, y * 0.62, top - 5], 2.2, P, { tone: "mid" })); out.push(box(x - 2, -24, 10, 4, 48, 5, P, { tone: "lo" }), box(x - 5, -30, top - 5, 10, 60, 8, P, { tone: "mid", bevel: 0.8 })); out.push(D([[-22], [22]].map(([y]) => k.iso([x, y, top + 3], P)), { size: 0.7, tone: "mid" })); }
  const sq = [[-r, -r], [r, -r], [r, r], [-r, r]], ngon = (n) => range(n).map((i) => { const a = (Math.PI * 2 * (i + 0.5)) / n, c = r / Math.cos(Math.PI / n); return [c * Math.cos(a), c * Math.sin(a)]; });
  const cl = [-142, -104, -72], bar = (x, z) => box(x - 4, -r - 14, z, 8, r * 2 + 28, 6, P, { tone: "mid", bevel: 0.6 });
  for (const x of cl) out.push(bar(x, zc - r - 6.2), pin([x, -r - 8, zc - r - 11], [x, -r - 8, zc + r + 15], 1.2, P, { tone: "mid" }));
  const seams = (x0, x1, y) => L(k.segment([x0, y, zc + r - t * q], [x1, y, zc + r - t * q], P) + k.segment([x0, y, zc - r + t * q], [x1, y, zc - r + t * q], P), { tone: "mid" });
  out.push(S(G.prismOf(F, sq, -150, -46, P), { tone: "hi", inner: m.solid ? "" : seams(-150, -46, r) }));
  for (const x of cl) out.push(box(x - 9, -r + 2, zc + r, 18, 2 * r - 4, 2, P, { tone: "lo", r: 0.3 }), bar(x, zc + r + 2.2), pin([x, r + 8, zc - r - 11], [x, r + 8, zc + r + 15], 1.2, P, { tone: "mid" }), ...[-1, 1].map((e) => S(k.cylinder(x, e * (r + 8), 2.8, zc + r + 8.2, 2.6, P, 6), { tone: "hi" })));
  out.push(S(G.prismOf(F, ngon(8), -46, 0, P), { tone: "hi" }));
  out.push(S(G.prismOf(F, ngon(16), 0, 36, P), { tone: "hi" }));
  const steps = 72, disc = range(steps).map((i) => [r * Math.cos((i * 2 * Math.PI) / steps), r * Math.sin((i * 2 * Math.PI) / steps)]);
  out.push(S(G.disc(36, 96, r, F, P), { tone: "hi" }));
  /* the cut end */
  const X = 96, e = (y, z) => [X, y, zc + z], dc = poly(disc.map(([y, z]) => e(y, z)), P), sqd = poly([e(-s, -s), e(s, -s), e(s, s), e(-s, s)], P);
  out.push(`<defs><clipPath id="endc"><path d="${dc}"/></clipPath><clipPath id="endv"><path d="${sqd}"/></clipPath></defs>`);
  const z1 = r - t * q, ch = Math.sqrt(Math.max(0, r * r - z1 * z1));
  if (!m.solid) {
    const deep = 60, b = (y, z) => [X - deep, y, zc + z];
    out.push(`<g clip-path="url(#endc)"><path class="void" d="${sqd}"/><g clip-path="url(#endv)">${tag(poly([e(-s, -s), e(-s, s), b(-s, s), b(-s, -s)], P), "void1")}${tag(poly([e(-s, -s), e(s, -s), b(s, -s), b(-s, -s)], P), "void2")}${L(poly([e(-s, -s), b(-s, -s)], P, false), { tone: "mid" })}</g><path class="iso-line iso-edge" data-tone="hi" d="${sqd}"/></g>`);
    out.push(L(k.segment(e(-ch, z1), e(-Math.min(s, ch), z1), P) + k.segment(e(Math.min(s, ch), z1), e(ch, z1), P) + k.segment(e(-ch, -z1), e(-Math.min(s, ch), -z1), P) + k.segment(e(Math.min(s, ch), -z1), e(ch, -z1), P), { tone: "mid" }));
    out.push(`<path class="iso-line limit" d="${poly(disc.map(([y, z]) => e(y * 0.6, z * 0.6)), P)}"/>`);
    if (!m.broken) for (const [a, c] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const w = r / Math.SQRT2; out.push(`<path class="iso-line mark wide" d="${k.segment(e(a * s, c * s), e(a * w, c * w), P)}"/>`); }
  }
  out.push(L(dc, { tone: "hi" }));
  return svg(760, 480, `A spar on horses: square staves in clamps at the far end, then eight sides, sixteen sides and round. The cut end shows ${m.solid ? "solid wood" : "a square hollow inside the round"}.`, out);
}

/* 5. Rudder stock and tiller ------------------------------------------------------------ */
const P5 = k.fitProjection([[-90, 62, -8], [170, 62, -8], [-90, -58, -8], [170, -58, -8], [0, 0, 150], [160, 40, 130]], 760, 520, { pad: 12, azimuth: 50, elevation: 25 });
export function tillerFig({ T: torque, L: len, two }) {
  const P = P5, m = M.tiller({ T: torque, L: len, two }), out = [], shift = (m.side / 200) * 9, deck = 84, zt = 128, arm = 9 + len * 1.25;
  out.push(plate({ x: -92, y: -58, w: 264, d: 120, r: 6 }, 0, P));
  const lean = (z) => (shift * (z - 8)) / (deck + 14 - 8);
  const weight = (x, sgn) => { const F = m.each, r = 3.1 * Math.cbrt(F), h = r * 1.15, y = sgn * 45, top = sgn > 0 ? 66 : 32, o = [];
    o.push(L(k.segment([x, y, zt], [x, y, top + 5], P), { tone: "hi", className: "cord" }));
    o.push(S(k.cylinder(x, y, r, top - h, h, P, 48, 0.6), { tone: "hi", lit: true, inner: L(k.sideArc(x, y, r, top - h * 0.2, P) + k.sideArc(x, y, r, top - h * 0.8, P), { tone: "lo" }) }), S(k.cylinder(x, y, Math.min(1.8, r * 0.5), top, 5, P, 14), { tone: "hi" }));
    return o.join(""); };
  const pulley = (x, sgn) => { const y = sgn * 41, F = G.frameAlong([x, y, zt - 4], [1, 0, 0]);
    return box(x - 4, sgn > 0 ? 24 : -30, deck + 4, 8, 6, 3, P, { tone: "mid" }) + post([x, sgn * 27, deck + 7], [x, sgn * 38, zt - 5], 1.5, P, { tone: "mid" }) + S(G.disc(-1.6, 1.6, 4, F, P), { tone: "hi" }) + L(G.circleOf(F, 1.6, 2.6, P), { tone: "lo" }) + D([k.iso([x + 1.6, y, zt - 4], P)], { size: 0.8, tone: "hi" }); };
  const cord = (x, sgn) => L(k.segment([x, sgn * 3 + lean(zt), zt], [x, sgn * 41, zt], P) + poly([[x, sgn * 41, zt], [x, sgn * 44, zt - 1.2], [x, sgn * 45, zt - 4]], P, false), { tone: "hi", className: "cord" });
  if (two) out.push(weight(-arm, -1));
  const legs = [[-70, -24], [-70, 24], [150, -24], [150, 24]].sort((a, b) => k.depthOf([...a, 0], P) - k.depthOf([...b, 0], P));
  const leg = ([x, y]) => S(k.cylinder(x, y, 6, 0, 2.5, P, 24), { tone: "lo" }) + S(k.cylinder(x, y, 3.2, 2.5, deck - 7.5, P, 24), { tone: "mid", crease: "none" }) + S(k.cylinder(x, y, 5, deck - 5, 2, P, 24), { tone: "mid" });
  const near = legs[3]; legs.slice(0, 3).forEach((l) => out.push(leg(l)));
  /* heel bearing, blade, stock below the deck */
  out.push(box(-12, -10, 0, 24, 20, 5, P, { tone: "mid", r: 2, bevel: 0.6 }), D([[-8, -6], [8, -6], [-8, 6], [8, 6]].map(([x, y]) => k.iso([x, y, 5], P)), { size: 0.8 }));
  const blade = [[-5, 70], [-22, 68], [-42, 56], [-56, 36], [-58, 14]], low = [[-5, 12], [-22, 12], [-42, 12], [-54, 12], [-58, 12]];
  out.push(strip(blade, low, -2, 2, P, { tone: "mid", inner: L([[31, -56.4], [50, -46.2]].map(([z, x]) => k.segment([-5, 2, z], [x, 2, z], P)).join(""), { tone: "faint" }) }));
  out.push(S(k.cylinder(0, 0, 6.5, 5, 4, P, 28), { tone: "mid" }));
  out.push(pin([0, 0, 9], [0, lean(deck), deck], 4, P, { tone: "hi" }));
  for (const z of [24, 58]) out.push(box(-24, 1.8, z, 26, 1.6, 5, P, { tone: "mid", r: 0.5 }), D([-20, -14, -8].map((x) => k.iso([x, 3.4, z + 2.5], P)), { size: 0.7, tone: "hi" }));
  out.push(leg(near));
  out.push(S(k.slabOf({ x: -82, y: -30, w: 246, d: 60, r: 3 }, deck - 3, 7, P, 4, 1), { tone: "mid", inner: L(k.sideSeam({ x: -82, y: -30, w: 246, d: 60, r: 3 }, deck, P, 4), { tone: "faint" }) }));
  const z = deck + 4;
  out.push(L(range(5).map((i) => k.lineOnTop([-82, -20 + i * 10], [164, -20 + i * 10], z, P)).join(""), { tone: "faint" }));
  if (two) out.push(pulley(-arm, -1), cord(-arm, -1));
  /* upper bearing: a casting that slides, with springs either side against fixed stops */
  const y0 = lean(z), spr = (a, b) => k.coil(a, b, [0, z + 6], 3.4, 5, "y", P);
  out.push(box(-9, -24, z, 18, 4, 12, P, { tone: "mid", r: 0.5 }));
  { const c = spr(-20, y0 - 9); out.push(L(c.back, { tone: "lo" }), L(c.front, { tone: "hi" })); }
  out.push(S(k.slabOf({ x: -11, y: y0 - 9, w: 22, d: 18, r: 4 }, z, 11, P, 5, 0.8), { tone: "hi", lit: shift > 0.4 }), D([[-7, -5], [7, -5], [-7, 5], [7, 5]].map(([x, y]) => k.iso([x, y + y0, z + 11], P)), { size: 0.8, tone: "hi" }));
  { const c = spr(y0 + 9, 20); out.push(L(c.back, { tone: "lo" }), L(c.front, { tone: "hi" })); }
  out.push(box(-9, 20, z, 18, 4, 12, P, { tone: "mid", r: 0.5 }));
  { const st = { x: 14, y: -16, w: 7, d: 32, r: 0.6 }, tk = k.topTicks(-14, 14, 2, 5, 14.6, z + 0.8, [2.4, 4.4], P, "y"); out.push(S(k.slabOf(st, z, 0.8, P, 2), { tone: "lo" }), L(tk.minor, { tone: "mid" }), L(tk.major, { tone: "hi" })); const w = k.iso([12, y0, z + 1], P); out.push(`<path class="iso-line mark wide" d="${k.segment([11, y0, z + 1], [19.5, y0, z + 1], P)}"/>`); }
  const tl = (x0, x1) => S(k.slabOf({ x: Math.min(x0, x1), y: lean(zt) - 2.4, w: Math.abs(x1 - x0), d: 4.8, r: 1.4 }, zt - 2.4, 4.8, P, 3, 0.5), { tone: "hi" });
  out.push(pin([0, y0, z + 11], [0, lean(zt - 5), zt - 5], 4, P, { tone: "hi" }));
  if (two) out.push(tl(-arm - 2, -6));
  out.push(S(k.cylinder(0, lean(zt), 7.5, zt - 5, 10, P, 32, 0.8), { tone: "hi", inner: L(k.knurl(0, lean(zt), 7.5, zt - 5, zt - 2, 30, P), { tone: "lo" }) }), S(k.cylinder(0, lean(zt), 3.4, zt + 5, 3, P, 6), { tone: "hi" }));
  out.push(tl(6, arm + 2), S(k.cylinder(arm, lean(zt), 1.6, zt + 2.4, 3, P, 14), { tone: "hi" }));
  if (two) out.push(S(k.cylinder(-arm, lean(zt), 1.6, zt + 2.4, 3, P, 14), { tone: "hi" }));
  out.push(pulley(arm, 1), cord(arm, 1), weight(arm, 1));
  return svg(760, 520, `A rudder stock turned by a tiller ${len.toFixed(0)} inches long. ${two ? "Two cords pull opposite ways, each with" : "One cord pulls it sideways with"} ${m.each.toFixed(1)} pounds.`, out);
}

/* 6. Other boats named in the book. Shapes are typical of each type and made up for this lesson. x runs aft, L = 300. */
const BL = 300, U = [0, 0.15, 0.35, 0.55, 0.8, 1];
export const BOATS = {
  sloop: { b: [0, 21, 35, 39, 32, 19], k: [44, 24, 10, 6, 20, 47], f: 62, bow: 16, aft: 6, e: 1.75, rb: 42, rs: 34, n: 15, frames: "bent", deck: [[0.36, 0.62, 13, 11], [0.66, 0.86, 11]],
    keel: [[[95, 14], [205, 9], [222, 14], [206, -34], [128, -28]], [[128, -28], [206, -34], [203, -46], [136, -42]]], rudder: [[222, 14], [240, 24], [232, -30], [206, -36]], masts: [[112, 390]], sails: [[[118, 92], [226, 88], [115, 384]], [[108, 330], [6, 86], [106, 92]]] },
  friendship: { b: [0, 25, 40, 44, 36, 24], k: [40, 14, 6, 2, 8, 40], f: 56, bow: 26, aft: 8, e: 2.7, rb: 20, rs: 30, n: 13, frames: "bent", deck: [[0.34, 0.55, 14, 10], [0.6, 0.88, 14]],
    keel: [[[60, 12], [244, 6], [240, -24], [120, -12]]], rudder: [[245, 8], [264, 20], [262, -20], [240, -24]], well: [246, 40], stones: [[100, 200, 9]], masts: [[84, 262]], sprit: [[0, 82], [-62, 98]], sails: [[[90, 86], [286, 88], [214, 330], [88, 236]], [[80, 236], [-34, 92], [74, 88]]], gaff: [[88, 238], [218, 334]], boom: [[88, 84], [290, 86]] },
  catboat: { b: [0, 38, 55, 60, 54, 42], k: [22, 8, 2, 0, 6, 16], f: 46, bow: 22, aft: 5, e: 2.7, rb: 6, rs: 4, n: 12, frames: "bent", deck: [[0.2, 0.46, 24, 11], [0.5, 0.9, 26]],
    keel: [[[40, 8], [270, 10], [276, -8], [60, -2]]], board: [[108, 6], [172, 6], [178, -34], [140, -40]], trunk: [100, 176, 32], rudder: [[300, 46], [318, 43], [334, 8], [330, -8], [292, -8]], masts: [[26, 300, 3.4]], sails: [[[32, 78], [330, 82], [250, 356], [30, 236]]], gaff: [[30, 238], [254, 360]], boom: [[30, 76], [334, 80]] },
  ketch: { b: [0, 22, 37, 41, 35, 23], k: [44, 20, 9, 5, 16, 45], f: 60, bow: 18, aft: 8, e: 2.1, rb: 38, rs: 26, n: 15, frames: "bent", deck: [[0.32, 0.58, 13, 11], [0.64, 0.8, 12]],
    keel: [[[70, 16], [228, 9], [222, -14], [110, -10]], [[110, -10], [222, -14], [219, -24], [120, -20]]], board: [[122, -16], [196, -19], [196, -58], [168, -66]], trunk: [116, 200, 58], rudder: [[230, 9], [250, 22], [246, -16], [222, -16]], masts: [[98, 358], [236, 250]], sails: [[[103, 90], [208, 88], [101, 352]], [[240, 92], [306, 92], [238, 246]], [[95, 300], [2, 86], [92, 90]]] },
  power: { b: [0, 28, 40, 43, 42, 38], k: [26, 10, 4, 2, 7, 13], f: 48, bow: 30, aft: 2, e: 3, rb: 22, rs: 0, n: 13, frames: "bent", deck: [[0.26, 0.42, 22, 13], [0.46, 0.94, 30]], shelter: [96, 150],
    keel: [[[50, 10], [262, 9], [262, -14], [90, -6]]], rudder: [[284, 12], [300, 12], [300, -14], [284, -14]], floors: [0.5, 0.62, 0.74, 0.86], engine: [136, 172], shaft: [[172, 14], [274, -3]] },
  pinky: { b: [0, 30, 41, 43, 34, 0.5], k: [30, 8, 3, 1, 5, 26], f: 58, bow: 22, aft: 24, e: 2.3, rb: 24, rs: 20, n: 13, frames: "sawn", deck: [[0.6, 0.72, 12, 9], [0.76, 0.88, 11]],
    keel: [[[40, 10], [276, 6], [276, -8], [56, -4]]], keelson: [52, 262], rudder: [[279, 28], [296, 34], [294, -6], [276, -8]], masts: [[70, 290], [168, 308]], sprit: [[0, 82], [-56, 98]], sails: [[[74, 84], [158, 84], [146, 262], [72, 232]], [[172, 84], [318, 92], [252, 322], [170, 246]], [[66, 236], [-34, 92], [60, 84]]], gaff: [[72, 234], [148, 265]], gaff2: [[170, 248], [254, 326]], boom: [[172, 82], [322, 90]] },
  rowboat: { b: [0, 28, 41, 44, 35, 23], k: [14, 5, 1, 0, 4, 12], f: 34, bow: 20, aft: 9, e: 2.3, rb: 8, rs: 10, n: 8, frames: "bent", lap: true, thwarts: [0.24, 0.48, 0.72, 0.9], keel: [[[22, 5], [282, 9], [282, -3], [30, -3]]], oars: true },
  dory: { b: [0, 26, 42, 46, 32, 9], k: [16, 7, 2, 0, 5, 16], f: 38, bow: 28, aft: 20, chine: 0.6, rb: 46, rs: 40, n: 4, frames: "knee", thwarts: [0.24, 0.5, 0.74], lap: true, stones: [[118, 182, 5]], board: [[92, 6], [142, 4], [146, -30], [110, -32]], trunk: [88, 146, 24], rudder: [[297, 54], [312, 50], [294, -6], [254, -4], [260, 16]], masts: [[78, 218, 2]], sails: [[[82, 66], [214, 66], [80, 212]]], boom: [[80, 64], [216, 64]] },
  skiff: { b: [0, 28, 42, 46, 42, 34], k: [13, 6, 1, 0, 5, 11], f: 32, bow: 15, aft: 5, chine: 0.82, rb: 14, rs: 8, n: 3, frames: "knee", thwarts: [0.2, 0.5, 0.86], board: [[104, 6], [152, 4], [156, -32], [122, -34]], trunk: [100, 156, 24], rudder: [[300, 38], [315, 34], [320, -12], [290, -12]], masts: [[62, 212, 2]], sails: [[[66, 56], [206, 58], [176, 176], [64, 196]]], gaff: [[62, 92], [178, 178]] },
};
for (const q of Object.values(BOATS)) { const at = U.map((u) => u * BL); q.B = M.curve(at, q.b); q.K = M.curve(at, q.k); }
export function boatFig({ id, open }) {
  const Q = BOATS[id], out = [], sheer = (x) => { const t = x / BL; return Q.f + (t < 0.6 ? Q.bow * ((0.6 - t) / 0.6) ** 2 : Q.aft * ((t - 0.6) / 0.4) ** 2); };
  const lowest = Math.min(...[...(Q.keel || []).flat(), ...(Q.board || []), ...(Q.rudder || [])].map((p) => p[1]), 0), Z0 = lowest - 8;
  const pt = (x, v, sign = 1) => { const b = Q.B(x), zs = sheer(x), zk = Math.min(Q.K(x), zs - 2); let y, z;
    if (Q.chine) { const yc = b * Q.chine, zc = zk + (zs - zk) * 0.07, w = 0.74; if (v < w) { y = mix(b, yc, v / w); z = mix(zs, zc, v / w); } else { y = mix(yc, 0, (v - w) / (1 - w)); z = mix(zc, zk, (v - w) / (1 - w)); } }
    else { const a = (v * Math.PI) / 2, p = 2 / Q.e; y = b * Math.max(0, Math.cos(a)) ** p; z = zs - (zs - zk) * Math.max(0, Math.sin(a)) ** p; }
    const d = (zs - z) / Math.max(1, zs - zk); return [x + Q.rb * d * (1 - smooth(x / 90)) - Q.rs * d * smooth((x - 200) / 100), sign * y, z]; };
  const wide = Math.max(...Q.b) + 16, floor = { x: -14, y: -wide, w: BL + 32, d: wide * 2, r: 5 };
  const fitPts = open ? [[-14, wide, Z0 - 13], [318, wide, Z0 - 13], [-14, -wide, Z0], [318, -wide, Z0], [0, 0, sheer(0)], [300, -Q.b[5], sheer(300)]] : [[-14, wide, Z0 - 13], [318, wide, Z0 - 13], [318, -wide, Z0], [0, 0, sheer(0) + 6], ...(Q.sails || []).flat().map(([x, z]) => [x, 0, z + 8]), ...(Q.sprit ? [[Q.sprit[1][0], 0, Q.sprit[1][1]]] : []), ...(Q.shelter ? [[96, 0, 124]] : [])];
  const P = k.fitProjection(fitPts, 760, 540, { pad: 14, azimuth: open ? 58 : 66, elevation: open ? 27 : 19 }), V = G.viewOf(P);
  const xs = range(41).map((i) => (BL * i) / 40), line = (v, s = 1) => poly(xs.map((x) => pt(x, v, s)), P, false);
  const slab = (pts, h, o = {}) => { const a = pts.length, F = G.frameOf([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]); let area = 0; for (let i = 0; i < a; i++) { const [p, q] = pts[i], [r, s] = pts[(i + 1) % a]; area += p * s - r * q; } const q = pts.map(([x, z]) => [z, x]); return S(G.prismOf(F, area > 0 ? q.reverse() : q, -h, h, P), { tone: "mid", ...o }); };
  const skin = (sign, inside, v0, v1, n) => { const q = []; for (let i = 0; i < 40; i++) for (let j = 0; j < n; j++) { const a = mix(v0, v1, j / n), b = mix(v0, v1, (j + 1) / n), A = pt(xs[i], a, sign), B = pt(xs[i + 1], a, sign), Cc = pt(xs[i + 1], b, sign), Dd = pt(xs[i], b, sign); let nn = G.cross3(G.sub3(B, A), G.sub3(Dd, A)); if (G.len3(nn) < 1e-6) nn = G.cross3(G.sub3(Cc, B), G.sub3(Dd, B)); if (nn[1] * sign * (inside ? -1 : 1) < 0) nn = G.mul3(nn, -1); const l = G.len3(nn) || 1; q.push(shade(poly([A, B, Cc, Dd], P), Math.max(0, G.toneOf(G.mul3(nn, 1 / l), P) - (inside ? 1 : 0)))); } return q.join(""); };
  const rib = (x, sign, w = 4) => { const f = range(15).map((i) => i / 14), a = f.map((v) => pt(x, v, sign)), b = f.map((v) => pt(x + w, v, sign)); return shade(poly([...a, ...b.reverse()], P), 3) + L(poly(f.map((v) => pt(x, v, sign)), P, false) + poly(f.map((v) => pt(x + w, v, sign)), P, false) + poly([pt(x, 0, sign), pt(x + w, 0, sign)], P, false), { tone: "hi" }); };
  const step = Q.frames === "bent" ? 14 : Q.frames === "sawn" ? 24 : 46, ribX = range(Math.floor(262 / step)).map((i) => 20 + i * step);
  const ribs = (sign) => ribX.map((x, i) => Q.frames === "sawn" ? group(rib(x, sign, 6) + rib(x + 6, sign, 6) + L([0.3, 0.72].map((v) => poly([pt(x, v, sign), pt(x + 6, v, sign)], P, false)).join("") + [0.5, 0.88].map((v) => poly([pt(x + 6, v, sign), pt(x + 12, v, sign)], P, false)).join(""), { tone: "hi" }), true) : group(rib(x, sign, Q.frames === "bent" ? 2.6 : 5))).join("");
  /* stand */
  out.push(plate(floor, Z0, P, 5), L(range(4).map((i) => k.lineOnTop([-9, -wide + ((i + 1) * wide * 2) / 5], [313, -wide + ((i + 1) * wide * 2) / 5], Z0, P)).join(""), { tone: "faint" }));
  const under = (x) => { let z = Q.K(x); for (const kq of Q.keel || []) { const n = kq.length; for (let i = 0; i < n; i++) { const [a, b] = kq[i], [c, d] = kq[(i + 1) % n]; if (Math.min(a, c) <= x && x <= Math.max(a, c) && a !== c) z = Math.min(z, b + ((d - b) * (x - a)) / (c - a)); } } return z; };
  for (const x of id === "sloop" || id === "ketch" ? [138, 206] : [84, 224]) { const h = under(x) - Z0; if (h > 1) out.push(box(x - 8, -13, Z0, 16, 26, h, P, { tone: "lo" })); }
  const shore = (x, s) => { const p = pt(x, Q.chine ? 0.68 : 0.5, s); return S(k.cylinder(p[0], p[1] + s * 9, 4, Z0, 1.4, P, 18), { tone: "lo" }) + pin([p[0], p[1] + s * 9, Z0 + 1.4], [p[0], p[1] + s * 1.2, p[2]], 1.4, P, { tone: "mid" }); };
  /* far side */
  const deck = Q.deck && !open;
  if (!deck) out.push(group(skin(-1, true, 0, 1, 6) + L(range(Math.min(Q.n, 8)).map((j) => line((j + 1) / Math.min(Q.n, 8), -1)).join(""), { tone: "faint" })), ribs(-1), L(line(0, -1), { tone: "hi" }));
  if (Q.rudder) out.push(slab(Q.rudder, 1.6, { tone: "hi" }));
  (Q.keel || []).forEach((p, i) => out.push(slab(p, i ? 4.2 : 3, { tone: "hi", lit: i > 0 })));
  if (Q.board) out.push(slab(Q.board, 1.1, { tone: "hi", lit: true }));
  /* inside */
  if (!deck) {
    if (Q.keelson) out.push(box(Q.keelson[0], -4, 9, Q.keelson[1] - Q.keelson[0], 8, 7, P, { tone: "hi", lit: true, r: 0.4 }));
    for (const u of Q.floors || []) { const x = u * BL, zt = 27, b = (z) => { for (let v = 0; v < 1; v += 0.02) if (pt(x, v)[2] <= z) return pt(x, v)[1]; return 0; }, F = G.frameOf([x, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]); out.push(S(G.prismOf(F, [[-b(zt), zt], [-b(15), 15], [-4, 5], [4, 5], [b(15), 15], [b(zt), zt]], -2, 2, P), { tone: "hi", lit: true })); if (u === 0.5 && Q.engine) { const [a, c] = Q.engine; void a; void c; } }
    if (Q.engine) { const [a, c] = Q.engine; out.push(box(a - 28, -9, 27, 34, 18, 13, P, { tone: "hi", r: 2, bevel: 1 }), box(a - 24, -6, 40, 26, 12, 4, P, { tone: "mid", r: 1 }), ...range(4).map((i) => S(k.cylinder(a - 20 + i * 6, 0, 1.8, 44, 3, P, 14), { tone: "hi" }))); }
    if (Q.trunk) { const [a, c, h] = Q.trunk, z = Q.K((a + c) / 2) + 1; out.push(box(a, -3.2, z, c - a, 6.4, h, P, { tone: "hi", lit: true, r: 0.3 }), box(a - 2, -4.4, z + h, c - a + 4, 8.8, 2, P, { tone: "hi", r: 0.4 })); }
    for (const [a, c, h] of Q.stones || []) range(Q.stones[0][2] > 6 ? 27 : 13).forEach((i) => { const r = 3.4 + ((i * 7) % 5) * 0.5, x = a + (((i * 37) % 100) / 100) * (c - a), y = (((i * 53) % 21) - 10) * 0.95; out.push(S(k.cylinder(x, Q.trunk ? (y < 0 ? y - 8 : y + 8) : y, r, Q.K(x) + 2 + (i % 3) * h * 0.3, r * 0.9, P, 9, 0.9), { tone: "hi", lit: true })); });
    for (const u of Q.thwarts || []) { const x = u * BL, z = sheer(x) - 9, b = pt(x, 0.16)[1]; out.push(box(x - 6, -b, z, 12, b * 2, 2, P, { tone: "hi", r: 0.6 })); }
    if (Q.oars) for (const s of [-1, 1]) out.push(pin([92, s * 9, sheer(92) - 4], [218, s * 13, sheer(218) - 3], 1, P, { tone: "hi" }), box(214, s * 13 - 3, sheer(218) - 3.6, 34, 6, 1.2, P, { tone: "hi", r: 1 }));
  }
  if (Q.shaft) { const [a, b] = Q.shaft, F = G.frameAlong([b[0], 0, b[1]], [1, 0, 0]); out.push(pin([a[0], 0, a[1]], [b[0], 0, b[1]], 1.2, P, { tone: "hi", lit: true })); for (const t of [0.4, 2.5, 4.6]) out.push(`<path class="prop" d="${poly(range(14).map((i) => { const q = (i / 14) * 2 * Math.PI, r = 6 + 5 * Math.cos(q), w = 2.6 * Math.sin(q); return [b[0] + 1, r * Math.cos(t) - w * Math.sin(t), b[1] + r * Math.sin(t) + w * Math.cos(t)]; }), P)}"/>`); void F; }
  /* deck, house, cockpit */
  if (deck) {
    const dk = (x, s) => { const p = pt(x, 0, s); return p; }, cam = (x) => [x, 0, sheer(x) + Q.B(x) * 0.07];
    out.push(group(shade(poly([...xs.map((x) => dk(x, -1)), ...xs.map((x) => dk(x, 1)).reverse()], P), 4) + L([-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((f) => poly(xs.slice(1, 40).map((x) => [x, f * Q.B(x), sheer(x)]), P, false)).join(""), { tone: "faint" }) + L(line(0, -1), { tone: "hi" })));
    const [h, c] = Q.deck, cz = (u) => sheer(u * BL);
    { const x0 = c[0] * BL, x1 = c[1] * BL, w = c[2], z = sheer((x0 + x1) / 2), p = [[x0, -w, z], [x1, -w * 0.9, z], [x1, w * 0.9, z], [x0, w, z]]; out.push(`<path class="void2" d="${poly(p, P)}"/><path class="void1" d="${poly([p[0], p[1], [x1, -w * 0.9, z - 8], [x0, -w, z - 8]].map((q) => [q[0], q[1], q[2] + 0]), P)}"/>`, S(k.slabOf({ x: x0 - 2, y: -w - 2, w: x1 - x0 + 4, d: 2, r: 0.3 }, z, 4, P, 2), { tone: "mid" }), S(k.slabOf({ x: x1, y: -w - 2, w: 2, d: 2 * w + 4, r: 0.3 }, z, 4, P, 2), { tone: "mid" }), S(k.slabOf({ x: x0 - 2, y: w, w: x1 - x0 + 4, d: 2, r: 0.3 }, z, 4, P, 2), { tone: "mid" })); }
    { const x0 = h[0] * BL, x1 = h[1] * BL, w = h[2], z = Math.min(cz(h[0]), cz(h[1])) - 1, H = h[3] + (Q.shelter ? 22 : 0); out.push(S(k.slabOf({ x: x0, y: -w, w: x1 - x0, d: 2 * w, r: 4 }, z, H, P, 5, 0.6), { tone: "hi" }), S(k.slabOf({ x: x0 - 2, y: -w - 2, w: x1 - x0 + (Q.shelter ? 26 : 4), d: 2 * w + 4, r: 4 }, z + H, 1.8, P, 5, 0.5), { tone: "hi" }));
      const nw = Math.max(2, Math.round((x1 - x0) / 24)); if (Q.shelter) out.push(group(range(2).map((i) => shade(poly([[x0 + 5 + i * 21, w + 0.05, z + 16], [x0 + 22 + i * 21, w + 0.05, z + 16], [x0 + 22 + i * 21, w + 0.05, z + 30], [x0 + 5 + i * 21, w + 0.05, z + 30]], P), 0)).join(""))); else out.push(L(range(nw).map((i) => { const x = x0 + ((i + 0.5) * (x1 - x0)) / nw; return poly(range(17).map((q) => [x + 4.2 * Math.cos((q * Math.PI) / 8), w + 0.05, z + H * 0.55 + 1.9 * Math.sin((q * Math.PI) / 8)]), P); }).join(""), { tone: "hi" })); void cam; }
  }
  /* rig */
  if (Q.masts) { const spar = (a, b, r = 1.3) => pin([a[0], 0, a[1]], [b[0], 0, b[1]], r, P, { tone: "hi" });
    for (const [x, top, r] of Q.masts) { const foot = deck ? sheer(x) : Q.K(x) + (Q.keelson ? 14 : 4); out.push(pin([x, 0, foot], [x, 0, open ? sheer(x) + 46 : top], r || 2.3, P, { tone: "hi", lit: id === "catboat" || id === "skiff" })); }
    if (Q.sprit) out.push(spar(Q.sprit[0], Q.sprit[1], 1.5));
    if (!open) { for (const s of Q.sails) { const d = poly(s.map(([x, z]) => [x, 0, z]), P), n = 5, seams = range(n).map((i) => { const z = mix(Math.min(...s.map((p) => p[1])), Math.max(...s.map((p) => p[1])), (i + 1) / (n + 1)), hit = []; s.forEach(([a, b], j) => { const [c, e] = s[(j + 1) % s.length]; if ((b - z) * (e - z) < 0) hit.push([a + ((c - a) * (z - b)) / (e - b), 0, z]); }); return hit.length > 1 ? poly(hit.slice(0, 2), P, false) : ""; }).join(""); out.push(`<path class="sail" d="${d}"/>`, L(seams, { tone: "faint" }), `<path class="iso-line iso-edge" data-tone="hi" d="${d}"/>`); }
      for (const g of [Q.gaff, Q.gaff2, Q.boom]) if (g) out.push(spar(g[0], g[1], 1.2)); if (["sloop", "ketch"].includes(id)) for (const s of Q.sails) if (s[1][0] > s[0][0]) out.push(spar([s[0][0] - 2, s[0][1] - 2], [s[1][0] + 3, s[1][1] - 2], 1.2)); } }
  if (Q.well && open) out.push(box(Q.well[0], -4, 26, 9, 8, 36, P, { tone: "hi", lit: true, r: 0.6 }));
  /* near side */
  if (open) { out.push(L([0.33, 0.66].map((v) => line(v)).join(""), { tone: "faint" }), ribs(1), group(skin(1, false, 0, Q.chine ? 0.12 : 0.1, 1) + L(line(0) + line(Q.chine ? 0.12 : 0.1), { tone: "hi" })), L(line(1), { tone: "hi" })); }
  else { const lapd = (v) => poly(xs.map((x) => { const p = pt(x, v); return [p[0], p[1], p[2] - 1.5]; }), P, false), vs = range(Q.n - 1).map((j) => (Q.chine ? 0.74 : 1) * ((j + 1) / Q.n)).concat(Q.chine ? [0.74] : []);
    out.push(group(skin(1, false, 0, 1, 14) + L(vs.map((v) => line(v)).join(""), { tone: Q.lap ? "hi" : "mid" }) + (Q.lap ? L(vs.map(lapd).join(""), { tone: "mid" }) : "") + (id === "rowboat" ? vs.map((v) => `<path class="iso-line mark" d="${line(v)}"/>`).join("") : "") + L(line(0) + line(1), { tone: "hi" }))); }
  /* stem and stern */
  out.push(L(poly(range(11).map((i) => pt(0, i / 10)), P, false), { tone: "hi" }));
  if (Q.b[5] > 2) { const e = range(15).map((i) => pt(BL, i / 14)), ring = [...e, ...e.map(([a, b, c]) => [a, -b, c]).reverse()]; out.push(group(shade(poly(ring, P), 1) + `<path class="iso-line iso-edge" data-tone="hi" d="${poly(ring, P)}"/>`)); if (Q.rudder && id !== "sloop" && id !== "friendship" && id !== "ketch" && id !== "power") out.push(slab(Q.rudder, 1.6, { tone: "hi" })); }
  else out.push(L(poly(range(11).map((i) => pt(BL, i / 10)), P, false), { tone: "hi" }));
  for (const x of [96, 214]) out.push(shore(x, 1));
  return svg(760, 540, `${id} hull, ${open ? "opened up to show the frames and inside parts" : "planked and rigged"}.`, out);
}
