const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const VULGAR = { "1/2": "½", "1/4": "¼", "3/4": "¾", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞" }, digits = (n, set) => String(n).replace(/\d/g, (c) => [...set][c]);
const inch = (v) => { let s = Math.round(v * 16), w = Math.floor(s / 16), n = s % 16, d = 16; while (n && n % 2 === 0) { n /= 2; d /= 2; } return (w || !n ? w : "") + (n ? VULGAR[n + "/" + d] || digits(n, "⁰¹²³⁴⁵⁶⁷⁸⁹") + "⁄" + digits(d, "₀₁₂₃₄₅₆₇₈₉") : "") + " in"; };
const inch64 = (v) => { let n = Math.round(v * 64), d = 64; if (!n) return "none"; while (n % 2 === 0) { n /= 2; d /= 2; } return (VULGAR[n + "/" + d] || (n === d ? "1" : digits(n, "⁰¹²³⁴⁵⁶⁷⁸⁹") + "⁄" + digits(d, "₀₁₂₃₄₅₆₇₈₉"))) + " in"; };
const thou = (v) => (v < 0.0005 ? "none" : v.toFixed(3) + " in"), deg = (v) => v.toFixed(1) + "°", lb = (v) => (v < 0.05 ? "none" : v.toFixed(v < 10 ? 1 : 0) + " lb");
const SIDES = [4, 6, 8];
const PROB = {
  vblock: { fig: Figs.vFig, model: Model.vblock, book: { a: 25, t: 0.75, F: 30, mu: 0.35 }, ctl: [["a", 10, 45, 1, (v) => v + "°"], ["mu", 0.2, 0.5, 0.01, (v) => v.toFixed(2)], ["F", 10, 80, 5, (v) => v + " lb"], ["t", 0.5, 1, 0.0625, inch]],
    out: { hold: lb, N: lb, split: lb },
    plot: { x: [10, 45], y: [0, 40], f: [(a, s) => Model.vblock({ ...s, a }).hold, (a, s) => Model.vblock({ ...s, a }).split], at: (s) => [s.a, Model.vblock(s).hold], pick: () => 0, xt: [10, 15, 20, 25, 30, 35, 40, 45], yt: [0, 10, 20, 30, 40] } },
  winding: { fig: Figs.windFig, model: Model.winding, book: { L: 18, W: 8, g: 0.125 }, ctl: [["L", 6, 30, 1, (v) => v + " in"], ["W", 5, 12, 0.5, (v) => v.toFixed(1) + " in"], ["g", 0, 0.25, 0.015625, inch64]],
    out: { gap: thou, times: (v) => v.toFixed(2) + " times", plane: inch64 },
    plot: { x: [6, 30], y: [0, 0.8], f: [(L, s) => Model.winding({ ...s, L }).gap, (L, s) => s.g], at: (s) => [s.L, Model.winding(s).gap], pick: () => 0, xt: [6, 12, 18, 24, 30], yt: [0, 0.2, 0.4, 0.6, 0.8] } },
  hopper: { fig: Figs.hopFig, model: Model.hopper, book: { t: 36.5, n: 4 }, ctl: [["t", 0, 90, 0.5, (v) => v.toFixed(1) + "°"], ["n", "opt", SIDES, "nOpt"]],
    out: { top: deg, side: deg },
    plot: { x: [0, 90], y: [40, 90], f: [(t, s) => Model.hopper({ ...s, t }).top, (t, s) => Model.hopper({ ...s, t }).side], at: (s) => [s.t, Model.hopper(s).top], at2: (s) => [s.t, Model.hopper(s).side], pick: () => -1, xt: [0, 30, 60, 90], yt: [45, 60, 75, 90] } },
  miter: { fig: Figs.shootFig, model: Model.miter, book: { e: 0, w: 3, turned: 0 }, ctl: [["e", -2, 2, 0.25, (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(2) + "°"], ["w", 1, 4, 0.25, inch], ["turned", "opt", [0, 1], "turnOpt"]],
    out: { sum: deg, gap: thou, step: thou, total: deg },
    plot: { x: [-2, 2], y: [0, 0.4], f: [(e, s) => Model.miter({ ...s, e, turned: 0 }).gap, () => 0], at: (s) => [s.e, Model.miter(s).gap], pick: (s) => s.turned, xt: [-2, -1, 0, 1, 2], yt: [0, 0.1, 0.2, 0.3, 0.4] } },
  boring: { fig: Figs.boreFig, model: Model.bore, book: { e: 1, h: 9, two: 0 }, ctl: [["e", 0, 2, 0.25, (v) => (v / 64).toFixed(3) + " in"], ["h", 2, 12, 1, (v) => String(v)], ["two", "opt", [0, 1], "twoOpt"]],
    out: { at: (v) => v.toFixed(3) + " in", off: thou, rock: thou },
    plot: { x: [1, 12], y: [0, 0.4], f: [(h, s) => Model.bore({ ...s, h }).off, () => 0], at: (s) => [s.h, Model.bore(s).off], pick: () => 0, xt: [1, 3, 5, 7, 9, 11], yt: [0, 0.1, 0.2, 0.3, 0.4] } },
  rack: { fig: Figs.rackFig, model: Model.rack, book: { W: 36, H: 24, d: 0.25 }, ctl: [["d", -1, 1, 0.0625, (v) => (v < 0 ? "−" : "") + inch(Math.abs(v))], ["W", 24, 36, 1, (v) => v + " in"], ["H", 14, 24, 1, (v) => v + " in"]],
    out: { diff: (v) => (Math.abs(v) < 0.0005 ? "none" : Math.abs(v).toFixed(2) + " in"), corner: deg, point: deg }, by: { diff: Math.abs },
    plot: { x: [-1, 1], y: [0, 2], f: [(d, s) => Math.abs(Model.rack({ ...s, d }).diff), (d) => Math.abs(d)], at: (s) => [s.d, Math.abs(Model.rack(s).diff)], pick: () => 0, xt: [-1, -0.5, 0, 0.5, 1], yt: [0, 0.5, 1, 1.5, 2] } },
  bevel: { fig: Figs.bevFig, model: Model.bevel, book: { b: 25, T: 0.125 }, ctl: [["b", 20, 45, 1, (v) => v + "°"], ["T", 0.0625, 0.25, 0.015625, inch64]],
    out: { times: (v) => v.toFixed(2) + " times", len: (v) => v.toFixed(3) + " in", behind: (v) => v.toFixed(3) + " in" },
    plot: { x: [20, 45], y: [0, 3], f: [(b) => Model.bevel({ b, T: 1 }).times], at: (s) => [s.b, Model.bevel(s).times], pick: () => 0, xt: [20, 25, 30, 35, 40, 45], yt: [0, 1, 2, 3] } },
};
const KEYS = Object.keys(PROB), state = {}, shown = {};
const boot = (data) => {
  for (const id of KEYS) { state[id] = { ...PROB[id].book, ...(data && data[id]) }; shown[id] = { ...state[id] }; }
  $("#sections").innerHTML = KEYS.map(sectionHtml).join("");
  $("#hero-fig").innerHTML = Figs.shootFig({ e: 0, w: 2.5, turned: 0 }, true);
  $("#left").innerHTML = S.left.map((t) => `<li>${t}</li>`).join("");
  for (const id of KEYS) wire(id);
};
function quiz(id, name, q, opts) { return `<fieldset class="quiz" data-quiz="${name}"><legend>${q}</legend><div class="opts">${opts.map((o, i) => `<button type="button" id="${id}-${name}-${i}" data-i="${i}" aria-pressed="false">${o[0]}</button>`).join("")}</div><p class="say" aria-live="polite"></p></fieldset>`; }
function sectionHtml(id, i) {
  const t = S.P[id], p = PROB[id], nx = KEYS[i + 1];
  const ctl = p.ctl.map((c) => { const [key, a, b, st] = c, sy = t.sym[key] ? ` <i>${t.sym[key]}</i>` : "";
    return a === "opt" ? `<div class="ctl"><span id="${id}-${key}-l">${t.ctl[key]}${sy}</span><div class="seg" role="group" aria-labelledby="${id}-${key}-l">${b.map((v, j) => `<button type="button" id="${id}-${key}-${v}" data-key="${key}" data-v="${v}">${t[st][j]}</button>`).join("")}</div></div>`
      : `<div class="ctl"><label for="${id}-${key}">${t.ctl[key]}${sy}</label><output id="${id}-${key}-v" for="${id}-${key}"></output><input type="range" id="${id}-${key}" data-key="${key}" min="${a}" max="${b}" step="${st}"></div>`; }).join("");
  return `<section id="${id}" class="prob"><div class="wrap">
  <header><h2>${t.h}</h2><p class="ref">${t.ref}</p></header>
  <div class="two"><p class="problem">${t.problem}</p><div><h3>${S.predict}</h3>${quiz(id, "p", t.q, t.a)}</div></div>
  <div class="bench"><figure><div class="fig iso ${id}"></div><figcaption>${t.hint}</figcaption></figure>
  <div class="panel"><h3>${S.controls}</h3>${ctl}
  <table><thead><tr><th></th><th>${S.now}</th><th>${S.book}</th></tr></thead><tbody>${Object.keys(p.out).map((o) => `<tr data-out="${o}"><th scope="row">${t.out[o]}</th><td class="v"></td><td class="b"></td></tr>`).join("")}</tbody></table>
  <button type="button" class="reset" id="${id}-reset">${S.reset}</button></div></div>
  <div class="cause" aria-live="polite"><p class="verdict"></p><p class="delta"></p></div>
  <div class="learn ${p.plot ? "" : "noplot"}"><div><h3>${S.theory}</h3>${t.theory}<p class="eq">${t.eq}</p><dl>${t.keys.map(([a, b]) => `<dt><i>${a}</i></dt><dd>${b}</dd>`).join("")}</dl></div>
  <div><h3>${S.worked}</h3><ol class="work"></ol></div>${p.plot ? `<div><h3>${t.plot.title}</h3><div class="plot"></div></div>` : ""}</div>
  <p class="small"><b>${S.added}</b> ${t.add}</p>${t.warn ? `<p class="warn">${t.warn}</p>` : ""}
  <div class="two checkrow"><div><h3>${S.check}</h3>${quiz(id, "c", t.cq, t.ca)}</div><div class="recap"><p>${t.recap}</p>${nx ? `<a href="#${nx}">${S.next} ${t.next}</a>` : ""}</div></div>
  </div></section>`;
}
function plotSvg(id, s) {
  const p = PROB[id].plot, t = S.P[id].plot, W = 380, H = 262, l = 40, r = 10, top = 28, bot = 40;
  const X = (v) => l + ((v - p.x[0]) / (p.x[1] - p.x[0])) * (W - l - r), Y = (v) => H - bot - ((Math.min(p.y[1], Math.max(p.y[0], v)) - p.y[0]) / (p.y[1] - p.y[0])) * (H - top - bot), sel = p.pick(s), at = p.at(s);
  const lines = p.f.map((f, i) => { let d = "", pen = false, last = null; for (let q = 0; q <= 100; q++) { const x = p.x[0] + ((p.x[1] - p.x[0]) * q) / 100, y = f(x, s); if (y === null || y > p.y[1]) { pen = false; continue; } d += (pen ? "L" : "M") + X(x).toFixed(1) + " " + Y(y).toFixed(1); pen = true; last = [X(x), Y(y)]; } return { d, i, last }; });
  const lab = PROB_LABEL[id](s, X, Y);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.title}">${p.yt.map((v) => `<path class="grid" d="M${l} ${Y(v)}H${W - r}"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join("")}${p.xt.map((v) => `<text x="${X(v)}" y="${H - bot + 16}" text-anchor="middle">${String(v).replace("-", "−")}</text>`).join("")}<text x="${(l + W - r) / 2}" y="${H - 5}" text-anchor="middle">${t.x}</text>${lines.map((q) => `<path class="ln${q.i === sel || sel < 0 ? " on" : ""}" d="${q.d}"/>`).join("")}${lab.map((q, i) => `<text class="nm${i === sel || sel < 0 ? " on" : ""}" x="${q[0]}" y="${q[1]}" text-anchor="${q[2] || "start"}">${t.names[i]}</text>`).join("")}${at[1] === null ? "" : `<circle class="pt" cx="${X(at[0])}" cy="${Y(at[1])}" r="5"/>`}${p.at2 ? `<circle class="pt" cx="${X(p.at2(s)[0])}" cy="${Y(p.at2(s)[1])}" r="5"/>` : ""}<text x="2" y="12" class="yl">${t.y}</text></svg>`;
}
const PROB_LABEL = {
  vblock: (s, X, Y) => [[X(10.5), Y(Math.max(3, Model.vblock({ ...s, a: 10.5 }).hold * 0.35))], [X(44), Math.max(14, Y(Math.min(40, Model.vblock({ ...s, a: 27 }).split)) - 7), "end"]],
  winding: (s, X, Y) => [[X(24), Y(Math.min(0.74, Model.winding({ ...s, L: 24 }).gap)) - 8, "end"], [X(30), Y(s.g) + 17, "end"]],
  hopper: (s, X, Y) => [[X(24), Y(Model.hopper({ ...s, t: 24 }).top) - 16], [X(2), Y(Model.hopper({ ...s, t: 4 }).side) + 17]],
  miter: (s, X, Y) => [[X(-1.05), Y(Model.miter({ e: 1.3, w: s.w, turned: 0 }).gap) - 6], [X(0.62), Y(0) - 6]],
  boring: (s, X, Y) => [[X(8.8), Y(Model.bore({ ...s, h: 9 }).off) - 10, "end"], [X(12), Y(0) - 7, "end"]],
  rack: (s, X, Y) => [[X(0.5), Y(1) - 34, "end"], [X(1), Y(0.32), "end"]],
  bevel: (s, X, Y) => [[X(31), Y(1.95) - 10]],
};
function wire(id) {
  const el = $("#" + id), p = PROB[id];
  $$("input[type=range]", el).forEach((i) => i.addEventListener("input", () => { state[id][i.dataset.key] = +i.value; go(id); }));
  $$(".seg button", el).forEach((b) => b.addEventListener("click", () => { state[id][b.dataset.key] = +b.dataset.v; go(id); }));
  $(".reset", el).addEventListener("click", () => { state[id] = { ...p.book }; go(id); });
  $$(".quiz", el).forEach((q) => q.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const t = S.P[id], pre = q.dataset.quiz === "p", list = pre ? t.a : t.ca, o = list[+b.dataset.i];
    $$("button", q).forEach((x) => { const on = x === b, right = list[+x.dataset.i][1]; x.setAttribute("aria-pressed", on); x.className = on ? (right ? "right" : "wrong") : pre && right ? "right" : ""; });
    $(".say", q).textContent = pre ? (o[1] ? "Yes. " : "Not quite. ") + t.why : o[2]; if (pre) render(id); }));
 
  render(id, true);
}
const same = (a, b) => a === b || (a !== null && b !== null && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)));
function render(id, first) {
  const el = $("#" + id), p = PROB[id], t = S.P[id], s = state[id], m = p.model(s), b = p.model(p.book);
  p.ctl.forEach(([key, a, , , f]) => { if (a === "opt") $$(`[data-key="${key}"]`, el).forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.v === s[key]))); else { const i = $(`#${id}-${key}`); i.value = s[key]; const txt = f(s[key]); $(`#${id}-${key}-v`).textContent = txt; i.setAttribute("aria-valuetext", txt); const r = (100 * (s[key] - i.min)) / (i.max - i.min); i.style.setProperty("--p", r + "%"); } });
  const up = [], down = [], eq = [];
  for (const o in p.out) { const row = $(`[data-out="${o}"]`, el), g = (p.by && p.by[o]) || ((v) => v), eqv = same(g(m[o]), g(b[o])); $(".v", row).textContent = p.out[o](m[o]); $(".b", row).textContent = p.out[o](b[o]); const dir = eqv || m[o] === null || b[o] === null ? "" : g(m[o]) > g(b[o]) ? "up" : "down"; $(".v", row).dataset.dir = dir; (dir === "up" ? up : dir === "down" ? down : eqv ? eq : []).push(t.out[o].charAt(0).toLowerCase() + t.out[o].slice(1).split(",")[0]); }
  const list = (a, w) => (a.length ? `${w}: ${a.join(", ")}.` : "");
  const moved = Object.keys(p.book).some((q) => s[q] !== p.book[q]);
  $(".delta", el).textContent = moved ? `${S.vs} ${[list(up, S.up), list(down, S.down), list(eq, S.same)].filter(Boolean).join(" ")}` : S.atBook;
  $(".verdict", el).textContent = t.line(m, s, inch);
  $(".work", el).innerHTML = t.work(m, s, inch).map((x) => `<li>${x}</li>`).join("");
  if (p.plot) $(".plot", el).innerHTML = plotSvg(id, s);
  if (first) paint(id);
}
const paint = (id) => { $(`#${id} .fig`).innerHTML = PROB[id].fig(shown[id]); };
const running = {};
function go(id) {
  render(id);
  const whole = new Set(PROB[id].ctl.filter((c) => c[1] === "opt").map((c) => c[0]).concat("h"));
  if (still.matches) { shown[id] = { ...state[id] }; return paint(id); }
  if (running[id]) return;
  running[id] = true; let last = 0;
  const tick = (now) => { const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; let busy = false; const a = shown[id], b = state[id];
    for (const q in b) { if (whole.has(q)) a[q] = b[q]; else { a[q] += (b[q] - a[q]) * (1 - Math.exp(-dt / 0.09)); if (Math.abs(b[q] - a[q]) < 0.004 * Math.max(1, Math.abs(b[q]))) a[q] = b[q]; else busy = true; } }
    paint(id); if (busy) requestAnimationFrame(tick); else running[id] = false; };
  requestAnimationFrame(tick);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => state);
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
