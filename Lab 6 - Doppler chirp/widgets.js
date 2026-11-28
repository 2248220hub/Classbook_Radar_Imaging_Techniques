/* Lab 6 · Doppler chirp compression */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const D = Math.PI / 180;
  W.azsig = (root) => {
    UI.head(root, "GEOMETRY → AZIMUTH CHIRP · ANNOTATED VALUES");
    const k = UI.kpis(root, [["r", "R₀ = H/sinψ"], ["t", "Tₐ"], ["k", "Kₐ"], ["b", "B_d"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.85, 250), Q = UI.canvas(b, (w) => Math.max(250, w * 0.85));
    const c = UI.ctrls(root); let psi = 5, da = 2;
    UI.slider(c, { label: "grazing angle ψ", min: 3, max: 30, step: 0.5, value: psi, fmt: (v) => v + "°", on: (v) => { psi = v; draw(); } });
    UI.slider(c, { label: "antenna dₐ", min: 0.5, max: 4, step: 0.1, value: da, fmt: (v) => v.toFixed(1) + " m", on: (v) => { da = v; draw(); } });
    const H = 5000, lam = 0.03, V = 120, PRF = 1000;
    function draw() {
      const R0 = H / Math.sin(psi * D), Ls = lam * R0 / da, Ta = Ls / V, Ka = 2 * V * V / (lam * R0), Bd = 2 * V / da;
      A.begin(P, [-1, 11], [-1.2, 7]);
      A.seg(P, -1, 0, 11, 0, { c: "olive", w: 2.5 }); A.plane(P, 0.2, 5.5, { s: 12 });
      const gx = 5.5 / Math.tan(psi * D * 3 > 1.2 ? 1.2 : psi * D * 3) ; const tx = Math.min(10, 0.2 + 5.5 / Math.tan(Math.max(psi, 8) * D * 2));
      A.seg(P, 0.2, 5.5, tx, 0, { c: "blue", w: 1.8 }); A.dot(P, tx, 0, { c: "red", r: 5 }); A.t(P, tx, 0, "target", { dy: 13 });
      A.dim(P, -0.5, 0, -0.5, 5.5, "", { c: "muted" }); A.t(P, -0.3, 2.6, "H = 5 km", { align: "left", c: "muted", size: A.fs(P, 0.8) });
      A.angle(P, tx, 0, 0, 0, 0.2, 5.5, `ψ = ${psi}°`, { r: 36, c: "red" });
      A.t(P, (0.2 + tx) / 2 + 0.4, 3.1, `R₀ = ${R0.toFixed(1)} m`, { c: "blue", bold: true, align: "left" });
      A.t(P, 5, 6.6, "(not to scale: angles exaggerated)", { c: "muted", size: A.fs(P, 0.75) });
      const t = M.linspace(-Ta / 2, Ta / 2, 400);
      Q.begin({ xlim: [-Ta / 2 * 1.1, Ta / 2 * 1.1], ylim: [-PRF / 2 * 0.3, PRF / 2 * 0.3], xlabel: "slow time tₐ [s]", ylabel: "Doppler [Hz]" });
      Q.line(t, t.map((x) => -Ka * x), { c: "red", w: 2.4 });
      A.dim(Q, -Ta / 2, -Bd / 2 - 18, Ta / 2, -Bd / 2 - 18, `Tₐ = ${Ta.toFixed(3)} s`, { c: "orange" });
      A.dim(Q, Ta / 2 + 0.1, -Bd / 2, Ta / 2 + 0.1, Bd / 2, `B_d = ${Bd.toFixed(0)} Hz`, { c: "ink", dx: -50 });
      A.t(Q, -Ta / 4, Bd / 2 + 25, `slope −Kₐ = −${Ka.toFixed(3)} Hz/s`, { c: "red", bold: true, size: A.fs(Q, 0.82) });
      A.t(Q, 0, -125, "PRF/2 = 500 Hz ≫ B_d/2 (off scale)", { c: "green", size: A.fs(Q, 0.78) });
      k.set("r", R0.toFixed(1) + " m"); k.set("t", Ta.toFixed(3) + " s"); k.set("k", Ka.toFixed(3) + " Hz/s"); k.set("b", Bd.toFixed(1) + " Hz");
    }
    root._redraw = draw; draw();
  };
  W.azcomp = (root) => {
    UI.head(root, "COMPRESSED AZIMUTH RESPONSE · −3 dB AND −4 dB WIDTHS");
    const k = UI.kpis(root, [["w3", "−3 dB width"], ["w4", "−4 dB width"], ["d", "dₐ/2"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let da = 2, sc = "lin";
    UI.slider(c, { label: "antenna dₐ", min: 0.5, max: 4, step: 0.1, value: da, fmt: (v) => v.toFixed(1) + " m", on: (v) => { da = v; draw(); } });
    UI.select(c, { label: "scale", options: [["lin", "linear amplitude"], ["db", "dB"]], value: sc, on: (v) => { sc = v; draw(); } });
    const lam = 0.03, V = 120, R0 = 57368.6;
    function draw() {
      const Ka = 2 * V * V / (lam * R0), Ta = lam * R0 / da / V, x = M.linspace(-5, 5, 2001);
      const y = x.map((xx) => { const t = xx / V; if (Math.abs(t) > Ta) return 0; const u = Ka * t * (Ta - Math.abs(t)); return (1 - Math.abs(t) / Ta) * (Math.abs(u) < 1e-12 ? 1 : Math.abs(Math.sin(Math.PI * u) / (Math.PI * u))); });
      const width = (lv) => { const xs = x.filter((_, i) => y[i] >= lv); return Math.max(...xs) - Math.min(...xs); };
      const w3 = width(Math.pow(10, -3 / 20)), w4 = width(Math.pow(10, -4 / 20));
      if (sc === "lin") {
        P.begin({ xlim: [-4, 4], ylim: [0, 1.12], xlabel: "along-track x = Vt [m]", ylabel: "|y| / max" });
        P.line(x, y, { c: "blue", w: 2.4 });
        A.dim(P, -w3 / 2, 0.708, w3 / 2, 0.708, `−3 dB: ${w3.toFixed(2)} m`, { c: "green", off: -14 });
        A.dim(P, -w4 / 2, 0.631, w4 / 2, 0.631, `−4 dB: ${w4.toFixed(2)} m`, { c: "orange", off: 16 });
      } else {
        P.begin({ xlim: [-6, 6].map((v) => v * da / 2), ylim: [-40, 2], xlabel: "along-track x = Vt [m]", ylabel: "dB" });
        P.line(x, y.map((v) => 20 * Math.log10(v + 1e-9)), { c: "blue", w: 2.2 }); P.hline(-3, { c: "green", label: "−3 dB" }); P.hline(-13.26, { c: "red", label: "−13.26 dB sidelobes" });
      }
      A.t(P, 0, sc === "lin" ? 1.06 : 0, `ideal ρₐ = dₐ/2 = ${(da / 2).toFixed(2)} m`, { c: "ink", bold: true, size: A.fs(P, 0.85) });
      k.set("w3", w3.toFixed(3) + " m"); k.set("w4", w4.toFixed(3) + " m"); k.set("d", (da / 2).toFixed(2) + " m");
    }
    root._redraw = draw; draw();
  };
})();
