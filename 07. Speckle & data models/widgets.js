/* 07 · Speckle & data models */
window.SYMBOLS = {
  ENL: { n: "ENL — equivalent number of looks", t: "—", s: "⟨I⟩²/var[I] measured on a uniform area: how many independent looks the data behave like.", code: { m: "ENL = mean(I(:))^2/var(I(:));" } },
  nu: { n: "ν — order (texture) parameter", t: "—", s: "Order of the gamma RCS PDF: small ν = strong texture, ν → ∞ = uniform RCS.", code: { m: "nu = 1/(var(s)/mean(s)^2);" } }
};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const R = M.rng(5);
  const gpdf = (x, L, m) => (x <= 0 ? 0 : Math.exp(L * Math.log(L / m) + (L - 1) * Math.log(x) - L * x / m - M.lgamma(L)));
  const expo = () => -Math.log(1 - R());
  const gam = (L) => { let s = 0; for (let i = 0; i < L; i++) s += expo(); return s / L; };   // integer L, unit mean

  /* 1 · direct / inverse + products */
  W.products = (root) => {
    UI.head(root, "DIRECT AND INVERSE PROBLEM · PRODUCT LEVELS");
    const P = A.view(root, 0.55, 320);
    function draw() {
      A.begin(P, [0, 30], [0, 16]);
      A.box(P, 5, 12.5, 8, 4, "SCENE\nRCS σ, scatterers,\ngeometry, texture", { c: "green" });
      A.box(P, 25, 12.5, 8, 4, "SAR IMAGE\nspeckled pixels", { c: "blue" });
      A.arrow(P, 9.2, 13.6, 20.8, 13.6, { c: "blue", w: 2.4, label: "direct problem: scene → image (Part I)", dy: -12, size: A.fs(P, 0.82) });
      A.arrow(P, 20.8, 11.4, 9.2, 11.4, { c: "red", w: 2.4, label: "inverse problem: image → information (Part II)", dy: 12, size: A.fs(P, 0.82) });
      A.t(P, 15, 9.3, "needs statistical models of the data", { c: "red", bold: true, size: A.fs(P, 0.82) });
      const lv = [["0", "RAW"], ["1A", "SCS\nslant, complex"], ["1B", "DGM\nground, multilook"], ["1C", "GEC\ngeocoded ellipsoid"], ["1D", "GTC\nterrain corrected"]];
      lv.forEach(([l, t], i) => { const x = 3 + i * 6; A.box(P, x, 4.6, 5.2, 3.2, `${l}\n${t}`, { c: i === 1 || i === 2 ? "orange" : "line", size: A.fs(P, 0.78) }); if (i < 4) A.arrow(P, x + 2.6, 4.6, x + 3.4, 4.6, { c: "muted", w: 1.2, head: 6 }); });
      ["focusing", "detection |·|", "multilook", "geocoding"].forEach((s, i) => A.t(P, 6 + i * 6, 2.3, s, { size: A.fs(P, 0.72), c: "muted" }));
      A.t(P, 15, 0.8, "orange: products whose data models we study (single-look complex, detected multilook)", { size: A.fs(P, 0.74), c: "orange" });
    }
    root._redraw = draw; draw();
  };

  /* 2 · random walk of phasors */
  W.walk = (root) => {
    UI.head(root, "ONE RESOLUTION CELL · SUM OF N PHASORS WITH RANDOM PHASE");
    const k = UI.kpis(root, [["n", "cells simulated"], ["a", "mean amplitude"], ["t", "theory √(πσ)/2"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.9, 250), Q = UI.canvas(b, (w) => Math.max(250, w * 0.9));
    const c = UI.ctrls(root); let N = 12;
    UI.slider(c, { label: "scatterers per cell N", min: 2, max: 40, step: 1, value: N, fmt: (v) => v, on: (v) => { N = v; amps = []; } });
    let amps = [], cur = null, lastK = -1;
    const anim = UI.player(root, { steps: 80, stepTime: 0.45, loop: true, label: (s) => `cell ${Math.round(s)}`, on: draw });
    function newCell() { const ph = Array.from({ length: N }, () => 2 * Math.PI * R()), am = Array.from({ length: N }, () => 0.6 + 0.8 * R()); return { ph, am }; }
    function draw(s) {
      const kk = Math.round(s);
      if (kk !== lastK) { if (kk === 0 || amps.length === 0) { amps = []; for (let q = 0; q < 300; q++) { let x = 0, y = 0, s2 = 0; for (let i = 0; i < N; i++) { const am = 0.6 + 0.8 * R(), p = 2 * Math.PI * R(); x += am * Math.cos(p); y += am * Math.sin(p); s2 += am * am; } amps.push(Math.hypot(x, y) / Math.sqrt(s2)); } } cur = newCell(); const sig = cur.am.reduce((q, v) => q + v * v, 0) / N; let x = 0, y = 0; cur.ph.forEach((p, i) => { x += cur.am[i] * Math.cos(p); y += cur.am[i] * Math.sin(p); }); amps.push(Math.hypot(x, y) / Math.sqrt(N * sig)); lastK = kk; }
      const L = Math.sqrt(N) * 2.6; A.fit(P, -L, L, -L, L);
      A.axes(P, -L * 0.95, 0, 1.9 * L, 0, "Re", "", { c: "faint" }); A.seg(P, 0, -L, 0, L, { c: "faint", w: 1 });
      let x = 0, y = 0;
      cur.ph.forEach((p, i) => { const nx = x + cur.am[i] * Math.cos(p), ny = y + cur.am[i] * Math.sin(p); A.arrow(P, x, y, nx, ny, { c: "blue", w: 1.4, head: 6 }); x = nx; y = ny; });
      A.arrow(P, 0, 0, x, y, { c: "red", w: 2.6 }); A.t(P, x, y, "Ae^{jφ}".replace("e^{jφ}", "·e^jφ"), { c: "red", bold: true, dy: -12 });
      A.t(P, -L * 0.95, L * 0.88, `blue: Aₖe^jφₖ (N = ${N})\nred: global echo`, { align: "left", size: A.fs(P, 0.8) });
      const h = M.hist(amps, 0, 3, 24); Q.begin({ xlim: [0, 3], ylim: [0, 1.1], xlabel: "A / √σ", ylabel: "PDF" });
      Q.bars(h.edges, h.dens, { c: "blue", a: 0.45 }); const xs = M.linspace(0, 3, 200); Q.line(xs, xs.map((v) => 2 * v * Math.exp(-v * v)), { c: "red", w: 2.2 });
      A.t(Q, 2, 0.95, "red: Rayleigh 2A/σ·exp(−A²/σ)", { c: "red", size: A.fs(Q, 0.8) });
      k.set("n", amps.length + " (300 + new)"); k.set("a", M.mean(amps).toFixed(3)); k.set("t", (Math.sqrt(Math.PI) / 2).toFixed(3));
    }
    root._redraw = () => anim.render();
  };

  /* 3 · single-look statistics */
  W.stats = (root) => {
    UI.head(root, "SINGLE-LOOK SPECKLE · HISTOGRAM vs THEORY (σ = 1, 20 000 pixels)");
    const k = UI.kpis(root, [["m", "sample mean"], ["s", "sample spread"], ["t", "theory"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let rep = "A";
    UI.select(c, { label: "representation", options: [["I/Q", "in-phase z₁ (Gaussian)"], ["phi", "phase φ (uniform)"], ["A", "amplitude A (Rayleigh)"], ["I", "intensity I (exponential)"], ["D", "log intensity 10log₁₀I (Fisher–Tippett)"]], value: rep, on: (v) => { rep = v; draw(); } });
    const n = 20000, z1 = [], z2 = []; for (let i = 0; i < n; i++) { z1.push(R.normal() * Math.sqrt(0.5)); z2.push(R.normal() * Math.sqrt(0.5)); }
    const K = 10 / Math.LN10, gE = 0.5772;
    function draw() {
      let d, lo, hi, th, lbl, tt, spread;
      if (rep === "I/Q") { d = z1; lo = -3; hi = 3; th = (x) => Math.exp(-x * x) / Math.sqrt(Math.PI); lbl = "z₁"; tt = "mean 0, var σ/2 = 0.5"; spread = "var " + (M.std(d) ** 2).toFixed(3); }
      if (rep === "phi") { d = z1.map((v, i) => Math.atan2(z2[i], v)); lo = -Math.PI; hi = Math.PI; th = () => 1 / (2 * Math.PI); lbl = "φ [rad]"; tt = "uniform 1/2π, no information"; spread = "SD " + M.std(d).toFixed(3); }
      if (rep === "A") { d = z1.map((v, i) => Math.hypot(v, z2[i])); lo = 0; hi = 3; th = (x) => 2 * x * Math.exp(-x * x); lbl = "A"; tt = "mean √π/2 = 0.886, CV 0.52"; spread = "CV " + (M.std(d) / M.mean(d)).toFixed(3); }
      if (rep === "I") { d = z1.map((v, i) => v * v + z2[i] * z2[i]); lo = 0; hi = 6; th = (x) => Math.exp(-x); lbl = "I"; tt = "mean σ = 1, CV = 1"; spread = "CV " + (M.std(d) / M.mean(d)).toFixed(3); }
      if (rep === "D") { d = z1.map((v, i) => K * Math.log(v * v + z2[i] * z2[i])); lo = -35; hi = 10; th = (x) => { const e = Math.exp(x / K); return e * Math.exp(-e) / K; }; lbl = "10log₁₀I [dB]"; tt = `mean −Kγ_E = ${(-K * gE).toFixed(2)} dB, SD 5.57 dB`; spread = "SD " + M.std(d).toFixed(2) + " dB"; }
      const h = M.hist(d, lo, hi, 50), xs = M.linspace(lo, hi, 300), ym = Math.max(...h.dens, ...xs.map(th)) * 1.25;
      P.begin({ xlim: [lo, hi], ylim: [0, ym], xlabel: lbl, ylabel: "PDF" });
      P.bars(h.edges, h.dens, { c: "blue", a: 0.4 }); P.line(xs, xs.map(th), { c: "red", w: 2.4 });
      const mu = M.mean(d); P.vline(mu, { c: "green", label: "sample mean" });
      A.t(P, lo + (hi - lo) * 0.72, ym * 0.85, "theory: " + tt, { c: "red", size: A.fs(P, 0.82) });
      k.set("m", mu.toFixed(3)); k.set("s", spread); k.set("t", tt);
    }
    root._redraw = draw; draw();
  };

  /* 4 · multilook */
  W.multilook = (root) => {
    UI.head(root, "L LOOKS · SMOOTHER IMAGE, NARROWER PDF (two regions σ = 1 and σ = 2)");
    const k = UI.kpis(root, [["l", "looks L"], ["e", "ENL measured"], ["c", "CV = 1/√L"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(240, w * 0.85), { pad: [10, 8, 30, 30] }), Q = UI.canvas(b, (w) => Math.max(240, w * 0.85));
    const c = UI.ctrls(root); let L = 1;
    UI.slider(c, { label: "number of looks L", min: 1, max: 16, step: 1, value: L, fmt: (v) => v, on: (v) => { L = v; draw(); } });
    const nx = 96, ny = 64;
    function draw() {
      const R2 = M.rng(9), e2 = () => -Math.log(1 - R2()), Z = [], left = [];
      for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const s = Math.hypot(j - 60, i - 32) < 18 ? 2 : 1; let v = 0; for (let q = 0; q < L; q++) v += e2(); v = v / L * s; Z.push(10 * Math.log10(v)); if (s === 1 && j < 30) left.push(v); }
      P.begin({ xlim: [0, nx], ylim: [ny, 0], axes: false });
      P.image(Z, nx, ny, 0, nx, ny, 0, { cmap: "gray", lo: -10, hi: 8 });
      A.t(P, 15, 6, "σ = 1", { c: "red", bold: true, size: A.fs(P, 0.85) }); A.t(P, 60, 32, "σ = 2 (+3 dB)", { c: "red", bold: true, size: A.fs(P, 0.85) });
      const h = M.hist(left, 0, 4, 40), xs = M.linspace(0.01, 4, 200);
      Q.begin({ xlim: [0, 4], ylim: [0, Math.max(1.2, gpdf(1, L, 1) * 1.3)], xlabel: "intensity (σ = 1 region)", ylabel: "PDF" });
      Q.bars(h.edges, h.dens, { c: "blue", a: 0.4 }); Q.line(xs, xs.map((x) => gpdf(x, L, 1)), { c: "red", w: 2.4 });
      A.t(Q, 2.6, Math.max(1.2, gpdf(1, L, 1) * 1.3) * 0.85, `gamma, L = ${L}`, { c: "red", bold: true });
      const m = M.mean(left), v = M.std(left) ** 2; k.set("l", L); k.set("e", (m * m / v).toFixed(2)); k.set("c", (1 / Math.sqrt(L)).toFixed(3));
    }
    root._redraw = draw; draw();
  };

  /* 5 · multiplicative model */
  W.mult = (root) => {
    UI.head(root, "I = σ · n · LINEAR vs dB DISPLAY OF THE SAME PROFILE");
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(240, w * 0.85)), Q = UI.canvas(b, (w) => Math.max(240, w * 0.85));
    const R3 = M.rng(4), xs = Array.from({ length: 300 }, (_, i) => i), sg = xs.map((x) => (x < 100 ? 0.1 : x < 200 ? 1 : 0.4)), nn = xs.map(() => -Math.log(1 - R3()));
    function draw() {
      const I = xs.map((x, i) => sg[i] * nn[i]);
      P.begin({ xlim: [0, 300], ylim: [0, 5], xlabel: "pixel", ylabel: "intensity (linear)" });
      P.line(xs, I, { c: "blue", w: 1 }); P.line(xs, sg, { c: "red", w: 2.6 });
      A.t(P, 150, 4.6, "red: σ (deterministic)\nblue: I = σ·n", { size: A.fs(P, 0.8) });
      A.t(P, 50, 1.2, "small\nfluctuations", { c: "muted", size: A.fs(P, 0.78) }); A.t(P, 150, 3.3, "large\nfluctuations", { c: "muted", size: A.fs(P, 0.78) });
      Q.begin({ xlim: [0, 300], ylim: [-35, 12], xlabel: "pixel", ylabel: "10log₁₀ I [dB]" });
      Q.line(xs, I.map((v) => 10 * Math.log10(v)), { c: "blue", w: 1 }); Q.line(xs, sg.map((v) => 10 * Math.log10(v)), { c: "red", w: 2.6 });
      Q.line(xs, sg.map((v) => 10 * Math.log10(v) - 2.5), { c: "green", w: 1.6, dash: [5, 3] });
      A.t(Q, 150, 8.5, "same spread (5.6 dB) everywhere\ngreen: mean of dB = σ_dB − 2.5", { size: A.fs(Q, 0.75) });
    }
    root._redraw = draw; draw();
  };

  /* 6 · K-distribution */
  W.kdist = (root) => {
    UI.head(root, "PRODUCT MODEL · GAMMA RCS × GAMMA SPECKLE = K");
    const k = UI.kpis(root, [["v", "var[I]/⟨I⟩² theory"], ["s", "simulated"], ["g", "pure speckle 1/L"]]);
    const P = UI.canvas(root, 290, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let nu = 2, L = 1;
    UI.slider(c, { label: "order parameter ν", min: 0.5, max: 20, step: 0.5, value: nu, fmt: (v) => v, on: (v) => { nu = v; draw(); } });
    UI.slider(c, { label: "looks L", min: 1, max: 8, step: 1, value: L, fmt: (v) => v, on: (v) => { L = v; draw(); } });
    const sgrid = M.linspace(0.001, 12, 1500);
    function kpdf(I) { let s = 0; const ds = sgrid[1] - sgrid[0]; for (const x of sgrid) s += gpdf(I, L, x) * gpdf(x, nu, 1) * ds; return s; }
    function draw() {
      const xs = M.linspace(0.02, 4, 120), K = xs.map(kpdf), G = xs.map((x) => gpdf(x, L, 1)), S = xs.map((x) => gpdf(x, nu, 1));
      const ym = Math.min(2.2, Math.max(...K, ...G) * 1.15);
      P.begin({ xlim: [0, 4], ylim: [0, ym], xlabel: "I / ⟨I⟩", ylabel: "PDF" });
      P.line(xs, S, { c: "orange", w: 1.6, dash: [5, 3] }); P.line(xs, G, { c: "blue", w: 1.8, dash: [3, 3] }); P.line(xs, K, { c: "red", w: 2.6 });
      P.legendBox([["red", "K intensity (product)"], ["blue", `speckle gamma L = ${L}`, [3, 3]], ["orange", `RCS gamma ν = ${nu}`, [5, 3]]]);
      const th = 1 / L + 1 / nu + 1 / (L * nu);
      const R4 = M.rng(2), rg = (a) => { if (a < 1) return rg(a + 1) * Math.pow(R4(), 1 / a); const d = a - 1 / 3, cc = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { x = R4.normal(); v = 1 + cc * x; } while (v <= 0); v = v * v * v; const u = R4(); if (Math.log(u) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v; } };
      let s1 = 0, s2 = 0; const n = 8000; for (let i = 0; i < n; i++) { const I = (rg(nu) / nu) * (rg(L) / L); s1 += I; s2 += I * I; }
      const m = s1 / n, v = s2 / n - m * m;
      A.eq(P, 2.4, ym * 0.45, "var[I]/⟨I⟩² = 1/L + 1/ν + 1/(Lν)");
      k.set("v", th.toFixed(3)); k.set("s", (v / (m * m)).toFixed(3) + " (8000 samples)"); k.set("g", (1 / L).toFixed(3));
    }
    root._redraw = draw; draw();
  };
})();
