/* 01 · Radar imaging intro — annotated sketches */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});

  /* radar bands on a log frequency axis + slider */
  W.bands = (root) => {
    UI.head(root, "RADAR BANDS · DRAG THE FREQUENCY");
    const k = UI.kpis(root, [["f", "frequency f₀"], ["l", "wavelength λ = c/f₀"], ["b", "band"]]);
    const P = A.view(root, 0.42, 250);
    const c = UI.ctrls(root); let f = 9.6;
    UI.slider(c, { label: "f₀ [GHz]", min: -0.5, max: 1.6, step: 0.005, value: Math.log10(f), fmt: (v) => Math.pow(10, v).toFixed(2) + " GHz", on: (v) => { f = Math.pow(10, v); draw(); } });
    const B = [["P", 0.3, 1, "slate"], ["L", 1, 2, "green"], ["S", 2, 4, "teal"], ["C", 4, 8, "blue"], ["X", 8, 12.5, "purple"], ["Ku", 12.5, 18, "orange"], ["K", 18, 26.5, "red"], ["Ka", 26.5, 40, "olive"]];
    const use = { P: "biomass, deep penetration", L: "foliage, soil moisture", S: "NovaSAR, NISAR-S", C: "Sentinel-1, ocean & ice", X: "high res: CSK, TSX, ICEYE", Ku: "altimeters", K: "water absorption line 22 GHz", Ka: "short range, very fine res" };
    function draw() {
      const lx = (v) => Math.log10(v);
      A.begin(P, [-0.62, 1.72], [0, 10]);
      B.forEach(([n, a, b, cc]) => {
        A.rect(P, lx(a), 5.2, lx(b), 7.2, { c: cc, fill: cc, fa: f >= a && f < b ? 0.55 : 0.18, w: 1 });
        A.t(P, (lx(a) + lx(b)) / 2, 6.2, n, { bold: true, bg: false });
        A.t(P, lx(a), 4.6, String(a), { size: A.fs(P, 0.8), c: "muted", bg: false });
      });
      A.t(P, lx(40), 4.6, "40", { size: A.fs(P, 0.8), c: "muted", bg: false });
      A.t(P, 0.55, 3.6, "f [GHz]  (log axis)", { c: "muted", size: A.fs(P, 0.85) });
      // wavelength scale
      A.arrow(P, -0.55, 8.6, 1.65, 8.6, { c: "muted", w: 1, head: 7 });
      A.t(P, -0.55, 9.4, "λ = 100 cm", { align: "left", c: "muted", size: A.fs(P, 0.85) });
      A.t(P, 1.62, 9.4, "λ = 0.75 cm", { align: "right", c: "muted", size: A.fs(P, 0.85) });
      // cursor
      const x = lx(f), lam = 0.3 / f; const band = B.find(([, a, b]) => f >= a && f < b);
      A.seg(P, x, 2.4, x, 8.6, { c: "red", w: 2.2 }); A.dot(P, x, 8.6, { c: "red" });
      A.t(P, x, 2.0, `f₀ = ${f.toFixed(2)} GHz → λ = ${(lam * 100).toFixed(2)} cm`, { c: "red", bold: true });
      if (band) A.t(P, x, 1.0, `${band[0]} band: ${use[band[0]]}`, { c: band[3] });
      A.eq(P, 0.55, 9.4, "λ = c / f₀", { c: "ink" });
      k.set("f", f.toFixed(2) + " GHz"); k.set("l", (lam * 100).toFixed(2) + " cm"); k.set("b", band ? band[0] : "—");
    }
    root._redraw = draw; draw();
  };

  /* forest penetration for X / C / L */
  W.penetration = (root) => {
    UI.head(root, "PENETRATION · CHOOSE THE BAND");
    const P = A.view(root, 0.5, 260);
    const c = UI.ctrls(root); let b = "C";
    UI.select(c, { label: "band", options: [["X", "X band · λ ≈ 3 cm"], ["C", "C band · λ ≈ 6 cm"], ["L", "L band · λ ≈ 23 cm"]], value: b, on: (v) => { b = v; draw(); } });
    const depth = { X: 0.6, C: 2.2, L: 5.2 }, col = { X: "purple", C: "blue", L: "green" };
    function draw() {
      A.begin(P, [0, 20], [0, 10]);
      A.rect(P, 0, 0, 20, 1.6, { c: "none", fill: "olive", fa: 0.35 });                 // ground
      A.rect(P, 11, 0.9, 19, 1.6, { c: "none", fill: "blue", fa: 0.35 });                // water
      A.t(P, 15, 0.6, "flooded ground", { size: A.fs(P, 0.85), c: "blue" });
      for (let i = 0; i < 5; i++) { const x = 3 + i * 3.4; A.rect(P, x - 0.18, 1.6, x + 0.18, 4.2, { c: "none", fill: "orange", fa: 0.8 }); A.ell(P, x, 5.3, 1.7, 1.4, { c: "green", fill: "green", fa: 0.35, w: 1 }); }
      A.dim(P, 19.4, 1.6, 19.4, 6.7, "canopy", { off: 0, c: "muted", size: A.fs(P, 0.8) });
      A.sat(P, 3, 9.2, {}); A.t(P, 3, 8.3, b + " band SAR", { bold: true, c: col[b] });
      const d = depth[b];
      for (let i = 0; i < 4; i++) {
        const x1 = 5 + i * 3.4, y1 = 6.8 - Math.min(d, 5.2), x0 = x1 - 3.2, y0 = 9.0;
        A.arrow(P, x0, y0, x1, y1, { c: col[b], w: 2, dash: [5, 3] });
        A.arrow(P, x1, y1, x1 - 1.4, y1 + 1.8, { c: col[b], w: 1.2, head: 6 });
      }
      const txt = { X: "X: scatters at the tips of the tree tops", C: "C: deeper into the volume of the canopy", L: "L: λ > leaf size → crosses canopy,\nsees ground and water below" };
      A.t(P, 12, 8.9, txt[b], { c: col[b], bold: true });
      A.dim(P, 0.8, 6.7, 0.8, 6.7 - Math.min(d, 5.1), "depth", { c: col[b], size: A.fs(P, 0.8) });
    }
    root._redraw = draw; draw();
  };

  /* scattering mechanisms */
  W.scatter = (root) => {
    UI.head(root, "SCATTERING MECHANISMS · WHAT COMES BACK TO THE RADAR");
    const P = A.view(root, 0.45, 270);
    function draw() {
      A.begin(P, [0, 24], [0, 10]);
      A.seg(P, 0, 2, 24, 2, { c: "ink", w: 1.4 });
      const inc = (x, y) => A.arrow(P, x - 2.2, y + 3.2, x, y, { c: "red", w: 2 });
      // specular
      A.rect(P, 0.5, 1.4, 5.5, 2, { c: "none", fill: "blue", fa: 0.35 });
      inc(3, 2); A.arrow(P, 3, 2, 5.2, 5.2, { c: "muted", w: 1.6 });
      A.t(P, 3, 0.8, "calm water / oil\nspecular → DARK", { size: A.fs(P, 0.82) });
      // diffuse
      const xs = M.linspace(6.5, 11.5, 40); A.line(P, xs, xs.map((x) => 2 + 0.18 * Math.sin(x * 9)), { c: "olive", w: 2 });
      inc(9, 2.1); [-60, -20, 20, 60, 100, 140].forEach((a) => { const r = 1.3, t = (a * Math.PI) / 180; A.arrow(P, 9, 2.1, 9 + r * Math.cos(t), 2.1 + r * Math.sin(t) + 0.2, { c: "muted", w: 1, head: 6 }); });
      A.arrow(P, 9, 2.1, 7.4, 4.4, { c: "green", w: 1.6 });
      A.t(P, 9, 0.8, "rough surface\ndiffuse → GREY", { size: A.fs(P, 0.82) });
      // double bounce
      A.rect(P, 14.6, 2, 15.6, 6.5, { c: "ink", fill: "slate", fa: 0.6, w: 1 });
      A.arrow(P, 12, 5.6, 14.6, 3.4, { c: "red", w: 2 }); A.arrow(P, 14.6, 3.4, 13.4, 2, { c: "red", w: 2 }); A.arrow(P, 13.4, 2, 11.2, 5.2, { c: "green", w: 2.4 });
      A.t(P, 13.6, 0.8, "building / ship\ndouble bounce → BRIGHT", { size: A.fs(P, 0.82) });
      // volume
      A.rect(P, 19.8, 2, 20.2, 3.5, { c: "none", fill: "orange", fa: 0.8 }); A.ell(P, 20, 4.5, 2.2, 1.6, { c: "green", fill: "green", fa: 0.3 });
      inc(20, 4.6); for (let i = 0; i < 6; i++) { const x = 19 + (i % 3) * 0.9, y = 4 + Math.floor(i / 3) * 0.9; A.arrow(P, x, y, x - 0.9 + (i % 2) * 1.7, y + 0.9, { c: "muted", w: 1, head: 5 }); }
      A.arrow(P, 19.5, 5.2, 17.6, 7.4, { c: "green", w: 1.6 });
      A.t(P, 20.5, 0.8, "forest canopy\nvolume → MEDIUM, HV", { size: A.fs(P, 0.82) });
      A.legendless = true;
      A.t(P, 1, 9.3, "red = incident pulse", { align: "left", c: "red", size: A.fs(P, 0.85) });
      A.t(P, 1, 8.4, "green = energy back to the radar", { align: "left", c: "green", size: A.fs(P, 0.85) });
      A.t(P, 1, 7.5, "grey = energy lost elsewhere", { align: "left", c: "muted", size: A.fs(P, 0.85) });
    }
    root._redraw = draw; draw();
  };

  /* history: timeline + launch rate */
  W.history = (root) => {
    UI.head(root, "SPACEBORNE SAR · MILESTONES AND LAUNCH RATE");
    const P = A.view(root, 0.4, 260);
    const ev = [[1952, "Wiley: Doppler\nbeam sharpening"], [1978, "SEASAT\n(3 months)"], [1991, "ERS-1\nC band"], [2007, "COSMO-SkyMed\nTerraSAR-X (1 m)"], [2014, "Sentinel-1A"], [2018, "ICEYE, Capella\nNew Space"], [2024, "Sentinel-1C"]];
    const rate = [[1978, 2006, 16, 0.55], [2007, 2018, 41, 3.4], [2019, 2021, 34, 11], [2022, 2025, 109, 27]];
    function draw() {
      A.begin(P, [1945, 2030], [-2.6, 9.8]);
      const y0 = 3.2, sc = 5.6 / 27;
      rate.forEach(([a, b, n, r]) => { A.rect(P, a, y0, b + 0.9, y0 + r * sc, { c: "blue", fill: "blue", fa: 0.3, w: 1 }); A.t(P, (a + b + 1) / 2, y0 + r * sc + 0.55, `${n} sat · ${r < 1 ? "1 / 2 yr" : r + "/yr"}`, { size: A.fs(P, 0.8), c: "blue", bold: true }); });
      A.arrow(P, 1945, y0, 2029, y0, { c: "ink", w: 1.4, head: 8 });
      ev.forEach(([yr, s], i) => { A.dot(P, yr, y0, { c: "red" }); const yy = i % 2 ? -1.4 : 1.35; A.seg(P, yr, y0, yr, y0 - 1 + (i % 2 ? -0.6 : 1.2) * 0, { c: "red", w: 1 }); A.t(P, yr, y0 - 1.3 - (i % 2) * 1.5, yr + "\n" + s, { size: A.fs(P, 0.74) }); });
      A.t(P, 1947, 9.3, "bars: satellites launched per year (rate) in each period", { align: "left", c: "muted", size: A.fs(P, 0.85) });
    }
    root._redraw = draw; draw();
  };

  /* course map + processing chain */
  W.map = (root) => {
    UI.head(root, "COURSE MAP · FROM ECHOES TO INFORMATION");
    const P = A.view(root, 0.55, 330);
    function draw() {
      A.begin(P, [0, 30], [0, 16]);
      const chain = ["SAR\nsensor", "A/D\nconverter", "SAR\nprocessing", "image\nevaluation", "interpre-\ntation"];
      chain.forEach((s, i) => { const x = 3 + i * 6; A.box(P, x, 14, 4.6, 2.2, s, { c: "orange", fill: "paper" }); if (i < 4) A.arrow(P, x + 2.3, 14, x + 3.7, 14, { c: "orange", w: 1.8 }); });
      A.t(P, 9, 12.2, "raw data (looks like noise)", { size: A.fs(P, 0.8), c: "muted" }); A.t(P, 21, 12.2, "focused image", { size: A.fs(P, 0.8), c: "muted" });
      A.box(P, 6, 7.2, 10.5, 6.3, "PART I · direct problem\nimage formation\n02 fundamentals · 03 modes\n04 focusing · 05 autofocus\n06 ISAR", { c: "orange", fill: "paper" });
      A.box(P, 17.2, 7.2, 10, 6.3, "PART II · inverse problem\ninformation extraction\n07 speckle & data models\ndespeckling\nclassification", { c: "teal", fill: "paper" });
      A.box(P, 26.4, 7.2, 6.6, 6.3, "PART III\nmulti-dim.\nPolSAR · InSAR\nchange det.\nGMTI · MIMO", { c: "purple", fill: "paper" });
      A.arrow(P, 11.3, 7.2, 12.2, 7.2, { c: "ink", w: 2 }); A.arrow(P, 22.2, 7.2, 23.1, 7.2, { c: "ink", w: 2 });
      A.box(P, 15, 1.7, 26, 2, "Labs 1–6 (MATLAB): chirp · compression · interpolation · sidelobes · statistics · Doppler chirp", { c: "olive", fill: "paper", size: A.fs(P, 0.85) });
    }
    root._redraw = draw; draw();
  };
})();
