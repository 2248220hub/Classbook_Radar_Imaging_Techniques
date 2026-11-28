/* 06 · ISAR imaging */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const D = Math.PI / 180;
  // a simple ship outline (length 10, beam 2.4) in local coords
  const hull = [[-5, -1.2], [3.2, -1.2], [5, 0], [3.2, 1.2], [-5, 1.2]];
  const scat = [[-4, 0], [-1, 0.5], [2, -0.4], [4.2, 0]];
  const rot = (p, a, c = [0, 0]) => [c[0] + p[0] * Math.cos(a) - p[1] * Math.sin(a), c[1] + p[0] * Math.sin(a) + p[1] * Math.cos(a)];

  /* 1 · SAR vs ISAR equivalence */
  W.equiv = (root) => {
    UI.head(root, "SAME RELATIVE GEOMETRY · RADAR MOVES (SAR) OR TARGET TURNS (ISAR)");
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.85, 240), Q = A.view(b, 0.85, 240);
    const anim = UI.player(root, { duration: 8, loop: true, label: (t) => `aspect change ${(-12 + 24 * ((t % 8) / 8)).toFixed(1)}°`, on: draw });
    function ship(Pp, ang, c) { A.poly(Pp, hull.map((p) => rot(p, ang, c)[0]), hull.map((p) => rot(p, ang, c)[1]), { c: "slate", fill: "slate", fa: 0.35, w: 1.4 }); scat.forEach((s) => { const q = rot(s, ang, c); A.dot(Pp, q[0], q[1], { c: "red", r: 3 }); }); }
    function draw(t) {
      const th = (-12 + 24 * ((t % 8) / 8)) * D;
      A.fit(P, -14, 14, -6, 18); A.t(P, 0, 17, "SAR: KNOWN motion of the radar", { bold: true, c: "blue", size: A.fs(P, 0.85) });
      ship(P, 0, [0, 0]); const rp = [16 * Math.sin(th), 16 * Math.cos(th)];
      A.line(P, M.linspace(-12, 12, 60).map((d) => 16 * Math.sin(d * D)), M.linspace(-12, 12, 60).map((d) => 16 * Math.cos(d * D)), { c: "blue", dash: [4, 3], w: 1.2 });
      A.plane(P, rp[0], rp[1], { s: 10 }); A.seg(P, rp[0], rp[1], 0, 0, { c: "blue", w: 1.4 });
      A.angle(P, 0, 0, 0, 16, rp[0], rp[1], `${(th / D).toFixed(1)}°`, { r: 40, c: "blue" });
      A.fit(Q, -14, 14, -6, 18); A.t(Q, 0, 17, "ISAR: UNKNOWN motion of the target", { bold: true, c: "red", size: A.fs(Q, 0.85) });
      ship(Q, -th, [0, 0]); A.sat(Q, 0, 15, { s: 8 }); A.seg(Q, 0, 15, 0, 0, { c: "red", w: 1.4 });
      A.t(Q, 0, -5, "target rotates by −Δθ ≡ radar moves by +Δθ", { size: A.fs(Q, 0.8), c: "muted" });
      A.t(P, 0, -5, "radar moves on its path, scene still", { size: A.fs(P, 0.8), c: "muted" });
    }
    root._redraw = () => anim.render();
  };

  /* 2 · translation + rotation decomposition */
  W.motion = (root) => {
    UI.head(root, "RANGE OF EACH SCATTERER = REFERENCE POINT + ROTATION TERM");
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.85, 240), Q = UI.canvas(b, (w) => Math.max(240, w * 0.85));
    const cols = ["red", "orange", "green", "purple"];
    const anim = UI.player(root, { duration: 10, loop: true, label: (t) => `t = ${t.toFixed(1)} s`, on: draw });
    function draw(t) {
      const ang = 0.25 * Math.sin(2 * Math.PI * t / 10), c = [-3 + 0.9 * t, 0];
      A.fit(P, -10, 14, -8, 12);
      A.sat(P, 2, 11, { s: 8 }); A.t(P, 2, 11, "radar", { dx: 30, align: "left" });
      A.poly(P, hull.map((p) => rot(p, ang, c)[0]), hull.map((p) => rot(p, ang, c)[1]), { c: "slate", fill: "slate", fa: 0.3, w: 1.4 });
      A.dot(P, c[0], c[1], { c: "blue", r: 5 }); A.t(P, c[0], c[1], "O (fulcrum)", { dy: 22, c: "blue", size: A.fs(P, 0.8) });
      scat.forEach((s, i) => { const q = rot(s, ang, c); A.dot(P, q[0], q[1], { c: cols[i], r: 4 }); });
      A.arrow(P, 2, 11, c[0], c[1], { c: "blue", w: 1.4, label: "R₀(t): translation", dx: -50, size: A.fs(P, 0.8) });
      A.arrow(P, c[0] + 5.5, c[1] - 3, c[0] + 8.5, c[1] - 3, { c: "muted", w: 1.2, label: "V", dy: -10 });
      A.t(P, -9.5, -7, "rotation angle " + (ang / D).toFixed(1) + "°", { align: "left", size: A.fs(P, 0.8), c: "muted" });
      // ranges vs time
      const ts = M.linspace(0, 10, 200), r0 = (tt) => { const cc = [-3 + 0.9 * tt, 0]; return Math.hypot(cc[0] - 2, cc[1] - 11); };
      Q.begin({ xlim: [0, 10], ylim: [-5, 5], xlabel: "t [s]", ylabel: "rotational term î·rₙ [m]" });
      scat.forEach((s, i) => Q.line(ts, ts.map((tt) => { const an = 0.25 * Math.sin(2 * Math.PI * tt / 10), cc = [-3 + 0.9 * tt, 0], q = rot(s, an, [0, 0]), u = [(2 - cc[0]), 11 - cc[1]], L = Math.hypot(u[0], u[1]); return -(q[0] * u[0] + q[1] * u[1]) / L; }), { c: cols[i], w: 2 }));
      Q.vline(t, { c: "ink" });
      A.t(Q, 5, 4.4, "different for every scatterer → IMAGE", { c: "ink", bold: true, size: A.fs(Q, 0.8) });
      A.t(Q, 5, -4.4, `|R₀(t)| common term (not shown): ${r0(t).toFixed(1)} m → compensate`, { c: "blue", size: A.fs(Q, 0.78) });
    }
    root._redraw = () => anim.render();
  };

  /* 3 · image projection plane */
  W.ipp = (root) => {
    UI.head(root, "WHICH VIEW DOES THE ISAR IMAGE SHOW?");
    const P = A.view(root, 0.5, 280);
    const c = UI.ctrls(root); let m = "yaw";
    UI.select(c, { label: "dominant ship motion", options: [["yaw", "yaw (around vertical axis)"], ["pitch", "pitch (around transverse axis)"], ["roll", "roll (around longitudinal axis)"]], value: m, on: (v) => { m = v; draw(); } });
    function draw() {
      A.begin(P, [0, 24], [0, 12]);
      // left: 3-D-ish ship + rotation arrow
      A.poly(P, [1.5, 9.5, 11, 9.5, 1.5], [5, 5, 5.9, 6.8, 6.8], { c: "slate", fill: "slate", fa: 0.3 });
      A.rect(P, 4, 6.8, 6.5, 8.6, { c: "slate", fill: "slate", fa: 0.45 }); A.seg(P, 5.6, 8.6, 5.6, 10.4, { c: "slate", w: 2 });
      A.sat(P, 2, 11.2, { s: 7 }); A.arrow(P, 2.6, 10.8, 6, 6.2, { c: "blue", w: 1.4, dash: [4, 3] }); A.t(P, 2.6, 10.1, "LOS", { c: "blue", align: "left" });
      const ax = { yaw: [[6, 3.2], [6, 10.8], "ω yaw"], pitch: [[6, 5.9], [6, 5.9], "ω pitch ⊙"], roll: [[0.5, 5.9], [11.8, 5.9], "ω roll"] }[m];
      if (m === "pitch") { A.dot(P, 6, 5.9, { c: "red", r: 6, ring: "paper" }); A.t(P, 6.4, 4.5, "ω pitch (out of page)", { c: "red", align: "left", bold: true }); }
      else { A.arrow(P, ax[0][0], ax[0][1], ax[1][0], ax[1][1], { c: "red", w: 2.2 }); A.t(P, ax[1][0], ax[1][1], ax[2], { c: "red", bold: true, dy: -10 }); }
      A.t(P, 6, 1.4, "ω_E = part of ω ⟂ LOS\nIPP ⟂ ω_E, contains LOS", { size: A.fs(P, 0.85) });
      // right: resulting view
      A.rect(P, 13, 0.8, 23.5, 11.2, { c: "line", fill: "paper", fa: 1, w: 1 });
      const t = { yaw: "ISAR image = TOP VIEW", pitch: "ISAR image = SIDE VIEW (height)", roll: "ISAR image = FRONT VIEW (height)" }[m];
      A.t(P, 18.25, 10.4, t, { bold: true, c: "red", size: A.fs(P, 0.88) });
      const pts = [];
      if (m === "yaw") { A.poly(P, [14.2, 20.5, 22.4, 20.5, 14.2], [5, 5, 6, 7, 7], { c: "slate", fill: "slate", fa: 0.2 }); for (let i = 0; i < 18; i++) pts.push([14.6 + 7.4 * ((i * 37) % 18) / 18, 5.2 + 1.6 * ((i * 11) % 7) / 7]); }
      if (m === "pitch") { A.poly(P, [14.2, 21.8, 22.6, 14.2], [4, 4, 5.4, 5.4], { c: "slate", fill: "slate", fa: 0.2 }); A.rect(P, 16.8, 5.4, 19, 7.4, { c: "slate", fill: "slate", fa: 0.2 }); A.seg(P, 18.3, 7.4, 18.3, 9.2, { c: "slate" }); for (let i = 0; i < 16; i++) pts.push([14.6 + 7.6 * ((i * 29) % 16) / 16, 4.2 + 1.1 * ((i * 7) % 5) / 5]); pts.push([18.3, 9], [18.3, 8.2], [17.3, 7.2], [18.7, 6.9]); }
      if (m === "roll") { A.poly(P, [16.5, 20, 19.4, 17.1], [5.4, 5.4, 4, 4], { c: "slate", fill: "slate", fa: 0.2 }); A.rect(P, 17.3, 5.4, 19.2, 7.4, { c: "slate", fill: "slate", fa: 0.2 }); A.seg(P, 18.25, 7.4, 18.25, 9.2, { c: "slate" }); pts.push([16.6, 5.3], [19.9, 5.3], [17.4, 7.3], [19.1, 7.3], [18.25, 9], [18.25, 8.2], [18.2, 4.1]); }
      pts.forEach(([x, y]) => A.dot(P, x, y, { c: "orange", r: 3 }));
      A.arrow(P, 13.6, 2, 23, 2, { c: "muted", w: 1, head: 6 }); A.t(P, 23, 2.6, m === "yaw" ? "Doppler (along ship)" : "Doppler (height)", { align: "right", c: "muted", size: A.fs(P, 0.8) });
    }
    root._redraw = draw; draw();
  };

  /* 4 · cross-range resolution */
  W.xres = (root) => {
    UI.head(root, "DOPPLER = CROSS-RANGE · THREE SCATTERERS ON A TURNTABLE");
    const k = UI.kpis(root, [["d", "Δθ = ωT"], ["x", "Δx = λ/(2Δθ)"], ["f", "Δf = 1/T"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let om = 3.5, T = 2.46;
    UI.slider(c, { label: "rotation rate ω", min: 0.5, max: 6, step: 0.1, value: om, fmt: (v) => v.toFixed(1) + " °/s", on: (v) => { om = v; draw(); } });
    UI.slider(c, { label: "observation time T", min: 0.2, max: 5, step: 0.02, value: T, fmt: (v) => v.toFixed(2) + " s", on: (v) => { T = v; draw(); } });
    const lam = 0.03, xs = [-0.3, -0.15, 0.25];
    function draw() {
      const w = om * D, N = 4096, fs = 200, n = Math.round(T * fs), re = new Array(N).fill(0), im = new Array(N).fill(0);
      for (let q = 0; q < n; q++) { const t = q / fs; xs.forEach((x) => { const p = 2 * Math.PI * 2 * w * x / lam * t; re[q] += Math.cos(p); im[q] += Math.sin(p); }); }
      M.fft(re, im); const f = [], y = []; for (let q = 0; q < N; q++) { const qq = (q + N / 2) % N; f.push((q - N / 2) * fs / N); y.push(Math.hypot(re[qq], im[qq])); }
      const mx = Math.max(...y), xax = f.map((v) => v * lam / (2 * w));
      P.begin({ xlim: [-0.6, 0.6], ylim: [0, 1.25], xlabel: "cross-range x = λf_d/(2ω) [m]", ylabel: "|FFT|" });
      P.line(xax, y.map((v) => v / mx), { c: "blue", w: 2 });
      xs.forEach((x) => { P.vline(x, { c: "red" }); });
      A.t(P, 0, 1.17, "red lines: true scatterer positions (−0.30, −0.15, +0.25 m)", { c: "red", size: A.fs(P, 0.8) });
      const dx = lam / (2 * w * T); A.dim(P, 0.4, 0.5, 0.4 + dx, 0.5, "Δx", { c: "ink" });
      A.eq(P, -0.38, 0.85, "f_d = 2ωx/λ   Δx = λ/(2ωT)");
      k.set("d", (w * T / D).toFixed(2) + "°"); k.set("x", (dx * 100).toFixed(1) + " cm"); k.set("f", (1 / T).toFixed(3) + " Hz");
    }
    root._redraw = draw; draw();
  };

  /* 5 · ISAR processing chains + ship refocusing numbers */
  W.isarflow = (root) => {
    UI.head(root, "ISAR FOCUSING · TWO CHAINS");
    const P = A.view(root, 0.6, 330);
    function draw() {
      A.begin(P, [0, 24], [0, 15]);
      const chain = (x, items, col, title, note) => { A.t(P, x, 14.3, title, { bold: true, c: col }); items.forEach((s, i) => { const y = 12.4 - i * 2.35; A.box(P, x, y, 9.6, 1.7, s, { c: col, size: A.fs(P, 0.8) }); if (i < items.length - 1) A.arrow(P, x, y - 0.85, x, y - 1.45, { c: col, w: 1.4, head: 6 }); }); A.t(P, x, 1.0, note, { size: A.fs(P, 0.74), c: "muted" }); };
      chain(6, ["RAW DATA", "RANGE COMPRESSION", "MOTION COMPENSATION\n(range & Doppler migration\nof reference point)", "AZIMUTH IDFT", "FOCUSED ISAR IMAGE"], "blue", "Range-Doppler", "rotation needed only for scaling\nsmall targets / limited resolution");
      chain(18, ["RAW DATA", "RANGE COMPRESSION", "MOTION COMPENSATION\n(range & Doppler migration\nof reference point)", "2-D FOCUSING\n(polar format)", "FOCUSED ISAR IMAGE"], "purple", "2-D focusing", "rotation needed for focusing and scaling\nlarge targets / high resolution");
    }
    root._redraw = draw; draw();
  };
})();
