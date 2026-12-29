/* Isometric figures. Each takes the current state and returns SVG markup. Uses the anatomy kit (k) and lathe (G). */
import * as k from "../vendor/anatomy/iso-kit.mjs";
import * as G from "../vendor/anatomy/lathe.mjs";
import * as M from "./model.mjs";
import * as H from "./hulls.mjs";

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

/* 6. Nine study boats: assembled, opened, pulled apart, one part at a time ------------------------- */
const BL = H.BL;
const shift = (P, [x, y, z]) => { const a = k.iso([x, y, z], P), o = k.iso([0, 0, 0], P); return { ...P, origin: [P.origin[0] + a[0] - o[0], P.origin[1] + a[1] - o[1]] }; };
const slabXZ = (pts, h, P, o = {}) => { let area = 0; pts.forEach(([p, q], i) => { const [r, s] = pts[(i + 1) % pts.length]; area += p * s - r * q; }); const q = pts.map(([x, z]) => [z, x]); return S(G.prismOf(G.frameOf([0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]), area > 0 ? q.reverse() : q, -h, h, P), { tone: "hi", ...o }); };
const boxOf = (pts, half) => { const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]); return [[Math.min(...xs), Math.max(...xs)], [-half, half], [Math.min(...zs), Math.max(...zs)]]; };
/* Every part: key, box in drawing units, pin position, draw(P, lit). */
export function boatParts(id) {
  const Q = H.BOATS[id], list = [], pt = (x, v, s) => H.pointOf(Q, x, v, s), sheer = (x) => H.sheerOf(Q, x), xs = range(41).map((i) => (BL * i) / 40);
  const line = (v, P, s = 1) => poly(xs.map((x) => pt(x, v, s)), P, false), low = Math.min(...xs.map((x) => pt(x, 1)[2])), wide = Math.max(...xs.map((x) => Q.B(x)));
  const skin = (sign, inside, v0, v1, n, P) => { const V = G.viewOf(P); void V; const q = []; for (let i = 0; i < 40; i++) for (let j = 0; j < n; j++) { const a = mix(v0, v1, j / n), b = mix(v0, v1, (j + 1) / n), A = pt(xs[i], a, sign), B = pt(xs[i + 1], a, sign), C = pt(xs[i + 1], b, sign), E = pt(xs[i], b, sign); let nn = G.cross3(G.sub3(B, A), G.sub3(E, A)); if (G.len3(nn) < 1e-6) nn = G.cross3(G.sub3(C, B), G.sub3(E, B)); if (nn[1] * sign * (inside ? -1 : 1) < 0) nn = G.mul3(nn, -1); const l = G.len3(nn) || 1; q.push(shade(poly([A, B, C, E], P), Math.max(0, G.toneOf(G.mul3(nn, 1 / l), P) - (inside ? 1 : 0)))); } return q.join(""); };
  const rib = (x, sign, w, P) => { const f = range(15).map((i) => i / 14), a = f.map((v) => pt(x, v, sign)), b = f.map((v) => pt(x + w, v, sign)); return shade(poly([...a, ...[...b].reverse()], P), 3) + L(poly(a, P, false) + poly(b, P, false) + poly([a[0], b[0]], P, false), { tone: "hi" }); };
  const gap = Q.space / Q.s, step = gap * Math.max(1, Math.ceil((Q.frames === "bent" ? 11 : 18) / gap)), ribX = range(Math.floor(268 / step) + 1).map((i) => 14 + i * step).filter((x) => x < 288);
  const ribs = (sign, P, lit) => ribX.map((x) => group(Q.frames === "sawn" ? rib(x, sign, 5, P) + rib(x + 5, sign, 5, P) + L([0.3, 0.72].map((v) => poly([pt(x, v, sign), pt(x + 5, v, sign)], P, false)).join("") + [0.5, 0.88].map((v) => poly([pt(x + 5, v, sign), pt(x + 10, v, sign)], P, false)).join(""), { tone: "hi" }) : rib(x, sign, Q.frames === "bent" ? 2.6 : 4.5, P), lit)).join("");
  const add = (key, box3, draw, o = {}) => list.push({ key, box: box3, draw, ...o });
  const hull = (z0, z1) => [[0, BL], [-wide, wide], [z0, z1]], hi = Math.max(sheer(0), sheer(BL)), wrap = (s, lit) => (lit ? s.replace(/<g class="iso-solid([^"]*)"((?: data-seamless)?)/g, '<g class="iso-solid$1"$2 data-lit=""') : s);
  /* backbone: stem, keel and sternpost in one line, with deadwood below */
  { const o = [...range(12).map((i) => pt(0, i / 12)), ...xs.map((x) => pt(x, 1))].map(([x, , z]) => [x, z]), c = o.map((p, i) => { const a = o[Math.max(0, i - 1)], b = o[Math.min(o.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - ((b[1] - a[1]) / l) * 5, p[1] + ((b[0] - a[0]) / l) * 5]; });
    add("backbone", boxOf([...o, ...(Q.dead || [])], 3), (P, lit) => (Q.dead ? slabXZ(Q.dead, 3, P, { lit }) : "") + wrap(strip(o, c, -2.4, 2.4, P), lit), { pin: [150, 3, (Q.dead ? (Math.min(...Q.dead.map((p) => p[1])) + low) / 2 : low + 2)] }); }
  if (Q.ballast) add("ballast", boxOf(Q.ballast, Q.bw), (P, lit) => slabXZ(Q.ballast, Q.bw, P, { lit }), { pin: [165, Q.bw, Q.ballast[0][1] - 5] });
  if (!Q.chine) { const deep = Q.floors ? 24 : 0, at = Q.floors ? Q.floors.map((u) => u * BL) : ribX.filter((x) => x > 40 && x < 262), poly2 = (x) => { const zb = pt(x, 1)[2], zt = deep || zb + 8, a = range(60).map((i) => pt(x, 1 - i / 60)).filter((p) => p[2] <= zt + 0.01); return [...a.map((p) => [-p[1], p[2]]).reverse(), ...a.slice(1).map((p) => [p[1], p[2]])]; };
    const all = at.map(poly2).flat(); add("floors", [[at[0], at[at.length - 1] + 3], [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))], [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]], (P, lit) => at.map((x) => { const q = poly2(x), n = Math.max(1, Math.floor(q.length / 12)), r = q.filter((_, i) => i % n === 0 || i === q.length - 1); return S(G.prismOf(G.frameOf([pt(x, 1)[0], 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), r, -1.5, 1.5, P), { tone: "hi", lit }); }).join(""), { pin: [at[at.length >> 1], 4, low + 5] }); }
  if (Q.keelson) add("keelson", [[Q.keelson[0], Q.keelson[1]], [-4, 4], [19, 26]], (P, lit) => box(Q.keelson[0], -4, 19, Q.keelson[1] - Q.keelson[0], 8, 7, P, { tone: "hi", lit, r: 0.4 }), { pin: [150, 4, 23] });
  add("frames", [[ribX[0], ribX[ribX.length - 1] + 5], [-wide, wide], [low, hi]], (P, lit, side) => (side !== 1 ? ribs(-1, P, lit) : "") + (side !== -1 ? ribs(1, P, lit) : ""), { pin: [150, Q.B(150), sheer(150) - 9] });
  const kz = (x) => pt(x, 1)[2];
  if (Q.board) { const [a, c, h] = Q.trunk, z = kz((a + c) / 2) + 1; add("board", boxOf([...Q.board, [a - 2, z + h + 2], [c + 2, z]], 4.4), (P, lit, side) => (side !== 1 ? slabXZ(Q.board, 1.1, P, { lit }) : "") + (side !== -1 ? box(a, -3.2, z, c - a, 6.4, h, P, { tone: "hi", lit, r: 0.3 }) + box(a - 2, -4.4, z + h, c - a + 4, 8.8, 2, P, { tone: "hi", r: 0.4 }) : ""), { pin: [(a + c) / 2, 3.2, z + h / 2] }); }
  if (Q.engine) { const [a] = Q.engine, z = 20, [p, q] = Q.shaft; add("engine", boxOf([[a - 28, z], [a + 6, z + 24], [q[0] + 2, q[1] - 11], [q[0], q[1] + 11]], 9), (P, lit) => pin([p[0] - 30, 0, z + 1], [q[0], 0, q[1]], 1.2, P, { tone: "hi", lit }) + range(3).map((i) => `<path class="prop" d="${poly(range(14).map((j) => { const t = 0.4 + i * 2.1, u = (j / 14) * 2 * Math.PI, r = 6 + 5 * Math.cos(u), w = 2.6 * Math.sin(u); return [q[0] + 1, r * Math.cos(t) - w * Math.sin(t), q[1] + r * Math.sin(t) + w * Math.cos(t)]; }), P)}"/>`).join("") + box(a - 28, -9, z, 34, 18, 13, P, { tone: "hi", lit, r: 2, bevel: 1 }) + box(a - 24, -6, z + 13, 26, 12, 4, P, { tone: "mid", r: 1 }) + range(4).map((i) => S(k.cylinder(a - 20 + i * 6, 0, 1.8, z + 17, 3, P, 14), { tone: "hi" })).join(""), { pin: [a - 11, 9, z + 6] }); }
  if (Q.stones) { const [a, c, h] = Q.stones, big = h > 6; add("stones", [[a - 4, c + 4], [-16, 16], [low + 2, low + 2 + h + 4]], (P, lit) => range(big ? 27 : 13).map((i) => { const r = 3.4 + ((i * 7) % 5) * 0.5, x = a + (((i * 37) % 100) / 100) * (c - a), y = (((i * 53) % 21) - 10) * 0.95; return S(k.cylinder(x, Q.trunk ? (y < 0 ? y - 8 : y + 8) : y, r, kz(x) + 2 + (i % 3) * h * 0.3, r * 0.9, P, 9, 0.9), { tone: "hi", lit }); }).join(""), { pin: [(a + c) / 2, 10, low + 8] }); }
  if (Q.thwarts) { const zs = Q.thwarts.map((u) => sheer(u * BL) - 9), bs = Q.thwarts.map((u) => pt(u * BL, 0.16)[1]); add("thwarts", [[Q.thwarts[0] * BL - 6, Q.thwarts[Q.thwarts.length - 1] * BL + 6], [-Math.max(...bs), Math.max(...bs)], [Math.min(...zs), Math.max(...zs) + 2]], (P, lit) => Q.thwarts.map((u, i) => box(u * BL - 6, -bs[i], zs[i], 12, bs[i] * 2, 2, P, { tone: "hi", lit, r: 0.6 })).join(""), { pin: [Q.thwarts[1] * BL, bs[1] * 0.4, zs[1] + 2] }); }
  if (Q.oars) add("oars", [[92, 250], [-16, 16], [sheer(218) - 4, sheer(92) - 3]], (P, lit) => [-1, 1].map((s) => pin([92, s * 9, sheer(92) - 4], [218, s * 13, sheer(218) - 3], 1, P, { tone: "hi", lit }) + box(214, s * 13 - 3, sheer(218) - 3.6, 34, 6, 1.2, P, { tone: "hi", lit, r: 1 })).join(""), { pin: [160, 11, sheer(160) - 3] });
  if (Q.deck) {
    const cam = (x, y) => sheer(x) + Q.B(x) * 0.08 * (1 - (y / Math.max(1, Q.B(x))) ** 2), [h, c] = Q.deck, bx = range(18).map((i) => 16 + i * 15.6);
    add("beams", hull(Math.min(...xs.map(sheer)) - 8, hi + 2), (P, lit) => { const cl = (s) => group(xs.slice(1, -1).map((x, i) => { const b = xs[i + 2], f = (q) => s * Math.max(0.4, Q.B(q) - 2.5), A = [x, f(x), sheer(x) - 3], B = [b, f(b), sheer(b) - 3]; return shade(poly([A, B, [B[0], B[1], B[2] - 5], [A[0], A[1], A[2] - 5]], P), s > 0 ? 2 : 1); }).join("") + L([-3, -8].map((d) => poly(xs.slice(1).map((x) => [x, s * Math.max(0.4, Q.B(x) - 2.5), sheer(x) + d]), P, false)).join(""), { tone: "hi" }), lit);
      return cl(-1) + bx.map((x) => { const b = Math.max(1, Q.B(x) - 2.5); return S(G.prismOf(G.frameOf([x, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]), [[-b, sheer(x) - 3.5], [b, sheer(x) - 3.5], ...range(9).map((i) => { const y = mix(b, -b, i / 8); return [y, cam(x, y) - 0.6]; })], -1.1, 1.1, P), { tone: "hi", lit }); }).join("") + cl(1); }, { pin: [150, 6, sheer(150)] });
    const x0 = c[0] * BL, x1 = c[1] * BL, cw = c[2], cz = sheer((x0 + x1) / 2) + 1, top = (sx, P) => poly([...xs.map((x) => [x, -Q.B(x), sheer(x)]), ...[...xs].reverse().map((x) => [x, Q.B(x), sheer(x)])], P);
    add("deck", hull(Math.min(...xs.map(sheer)), hi + 5), (P, lit) => group(shade(top(0, P), 4) + L([-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((f) => poly(xs.slice(1, 40).map((x) => [x, f * Q.B(x), sheer(x)]), P, false)).join(""), { tone: "faint" }) + L(top(0, P), { tone: "hi" }), lit) + `<path class="void2" d="${poly([[x0, -cw, cz], [x1, -cw * 0.9, cz], [x1, cw * 0.9, cz], [x0, cw, cz]], P)}"/><path class="void1" d="${poly([[x0, -cw, cz], [x1, -cw * 0.9, cz], [x1, -cw * 0.9, cz - 8], [x0, -cw, cz - 8]], P)}"/>` + [[x0 - 2, -cw - 2, x1 - x0 + 4, 2], [x1, -cw - 2, 2, 2 * cw + 4], [x0 - 2, cw, x1 - x0 + 4, 2]].map(([x, y, w, d]) => box(x, y, cz, w, d, 4, P, { tone: "mid", r: 0.3 })).join(""), { pin: [60, 6, sheer(60)] });
    const a = h[0] * BL, b = h[1] * BL, w = h[2], z = Math.min(sheer(a), sheer(b)) + 0.5, T = h[3] + (Q.shelter ? 22 : 0);
    add("house", [[a - 2, b + (Q.shelter ? 24 : 2)], [-w - 2, w + 2], [z, z + T + 1.8]], (P, lit) => { const nw = Math.max(2, Math.round((b - a) / 24)); return S(k.slabOf({ x: a, y: -w, w: b - a, d: 2 * w, r: 4 }, z, T, P, 5, 0.6), { tone: "hi", lit }) + S(k.slabOf({ x: a - 2, y: -w - 2, w: b - a + (Q.shelter ? 26 : 4), d: 2 * w + 4, r: 4 }, z + T, 1.8, P, 5, 0.5), { tone: "hi", lit }) + (Q.shelter ? group(range(2).map((i) => shade(poly([[a + 5 + i * 21, w + 0.05, z + 16], [a + 22 + i * 21, w + 0.05, z + 16], [a + 22 + i * 21, w + 0.05, z + 30], [a + 5 + i * 21, w + 0.05, z + 30]], P), 0)).join("")) : L(range(nw).map((i) => { const x = a + ((i + 0.5) * (b - a)) / nw; return poly(range(17).map((q) => [x + 4.2 * Math.cos((q * Math.PI) / 8), w + 0.05, z + T * 0.55 + 1.9 * Math.sin((q * Math.PI) / 8)]), P); }).join(""), { tone: "hi" })); }, { pin: [(a + b) / 2, w * 0.2, z + T + 1.8] });
  }
  if (Q.masts) {
    const foot = (x) => (Q.keelson ? 26 : kz(x) + 4), spar = (a, b, r, P, lit) => pin([a[0], 0, a[1]], [b[0], 0, b[1]], r, P, { tone: "hi", lit });
    const jibs = Q.sails.filter((s) => s[1][0] < s[0][0]), mains = Q.sails.filter((s) => s[1][0] >= s[0][0]), marc = !Q.boom && !Q.gaff ? mains.map((s) => [[s[0][0] - 2, s[0][1] - 2], [s[1][0] + 3, s[1][1] - 2]]) : [];
    add("mast", boxOf(Q.masts.flatMap(([x, t]) => [[x - 2.4, foot(x)], [x + 2.4, t]]), 2.4), (P, lit, m) => Q.masts.map(([x, t, r]) => pin([x, 0, m === "deck" ? sheer(x) : foot(x)], [x, 0, m === "stub" ? sheer(x) + 46 : t], r || 2.3, P, { tone: "hi", lit })).join(""), { pin: [Q.masts[0][0], 2, Q.masts[0][1] * 0.42] });
    const ends = [Q.gaff, Q.gaff2, Q.boom, Q.sprit, ...marc].filter(Boolean); if (ends.length) add("spars", boxOf(ends.flat(), 1.5), (P, lit) => ends.map((g) => spar(g[0], g[1], g === Q.sprit ? 1.5 : 1.2, P, lit)).join(""), { pin: [(ends[0][0][0] * 0.35 + ends[0][1][0] * 0.65), 1, ends[0][0][1] * 0.35 + ends[0][1][1] * 0.65] });
    add("sails", boxOf(Q.sails.flat(), 0.5), (P, lit) => [...mains, ...jibs].map((s) => { const d = poly(s.map(([x, z]) => [x, 0, z]), P), lo2 = Math.min(...s.map((p) => p[1])), hi2 = Math.max(...s.map((p) => p[1])), seams = range(5).map((i) => { const z = mix(lo2, hi2, (i + 1) / 6), hit = []; s.forEach(([a, b], j) => { const [c, e] = s[(j + 1) % s.length]; if ((b - z) * (e - z) < 0) hit.push([a + ((c - a) * (z - b)) / (e - b), 0, z]); }); return hit.length > 1 ? poly(hit.slice(0, 2), P, false) : ""; }).join(""); return `<path class="sail${lit ? " on" : ""}" d="${d}"/>` + L(seams, { tone: "faint" }) + `<path class="iso-line iso-edge" data-tone="hi" d="${d}"/>`; }).join(""), { pin: [(mains[0] || Q.sails[0]).reduce((t, p) => t + p[0], 0) / (mains[0] || Q.sails[0]).length, 0, (mains[0] || Q.sails[0]).reduce((t, p) => t + p[1], 0) / (mains[0] || Q.sails[0]).length] });
  }
  const vs = range(Q.n - 1).map((j) => (Q.chine ? 0.74 : 1) * ((j + 1) / Q.n)).concat(Q.chine ? [0.74] : []);
  add("planking", [[0, BL], [0, wide], [low, hi]], (P, lit) => { const lapd = (v) => poly(xs.map((x) => { const p = pt(x, v); return [p[0], p[1], p[2] - 1.5]; }), P, false); return group(skin(1, false, 0, 1, 14, P) + L(vs.map((v) => line(v, P)).join(""), { tone: Q.lap ? "hi" : "mid" }) + (Q.lap ? L(vs.map(lapd).join(""), { tone: "mid" }) : "") + L(line(0, P) + line(1, P) + poly(range(11).map((i) => pt(0, i / 10)), P, false) + poly(range(11).map((i) => pt(BL, i / 10)), P, false), { tone: "hi" }), lit); }, { pin: [150, Q.B(150), sheer(150) - 12] });
  if (Q.b[5] > 2) { const e = range(15).map((i) => pt(BL, i / 14)), ring = [...e, ...e.map(([a, b, c]) => [a, -b, c]).reverse()]; add("transom", [[Math.min(...e.map((p) => p[0])), BL + 1.5], [-Q.B(BL), Q.B(BL)], [e[14][2], e[0][2]]], (P, lit) => group(shade(poly(ring, P), 1) + `<path class="iso-line iso-edge" data-tone="hi" d="${poly(ring, P)}"/>`, lit), { pin: [BL - 2, 0, (e[14][2] + e[0][2]) / 2] }); }
  if (Q.rudder) { const c = [0, 1].map((i) => Q.rudder.reduce((t, p) => t + p[i], 0) / Q.rudder.length); add("rudder", boxOf(Q.rudder, 1.6), (P, lit) => slabXZ(Q.rudder, 1.6, P, { lit }), { pin: [c[0], 1.6, c[1]] }); }
  return { Q, list, pt, sheer, line, skin, xs, low, wide, kz, has: (key) => list.find((p) => p.key === key) };
}
export const ORDER = ["backbone", "ballast", "floors", "keelson", "frames", "planking", "transom", "board", "engine", "stones", "thwarts", "oars", "beams", "deck", "house", "mast", "spars", "sails", "rudder"];
export const partKeys = (id) => { const have = boatParts(id).list.map((p) => p.key); return ORDER.filter((q) => have.includes(q)); };
const FOCUS = { sloop: ["ballast"], friendship: ["stones", "floors"], catboat: ["mast", "board"], ketch: ["board"], power: ["floors", "engine"], pinky: ["frames", "keelson"], rowboat: ["planking"], dory: ["board", "stones"], skiff: ["board", "mast"] };
export function boatFig({ id, open }) {
  const B = boatParts(id), { Q } = B, out = [], on = FOCUS[id], fixedLow = Math.min(...B.list.map((p) => p.box[2][0])), Z0 = fixedLow - 8, w = B.wide + 16, get = B.has;
  const floor = { x: -14, y: -w, w: BL + 38, d: w * 2, r: 5 }, base = [[-14, w, Z0 - 13], [324, w, Z0 - 13], [324, -w, Z0], [-14, -w, Z0], [0, 0, B.sheer(0) + 6], [300, -Q.b[5], B.sheer(300)]];
  const top = open ? [] : [...(Q.sails || []).flat().map(([x, z]) => [x, 0, z + 8]), ...(Q.sprit ? [[Q.sprit[1][0], 0, Q.sprit[1][1]]] : []), ...(Q.masts || []).map((m) => [m[0], 0, m[1] + 4]), ...(Q.shelter ? [[96, 0, B.sheer(96) + 40]] : [])];
  const P = k.fitProjection([...base, ...top], 760, 540, { pad: 14, azimuth: open ? 58 : 66, elevation: open ? 27 : 19 }), draw = (key, m) => { const p = get(key); if (p) out.push(p.draw(P, on.includes(key) && !(key === "planking"), m)); };
  out.push(plate(floor, Z0, P, 5), L(range(4).map((i) => k.lineOnTop([-9, -w + ((i + 1) * w * 2) / 5], [319, -w + ((i + 1) * w * 2) / 5], Z0, P)).join(""), { tone: "faint" }));
  const under = (x) => { let z = B.kz(x); for (const kq of [Q.dead, Q.ballast].filter(Boolean)) kq.forEach(([a, b], i) => { const [c, d] = kq[(i + 1) % kq.length]; if (Math.min(a, c) <= x && x <= Math.max(a, c) && a !== c) z = Math.min(z, b + ((d - b) * (x - a)) / (c - a)); }); return z; };
  for (const x of Q.ballast ? [136, 204] : [84, 224]) { const h = under(x) - Z0; if (h > 1) out.push(box(x - 8, -13, Z0, 16, 26, h, P, { tone: "lo" })); }
  const decked = Q.deck && !open;
  if (!decked) { out.push(group(B.skin(-1, true, 0, 1, 6, P) + L(range(Math.min(Q.n, 8)).map((j) => B.line((j + 1) / Math.min(Q.n, 8), P, -1)).join(""), { tone: "faint" }) + L(B.line(0, P, -1), { tone: "hi" }))); draw("frames", -1); }
  if (Q.b[5] < 40 && !Q.thwarts) draw("rudder");
  draw("backbone"); draw("ballast"); if (Q.board) draw("board", -1);
  if (!decked) { draw("floors"); draw("keelson"); draw("engine"); if (Q.board) draw("board", 1); draw("stones"); draw("thwarts"); draw("oars"); } else if (Q.engine) draw("engine");
  if (decked) { draw("deck"); draw("house"); }
  draw("mast", open ? "stub" : decked ? "deck" : ""); if (!open) { draw("sails"); draw("spars"); } else if (Q.sprit) out.push(pin([Q.sprit[0][0], 0, Q.sprit[0][1]], [Q.sprit[0][0] - 34, 0, Q.sprit[0][1] + 9], 1.5, P, { tone: "hi" }));
  if (open) { out.push(L([0.33, 0.66].map((v) => B.line(v, P)).join(""), { tone: "faint" })); draw("frames", 1); out.push(group(B.skin(1, false, 0, 0.11, 1, P) + L(B.line(0, P) + B.line(0.11, P), { tone: "hi" })), L(B.line(1, P) + poly(range(11).map((i) => B.pt(0, i / 10)), P, false), { tone: "hi" })); }
  else { draw("planking"); if (id === "rowboat") out.push(range(Q.n - 1).map((j) => `<path class="iso-line mark" d="${B.line((j + 1) / Q.n, P)}"/>`).join("")); }
  draw("transom"); if (Q.b[5] >= 40 || Q.thwarts) draw("rudder");
  for (const x of [96, 214]) { const p = B.pt(x, Q.chine ? 0.68 : 0.5); out.push(S(k.cylinder(p[0], p[1] + 9, 4, Z0, 1.4, P, 18), { tone: "lo" }), pin([p[0], p[1] + 9, Z0 + 1.4], [p[0], p[1] + 1.2, p[2]], 1.4, P, { tone: "mid" })); }
  return svg(760, 540, `${id} ${open ? "opened up to show the frames and inside parts" : "planked and rigged"}.`, out);
}
const STACK = ["planking", "ballast", "backbone", "floors", "frames", "keelson", "board", "engine", "stones", "thwarts", "oars", "beams", "deck", "house"];
export function explodeFig({ id, pull, sel }) {
  const B = boatParts(id), t = pull / 100, keys = partKeys(id), off = {}, W = 1200, HH = 700; let z = 0;
  const span = (p) => (p.box[1][1] - p.box[1][0]) * 0.2;
  STACK.filter(B.has).forEach((key, i, a) => { const p = B.has(key), prev = i ? B.has(a[i - 1]) : null; if (prev) z = Math.max(z, prev.box[2][1] + off[a[i - 1]][2] + 9 + span(prev) * 0.5 + span(p) * 0.5 - p.box[2][0]); off[key] = [0, 0, i ? z : 0]; z = off[key][2]; });
  const base = off.frames[2]; for (const q in off) off[q][2] -= base;
  if (B.has("transom")) off.transom = [44, 0, 0]; if (B.has("rudder")) off.rudder = [B.Q.b[5] < 40 ? 100 : 84, 0, 0];
  const rig = ["mast", "spars", "sails"].filter(B.has); if (rig.length) { const right = Math.max(...rig.map((q) => B.has(q).box[0][1])), dx = -(right + 46); rig.forEach((q) => (off[q] = [dx, 0, -base * 0.55 - 40])); }
  const at = (key) => off[key].map((v) => v * t), corners = (p, o) => [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => [p.box[0][a] + o[0], p.box[1][b] + o[1], p.box[2][c] + o[2]])));
  const P = k.fitProjection(B.list.flatMap((p) => corners(p, at(p.key))), W, HH, { pad: 24, azimuth: 64, elevation: 22 }), out = [], pins = [];
  const put = (key, m) => { const p = B.has(key); if (!p) return; const q = shift(P, at(key)); out.push(`<g class="part" data-part="${key}">${p.draw(q, sel === key, m)}</g>`); };
  if (t < 0.35) out.push(`<g style="opacity:${(1 - t / 0.35).toFixed(2)}">${group(B.skin(-1, true, 0, 1, 6, P) + L(B.line(0, P, -1), { tone: "hi" }))}</g>`);
  if (B.Q.b[5] < 40 && !B.Q.thwarts) put("rudder");
  put("backbone"); put("ballast"); put("floors");
  if (t < 0.02) { put("board"); put("stones"); put("frames"); } else { put("frames"); put("board"); put("stones"); }
  ["keelson", "engine", "thwarts", "oars", "beams", "deck", "house", "mast", "sails", "spars", "planking", "transom"].forEach((q) => put(q));
  if (B.Q.b[5] >= 40 || B.Q.thwarts) put("rudder");
  if (t > 0.4) for (const key of keys) { const p = B.has(key), o = at(key), c = k.iso([p.pin[0] + o[0], p.pin[1] + o[1], p.pin[2] + o[2]], P), tiny = (p.box[0][1] - p.box[0][0]) * P.scale < 34 && key !== "mast", x = c[0] + (tiny ? 32 : 0), y = c[1]; pins.push(`<g class="pin${sel === key ? " on" : ""}" data-part="${key}"><circle cx="${n2(x)}" cy="${n2(y)}" r="13"/><text x="${n2(x)}" y="${n2(y + 5.5)}" text-anchor="middle">${keys.indexOf(key) + 1}</text></g>`); }
  return svg(W, HH, `${id} pulled apart into ${keys.length} numbered parts.`, [...out, ...pins]);
}
export const feet = (v) => { let e = Math.round(v * 8); const f = Math.floor(e / 96); e -= f * 96; const i = Math.floor(e / 8), r = e % 8, q = ["", "⅛", "¼", "⅜", "½", "⅝", "¾", "⅞"][r]; return (f ? f + "′-" + i : i || !q ? i : "") + q + "″"; };
/* One part alone with its overall size. */
export function partFig(id, key) {
  const B = boatParts(id), p = B.has(key), s = B.Q.s, [[x0, x1], [y0, y1], [z0, z1]] = p.box, size = Math.max(x1 - x0, y1 - y0, z1 - z0), g = size * 0.09, W = 620, HH = 440, out = [];
  const P = k.fitProjection([[x0, y1 + g * 1.7, z0], [x1, y1 + g * 1.7, z0], [x1 + g * 1.7, y1, z0], [x1 + g * 1.7, y0, z0], [x0 - g * 1.2, y1, z1], [x0 - g * 1.2, y1, z0], [x0, y0, z1], [x1, y0, z1]], W, HH, { pad: 46, azimuth: 58, elevation: 24 });
  out.push(p.draw(P, false));
  const dim = (a, b, ax, ta, tb, label, dx, dy, anchor) => { const tick = (q) => { const v = ax.map((c) => c * g * 0.14); return k.segment(G.sub3(q, v), G.add3(q, v), P); }, m = k.iso([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], P); out.push(`<path class="dim" d="${k.segment(a, b, P)}${tick(a)}${tick(b)}"/><path class="ext" d="${k.segment(ta, a, P)}${k.segment(tb, b, P)}"/><text class="dimt" x="${n2(m[0] + dx)}" y="${n2(m[1] + dy)}" text-anchor="${anchor}">${label}</text>`); };
  dim([x0, y1 + g, z0], [x1, y1 + g, z0], [0, 1, 0], [x0, y1, z0], [x1, y1, z0], feet((x1 - x0) * s), -6, 24, "middle");
  if (y1 - y0 > 7 && key !== "board") dim([x1 + g, y1, z0], [x1 + g, y0, z0], [1, 0, 0], [x1, y1, z0], [x1, y0, z0], feet((y1 - y0) * s), 10, 18, "start");
  if (z1 - z0 > 7) dim([x0 - g * 0.7, y1, z0], [x0 - g * 0.7, y1, z1], [1, 0, 0], [x0, y1, z0], [x0, y1, z1], feet((z1 - z0) * s), -10, 5, "end");
  return svg(W, HH, `${key} alone: ${feet((x1 - x0) * s)} long, ${feet((z1 - z0) * s)} high.`, out);
}
/* Flat plans ------------------------------------------------------------------- */
const half = (Q, X, z, cacheQ) => { const c = cacheQ[z] || (cacheQ[z] = H.waterline(Q, z, 160)); if (!c.length || X < c[0][0] || X > c[c.length - 1][0]) return null; let i = 0; while (i < c.length - 2 && c[i + 1][0] < X) i++; const [a, b] = c[i], [d, e] = c[i + 1]; return b + ((e - b) * (X - a)) / Math.max(1e-6, d - a); };
export function offsets(id) {
  const Q = H.BOATS[id], s = Q.s, pr = H.principal(id), base = pr.bottom, st = range(9).map((i) => (i + 1) * 30), cacheQ = {}, prof = range(121).map((i) => H.pointOf(Q, (i * BL) / 120, 1)), bot = (X) => { let i = 0; while (i < 119 && prof[i + 1][0] < X) i++; const [a, , b] = prof[i], [c, , d] = prof[i + 1]; return X < prof[0][0] ? null : b + ((d - b) * (X - a)) / Math.max(1e-6, c - a); };
  const inc = (Q.feet > 24 ? 12 : Q.feet > 18 ? 6 : 4), lv = [2, 1, 0, -1, -2].map((j) => ({ j, z: Q.w + (j * inc) / s })).filter(({ z }) => z < Q.f - 0.5 && z > Math.min(...prof.map((p) => p[2])) + 1);
  const f8 = (v) => { if (v === null || v < 0) return "–"; const e = Math.round(v * s * 8); return `${Math.floor(e / 96)}-${Math.floor((e % 96) / 8)}-${e % 8}`; };
  return { inc, bot, stations: st, spacing: 30 * s, height: [["sheer", st.map((X) => f8(H.sheerOf(Q, X) - base))], ["bottom", st.map((X) => { const b = bot(X); return f8(b === null ? null : b - base); })]], breadth: [["sheer", st.map((X) => f8(Q.B(X)))], ...lv.map(({ j, z }) => [j, st.map((X) => f8(half(Q, X, z, cacheQ)))])], levels: lv, base };
}
export function planFig(id, T) {
  const Q = H.BOATS[id], s = Q.s, pr = H.principal(id), O = offsets(id), W = 1180, xmin = -36, rmax = Math.max(BL, ...(Q.rudder || []).map((p) => p[0])), xmax = rmax + 66, u = W / (xmax - xmin), X = (x) => (x - xmin) * u, topZ = H.sheerOf(Q, 0) + 26, down = Math.min(O.base, ...(Q.board || []).map((p) => p[1])), Z = (z) => 26 + (topZ - z) * u, xs = range(81).map((i) => (BL * i) / 80);
  const yb = Z(down) + 92, Y = (y) => yb + y * u, HH = Y(Math.max(...xs.map((x) => Q.B(x)))) + 58, d = (p, close) => p.map(([a, b], i) => (i ? "L" : "M") + n2(a) + " " + n2(b)).join("") + (close ? "Z" : ""), out = [], pl = (dd, c) => out.push(`<path class="${c}" d="${dd}"/>`), tx = (x, y, t, c = "", an = "middle") => out.push(`<text class="${c}" x="${n2(x)}" y="${n2(y)}" text-anchor="${an}">${t}</text>`);
  const hd = (x0, x1, y, t, from) => { pl(`M${n2(x0)} ${n2(y)}H${n2(x1)}M${n2(x0 - 4)} ${n2(y + 4)}l8 -8M${n2(x1 - 4)} ${n2(y + 4)}l8 -8`, "dim"); if (from) pl(`M${n2(x0)} ${n2(from[0])}V${n2(y + 5)}M${n2(x1)} ${n2(from[1])}V${n2(y + 5)}`, "ext"); tx((x0 + x1) / 2, y - 7, t, "dimt"); };
  const vd = (x, y0, y1, t, side = 1, at = 0.5) => { pl(`M${n2(x)} ${n2(y0)}V${n2(y1)}M${n2(x - 4)} ${n2(y0 + 4)}l8 -8M${n2(x - 4)} ${n2(y1 + 4)}l8 -8`, "dim"); tx(x + 9 * side, y0 + (y1 - y0) * at + 5, t, "dimt", side > 0 ? "start" : "end"); };
  /* profile */
  const prof = [...range(13).map((i) => H.pointOf(Q, 0, i / 12)), ...xs.map((x) => H.pointOf(Q, x, 1)), ...range(13).map((i) => H.pointOf(Q, BL, 1 - i / 12))].map(([a, , b]) => [X(a), Z(b)]);
  for (const x of O.stations) { pl(`M${n2(X(x))} ${n2(Z(topZ - 14))}V${n2(Z(down) + 6)}`, "st"); tx(X(x), Z(topZ - 14) - 5, String(x / 30), "stn"); }
  if (Q.dead) pl(d(Q.dead.map(([a, b]) => [X(a), Z(b)]), true), "body"); if (Q.ballast) pl(d(Q.ballast.map(([a, b]) => [X(a), Z(b)]), true), "heavy"); if (Q.board) pl(d(Q.board.map(([a, b]) => [X(a), Z(b)]), true), "hid");
  if (Q.rudder) pl(d(Q.rudder.map(([a, b]) => [X(a), Z(b)]), true), "body");
  pl(d([...xs.map((x) => [X(x), Z(H.sheerOf(Q, x))]), ...prof.slice().reverse()], true), "body");
  if (Q.trunk) { const [a, c, h] = Q.trunk, z = H.pointOf(Q, (a + c) / 2, 1)[2] + 1; pl(d([[X(a), Z(z)], [X(c), Z(z)], [X(c), Z(z + h)], [X(a), Z(z + h)]], true), "hidl"); }
  if (Q.deck) { const [h] = Q.deck, a = h[0] * BL, b = h[1] * BL, z = Math.min(H.sheerOf(Q, a), H.sheerOf(Q, b)), t = h[3] + (Q.shelter ? 22 : 0); pl(d([[X(a), Z(z)], [X(a), Z(z + t)], [X(b + (Q.shelter ? 22 : 0)), Z(z + t)], [X(b), Z(z + t - 2)], [X(b), Z(z)]], true), "body"); pl(d(xs.map((x) => [X(x), Z(H.sheerOf(Q, x))])), "ln2"); }
  const wl = H.waterline(Q, Q.w, 300), a0 = wl[0][0], a1 = wl[wl.length - 1][0]; pl(`M${n2(X(xmin + 6))} ${n2(Z(Q.w))}H${n2(X(rmax + 12))}`, "wl"); tx(X(xmin) + 6, Z(Q.w) + 18, T.wl, "stn", "start");
  hd(X(a0), X(a1), Z(down) + 34, `${T.lwl} ${feet(pr.lwl)}`, [Z(Q.w), Z(Q.w)]); hd(X(0), X(BL), Z(down) + 62, `${T.loa} ${feet(pr.loa)}`);
  vd(X(rmax) + 82, Z(Q.w), Z(O.base), `${T.draft} ${feet(pr.draft)}`); vd(X(0) - 16, Z(H.sheerOf(Q, 0)), Z(Q.w), feet(pr.bow), -1);
  vd(X(rmax) + 16, Z(H.sheerOf(Q, BL)), Z(Q.w), feet(pr.stern)); { const x = X(BL * 0.6) + 8; vd(x, Z(Q.f), Z(Q.w), feet(pr.mid)); }
  if (Q.board) { const bx = Math.max(...Q.board.map((p) => p[0])); vd(X(bx) + 18, Z(Q.w), Z(down), `${T.down} ${feet(pr.down)}`, 1, 0.86); }
  /* half-breadth */
  const deck2 = [...xs.map((x) => [X(x), Y(Q.B(x))]), [X(BL), Y(0)]]; pl(d([[X(0), Y(0)], ...deck2], true), "body");
  for (const x of O.stations) pl(`M${n2(X(x))} ${n2(Y(0))}V${n2(Y(Q.B(x)))}`, "st");
  O.levels.forEach(({ z, j }) => { const c = H.waterline(Q, z, 120); if (c.length > 2) pl(d([[X(c[0][0]), Y(0)], ...c.map(([a, b]) => [X(a), Y(b)])]), j === 0 ? "wl2" : "ln2"); });
  if (Q.deck) for (const h of Q.deck) pl(d([[X(h[0] * BL), Y(0)], [X(h[0] * BL), Y(h[2])], [X(h[1] * BL), Y(h[2] * 0.95)], [X(h[1] * BL), Y(0)]]), "hidl"); if (Q.thwarts) for (const v of Q.thwarts) { const x = v * BL, b = Q.B(x) * 0.93; pl(d([[X(x - 6), Y(0)], [X(x - 6), Y(b)], [X(x + 6), Y(b)], [X(x + 6), Y(0)]]), "hidl"); }
  pl(`M${n2(X(0) - 20)} ${n2(Y(0))}H${n2(X(BL) + 20)}`, "ctr"); let mx = 0; xs.forEach((x) => { if (Q.B(x) > Q.B(mx)) mx = x; }); vd(X(BL) + 40, Y(0), Y(Q.B(mx)), `${T.half} ${feet(pr.beam / 2)}`); pl(`M${n2(X(mx))} ${n2(Y(Q.B(mx)))}H${n2(X(BL) + 45)}`, "ext"); hd(X(120), X(150), Y(Q.B(mx)) + 34, `${T.space} ${feet(O.spacing)}`);
  return `<svg viewBox="0 0 ${W} ${n2(HH)}" role="img" aria-label="${T.aria}">${out.join("")}</svg>`;
}
export function bodyFig(id, T) {
  const Q = H.BOATS[id], pr = H.principal(id), O = offsets(id), W = 560, HH = 400, wide = Math.max(...range(61).map((i) => Q.B(i * 5))), hiZ = Math.max(H.sheerOf(Q, 0), H.sheerOf(Q, BL)), u = Math.min((W - 90) / (2 * wide), (HH - 96) / (hiZ - O.base)), Z = (z) => 26 + (hiZ - z) * u, c = W / 2, out = [], cc = {};
  const pl = (p, cl) => out.push(`<path class="${cl}" d="${p.map(([a, b], i) => (i ? "L" : "M") + n2(a) + " " + n2(b)).join("")}"/>`);
  O.levels.forEach(({ z, j }) => pl([[c - wide * u - 8, Z(z)], [c + wide * u + 8, Z(z)]], j === 0 ? "wl" : "st"));
  O.stations.forEach((X, i) => { const sgn = X <= 150 ? 1 : -1, zs = H.sheerOf(Q, X), pts = []; for (let q = 0; q <= 46; q++) { const zb0 = O.bot(X) ?? O.base, z = mix(zb0 + 0.03, zs - 0.01, (q / 46) ** 2.2), h = half(Q, X, z, cc); if (h !== null) pts.push([c + sgn * h * u, Z(z)]); } if (pts.length) { const [, zb] = pts[0]; pl([[c, zb], ...pts, [c + sgn * Q.B(X) * u, Z(zs)]], X === 150 ? "ln on" : "ln"); out.push(`<text class="stn" x="${n2(c + sgn * (Q.B(X) * u + 4))}" y="${n2(Z(zs) - 5)}" text-anchor="middle">${i + 1}</text>`); } });
  pl([[c, 10], [c, Z(O.base) + 10]], "ctr"); const y = Z(O.base) + 34, h = (pr.beam / 2 / Q.s) * u; pl([[c - h, y], [c + h, y]], "dim"); out.push(`<path class="dim" d="M${n2(c - h - 4)} ${n2(y + 4)}l8 -8M${n2(c + h - 4)} ${n2(y + 4)}l8 -8"/><text class="dimt" x="${c}" y="${n2(y + 20)}" text-anchor="middle">${T.beam} ${feet(pr.beam)}</text><text class="stn" x="${n2(c - h)}" y="${n2(y + 20)}">${T.aft}</text><text class="stn" x="${n2(c + h)}" y="${n2(y + 20)}" text-anchor="end">${T.fore}</text>`);
  return `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="${T.bodyAria}">${out.join("")}</svg>`;
}
export function sailFig(id, T) {
  const Q = H.BOATS[id]; if (!Q.masts) return ""; const pr = H.principal(id), W = 560, HH = 400, pts = [...Q.sails.flat(), ...Q.masts.map((m) => [m[0], m[1]]), [0, pr.bottom], [BL, pr.bottom], ...(Q.sprit || [])], x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), top = Math.max(...pts.map((p) => p[1])), u = Math.min((W - 150) / (x1 - x0), (HH - 40) / (top - pr.bottom)), X = (x) => 24 + (x - x0) * u, Z = (z) => 18 + (top - z) * u, out = [], d = (p) => p.map(([a, b], i) => (i ? "L" : "M") + n2(X(a)) + " " + n2(Z(b))).join("") + "Z", xs = range(41).map((i) => (BL * i) / 40);
  Q.sails.forEach((q) => out.push(`<path class="body" d="${d(q)}"/>`)); [Q.gaff, Q.gaff2, Q.boom, Q.sprit].filter(Boolean).forEach((g) => out.push(`<path class="ln" d="M${n2(X(g[0][0]))} ${n2(Z(g[0][1]))}L${n2(X(g[1][0]))} ${n2(Z(g[1][1]))}"/>`)); Q.masts.forEach(([x, t]) => out.push(`<path class="ln on" d="M${n2(X(x))} ${n2(Z(H.sheerOf(Q, x)))}V${n2(Z(t))}"/>`));
  [Q.dead, Q.ballast, Q.rudder].filter(Boolean).forEach((q) => out.push(`<path class="body" d="${d(q)}"/>`)); out.push(`<path class="body" d="${d([...xs.map((x) => [x, H.sheerOf(Q, x)]), ...[...xs].reverse().map((x) => { const p = H.pointOf(Q, x, 1); return [p[0], p[2]]; })])}"/><path class="wl" d="M${n2(X(x0))} ${n2(Z(Q.w))}H${n2(X(x1) + 60)}"/>`);
  const x = X(x1) + 40, y0 = Z(Math.max(...Q.masts.map((m) => m[1]))), y1 = Z(Q.w); out.push(`<path class="dim" d="M${n2(x)} ${n2(y0)}V${n2(y1)}M${n2(x - 4)} ${n2(y0 + 4)}l8 -8M${n2(x - 4)} ${n2(y1 + 4)}l8 -8"/><text class="dimt" x="${n2(x + 9)}" y="${n2((y0 + y1) / 2 + 5)}">${feet(pr.air)}</text>`);
  return `<svg viewBox="0 0 ${W} ${HH}" role="img" aria-label="${T.sailAria}">${out.join("")}</svg>`;
}
export const sailArea = (id) => { const Q = H.BOATS[id]; return Q.sails ? Q.sails.reduce((t, p) => t + Math.abs(p.reduce((q, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return q + x * b - a * z; }, 0)) / 2, 0) * (Q.s / 12) ** 2 : null; };
export const BOATS = H.BOATS;
export const principal = H.principal;
