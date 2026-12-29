const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const still = matchMedia("(prefers-reduced-motion: reduce)");
const VULGAR = { "1/2": "½", "1/4": "¼", "3/4": "¾", "1/8": "⅛", "3/8": "⅜", "5/8": "⅝", "7/8": "⅞" }, digits = (n, set) => String(n).replace(/\d/g, (c) => [...set][c]);
const inch = (v) => { let s = Math.round(v * 16), w = Math.floor(s / 16), n = s % 16, d = 16; while (n && n % 2 === 0) { n /= 2; d /= 2; } return (w || !n ? w : "") + (n ? VULGAR[n + "/" + d] || digits(n, "⁰¹²³⁴⁵⁶⁷⁸⁹") + "⁄" + digits(d, "₀₁₂₃₄₅₆₇₈₉") : "") + " in"; };
const dash = (v, f) => (v === null ? "n/a" : f(v));
const PROB = {
  frames: { fig: Figs.frameFig, model: Model.frame, book: { n: 2, R: 6 }, ctl: [["n", "opt", [1, 2, 4], "nOpt"], ["R", 4, 24, 0.5, (v) => v.toFixed(1) + " in"]],
    out: { strain: (v) => v.toFixed(1) + "%", t: (v) => inch(v), effort: (v) => v.toFixed(0) + "%" },
    plot: { x: [4, 24], y: [0, 21], f: [1, 2, 4].map((n) => (R) => Model.frame({ n, R }).strain), at: (s) => [s.R, Model.frame(s).strain], pick: (s) => [1, 2, 4].indexOf(s.n), xt: [4, 8, 12, 16, 20, 24], yt: [0, 5, 10, 15, 20] } },
  planks: { fig: Figs.hullFig, model: Model.planks, book: { n: 17, G: 75.5, th: 0.9375, x: 176 }, ctl: [["n", 14, 24, 1, (v) => String(v)], ["G", 60, 90, 0.5, (v) => v.toFixed(1) + " in"], ["th", 0.75, 1.5, 0.0625, (v) => inch(v)], ["x", 0, 442, 2, (v) => v + " in"]],
    out: { w5: (v) => inch(v), ratio: (v) => v.toFixed(1) + " times", wx: (v) => inch(v), board: (v) => v.toFixed(2) + " in" } },
  beams: { fig: Figs.beamFig, model: Model.beam, book: { W: 60, C: 5, own: 0 }, ctl: [["W", 24, 120, 2, (v) => Math.floor(v / 12) + " ft " + (v % 12 ? (v % 12) + " in" : "")], ["C", 1, 9, 0.5, (v) => v.toFixed(1) + " in"], ["own", "opt", [0, 1], "ownOpt"]],
    out: { h: (v) => v.toFixed(2) + " in", slope: (v) => v.toFixed(1) + "°", R: (v) => (v / 12).toFixed(1) + " ft" },
    plot: { x: [24, 120], y: [0, 9], f: [(W, s) => Model.beam({ W, C: s.C, own: 0 }).h, (W, s) => s.C], at: (s) => [s.W, Model.beam(s).h], pick: (s) => s.own, xt: [24, 48, 72, 96, 120], yt: [0, 3, 6, 9] } },
  spar: { fig: Figs.sparFig, model: Model.spar, book: { D: 6, t: 1.125 }, ctl: [["D", 4, 8, 0.25, (v) => inch(v)], ["t", 0.5, 2.5, 0.0625, (v) => inch(v)]],
    out: { corner: (v) => (v <= 0.02 ? "none" : v.toFixed(2) + " in"), share: (v) => (v <= 0.003 ? "none" : (v * 100).toFixed(1) + "%"), saved: (v) => dash(v, (q) => q.toFixed(0) + "%"), kept: (v) => dash(v, (q) => q.toFixed(0) + "%") },
    plot: { x: [0.5, 2.5], y: [0, 100], f: [(t, s) => Model.spar({ D: s.D, t }).kept, (t, s) => { const m = Model.spar({ D: s.D, t }); return m.saved === null ? null : 100 - m.saved; }], at: (s) => [s.t, Model.spar(s).kept], pick: () => 0, xt: [0.5, 1, 1.5, 2, 2.5], yt: [0, 25, 50, 75, 100] } },
  tiller: { fig: Figs.tillerFig, model: Model.tiller, book: { T: 100, L: 100, two: 0 }, ctl: [["L", 1, 100, 1, (v) => v + " in"], ["T", 50, 200, 10, (v) => v + " lb-in"], ["two", "opt", [0, 1], "twoOpt"]],
    out: { F: (v) => v.toFixed(v < 10 ? 1 : 0) + " lb", side: (v) => v.toFixed(v < 10 && v ? 1 : 0) + " lb", T: (v) => v.toFixed(0) + " lb-in" },
    plot: { x: [1, 100], y: [0, 200], f: [(L, s) => s.T / L, () => 0], at: (s) => [s.L, Model.tiller(s).side], pick: (s) => s.two, xt: [1, 25, 50, 75, 100], yt: [0, 50, 100, 150, 200] } },
};
const KEYS = Object.keys(PROB), state = {}, shown = {};
const boot = (data) => {
  for (const id of KEYS) { state[id] = { ...PROB[id].book, ...(data && data[id]) }; shown[id] = { ...state[id] }; }
  state.boats = { id: "sloop", open: 0, pull: 100, part: "backbone", ...(data && data.boats) }; if (!Figs.BOATS[state.boats.id]) state.boats.id = "sloop";
  $("#sections").innerHTML = boatsHtml() + KEYS.map(sectionHtml).join("");
  $("#hero-fig").innerHTML = Figs.hullFig({ n: 17, G: 75.5, th: 0.9375, x: 176 }, true);
  $("#credits").innerHTML = creditsHtml();
  wireBoats();
  for (const id of KEYS) wire(id);
  route(); addEventListener("hashchange", route);
};
function quiz(id, name, q, opts) { return `<fieldset class="quiz" data-quiz="${name}"><legend>${q}</legend><div class="opts">${opts.map((o, i) => `<button type="button" id="${id}-${name}-${i}" data-i="${i}" aria-pressed="false">${o[0]}</button>`).join("")}</div><p class="say" aria-live="polite"></p></fieldset>`; }
function sectionHtml(id, i) {
  const t = S.P[id], p = PROB[id], nx = KEYS[i + 1];
  const ctl = p.ctl.map((c) => { const [key, a, b, st] = c, sy = t.sym[key] ? ` <i>${t.sym[key]}</i>` : "";
    return a === "opt" ? `<div class="ctl"><span id="${id}-${key}-l">${t.ctl[key]}${sy}</span><div class="seg" role="group" aria-labelledby="${id}-${key}-l">${b.map((v, j) => `<button type="button" id="${id}-${key}-${v}" data-key="${key}" data-v="${v}">${t[st][j]}</button>`).join("")}</div></div>`
      : `<div class="ctl"><label for="${id}-${key}">${t.ctl[key]}${sy}</label><output id="${id}-${key}-v" for="${id}-${key}"></output><input type="range" id="${id}-${key}" data-key="${key}" min="${a}" max="${b}" step="${st}"></div>`; }).join("");
  return `<section id="${id}" class="prob"><div class="wrap">
  <header><h2>${t.h}</h2></header>
  <div class="two"><p class="problem">${t.problem}</p><div><h3>${S.predict}</h3>${quiz(id, "p", t.q, t.a)}</div></div>
  <div class="bench"><figure><div class="fig iso ${id}"></div><figcaption>${t.hint}</figcaption></figure>
  <div class="panel"><h3>${S.controls}</h3>${ctl}${t.limit ? `<p class="limit-note" hidden>${t.limit}</p>` : ""}
  <table><thead><tr><th></th><th>${S.now}</th><th>${S.book}</th></tr></thead><tbody>${Object.keys(p.out).map((o) => `<tr data-out="${o}"><th scope="row">${t.out[o]}</th><td class="v"></td><td class="b"></td></tr>`).join("")}</tbody></table>
  <button type="button" class="reset" id="${id}-reset">${S.reset}</button></div></div>
  <div class="cause" aria-live="polite"><p class="verdict"></p><p class="delta"></p></div>
  <div class="learn ${p.plot ? "" : "noplot"}"><div><h3>${S.theory}</h3>${t.theory}<p class="eq">${t.eq}</p><dl>${t.keys.map(([a, b]) => `<dt><i>${a}</i></dt><dd>${b}</dd>`).join("")}</dl></div>
  <div><h3>${S.worked}</h3><ol class="work"></ol>${t.misprint ? `<p class="mis" hidden>${t.misprint}</p>` : ""}</div>${p.plot ? `<div><h3>${t.plot.title}</h3><div class="plot"></div></div>` : ""}</div>
  <p class="small"><b>${S.added}</b> ${t.add}</p>${t.warn ? `<p class="warn">${t.warn}</p>` : ""}
  <div class="two checkrow"><div><h3>${S.check}</h3>${quiz(id, "c", t.cq, t.ca)}</div><div class="recap"><p>${t.recap}</p>${nx ? `<a href="#${nx}">${S.next} ${t.next}</a>` : ""}</div></div>
  </div></section>`;
}
function creditsHtml() {
  const t = S.credits;
  return `<div class="wrap"><h2>${t.h}</h2><p>${t.book}</p><p class="cite">${t.cite}</p><p>${t.note}</p>
  <h3>${t.whereh}</h3><table class="where"><thead><tr>${t.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${t.where.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("")}</tbody></table>
  <h3>${t.addh}</h3><ul>${t.add.map((x) => `<li>${x}</li>`).join("")}</ul><h3>${t.fixh}</h3><p>${t.fix}</p><h3>${t.kith}</h3><p>${t.kit}</p><p><a class="back" href="#boats">${t.back}</a></p></div>`;
}
/* The credits are a page of their own. */
function route() {
  const on = location.hash === "#credits";
  $("#credits").hidden = !on;
  $$("[data-lesson]").forEach((e) => (e.hidden = on));
  if (on) scrollTo({ top: 0, behavior: "instant" });
  else if (location.hash.length > 1) { const e = document.getElementById(location.hash.slice(1)); if (e) e.scrollIntoView({ behavior: "instant" }); }
}
function boatsHtml() {
  const t = S.boats;
  return `<section id="boats" class="prob"><div class="wrap">
  <header><h2>${t.h}</h2></header>
  <div class="two"><p class="problem">${t.problem}</p><div><h3>${S.predictBoats}</h3>${quiz("boats", "p", t.q, t.a)}</div></div>
  <div class="bench"><figure><div class="fig iso" id="boat-fig"></div><figcaption>${t.hint}</figcaption></figure>
  <div class="panel"><h3 id="boats-pl">${t.pick}</h3><div class="picks" role="group" aria-labelledby="boats-pl">${Object.entries(t.list).map(([k, b]) => `<button type="button" id="boats-${k}" data-boat="${k}">${b.n}</button>`).join("")}</div>
  <div class="ctl"><span id="boats-vl">${t.view}</span><div class="seg" role="group" aria-labelledby="boats-vl">${t.views.map((v, i) => `<button type="button" id="boats-view-${i}" data-open="${i}">${v}</button>`).join("")}</div></div></div></div>
  <div class="learn boatnotes"><div><h3 id="boat-name" aria-live="polite"></h3><table class="prin"><tbody></tbody></table></div><div><h3>${t.says}</h3><ul class="says"></ul></div><div><h3>${t.carry}</h3><ul class="carry"></ul></div></div>
  <div class="sub"><div class="subhead"><h3 class="big">${t.exh}</h3><div class="ctl"><label for="boats-pull">${t.pull}</label><output id="boats-pull-v" for="boats-pull"></output><input type="range" id="boats-pull" min="0" max="100" step="1"></div></div>
  <div class="scroll wide"><div class="iso" id="boat-ex"></div></div><p class="cap">${t.exhint}</p>
  <div class="partrow"><div><h3>${t.parts}</h3><table class="bom"><thead><tr>${t.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody></tbody></table></div>
  <figure class="sheet"><h3 id="part-name" aria-live="polite"></h3><div class="iso" id="part-fig"></div><figcaption><span id="part-stock"></span>${t.partDims}.</figcaption></figure></div></div>
  <div class="sub"><h3 class="big">${t.planh}</h3><p class="safe">${t.safe}</p><h3>${t.planAll}</h3><div class="scroll wide"><div class="plan" id="plan-a"></div></div>
  <div class="two plans2"><div><h3>${t.planBody}</h3><div class="plan" id="plan-b"></div><p class="cap">${t.bodyHint}</p></div><div id="plan-cw"><h3>${t.planSail}</h3><div class="plan" id="plan-c"></div></div></div>
  <h3>${t.offh}</h3><p class="cap" id="off-hint"></p><div class="scroll"><table class="off"></table></div></div>
  <div class="two checkrow"><div><h3>${S.check}</h3>${quiz("boats", "c", t.cq, t.ca)}</div><div class="recap"><p>${t.recap}</p><a href="#frames">${S.next} ${t.next}</a></div></div>
  </div></section>`;
}
function renderBoats(what) {
  const el = $("#boats"), t = S.boats, s = state.boats, b = t.list[s.id], keys = Figs.partKeys(s.id);
  if (!keys.includes(s.part)) s.part = keys[0];
  const ex = () => { $("#boat-ex").innerHTML = Figs.explodeFig({ id: s.id, pull: s.pull, sel: s.part }); $("#boats-pull").value = s.pull; $("#boats-pull").style.setProperty("--p", s.pull + "%"); $("#boats-pull-v").textContent = s.pull + "%"; };
  const part = () => { const [size, stuff] = b.parts[s.part]; $("#part-fig").innerHTML = Figs.partFig(s.id, s.part); $("#part-name").textContent = t.part[s.part]; $("#part-stock").textContent = `${t.stock}: ${size}. ${stuff}. `; $$(".bom button", el).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.part === s.part))); };
  if (what === "pull") return ex();
  if (what === "part") { ex(); return part(); }
  $("#boat-fig").innerHTML = Figs.boatFig(s);
  $$("[data-open]", el).forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.open === s.open)));
  if (what === "view") return;
  $$("[data-boat]", el).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.boat === s.id)));
  $("#boat-name").textContent = b.n;
  const pr = Figs.principal(s.id), area = Figs.sailArea(s.id), lb = (v) => (Math.round(v / (v > 2000 ? 100 : 10)) * (v > 2000 ? 100 : 10)).toLocaleString("en-US") + " lb", rows = [["loa", Figs.feet(pr.loa)], ["lwl", Figs.feet(pr.lwl)], ["beam", Figs.feet(pr.beam)], ["draft", Figs.feet(pr.draft)], ["down", pr.down && Figs.feet(pr.down)], ["air", pr.air && Figs.feet(pr.air)], ["sail", area && Math.round(area) + " sq ft"], ["lb", lb(pr.lb)], ["ballast", pr.ballast && lb(pr.ballast)]];
  $(".prin tbody", el).innerHTML = rows.filter((r) => r[1]).map(([k, v]) => `<tr><th scope="row">${t.prin[k]}</th><td>${v}</td></tr>`).join("");
  $(".says", el).innerHTML = b.says.map((a) => `<li>${a}</li>`).join("");
  $(".carry", el).innerHTML = b.carry.map((c) => `<li><a href="#${c}">${S.P[c].h}</a></li>`).join("");
  $(".bom tbody", el).innerHTML = keys.map((k, i) => `<tr><td class="no">${i + 1}</td><th scope="row"><button type="button" data-part="${k}" id="part-${k}">${t.part[k]}</button></th><td>${b.parts[k][0]}</td><td>${b.parts[k][1]}</td></tr>`).join("");
  ex(); part();
  { const w = $("#boat-ex").parentElement; w.scrollLeft = (w.scrollWidth - w.clientWidth) * 0.62; }
  $("#plan-a").innerHTML = Figs.planFig(s.id, t.planT); $("#plan-b").innerHTML = Figs.bodyFig(s.id, t.planT);
  const sail = Figs.sailFig(s.id, t.planT); $("#plan-c").innerHTML = sail; $("#plan-cw").hidden = !sail;
  const o = Figs.offsets(s.id), row = (n, v) => `<tr><th scope="row" class="name">${n}</th>${v.map((x) => `<td>${x}</td>`).join("")}</tr>`, band = (n) => `<tr class="band"><th scope="colgroup" colspan="${o.stations.length + 1}">${n}</th></tr>`;
  $("#off-hint").textContent = t.offhint(Figs.feet(o.spacing), o.inc);
  $(".off", el).innerHTML = `<thead><tr><th class="name">${t.station}</th>${o.stations.map((_, i) => `<th>${i + 1}</th>`).join("")}</tr></thead><tbody>${band(t.offHeight)}${o.height.map(([k, v]) => row(t.offRow[k], v)).join("")}${band(t.offBreadth)}${o.breadth.map(([k, v]) => row(typeof k === "number" ? t.offWl(k, o.inc) : t.offRow[k], v)).join("")}</tbody>`;
}
function wireBoats() {
  const el = $("#boats"), pick = (e) => { const g = e.target.closest("[data-part]"); if (g) { state.boats.part = g.dataset.part; renderBoats("part"); } };
  $$("[data-boat]", el).forEach((b) => b.addEventListener("click", () => { state.boats.id = b.dataset.boat; renderBoats(); }));
  $$("[data-open]", el).forEach((b) => b.addEventListener("click", () => { state.boats.open = +b.dataset.open; renderBoats("view"); }));
  let due = false; $("#boats-pull").addEventListener("input", (e) => { state.boats.pull = +e.target.value; if (!due) { due = true; requestAnimationFrame(() => { due = false; renderBoats("pull"); }); } });
  $("#boat-ex").addEventListener("click", pick); $(".bom", el).addEventListener("click", pick);
  wireQuiz(el, S.boats);
  renderBoats();
}
function plotSvg(id, s) {
  const p = PROB[id].plot, t = S.P[id].plot, W = 380, H = 262, l = 40, r = 10, top = 28, bot = 40;
  const X = (v) => l + ((v - p.x[0]) / (p.x[1] - p.x[0])) * (W - l - r), Y = (v) => H - bot - ((Math.min(p.y[1], Math.max(p.y[0], v)) - p.y[0]) / (p.y[1] - p.y[0])) * (H - top - bot), sel = p.pick(s), at = p.at(s);
  const lines = p.f.map((f, i) => { let d = "", pen = false, last = null; for (let q = 0; q <= 100; q++) { const x = p.x[0] + ((p.x[1] - p.x[0]) * q) / 100, y = f(x, s); if (y === null || y > p.y[1]) { pen = false; continue; } d += (pen ? "L" : "M") + X(x).toFixed(1) + " " + Y(y).toFixed(1); pen = true; last = [X(x), Y(y)]; } return { d, i, last }; });
  const lab = PROB_LABEL[id](s, X, Y);
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t.title}">${p.yt.map((v) => `<path class="grid" d="M${l} ${Y(v)}H${W - r}"/><text x="${l - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join("")}${p.xt.map((v) => `<text x="${X(v)}" y="${H - bot + 16}" text-anchor="middle">${v}</text>`).join("")}<text x="${(l + W - r) / 2}" y="${H - 5}" text-anchor="middle">${t.x}</text>${lines.map((q) => `<path class="ln${q.i === sel ? " on" : ""}" d="${q.d}"/>`).join("")}${lab.map((q, i) => `<text class="nm${i === sel ? " on" : ""}" x="${q[0]}" y="${q[1]}" text-anchor="${q[2] || "start"}">${t.names[i]}</text>`).join("")}${at[1] === null ? "" : `<circle class="pt" cx="${X(at[0])}" cy="${Y(at[1])}" r="5"/>`}<text x="2" y="12" class="yl">${t.y}</text></svg>`;
}
const PROB_LABEL = {
  frames: (s, X, Y) => [[X(8.6), Y(10.6)], [X(4.2) + 22, Y(9.2) - 26 + 40, "start"], [X(15), Y(0.2)]].map((q, i) => (i === 1 ? [X(12.4), Y(3.9)] : i === 2 ? [X(4.3), Y(1.4)] : q)),
  beams: (s, X, Y) => [[X(98), Y(s.C * 0.42) + 6], [X(26), Y(s.C) - 7]],
  spar: (s, X, Y) => { const t = Math.max(0.19 * s.D, 1), m = Model.spar({ D: s.D, t }); return [[X(t) - 6, Y(m.kept) - 8, "end"], [X(t) + 12, Y(100 - m.saved) + 20]]; },
  tiller: (s, X, Y) => [[X(8) + 6, Y(s.T / 8) - 8], [X(60), Y(0) - 7]],
};
function wireQuiz(el, t, after) {
  $$(".quiz", el).forEach((q) => q.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const pre = q.dataset.quiz === "p", list = pre ? t.a : t.ca, o = list[+b.dataset.i];
    $$("button", q).forEach((x) => { const on = x === b, right = list[+x.dataset.i][1]; x.setAttribute("aria-pressed", on); x.className = on ? (right ? "right" : "wrong") : pre && right ? "right" : ""; });
    $(".say", q).textContent = pre ? (o[1] ? "Yes. " : "Not quite. ") + t.why : o[2]; if (pre && after) after(); }));
}
function wire(id) {
  const el = $("#" + id), p = PROB[id];
  $$("input[type=range]", el).forEach((i) => i.addEventListener("input", () => { state[id][i.dataset.key] = +i.value; if (id === "tiller") cap(); go(id); }));
  $$(".seg button", el).forEach((b) => b.addEventListener("click", () => { state[id][b.dataset.key] = +b.dataset.v; if (id === "tiller") cap(); go(id); }));
  $(".reset", el).addEventListener("click", () => { state[id] = { ...p.book }; if (id === "tiller") cap(); go(id); });
  wireQuiz(el, S.P[id], () => render(id));
  if (id === "tiller") cap();
  render(id, true);
}
function cap() { const s = state.tiller, i = $("#tiller-L"); i.max = s.two ? 50 : 100; if (s.two && s.L > 50) s.L = 50; $("#tiller .limit-note").hidden = !s.two; }
const same = (a, b) => a === b || (a !== null && b !== null && Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)));
function render(id, first) {
  const el = $("#" + id), p = PROB[id], t = S.P[id], s = state[id], m = p.model(s), b = p.model(p.book);
  p.ctl.forEach(([key, a, , , f]) => { if (a === "opt") $$(`[data-key="${key}"]`, el).forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.v === s[key]))); else { const i = $(`#${id}-${key}`); i.value = s[key]; const txt = f(s[key]); $(`#${id}-${key}-v`).textContent = txt; i.setAttribute("aria-valuetext", txt); const r = (100 * (s[key] - i.min)) / (i.max - i.min); i.style.setProperty("--p", r + "%"); } });
  const up = [], down = [], eq = [];
  for (const o in p.out) { const row = $(`[data-out="${o}"]`, el), eqv = same(m[o], b[o]); $(".v", row).textContent = p.out[o](m[o]); $(".b", row).textContent = p.out[o](b[o]); const dir = eqv || m[o] === null || b[o] === null ? "" : m[o] > b[o] ? "up" : "down"; $(".v", row).dataset.dir = dir; (dir === "up" ? up : dir === "down" ? down : eqv ? eq : []).push(t.out[o].charAt(0).toLowerCase() + t.out[o].slice(1).split(",")[0]); }
  const list = (a, w) => (a.length ? `${w}: ${a.join(", ")}.` : "");
  const moved = Object.keys(p.book).some((q) => s[q] !== p.book[q]);
  $(".delta", el).textContent = moved ? `${S.vs} ${[list(up, S.up), list(down, S.down), list(eq, S.same)].filter(Boolean).join(" ")}` : S.atBook;
  $(".verdict", el).textContent = t.line(m, s, inch);
  $(".work", el).innerHTML = t.work(m, s, inch).map((x) => `<li>${x}</li>`).join("");
  if (t.misprint) $(".mis", el).hidden = !(s.D === 6 && s.t === 1.125 && $('[data-quiz="p"] [aria-pressed="true"]', el)) && !moved;
  if (p.plot) $(".plot", el).innerHTML = plotSvg(id, s);
  if (first) paint(id);
}
const paint = (id) => { $(`#${id} .fig`).innerHTML = PROB[id].fig(shown[id]); };
const running = {};
function go(id) {
  render(id);
  const whole = new Set(PROB[id].ctl.filter((c) => c[1] === "opt").map((c) => c[0]).concat("n"));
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
