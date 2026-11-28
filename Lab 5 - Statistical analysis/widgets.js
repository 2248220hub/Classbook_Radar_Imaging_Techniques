/* Lab 5 · statistical analysis */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const Pn = 1.5932e-13, sn = Math.sqrt(Pn);
  W.histo = (root) => {
    UI.head(root, "HISTOGRAM → PDF · GAUSSIAN I COMPONENT (Pₙ = 1.5932·10⁻¹³ W)");
    const k = UI.kpis(root, [["m", "estimated mean"], ["v", "estimated variance"], ["e", "error on Pₙ"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 62] });
    const c = UI.ctrls(root); let lg = 3, nb = 50;
    UI.slider(c, { label: "number of samples (log)", min: 2, max: 5, step: 0.25, value: lg, fmt: (v) => Math.round(Math.pow(10, v)), on: (v) => { lg = v; draw(); } });
    UI.slider(c, { label: "number of intervals", min: 10, max: 100, step: 5, value: nb, fmt: (v) => v, on: (v) => { nb = v; draw(); } });
    function draw() {
      const R = M.rng(21), n = Math.round(Math.pow(10, lg)), x = Array.from({ length: n }, () => sn * R.normal());
      const lo = -4.5 * sn, hi = 4.5 * sn, h = M.hist(x, lo, hi, nb), xs = M.linspace(lo, hi, 300), sc = 1e6;
      P.begin({ xlim: [lo * sc, hi * sc], ylim: [0, 1.4 / (Math.sqrt(2 * Math.PI) * sn) / sc], xlabel: "n [µV]", ylabel: "p(n) [1/µV]" });
      P.bars(h.edges.map((v) => v * sc), h.dens.map((v) => v / sc), { c: "blue", a: 0.4 });
      P.line(xs.map((v) => v * sc), xs.map((v) => Math.exp(-v * v / (2 * Pn)) / Math.sqrt(2 * Math.PI * Pn) / sc), { c: "red", w: 2.4 });
      A.dim(P, -sn * sc, 0.62 / (Math.sqrt(2 * Math.PI) * sn) / sc, sn * sc, 0.62 / (Math.sqrt(2 * Math.PI) * sn) / sc, "±σₙ", { c: "green" });
      A.t(P, 2.6 * sn * sc, 1.2 / (Math.sqrt(2 * Math.PI) * sn) / sc, `hh = h / (n·step)\nn = ${n} samples`, { size: A.fs(P, 0.8) });
      const m = M.mean(x), v = M.mean(x.map((q) => (q - m) ** 2));
      k.set("m", m.toExponential(2)); k.set("v", v.toExponential(4)); k.set("e", (100 * (v - Pn) / Pn).toFixed(1) + " %");
    }
    root._redraw = draw; draw();
  };
  W.detect = (root) => {
    const gmode = root.dataset.mode === "gamma";
    UI.head(root, gmode ? "AVERAGE OF N SQUARE-LAW OUTPUTS → GAMMA" : "DETECTORS · BLOCK DIAGRAM, HISTOGRAM AND THEORY");
    const k = UI.kpis(root, [["m", "sample mean"], ["t", "theory mean"], ["v", "var ratio sim/theory"]]);
    const D0 = A.view(root, 0.18, 110), P = UI.canvas(root, 260, { pad: [16, 14, 42, 62] });
    const c = UI.ctrls(root); let det = gmode ? "gamma" : "env", N = 4;
    if (!gmode) UI.select(c, { label: "detector", options: [["env", "envelope √(x²+y²) → Rayleigh"], ["sq", "square law x²+y² → exponential"]], value: det, on: (v) => { det = v; draw(); } });
    else UI.slider(c, { label: "N averaged intensities", min: 1, max: 20, step: 1, value: N, fmt: (v) => v, on: (v) => { N = v; draw(); } });
    function draw() {
      A.begin(D0, [0, 30], [0, 6]);
      A.t(D0, 1.2, 4.6, "x(t)", { bold: true }); A.t(D0, 1.2, 1.4, "y(t)", { bold: true });
      A.box(D0, 6, 4.6, 3, 1.8, "(·)²", { c: "blue", size: A.fs(D0, 0.85) }); A.box(D0, 6, 1.4, 3, 1.8, "(·)²", { c: "blue", size: A.fs(D0, 0.85) });
      A.arrow(D0, 2.3, 4.6, 4.5, 4.6, { c: "muted", w: 1.2, head: 6 }); A.arrow(D0, 2.3, 1.4, 4.5, 1.4, { c: "muted", w: 1.2, head: 6 });
      A.box(D0, 12, 3, 3.4, 2.2, "Σ", { c: "ink" }); A.arrow(D0, 7.5, 4.6, 10.3, 3.4, { c: "muted", w: 1.2, head: 6 }); A.arrow(D0, 7.5, 1.4, 10.3, 2.6, { c: "muted", w: 1.2, head: 6 });
      const lab = det === "env" ? ["√(·)", "r(t) → Rayleigh"] : det === "sq" ? ["", "z(t) = r²(t) → exponential"] : ["(1/N)Σ", `z = mean of ${N} → gamma`];
      if (lab[0]) { A.box(D0, 18, 3, 4, 2.2, lab[0], { c: "red" }); A.arrow(D0, 13.7, 3, 15.9, 3, { c: "muted", w: 1.2, head: 6 }); A.arrow(D0, 20, 3, 22, 3, { c: "muted", w: 1.2, head: 6 }); }
      else A.arrow(D0, 13.7, 3, 22, 3, { c: "muted", w: 1.2, head: 6 });
      A.t(D0, 22.3, 3, lab[1], { align: "left", bold: true, c: "red", size: A.fs(D0, 0.85) });
      A.t(D0, 1, 0.1, "x, y ~ N(0, σₙ²)", { align: "left", c: "muted", size: A.fs(D0, 0.75), base: "bottom" });
      const R = M.rng(8), n = 30000, data = [];
      for (let i = 0; i < n; i++) { if (det === "gamma") { let s = 0; for (let q = 0; q < N; q++) { const x = sn * R.normal(), y = sn * R.normal(); s += x * x + y * y; } data.push(s / N); } else { const x = sn * R.normal(), y = sn * R.normal(); data.push(det === "env" ? Math.hypot(x, y) : x * x + y * y); } }
      let sc, hi, th, tm, tv, xl;
      if (det === "env") { sc = 1e6; hi = 4 * sn; th = (r) => r / Pn * Math.exp(-r * r / (2 * Pn)); tm = Math.sqrt(Math.PI / 2) * sn; tv = Pn * (2 - Math.PI / 2); xl = "r [µV]"; }
      else { sc = 1e12; hi = (det === "gamma" ? 4 : 8) * Pn * (det === "gamma" ? 1.2 : 1); tm = 2 * Pn; tv = 4 * Pn * Pn / (det === "gamma" ? N : 1); xl = "z [pW]"; const L = det === "gamma" ? N : 1; th = (z) => z <= 0 ? 0 : Math.exp(L * Math.log(L / (2 * Pn)) + (L - 1) * Math.log(z) - L * z / (2 * Pn) - M.lgamma(L)); }
      const h = M.hist(data, 0, hi, 60), xs = M.linspace(hi / 600, hi, 300), ym = Math.max(...h.dens, ...xs.map(th)) * 1.2;
      P.begin({ xlim: [0, hi * sc], ylim: [0, ym / sc], xlabel: xl, ylabel: "pdf" });
      P.bars(h.edges.map((v) => v * sc), h.dens.map((v) => v / sc), { c: "blue", a: 0.4 }); P.line(xs.map((v) => v * sc), xs.map((v) => th(v) / sc), { c: "red", w: 2.4 });
      P.vline(tm * sc, { c: "orange", label: det === "env" ? "E{r} = √(π/2)σₙ" : "E{z} = 2σₙ²" });
      const m = M.mean(data), v = M.mean(data.map((q) => (q - m) ** 2));
      k.set("m", m.toExponential(4)); k.set("t", tm.toExponential(4)); k.set("v", (v / tv).toFixed(3));
    }
    root._redraw = draw; draw();
  };
})();
