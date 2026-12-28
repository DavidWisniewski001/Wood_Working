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
