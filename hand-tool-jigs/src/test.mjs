import * as M from "./model.mjs";
let bad = 0;
const ok = (name, got, want, tol) => { const p = Math.abs(got - want) <= tol; if (!p) bad++; console.log(p ? "ok  " : "FAIL", name, got.toFixed(4), "expected", want); };
console.log("Against the book");
ok("p152 bevel twice the thickness is 30 degrees", M.bevel({ b: 30, T: 0.125 }).times, 2, 1e-9);
ok("p42 square corners give equal diagonals", M.rack({ W: 36, H: 24, d: 0 }).diff, 0, 1e-9);
ok("p42 a square needs 45 degree points", M.rack({ W: 24, H: 24, d: 0 }).point, 45, 1e-9);
ok("p95 two 45 degree faces make 90", M.miter({ e: 0, w: 3, turned: 0 }).sum, 90, 1e-9);
ok("p79 kerf across the top, 60 degrees, within 1", M.hopper({ t: 36.5, n: 4 }).top, 60, 1);
ok("p79 kerf down the side, 52 degrees, within 1", M.hopper({ t: 36.5, n: 4 }).side, 52, 1);
{ const v = [20, 25, 30, 35].map((a) => M.vblock({ a, t: 0.75, F: 30, mu: 0.35 })); let down = true; for (let i = 1; i < v.length; i++) down &&= v[i].hold < v[i - 1].hold && v[i].split < v[i - 1].split; ok("p18 wider V holds less, narrower V splits more", +down, 1, 0); }
console.log("Independent checks");
{ // force balance along and across the board
  const a = 25, F = 30, mu = 0.35, m = M.vblock({ a, t: 0.75, F, mu }), h = (12.5 * Math.PI) / 180; ok("push balances", 2 * m.N * (Math.sin(h) + mu * Math.cos(h)), F, 1e-9); }
{ // cut angles from 3D vectors: build two neighboring sides and slice them on the plane between them
  for (const [t, n] of [[36.5, 4], [20, 6], [70, 8]]) { const q = (t * Math.PI) / 180, f = Math.PI / n, m = [Math.cos(f), Math.sin(f), 0]; const up = [0, Math.sin(q), Math.cos(q)], th = [0, Math.cos(q), -Math.sin(q)], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const r = M.hopper({ t, n });
    ok(`hopper ${t} x${n} across`, r.across, (Math.atan2(d(m, up), m[0]) * 180) / Math.PI, 1e-9); ok(`hopper ${t} x${n} down`, r.down, (Math.atan2(d(m, th), m[0]) * 180) / Math.PI, 1e-9); } }
ok("upright box bevels at 45", M.hopper({ t: 0, n: 4 }).side, 45, 1e-9); ok("flat frame miters at 45", M.hopper({ t: 90, n: 4 }).top, 45, 1e-9);
{ // racked frame from coordinates
  const W = 36, H = 24, d = 0.5, y = Math.sqrt(H * H - d * d), m = M.rack({ W, H, d }); ok("long diagonal", m.long, Math.hypot(W + d, y), 1e-9); ok("short diagonal", m.short, Math.hypot(W - d, y), 1e-9); }
ok("1 degree off, 3 in molding", M.miter({ e: 1, w: 3, turned: 0 }).gap, (3 / Math.sin((46 * Math.PI) / 180)) * 2 * Math.sin(Math.PI / 180), 1e-9);
ok("turned stop still closes", M.miter({ e: 1.5, w: 3, turned: 1 }).gap, 0, 1e-9);
console.log("Ends of every range");
const R = { vblock: { a: [10, 45], t: [0.5, 1], F: [10, 80], mu: [0.2, 0.5] }, winding: { L: [6, 30], W: [5, 12], g: [0, 0.25] }, hopper: { t: [0, 90], n: [4, 6, 8] }, miter: { e: [-2, 0, 2], w: [1, 4], turned: [0, 1] }, bore: { e: [0, 2], h: [2, 12], two: [0, 1] }, rack: { W: [24, 36], H: [14, 24], d: [-1, 0, 1] }, bevel: { b: [20, 45], T: [0.0625, 0.25] } };
let n = 0;
for (const f in R) { const K = Object.keys(R[f]); const go = (i, o) => { if (i === K.length) { n++; for (const [q, v] of Object.entries(M[f](o))) if (typeof v === "number" && !isFinite(v)) { bad++; console.log("FAIL", f, o, q, v); } return; } for (const v of R[f][K[i]]) go(i + 1, { ...o, [K[i]]: v }); }; go(0, {}); }
console.log("    ", n, "corner cases, all finite");
console.log(bad ? bad + " failed" : "all passed"); process.exit(bad ? 1 : 0);
