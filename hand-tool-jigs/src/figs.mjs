/* Isometric figures. Each takes the current state and returns SVG markup. Uses the anatomy kit (k) and lathe (G). */
import * as k from "../vendor/anatomy/iso-kit.mjs";
import * as G from "../vendor/anatomy/lathe.mjs";
import * as M from "./model.mjs";

const S = k.solidSvg, L = k.lineSvg, D = k.dotsSvg, RAD = Math.PI / 180;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const mix = (a, b, t) => a + (b - a) * t;
const poly = (pts, P, close = true) => pts.map((p, i) => { const [a, b] = k.iso(p, P); return (i ? "L" : "M") + a.toFixed(1) + " " + b.toFixed(1); }).join("") + (close ? "Z" : "");
const tag = (d, cls) => `<path class="${cls}" d="${d}"/>`;
const mark = (pts, P, cls = "mark") => tag(poly(pts, P, false), "iso-line " + cls);
const box = (x, y, z, w, d, h, P, o = {}) => S(k.slabOf({ x, y, w, d, r: o.r ?? 0.6 }, z, h, P, 3, o.bevel ?? 0), o);
const pin = (a, b, r, P, o = {}) => { const F = G.frameAlong(a, G.sub3(b, a)); return S(G.disc(0, G.len3(G.sub3(b, a)), r, F, P), o); };
const cyl = (x, y, r, z, h, P, o = {}) => S(k.cylinder(x, y, r, z, h, P, o.steps ?? 28, o.bevel ?? 0), o);
const floor = (ring, z, h, P, o = {}) => S(k.extrude(ring, z, h, P, { convex: o.convex ?? true }), o);
const screw = (x, y, z, P, r = 2) => L(k.ring(x, y, r, z, P, 16), { tone: "lo" }) + D(k.pointsAt([[x, y, z]], P), { size: 0.7, tone: "mid" });
const plate = (b, z, P, r = 6) => `<path class="iso-halo" d="${k.haloOf(b, z - 8, 8, P)}"/>` + k.corners(b, 14).map(([x, y]) => cyl(x, y, 5, z - 13, 5, P, { tone: "lo" })).join("") +
  S(k.slabOf(b, z - 8, 8, P, 6, 1.2), { tone: "mid", inner: L(k.sideSeam(b, z - 4, P, 6), { tone: "faint" }) }) + L(k.planOutline(k.insetPlan(b, 5), z, P), { tone: "faint" }) + k.corners(b, 10).map(([x, y]) => screw(x, y, z, P)).join("");
const boards = (b, z, n, P) => L(range(n - 1).map((i) => k.lineOnTop([b.x + 5, b.y + 5 + ((b.d - 10) * (i + 1)) / n], [b.x + b.w - 5, b.y + 5 + ((b.d - 10) * (i + 1)) / n], z, P)).join(""), { tone: "faint" });
const svg = (w, h, label, body) => k.figureSvg({ width: w, height: h, label, body: body.join("") });
const depth = (p, P) => G.dot3(p, G.viewOf(P));
const mid3 = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);

/* Any convex solid from its faces. skin(i) may name a class for a face. */
function solid(faces, P, o = {}) {
  const V = G.viewOf(P), c = mid3(faces.flat());
  let body = "", edge = "";
  faces.forEach((f, i) => {
    let n = G.cross3(G.sub3(f[1], f[0]), G.sub3(f[2], f[0]));
    if (G.dot3(n, G.sub3(mid3(f), c)) < 0) n = G.mul3(n, -1);
    if (G.dot3(n, V) <= 1e-6) return;
    const t = G.toneOf(n, P), d = poly(f, P), own = o.skin && o.skin(i);
    body += own ? tag(d, own) : tag(d, t > 3 ? "iso-top" : `iso-shade" data-shade="${t}`);
    edge += d;
  });
  return `<g class="iso-solid" data-seamless${o.lit ? " data-lit" : ""}>${body}${o.inner || ""}<path class="iso-line iso-edge" data-tone="${o.tone || "hi"}" d="${edge}"/></g>`;
}
/* Eight corners: four round the bottom, four above them. */
const hexa = (q, P, o) => solid([[q[0], q[1], q[2], q[3]], [q[4], q[5], q[6], q[7]], ...range(4).map((i) => [q[i], q[(i + 1) % 4], q[4 + ((i + 1) % 4)], q[4 + i]])], P, o);
/* A side profile (convex) pushed from y0 to y1 through a mapping m(x, y, z). */
const slice = (m, prof, y0, y1, P, o) => { const a = prof.map(([x, z]) => m(x, y0, z)), b = prof.map(([x, z]) => m(x, y1, z)); return solid([a, b, ...prof.map((_, i) => { const j = (i + 1) % prof.length; return [a[i], a[j], b[j], b[i]]; })], P, o); };
const clipped = (id, d, body) => `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`;

/* A bench plane in inches: x toward the toe, y across, z up from the sole. m maps it into the drawing. */
function planeTool(m, P, u) {
  const parts = [], add = (c, s) => parts.push([depth(m(...c), P), s]);
  const rect = (x0, x1, y0, y1, z0, z1, o) => slice(m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, P, o);
  add([4.7, 1, 0], rect(0, 9.5, 0, 2.2, 0, 0.3, { tone: "hi" }));
  const cheek = [[1.4, 0.3], [8.2, 0.3], [6.6, 1.2], [5.6, 1.55], [3.6, 1.55], [2.4, 1]];
  add([5, 0.06, 0.8], slice(m, cheek, 0, 0.14, P, { tone: "hi" })); add([5, 2.14, 0.8], slice(m, cheek, 2.06, 2.2, P, { tone: "hi" }));
  add([4.6, 1.1, 1.1], slice(m, [[5.4, 0.3], [5.95, 0.3], [3.25, 3.2], [2.8, 3.1]], 0.25, 1.95, P, { tone: "hi" }));
  add([3.9, 1.1, 0.9], slice(m, [[3, 0.3], [5.3, 0.3], [3.5, 2], [3, 2]], 0.5, 1.7, P, { tone: "mid" }));
  add([4.6, 1.1, 2.1], pin(m(4.6, 1.1, 1.75), m(4.85, 1.1, 2), 0.32 * u, P, { tone: "hi" }));
  add([1.5, 1.1, 1.6], slice(m, [[0.7, 0.3], [2.3, 0.3], [2.05, 1.4], [2.35, 3], [1.3, 3.25], [0.8, 1.5]], 0.75, 1.45, P, { tone: "hi" }));
  add([7.9, 1.1, 0.9], pin(m(7.9, 1.1, 0.3), m(7.9, 1.1, 1.15), 0.34 * u, P, { tone: "hi" }));
  add([7.9, 1.1, 1.6], S(G.sphereOf(m(7.9, 1.1, 1.55), 0.62 * u, P), { tone: "hi" }));
  return parts.sort((a, b) => a[0] - b[0]).map((q) => q[1]).join("");
}

/* 1. V-block ------------------------------------------------------------------- */
const P1 = k.fitProjection([[-16, -56, -20], [262, -56, -20], [-16, 56, -20], [262, 56, -20], [6, 34, -44], [244, 46, -44]], 760, 490, { pad: 12, azimuth: 52, elevation: 47 });
export function vFig({ a, t, F, mu }) {
  const P = P1, u = 9, m = M.vblock({ a, t, F, mu }), out = [], th = Math.tan((a / 2) * RAD), deep = 6.5 * u, X = 108, ax = X - deep, my = deep * th, hy = (t * u) / 2;
  /* bench: top, apron, legs, dog holes */
  for (const [x, y] of [[6, -44], [228, -44], [6, 34], [228, 34]]) out.push(box(x, y, -44, 16, 12, 30, P, { tone: "mid" }));
  out.push(box(-6, 32, -32, 258, 5, 18, P, { tone: "mid" }));
  const top = { x: -16, y: -52, w: 278, d: 104, r: 1.5 };
  out.push(S(k.slabOf(top, -14, 14, P, 3, 1), { tone: "hi", inner: L(k.sideSeam(top, -7, P, 3), { tone: "faint" }) }), L([-26, 0, 26].map((y) => k.lineOnTop([-16, y], [262, y], 0, P)).join(""), { tone: "faint" }));
  for (const x of [132, 160, 188, 216, 244]) out.push(tag(k.planOutline({ x, y: 40, w: 7, d: 6, r: 0.4 }, 0, P, 2), "void"));
  /* the block */
  const ring = [[0, -27], [X, -27], [X, -my], [ax, 0], [X, my], [X, 27], [0, 27]], block = floor(ring, 0, 6.75, P, { tone: "hi", convex: false, lit: false }) + [[16, -15], [16, 15]].map(([x, y]) => screw(x, y, 6.75, P, 2.4)).join("");
  out.push(block);
  /* squeeze shown on both faces of the V, behind the board first */
  const x0 = ax + (m.stop * u), wide = Math.min(9, 1.5 + m.N / 9), band = (s) => { const q = [[x0 - 1.5, s * (x0 - 1.5 - ax) * th], [Math.min(X, x0 + 15), s * (Math.min(X, x0 + 15) - ax) * th]]; return tag(poly([[q[0][0], q[0][1], 6.75], [q[1][0], q[1][1], 6.75], [q[1][0], q[1][1] + s * wide, 6.75], [q[0][0], q[0][1] + s * wide, 6.75]], P), "force"); };
  out.push(band(-1));
  const id = (x, y, z) => [x, y, z], end = 252;
  out.push(slice(id, [[x0, 0.2], [end, 0.2], [end, 24], [x0, 24]], -hy, hy, P, { tone: "hi", inner: L(k.segment([x0, hy, 8], [end, hy, 7.5], P) + k.segment([x0, hy, 17], [end, hy, 16.5], P), { tone: "faint" }) }));
  const arm = k.extrude([[ax, 0], [X, my], [X, 27], [ax, 27]], 0, 6.75, P);
  out.push(clipped("armc", arm.fill, block)); out.push(band(1));
  /* plane on the top edge, and a shaving */
  const pm = (x, y, z) => [214 - x * u, (y - 1.1) * u, 24 + z * u];
  out.push(planeTool(pm, P, u));
  return svg(760, 490, `A board on edge pushed into a ${a.toFixed(0)} degree V-block on a bench while a plane runs along its top edge.`, out);
}

/* 2. Winding sticks ------------------------------------------------------------- */
const P2 = k.fitProjection([[-120, 175, -28], [120, 175, -28], [-90, -175, -10], [90, -175, 30], [-126, 130, 34], [126, 130, 34], [-120, -128, 64], [120, -128, 64]], 760, 470, { pad: 12, azimuth: 79, elevation: 19 });
const LIFT = 4;
export function windFig({ L: len, W, g }) {
  const P = P2, u = 8, out = [], ex = LIFT, hw = (W * u) / 2, half = 144, thk = 9, z0 = 6, tw = Math.atan((g * ex) / W), ang = (y) => tw * ((half - y) / (2 * half));
  const b = { x: -82, y: -170, w: 164, d: 340, r: 5 };
  out.push(plate(b, -16, P), L(range(9).map((i) => k.lineOnTop([-77, -170 + (i + 1) * 34], [77, -170 + (i + 1) * 34], -16, P)).join(""), { tone: "faint" }));
  const at = (x, y, z) => { const q = ang(y), c = Math.cos(q), s = Math.sin(q); return [x * c - (z - z0) * s, y, z0 + x * s + (z - z0) * c]; };
  const bearer = (y) => box(-10, y - 6, -16, 20, 12, 22, P, { tone: "mid" }) + D([[-6, 0], [6, 0]].map(([x]) => k.iso([x, y + 6, -4], P)), { size: 0.8 });
  out.push(bearer(-128), bearer(0), bearer(128));
  /* the board */
  const N = 16, ys = range(N + 1).map((i) => mix(-half, half, i / N)), V = G.viewOf(P);
  let body = "";
  for (let i = 0; i < N; i++) { const A = ys[i], B = ys[i + 1];
    for (const [p, q, r, s, out3] of [[[hw, A, z0], [hw, B, z0], [hw, B, z0 + thk], [hw, A, z0 + thk], [1, 0, 0]], [[-hw, A, z0 + thk], [hw, A, z0 + thk], [hw, B, z0 + thk], [-hw, B, z0 + thk], [0, 0, 1]]]) { const f = [p, q, r, s].map((v) => at(...v)); let n = G.cross3(G.sub3(f[1], f[0]), G.sub3(f[2], f[0])); if (G.dot3(n, out3) < 0) n = G.mul3(n, -1); if (G.dot3(n, V) > 0) { const t = G.toneOf(n, P); body += tag(poly(f, P), t > 3 ? "iso-top" : `iso-shade" data-shade="${t}`); } } }
  const edge = (x, z) => poly(ys.map((y) => at(x, y, z)), P, false), face = [[-hw, half, z0], [hw, half, z0], [hw, half, z0 + thk], [-hw, half, z0 + thk]].map((v) => at(...v));
  body += tag(poly(face, P), 'iso-shade" data-shade="2');
  if (g > 0.004) { const pts = ys.filter((_, i) => i <= 12).map((y) => at(hw * (0.12 + 0.88 * ((y + half) / (1.5 * half))), y, z0 + thk)); body += `<g style="opacity:${Math.min(1, 0.35 + g * 1.6).toFixed(2)}">` + tag(poly([at(hw, -half, z0 + thk), ...pts, at(hw, 0.5 * half, z0 + thk)], P), "ideal") + "</g>"; }
  out.push(`<g class="iso-solid" data-seamless>${body}${L([-0.55, -0.15, 0.3, 0.7].map((f) => edge(hw * f, z0 + thk)).join(""), { tone: "faint" })}<path class="iso-line iso-edge" data-tone="hi" d="${edge(hw, z0 + thk)}${edge(-hw, z0 + thk)}${edge(hw, z0)}${poly(face, P)}${poly([at(-hw, -half, z0 + thk), at(hw, -half, z0 + thk)], P, false)}"/></g>`);
  /* sticks */
  const sl = (len * u) / 2, prof = [[0, 0], [5, 0], [5, 17], [3, 20], [0, 20]];
  const stick = (y, q, o) => { const c = Math.cos(q), s = Math.sin(q), z = z0 + thk, mm = (x, yy, zz) => [x * c - zz * s, y + yy, z + x * s + zz * c]; const ends = [-sl, sl].map((x) => prof.map(([a, h]) => mm(x, a, h)));
    const F = G.frameOf(mm(sl - 9, 5, 9), [0, 1, 0], [c, 0, s], [-s, 0, c]);
    return solid([...ends, ...prof.map((_, i) => { const j = (i + 1) % prof.length; return [ends[0][i], ends[0][j], ends[1][j], ends[1][i]]; })], P, o) + tag(G.circleOf(F, 0, 2.4, P), "void"); };
  const yj = -128, yg = 118, qj = ang(yj), topJ = z0 + thk + 20;
  out.push(stick(yj, qj, { tone: "hi", lit: true }));
  /* level sight line across the jack, and the gap at each tip */
  const c = Math.cos(qj), s = Math.sin(qj), tip = (sg) => [sg * sl * c - 20 * s, yj + 3, z0 + thk + sg * sl * s + 20 * c], lv = topJ;
  if (g > 0.004) { out.push(mark([[tip(-1)[0], yj + 5, lv], [tip(1)[0], yj + 5, lv]], P, "limit")); for (const sg of [-1, 1]) { const q = tip(sg); out.push(mark([[q[0], yj + 5, lv], [q[0], yj + 5, q[2]]], P, "mark wide")); } }
  out.push(stick(yg, 0, { tone: "hi" }));
  return svg(760, 470, `A board with two winding sticks standing on it, seen from its near end. The far stick is tilted by the board's twist.`, out);
}

/* 3. Compound miter box ----------------------------------------------------------- */
const P3 = k.fitProjection([[-20, 76, -20], [300, 76, -20], [-20, -76, -20], [300, -76, -20], [0, -30, 62], [228, 0, 70]], 900, 470, { pad: 10, azimuth: 63, elevation: 31 });
export function hopFig({ t, n }) {
  const P = P3, u = 8, m = M.hopper({ t, n }), out = [], b = { x: -20, y: -78, w: 326, d: 156, r: 6 };
  out.push(plate(b, -8, P), boards(b, -8, 7, P));
  const id = (x, y, z) => [x, y, z], X0 = -4, X1 = 104, yb = -22, yf = 22, top = 48, cx = 56;
  const kx = (y, z) => cx - (y - yf) * Math.tan(m.across * RAD) * 1 - (top - z) * Math.tan(m.down * RAD);
  const slot = (y, w = 1.3) => poly([[kx(y, top) - w, y, top], [kx(y, top) + w, y, top], [kx(y, 6) + w, y, 6], [kx(y, 6) - w, y, 6]], P);
  const notch = (y0, y1, w = 1.3) => poly([[kx(y0, top) - w, y0, top], [kx(y0, top) + w, y0, top], [kx(y1, top) + w, y1, top], [kx(y1, top) - w, y1, top]], P);
  out.push(box(X0, yb - 6, -8, X1 - X0, yf - yb + 12, 6, P, { tone: "mid" }));
  out.push(box(X0, yb - 6, -2, X1 - X0, 6, top + 2, P, { tone: "hi", r: 0.3, inner: "" }), tag(slot(yb), "force"), tag(notch(yb - 6, yb), "force"));
  /* the board being cut: the finished part runs out of the open end */
  const z1 = 6, bw = 34, y0 = yb + 0.5, y1 = y0 + bw, c = (y, z) => kx(y, z) + 1.4, xe = 142;
  out.push(hexa([[c(y0, -2), y0, -2], [xe, y0, -2], [xe, y1, -2], [c(y1, -2), y1, -2], [c(y0, z1 - 2), y0, z1 - 2], [xe, y0, z1 - 2], [xe, y1, z1 - 2], [c(y1, z1 - 2), y1, z1 - 2]], P, { tone: "hi", inner: L([0.3, 0.65].map((f) => k.segment([c(mix(y0, y1, f), z1 - 2), mix(y0, y1, f), z1 - 2], [xe, mix(y0, y1, f), z1 - 2], P)).join(""), { tone: "faint" }) }));
  out.push(mark([[c(y0, z1 - 2), y0, z1 - 2], [c(y1, z1 - 2), y1, z1 - 2]], P, "mark wide"));
  out.push(box(X0, yf, -14, X1 - X0, 6, top + 14, P, { tone: "hi", r: 0.3 }), tag(slot(yf + 6), "force"), tag(notch(yf, yf + 6), "force"));
  out.push(D([14, 38, 84, 97].map((x) => k.iso([x, yf + 6, -6], P)), { size: 1, tone: "hi" }));
  /* strips that tie the two sides together */
  for (const x of [X0 + 3, X1 - 9]) out.push(box(x, yb - 6, top, 6, yf - yb + 12, 3, P, { tone: "mid", r: 0.3 }), D([yb - 3, yf + 3].map((y) => k.iso([x + 3, y, top + 3], P)), { size: 0.8, tone: "hi" }));
  /* the hopper */
  const q = t * RAD, f = Math.tan(Math.PI / n), h = 46, th = 5, r0 = n === 4 ? 22 : n === 6 ? 24 : 26, ox = 228, oy = 0, z0 = -7.5, sc = Math.min(1.15, 66 / (r0 + h * Math.sin(q))), side = [];
  const turn = 90;
  for (const i of range(n)) { const w = (turn + (360 / n) * i) * RAD, e = [Math.cos(w), Math.sin(w)], lit = i === 0, slide = lit ? 12 : 0;
    const at = (r, z, sg) => [ox + (e[0] * (r + slide) - e[1] * sg * r * f) * sc, oy + (e[1] * (r + slide) + e[0] * sg * r * f) * sc, z0 + z * sc];
    const lift = th * Math.sin(q), pr = [[r0, 0], [r0 + h * Math.sin(q), h * Math.cos(q)], [r0 + h * Math.sin(q) - th * Math.cos(q), h * Math.cos(q) + lift], [r0 - th * Math.cos(q), lift]];
    const A = pr.map(([r, z]) => at(r, z, -1)), B = pr.map(([r, z]) => at(r, z, 1));
    side.push([depth(mid3([...A, ...B]), P), solid([A, B, ...range(4).map((j) => [A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j]])], P, { tone: "hi", skin: lit ? (j) => (j < 2 ? "force" : null) : null })]); }
  side.sort((a, c2) => a[0] - c2[0]).forEach((s) => out.push(s[1]));
  return svg(900, 470, `A miter box with slanted saw slots and, beside it, a ${n}-sided hopper leaning ${t.toFixed(0)} degrees. One side is pulled out to show its cut ends.`, out);
}

/* 4. Miter shooting board ------------------------------------------------------------ */
const P4 = k.fitProjection([[-22, 192, -8], [152, 192, -8], [-22, -66, -8], [152, -66, -8], [60, -80, 20]], 760, 520, { pad: 10, azimuth: 60, elevation: 37 });
const P4h = k.fitProjection([[0, 24, -8], [122, 24, -8], [0, -36, 8], [122, -36, 8], [100, -48, 16]], 900, 470, { pad: 14, azimuth: 60, elevation: 30 });
const OUT = 5;
export function shootFig({ e, w, turned }, hero = false) {
  const P = hero ? P4h : P4, u = 5, out = [], b = { x: -24, y: -66, w: 178, d: 262, r: 6 }, s1 = (45 + e * OUT) * RAD, s2 = (45 + (turned ? -e : e) * OUT) * RAD;
  if (!hero) out.push(plate(b, -8, P), boards(b, -8, 11, P));
  const bed = (z, y, d, h, o) => { const pl = { x: 0, y, w: 122, d, r: 0.6 }; return S(k.slabOf(pl, z, h, P, 3, 0.7), o); };
  for (const x of [8, 104]) out.push(box(x, -34, -8, 9, 56, 4, P, { tone: "mid" }));
  out.push(bed(-4, -36, 60, 6, { tone: "hi" }), L(k.lineOnTop([0, 12], [122, 12], 2, P), { tone: "faint" }));
  out.push(bed(2, -36, 36, 6, { tone: "hi" }), L([-24, -12].map((y) => k.lineOnTop([0, y], [122, y], 8, P)).join(""), { tone: "faint" }));
  /* the stop: two faces meeting at the edge the plane runs along */
  const cx = 50, back = 30, sr = [[cx, 0], [cx - back / Math.tan(s2), -back], [cx + back / Math.tan(s1), -back]];
  const c = Math.cos(s1), s = Math.sin(s1), W = Math.min(w, 4) * u, len = hero ? 70 : 62;
  out.push(floor(sr, 8, 6, P, { tone: "hi" }), screw(cx - 9, -23, 14, P), screw(cx + 9, -23, 14, P), screw(cx, -14, 14, P));
  /* molding against the right face, its end on the line of the plane */
  const a0 = [cx + 0.4, 0], a1 = [cx + 0.4 + len * c, -len * s], e1 = [cx + 0.4 + W / s, 0], a2 = [a1[0] + W * s, a1[1] + W * c];
  const strip = (f0, f1, z, h, o) => { const p = (A, B, q) => [mix(A[0], B[0], q), mix(A[1], B[1], q)]; return floor([p(a0, e1, f0), p(a0, e1, f1), p(a1, a2, f1), p(a1, a2, f0)], z, h, P, o); };
  out.push(strip(0, 1, 8, 4, { tone: "hi", lit: true }), strip(0, 0.62, 12, 2.4, { tone: "hi", lit: true }), strip(0, 0.3, 14.4, 2, { tone: "hi", lit: true }));
  /* the plane on its side, sole against the bed's edge */
  const pm = (x, y, z) => [(hero ? 106 : 104) - x * u * 0.98, 0.4 + z * u, 2 + y * u];
  out.push(planeTool(pm, P, u));
  if (hero) return svg(900, 470, "A plane on its side trimming the end of a mitered molding on a shooting board.", out);
  /* the frame, held square */
  const side = 112, fx = 10, fy = 62, fw = w * 7, n1 = 1 / Math.tan(s1), n2 = 1 / Math.tan(s2), v = s1 + s2 > Math.PI / 2 + 1e-6 ? fw * (1 - n1) : 0;
  const C = [[0, 0], [side, 0], [side, side], [0, side]], dir = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const to = (i, p, q) => [fx + C[i][0] + dir[i][0] * p + dir[(i + 1) % 4][0] * q, fy + C[i][1] + dir[i][1] * p + dir[(i + 1) % 4][1] * q];
  out.push(box(fx - 4, fy - 4, -8, side + 8, side + 8, 1.2, P, { tone: "lo", r: 1 }));
  const gap = range(4).map((i) => { const j = (i + 3) % 4; /* end of piece j meets start of piece i */ return [to(j, side - v, 0), ...(v ? [to(i, 0, 0)] : []), to(i, v, 0), to(i, v + fw * n1, fw), to(j, side - v - fw * n2, fw)]; });
  if (Math.abs(s1 + s2 - Math.PI / 2) > 1e-4) gap.forEach((g) => out.push(tag(poly(g.map(([x, y]) => [x, y, -6.8]), P), "force")));
  [0, 3, 1, 2].forEach((i) => out.push(floor([to(i, v, 0), to(i, side - v, 0), to(i, side - v - fw * n2, fw), to(i, v + fw * n1, fw)], -6.8, 5, P, { tone: "hi", lit: i === 2 }), L(k.segment([...to(i, v + fw * n1 * 0.62, fw * 0.62), -1.8], [...to(i, side - v - fw * n2 * 0.62, fw * 0.62), -1.8], P), { tone: "lo" })));
  return svg(760, 520, `A miter shooting board with a plane on its side, and in front of it a picture frame cut on that board. ${M.miter({ e, w, turned }).off ? "Every corner of the frame has a gap." : "The corners of the frame close."}`, out);
}

/* 5. Evenly spaced boring guide --------------------------------------------------------- */
const P5 = k.fitProjection([[-20, 60, -8], [318, 60, -8], [-20, -62, -8], [318, -62, -8], [250, 0, 126], [100, 0, 90]], 900, 500, { pad: 10, azimuth: 68, elevation: 27 });
export function boreFig({ e, h, two }) {
  const P = P5, out = [], u = 8, ex = 3, b = { x: -22, y: -62, w: 346, d: 126, r: 6 }, err = (i) => ((i * e) / 64) * ex, px = (i) => 14 + (i * M.SPACE + err(i)) * u * 0.92, y = 2, i = Math.round(h) - 1;
  out.push(plate(b, -8, P), boards(b, -8, 6, P));
  /* the side being bored, with its fence and a rule */
  out.push(box(-6, -22, -8, 216, 46, 7, P, { tone: "hi", bevel: 0.6 }));
  out.push(box(-6, -20, -1, 216, 7, 13, P, { tone: "mid" }));
  const clamp = (x) => box(x, -25, -14 + 6, 6, 4, 22, P, { tone: "hi" }) + box(x, -25, 14, 6, 13, 4, P, { tone: "hi" }) + cyl(x + 3, -16, 1.6, 11.8, 9, P, { tone: "hi" }) + pin([x - 3, -16, 20], [x + 9, -16, 20], 0.9, P, { tone: "hi" });
  const rule = { x: -2, y: 16, w: 208, d: 7, r: 0.4 };
  out.push(S(k.slabOf(rule, -1, 0.8, P, 2), { tone: "lo" }), L(range(12).map((q) => k.lineOnTop([14 + q * M.SPACE * u * 0.92, 16], [14 + q * M.SPACE * u * 0.92, 23], -0.2, P)).join(""), { tone: "hi" }), L(range(11).map((q) => k.lineOnTop([14 + (q + 0.5) * M.SPACE * u * 0.92, 16], [14 + (q + 0.5) * M.SPACE * u * 0.92, 19.5], -0.2, P)).join(""), { tone: "mid" }));
  for (const q of range(i + 1)) { out.push(tag(k.ring(px(q), y, 2.6, -1, P, 24), "void")); const tx = 14 + q * M.SPACE * u * 0.92; if (Math.abs(px(q) - tx) > 0.05) out.push(mark([[tx, 14.4, -1], [px(q), 14.4, -1]], P, "mark wide")); }
  out.push(clamp(2)); 
  /* the guide on the hole before, bit in its other hole */
  const g0 = px(i - 1), g1 = px(i), gx = g0 - 7;
  out.push(box(gx, y - 9, -1, g1 - g0 + 14, 18, 8, P, { tone: "hi", bevel: 0.6, lit: true }), cyl(g0, y, 2.6, 7, 2.4, P, { tone: "hi" }), tag(k.ring(g1, y, 2.7, 7, P, 24), "void"));
  /* brace and bit */
  const zb = 7; out.push(cyl(g1, y, 2, zb, 26, P, { tone: "hi", inner: L(range(5).map((q) => k.sideArc(g1, y, 2, zb + 2 + q * 4, P)).join(""), { tone: "mid" }) }), cyl(g1, y, 3.6, zb + 26, 9, P, { tone: "hi", inner: L(k.knurl(g1, y, 3.6, zb + 26, zb + 35, 26, P), { tone: "lo" }) }));
  const J = [[0, 35], [0, 40], [15, 44], [15, 62], [0, 66], [0, 74]].map(([x, z]) => [g1 + x, y, zb + z]);
  for (let q = 0; q < 5; q++) out.push(pin(J[q], J[q + 1], q === 2 ? 3.4 : 1.7, P, { tone: "hi" }));
  out.push(S(k.cylinder(g1, y, 8, zb + 74, 4, P, 36, 1), { tone: "hi" }));
  out.push(clamp(198));
  /* the cabinet: two sides, four rows of holes, one shelf */
  const X0 = 236, X1 = 308, yb = -46, yf = 4, v = 4.2, zz = (q) => 4 + (q * M.SPACE + err(q) * 2) * v, zt = (q) => 4 + q * M.SPACE * v, H = 24 * v + 22;
  const odd = (row, q) => (two && row === "near" ? zt(q) : zz(q));
  out.push(box(X0, yb - 3, -8, X1 - X0 + 5, 3, H, P, { tone: "mid" }));
  out.push(box(X0 - 5, yb - 3, -8, 5, yf - yb + 3, H, P, { tone: "hi" }));
  const holes = (x, yy, row) => D(range(12).map((q) => k.iso([x, yy, odd(row, q)], P)), { size: 1, tone: "hi" });
  out.push(holes(X0, yb + 8, "a"), holes(X0, yf - 9, "near"));
  out.push(box(X0, yb, -8, X1 - X0, yf - yb, 5, P, { tone: "mid" }));
  const pinAt = (x, yy, z) => pin([x, yy, z], [x + 6, yy, z], 1.1, P, { tone: "hi" });
  const zs = zz(i), zl = odd("near", i); out.push(pinAt(X0, yb + 8, zs), pinAt(X1 - 6, yb + 8, zs), pinAt(X1 - 6, yf - 9, zs));
  /* shelf rests on the three matching pins */
  out.push(two && zs - zl > 0.3 ? tag(poly([[X0 + 1, yf - 9, zl + 1.1], [X0 + 5, yf - 9, zl + 1.1], [X0 + 5, yf - 9, zs + 1.2], [X0 + 1, yf - 9, zs + 1.2]], P), "force") : "");
  out.push(pinAt(X0, yf - 9, zl));
  out.push(S(k.slabOf({ x: X0 + 0.5, y: yb, w: X1 - X0 - 1, d: yf - yb - 1, r: 0.4 }, zs + 1.2, 3.6, P, 2), { tone: "hi" }));
  if (two && zs - zl > 0.3) out.push(mark([[X0 + 3, yf - 1, zl + 1.2], [X0 + 3, yf - 1, zs + 1.2]], P, "mark wide"));
  out.push(box(X1, yb - 3, -8, 5, yf - yb + 3, H, P, { tone: "hi" }));
  out.push(box(X0 - 7, yb - 5, H - 8, X1 - X0 + 14, yf - yb + 7, 4, P, { tone: "hi", bevel: 0.6 }));
  return svg(900, 500, `A boring guide indexing along a cabinet side to hole ${i + 1}, and the finished cabinet with a shelf on that row of pins.`, out);
}

/* 6. Diagonal strips in a frame ------------------------------------------------------------ */
const P6 = k.fitProjection([[-36, -36, -8], [262, -36, -8], [-36, 196, -8], [262, 196, -8], [110, 80, 24]], 760, 490, { pad: 10, azimuth: 57, elevation: 42 });
export function rackFig({ W, H, d }) {
  const P = P6, u = 6, ex = 3, out = [], b = { x: -34, y: -34, w: 292, d: 226, r: 6 }, w = W * u, h = H * u, sh = d * u * ex, rl = 15;
  out.push(plate(b, -8, P), boards(b, -8, 9, P));
  /* L-shaped stop at the closed corner */
  out.push(floor([[-20, -20], [w + 10, -20], [w + 10, -3], [-3, -3], [-3, 26], [-20, 26]], -8, 12, P, { tone: "mid", convex: false }));
  for (const [x, y] of [[-11, -11], [w * 0.5, -11], [w - 4, -11], [-11, 16]]) out.push(screw(x, y, 4, P));
  const at = (x, y) => [x + (sh * y) / h, y], q = (x0, y0, x1, y1) => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)];
  const z = -8, t = 8, rails = [q(0, 0, w, rl), q(0, rl, rl, h - rl), q(w - rl, rl, w, h - rl), q(0, h - rl, w, h)];
  /* wedge pairs on the two open sides */
  const wedge = (x, y, along) => { const p = along === "x" ? [[x, y], [x + 34, y], [x + 34, y + 3], [x, y + 9]] : [[x, y], [x + 9, y], [x + 3, y + 34], [x, y + 34]], r = along === "x" ? [[x + 6, y + 9.4], [x + 40, y + 3.4], [x + 40, y + 12], [x + 6, y + 12]] : [[x + 9.4, y + 6], [x + 12, y + 6], [x + 12, y + 40], [x + 3.4, y + 40]]; return floor(p, z, 9, P, { tone: "hi" }) + floor(r, z, 9, P, { tone: "hi" }); };
  rails.forEach((r, i) => out.push(floor(r, z, t, P, { tone: "hi" })));
  out.push(D([[rl / 2, rl / 2], [w - rl / 2, rl / 2], [rl / 2, h - rl / 2], [w - rl / 2, h - rl / 2]].map(([x, y]) => k.iso([...at(x, y), 0], P)), { size: 1.2, tone: "hi" }));
  /* the same pair of strips on both diagonals, points in the inner corners */
  const c = [at(rl, rl), at(w - rl, rl), at(w - rl, h - rl), at(rl, h - rl)], strips = (A, B, z0, key) => {
    const L0 = Math.hypot(B[0] - A[0], B[1] - A[1]), e1 = [(B[0] - A[0]) / L0, (B[1] - A[1]) / L0], n = [-e1[1], e1[0]], to = (s, v) => [A[0] + e1[0] * s + n[0] * v, A[1] + e1[1] * s + n[1] * v], hw = 3.4, tip = 9, mid = L0 / 2;
    const one = (from, end, zz, sg) => floor(sg > 0 ? [to(from, 0), to(from + tip, -hw), to(end, -hw), to(end, hw), to(from + tip, hw)] : [to(end, -hw), to(from - tip, -hw), to(from, 0), to(from - tip, hw), to(end, hw)], zz, 3, P, { tone: "hi" });
    return { L0, to, mid, hw, svg: one(0, mid + 24, z0, 1) + one(L0, mid - 24, z0 + 3, -1), key }; };
  const s1 = strips(c[1], c[3], z, "a"), s2 = strips(c[0], c[2], z + 6, "b"), pen = (s, z0, off) => { const lo = s.mid + 16; return mark([[...s.to(lo, s.hw), z0 + 0.6], [...s.to(lo, s.hw), z0 + 3]], P, "mark wide") + mark([[...s.to(lo + off, s.hw), z0 + 3], [...s.to(lo + off, s.hw), z0 + 6], [...s.to(lo + off, -s.hw), z0 + 6]], P, "mark wide"); };
  /* marks were made on the first diagonal; on the second they part by the difference */
  const part = s2.L0 - s1.L0;
  out.push(s1.svg, pen(s1, z, 0), s2.svg, pen(s2, z + 6, part));
  const rx = at(w, h * 0.45)[0] + 0.6, by = h + 0.6;
  out.push(wedge(rx, h * 0.45 - 17, "y"), wedge(at(w * 0.45, h)[0], by, "x"));
  if (rx + 27 < 250) out.push(box(rx + 12.5, h * 0.45 - 24, z, 13, 52, 11, P, { tone: "mid" }), screw(rx + 19, h * 0.45 - 14, z + 11, P), screw(rx + 19, h * 0.45 + 18, z + 11, P));
  out.push(box(at(w * 0.45, h)[0] - 6, by + 12.5, z, 54, 13, 11, P, { tone: "mid" }), screw(at(w * 0.45, h)[0] + 4, by + 19, z + 11, P), screw(at(w * 0.45, h)[0] + 38, by + 19, z + 11, P));
  return svg(760, 490, `A frame lying on a plywood base with pointed strips across both diagonals. ${Math.abs(d) < 0.01 ? "The pencil marks line up." : "The pencil marks no longer line up on the second diagonal."}`, out);
}

/* 7. Bevel support block -------------------------------------------------------------------- */
const P7 = k.fitProjection([[-24, -50, -8], [196, -50, -8], [-24, 116, -8], [196, 116, -8], [150, -50, 120]], 760, 510, { pad: 10, azimuth: 56, elevation: 28 });
export function bevFig({ b, T }) {
  const P = P7, out = [], base = { x: -26, y: -50, w: 226, d: 168, r: 6 }, q = b * RAD, t = T * 80, len = t / Math.sin(q);
  out.push(plate(base, -8, P), boards(base, -8, 7, P));
  /* stone in its tray */
  out.push(box(-8, 0, -8, 190, 78, 9, P, { tone: "mid", bevel: 0.6 }), box(-2, 6, 1, 178, 66, 19, P, { tone: "hi", inner: L(k.sideSeam({ x: -2, y: 6, w: 178, d: 66, r: 0.6 }, 11, P, 3), { tone: "mid" }) }));
  const zs = 20, h = [Math.SQRT1_2, -Math.SQRT1_2], n = [Math.SQRT1_2, Math.SQRT1_2], half = 15, E = [46, 60];
  const at = (s, v, z) => [E[0] + h[0] * s + n[0] * v, E[1] + h[1] * s + n[1] * v, zs + z];
  /* scratches run at 45 degrees to the edge */
  out.push(L([12, 30, 104, 122, 140].map((x) => k.lineOnTop([x, 72], [x + 34, 38], zs, P)).join(""), { tone: "faint", free: true }));
  const body = 118, c = Math.cos(q), s = Math.sin(q), prof = [[0, 0], [len, 0], [len + (body - len * c) * c, (body - len * c) * s], [body * c, body * s]];
  /* the support block sits under the blade, behind the bevel */
  const x0 = len + 1, x1 = x0 + 40, sup = [[x0, 0], [x1, 0], [x1, 41 * Math.tan(q)], [x0, Math.tan(q)]];
  out.push(slice(at, sup, -half - 3, half + 3, P, { tone: "hi", inner: "" }));
  const near = (p) => poly(p.map(([a, z]) => at(a, half, z)), P);
  out.push(slice(at, prof, -half, half, P, { tone: "hi", inner: tag(near([[0, 0], [len, 0], [len * c * c, len * c * s]]), "ideal") }));
  out.push(mark([at(0, half, 0), at(len, half, 0)], P, "mark wide"), mark([at(0, -half, 0), at(0, half, 0)], P, "mark wide"));
  /* tang, ferrule and handle, on the middle line of the blade */
  const mv = (d) => { const o = t / 2; return at(d * c + o * s, 0, d * s - o * c); };
  out.push(pin(mv(body), mv(body + 9), 4.5, P, { tone: "hi" }), pin(mv(body + 9), mv(body + 16), 7.5, P, { tone: "hi" }));
  const F = G.frameAlong(mv(body + 16), G.sub3(mv(body + 17), mv(body + 16)));
  out.push(S(G.solidOf([[0, 7], [8, 9.5, 1], [24, 8.6, 1], [44, 10, 1], [54, 8, 1], [58, 4, 1]], F, P), { tone: "hi" }));
  return svg(760, 510, `A chisel held askew on a sharpening stone by a ${b.toFixed(0)} degree support block, its bevel flat on the stone.`, out);
}
