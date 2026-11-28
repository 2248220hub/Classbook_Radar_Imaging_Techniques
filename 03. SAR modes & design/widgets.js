/* 03 · SAR modes & system design */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const D = Math.PI / 180, c0 = 3e8, db = (x) => 10 * Math.log10(x);

  /* 1 · radar equation as a dB waterfall */
  W.budget = (root) => {
    UI.head(root, "SNR BUDGET IN dB · EVERY TERM OF THE RADAR EQUATION");
    const k = UI.kpis(root, [["s", "SNR point σ"], ["e", "SNR extended σ⁰"], ["n", "NESZ"]]);
    const P = UI.canvas(root, 330, { pad: [18, 12, 64, 50] });
    const c = UI.ctrls(root); let Pt = 5, R = 800, sg = 20, s0 = -13;
    UI.slider(c, { label: "peak power Pₜ", min: 0.5, max: 10, step: 0.1, value: Pt, fmt: (v) => v + " kW", on: (v) => { Pt = v; draw(); } });
    UI.slider(c, { label: "slant range R", min: 400, max: 1200, step: 10, value: R, fmt: (v) => v + " km", on: (v) => { R = v; draw(); } });
    UI.slider(c, { label: "point RCS σ", min: 0, max: 40, step: 1, value: sg, fmt: (v) => v + " dBm²", on: (v) => { sg = v; draw(); } });
    UI.slider(c, { label: "σ⁰ extended", min: -30, max: 0, step: 0.5, value: s0, fmt: (v) => v + " dB", on: (v) => { s0 = v; draw(); } });
    function draw() {
      const lam = 0.03123, B = 85.33e6, Tp = 40e-6, N = 1.38e-23 * 290 * B * Math.pow(10, 0.6);
      const terms = [["Pₜ", db(Pt * 1e3)], ["G²", 90], ["λ²", db(lam * lam)], ["σ", sg], ["Bτ", db(B * Tp)], ["(4π)³", -db(Math.pow(4 * Math.PI, 3))], ["R⁴", -db(Math.pow(R * 1e3, 4))], ["L_atm", -0.22], ["1/N", -db(N)]];
      let acc = 0; const bars = terms.map(([n, v]) => { const a = acc; acc += v; return [n, a, acc, v]; });
      const snr = acc, sig = s0 + db(2.7 * 4461.2), snrE = snr - sg + sig;
      P.begin({ xlim: [-0.5, terms.length + 0.5], ylim: [-150, 170], ylabel: "cumulative dB", axes: true, xticks: 1 });
      bars.forEach(([n, a, b, v], i) => {
        P.rect(i - 0.36, Math.min(a, b), i + 0.36, Math.max(a, b), { c: v >= 0 ? "green" : "red", a: 0.55, stroke: v >= 0 ? "green" : "red", w: 1 });
        if (i < bars.length - 1) A.seg(P, i + 0.36, b, i + 0.64, b, { c: "muted", dash: [2, 2], w: 1 });
        A.t(P, i, -150, n, { dy: 32, bold: true, bg: false });
        A.t(P, i, Math.max(a, b), (v >= 0 ? "+" : "") + v.toFixed(2), { dy: -9, size: A.fs(P, 0.78), c: v >= 0 ? "green" : "red" });
      });
      P.rect(terms.length - 0.36, 0, terms.length + 0.36, snr, { c: "blue", a: 0.8, stroke: "blue" });
      A.t(P, terms.length, -150, "SNR", { dy: 32, bold: true, c: "blue", bg: false });
      A.t(P, terms.length - 0.6, 60, `SNR = ${snr.toFixed(2)} dB`, { c: "blue", bold: true, align: "right" });
      A.t(P, terms.length - 0.6, 40, `(slide: σ = 20 dBm², R = 800 km → 1.55 dB)`, { c: "muted", align: "right", size: A.fs(P, 0.8) });
      A.eq(P, 2.6, -110, "S/N = PₜG²λ²σ·Bτ / ((4π)³R⁴kT₀BₙF L)", { size: A.fs(P, 0.92) });
      k.set("s", snr.toFixed(2) + " dB"); k.set("e", snrE.toFixed(2) + " dB (σ = " + sig.toFixed(2) + " dBm²)"); k.set("n", (s0 - snrE).toFixed(2) + " dB");
    }
    root._redraw = draw; draw();
  };

  /* 2 · stripmap time–frequency lines and PRF replicas */
  W.prfdop = (root) => {
    UI.head(root, "STRIPMAP DOPPLER HISTORIES · SAMPLED AT THE PRF");
    const k = UI.kpis(root, [["b", "B_d = 2Vₐ/dₐ"], ["p", "PRF"], ["r", "PRF / B_d"]]);
    const P = UI.canvas(root, 300, { pad: [16, 14, 40, 56] });
    const c = UI.ctrls(root); let prf = 1680, da = 10;
    UI.slider(c, { label: "PRF", min: 600, max: 3000, step: 10, value: prf, fmt: (v) => v + " Hz", on: (v) => { prf = v; draw(); } });
    UI.slider(c, { label: "antenna dₐ", min: 5, max: 15, step: 0.5, value: da, fmt: (v) => v + " m", on: (v) => { da = v; draw(); } });
    const V = 7500;
    function draw() {
      const Bd = 2 * V / da, Ta = 1.0;
      P.begin({ xlim: [-1.6, 1.6], ylim: [-2600, 2600], xlabel: "slow time tₐ [s]", ylabel: "Doppler f [Hz]" });
      for (let r = -2; r <= 2; r++) {
        P.rect(-1.6, r * prf - Bd / 2, 1.6, r * prf + Bd / 2, { c: r === 0 ? "red" : "faint", a: r === 0 ? 0.08 : 0.06 });
        for (let x = -1.2; x <= 1.21; x += 0.3) P.line([x - Ta / 2, x + Ta / 2], [r * prf + Bd / 2, r * prf - Bd / 2], { c: r === 0 ? "red" : "faint", w: r === 0 ? 1.8 : 1, dash: r === 0 ? [] : [4, 3] });
      }
      P.hline(prf / 2, { c: "green", label: "+PRF/2" }); P.hline(-prf / 2, { c: "green", label: "−PRF/2" });
      A.dim(P, -1.45, -Bd / 2, -1.45, Bd / 2, `B_d = ${Bd.toFixed(0)} Hz`, { c: "red", dx: 58 });
      A.t(P, 0.9, Bd / 2 + 140, "one line = one point target\nslope −Kₐ", { c: "red", size: A.fs(P, 0.82) });
      const amb = prf < Bd;
      A.t(P, 0, -2350, amb ? "PRF < B_d: replicas overlap → AZIMUTH AMBIGUITIES" : "PRF ≥ B_d: replicas separated ✓", { c: amb ? "red" : "green", bold: true });
      k.set("b", Bd.toFixed(0) + " Hz"); k.set("p", prf + " Hz"); k.set("r", (prf / Bd).toFixed(2));
    }
    root._redraw = draw; draw();
  };

  /* 3 · diamond diagram + timing diagram */
  W.diamond = (root) => {
    UI.head(root, "ALLOWED PRF vs GROUND RANGE (H = 619 km, τ = 40 µs, g₁ = 0, g₂ = 6 µs)");
    const k = UI.kpis(root, [["m", "ambiguity order M"], ["w", "echo window"], ["s", "status"]]);
    const P = UI.canvas(root, 300, { pad: [14, 14, 40, 56] }), Q = A.view(root, 0.22, 130);
    const c = UI.ctrls(root); let xg = 520, prf = 3000, Sg = 20;
    UI.slider(c, { label: "scene ground range (from nadir)", min: 250, max: 950, step: 5, value: xg, fmt: (v) => v + " km", on: (v) => { xg = v; draw(); } });
    UI.slider(c, { label: "PRF", min: 1000, max: 7500, step: 10, value: prf, fmt: (v) => v + " Hz", on: (v) => { prf = v; draw(); } });
    UI.slider(c, { label: "ground swath", min: 10, max: 80, step: 1, value: Sg, fmt: (v) => v + " km", on: (v) => { Sg = v; buildMap(); draw(); } });
    const RE = 6378.137e3, H = 619e3, tau = 40e-6, g1 = 0, g2 = 6e-6, Tale = 2 * H / c0;
    const slant = (x) => { const g = x / RE; return Math.sqrt(RE * RE + (RE + H) ** 2 - 2 * RE * (RE + H) * Math.cos(g)); };
    function test(x, p) {
      const Tmin = 2 * slant((x - Sg / 2) * 1e3) / c0, Tmax = 2 * slant((x + Sg / 2) * 1e3) / c0, M = Math.floor(Tmin * p);
      const rng = Tmin >= M / p + tau + g1 && Tmax <= (M + 1) / p - tau - g2;
      let ale = false; for (let q = 0; q < 60; q++) { const a = Tale + q / p; if (a + tau > Tmin - g1 && a < Tmax + g2) { ale = true; break; } if (a > Tmax) break; }
      return { Tmin, Tmax, M, rng, ale };
    }
    const nx = 320, ny = 230; let Z = [];
    function buildMap() { Z = []; for (let i = 0; i < ny; i++) { const p = 7500 - (6500 * i) / (ny - 1); for (let j = 0; j < nx; j++) { const x = 250 + (700 * j) / (nx - 1), r = test(x, p); Z.push(!r.rng ? 0 : r.ale ? 0.45 : 1); } } }
    buildMap();
    function draw() {
      P.begin({ xlim: [250, 950], ylim: [1000, 7500], xlabel: "ground range of scene centre [km]", ylabel: "PRF [Hz]" });
      P.image(Z, nx, ny, 250, 950, 1000, 7500, { cmap: "gray", lo: 0, hi: 1 });
      const Bd = 2 * 7500 / 5.6; P.hline(Bd, { c: "orange", label: `B_d = 2Vₐ/dₐ = ${Bd.toFixed(0)} Hz (dₐ 5.6 m)` });
      A.dot(P, xg, prf, { c: "red", r: 6, ring: "paper" });
      A.t(P, 940, 7300, "white: allowed · black: range ambiguous · grey: ALE inside echo", { align: "right", size: A.fs(P, 0.78), c: "ink" });
      // timing diagram
      const r = test(xg, prf), T = 1 / prf, t0 = Math.floor(Tale / T) * T - T;
      const span = [Math.min(r.Tmin, Tale) - 0.4 * T, Math.max(r.Tmax, Tale) + 0.4 * T];
      A.begin(Q, span, [0, 10]);
      A.seg(Q, span[0], 3, span[1], 3, { c: "muted", w: 1 });
      for (let q = Math.floor(span[0] / T); q * T < span[1]; q++) { A.rect(Q, q * T, 3, q * T + tau, 7, { c: "ink", fill: "ink", fa: 0.7, w: 0.5 }); }
      A.rect(Q, r.Tmin, 3, r.Tmax, 6, { c: r.rng ? "green" : "red", fill: r.rng ? "green" : "red", fa: 0.35 });
      A.t(Q, (r.Tmin + r.Tmax) / 2, 7.2, "echo window", { c: r.rng ? "green" : "red", size: A.fs(Q, 0.8), bold: true });
      for (let q = 0; q < 80; q++) { const a = Tale + q * T; if (a > span[1]) break; if (a + tau < span[0]) continue; A.rect(Q, a, 3, a + tau, 5, { c: "purple", fill: "purple", fa: 0.6 }); if (q === 0 || Math.abs(a - r.Tmin) < 2 * T) A.t(Q, a, 1.6, "ALE", { c: "purple", size: A.fs(Q, 0.75) }); }
      A.t(Q, span[0], 9.2, "black: transmitted pulses (τ = 40 µs) · purple: nadir echo 2H/c + k/PRF", { align: "left", size: A.fs(Q, 0.75), c: "muted" });
      k.set("m", r.M); k.set("w", `${(r.Tmin * 1e3).toFixed(3)} – ${(r.Tmax * 1e3).toFixed(3)} ms`);
      k.set("s", !r.rng ? "range ambiguous ✗" : r.ale ? "ALE in window ✗" : "allowed ✓");
    }
    root._redraw = draw; draw();
  };

  /* 4 · antenna area bound */
  W.antlimit = (root) => {
    UI.head(root, "MINIMUM ANTENNA AREA · dₐ × dₑ PLANE");
    const k = UI.kpis(root, [["a", "A_min = 4VₐλR tanα₀/c"], ["e", "ERS-1 area"], ["m", "margin"]]);
    const P = UI.canvas(root, 290, { pad: [14, 14, 42, 50] });
    const c = UI.ctrls(root); let R = 826, a0 = 20.22, lam = 0.0567;
    UI.slider(c, { label: "range R", min: 400, max: 1200, step: 5, value: R, fmt: (v) => v + " km", on: (v) => { R = v; draw(); } });
    UI.slider(c, { label: "off-nadir α₀", min: 10, max: 50, step: 0.5, value: a0, fmt: (v) => v + "°", on: (v) => { a0 = v; draw(); } });
    UI.select(c, { label: "band", options: [["0.0567", "C · 5.67 cm"], ["0.031", "X · 3.1 cm"], ["0.236", "L · 23.6 cm"]], value: "0.0567", on: (v) => { lam = +v; draw(); } });
    function draw() {
      const Am = 4 * 7500 * lam * R * 1e3 * Math.tan(a0 * D) / c0, xs = M.linspace(0.3, 16, 300);
      P.begin({ xlim: [0, 16], ylim: [0, 4], xlabel: "dₐ azimuth length [m]", ylabel: "dₑ elevation height [m]" });
      P.fill(xs, 0, xs.map((x) => Math.min(4, Am / x)), { c: "red", a: 0.22 });
      P.line(xs, xs.map((x) => Am / x), { c: "red", w: 2.4 });
      A.t(P, 1.6, 0.4, "FORBIDDEN\n(ambiguities)", { c: "red", bold: true });
      A.t(P, Math.sqrt(Am) * 1.9, Am / (Math.sqrt(Am) * 1.9) + 0.45, `dₐdₑ = ${Am.toFixed(2)} m²`, { c: "red", bold: true });
      A.dot(P, 10, 1, { c: "blue", r: 6 }); A.t(P, 10, 1, "ERS-1 10 m × 1 m", { dy: -16, c: "blue", bold: true });
      A.eq(P, 11.5, 3.3, "2Vₐ/dₐ < PRF < c dₑ/(2λR tanα₀)");
      A.t(P, 11.5, 2.65, "small dₐ: fine resolution, high PRF\nsmall dₑ: wide swath, low PRF", { size: A.fs(P, 0.82), c: "muted" });
      k.set("a", Am.toFixed(2) + " m²"); k.set("e", "10 m²"); k.set("m", (10 / Am).toFixed(1) + "×");
    }
    root._redraw = draw; draw();
  };

  /* 5 · spotlight geometry */
  W.spot = (root) => {
    UI.head(root, "SPOTLIGHT · BEAM STEERED ON THE SCENE CENTRE");
    const k = UI.kpis(root, [["b", "B_spot"], ["d", "δₐ spotlight"], ["s", "δₐ stripmap = dₐ/2"], ["t", "T_spot"]]);
    const P = A.view(root, 0.5, 290);
    const c = UI.ctrls(root); let dth = 1.8, th0 = 0;
    UI.slider(c, { label: "angular aperture Δθ", min: 0.3, max: 4, step: 0.05, value: dth, fmt: (v) => v.toFixed(2) + "°", on: (v) => { dth = v; draw(); } });
    UI.slider(c, { label: "squint θ₀", min: -15, max: 15, step: 0.5, value: th0, fmt: (v) => v + "°", on: (v) => { th0 = v; draw(); } });
    const lam = 0.031, V = 7000, rc = 600e3, da = 5.6, pa = lam / da;
    function draw() {
      const ts = (th0 - dth / 2) * D, te = (th0 + dth / 2) * D, xs = rc * Math.tan(ts), xe = rc * Math.tan(te);
      const Bs = 2 * V / lam * (Math.sin(te) - Math.sin(ts)), dA = V / Bs;
      const S = 1 / 1000, X = Math.max(Math.abs(xs), Math.abs(xe)) * S * 1.5 + 6;
      A.begin(P, [-X, X], [-0.22 * rc * S, rc * S * 1.12]);
      const yP = rc * S; A.arrow(P, -X * 0.95, yP, X * 0.95, yP, { c: "muted", w: 1.2, label: "flight path", dy: -11 });
      A.poly(P, [xs * S, xe * S, 0], [yP, yP, 0], { c: "none", fill: "orange", fa: 0.15 });
      [[xs, "t_start"], [xe, "t_end"]].forEach(([x, n]) => {
        const xx = x * S, ang = Math.atan2(-yP, -xx); const half = (pa / 2), L = Math.hypot(xx, yP);
        A.poly(P, [xx, xx + L * Math.cos(ang - half), xx + L * Math.cos(ang + half)], [yP, yP + L * Math.sin(ang - half), yP + L * Math.sin(ang + half)], { c: "orange", fill: "orange", fa: 0.12, w: 1 });
        A.seg(P, xx, yP, 0, 0, { c: "red", w: 1.8 }); A.sat(P, xx, yP, { s: 7 }); A.t(P, xx, yP, n, { dy: -16, size: A.fs(P, 0.85) });
      });
      A.seg(P, 0, yP, 0, 0, { c: "muted", dash: [4, 4], w: 1 });
      A.angle(P, 0, 0, xs * S, yP, xe * S, yP, `Δθ = ${dth.toFixed(2)}°`, { r: 70, c: "red", lr: 30 });
      A.dot(P, 0, 0, { c: "red", r: 5 }); A.t(P, 0, 0, `scene centre, r_c = ${rc / 1e3} km`, { dy: 16, c: "red" });
      A.dim(P, xs * S, yP, xe * S, yP, `Vₐ T_spot = ${(xe - xs).toFixed(0) / 1} m`, { off: 18, c: "red" });
      A.eq(P, -X * 0.55, 0.35 * yP, "B_spot = (2Vₐ/λ)(sinθ_end − sinθ_start)");
      A.eq(P, -X * 0.55, 0.22 * yP, "δₐ = λ / (2Δθ cosθ₀)");
      A.t(P, X * 0.55, 0.3 * yP, `stripmap would see it\nonly for Ls = λr_c/dₐ = ${(pa * rc).toFixed(0)} m`, { c: "orange", size: A.fs(P, 0.85) });
      k.set("b", Bs.toFixed(0) + " Hz"); k.set("d", dA.toFixed(3) + " m"); k.set("s", (da / 2).toFixed(2) + " m"); k.set("t", ((xe - xs) / V).toFixed(2) + " s");
    }
    root._redraw = draw; draw();
  };

  /* 6 · ScanSAR burst animation */
  W.scansar = (root) => {
    UI.head(root, "SCANSAR · BURSTS CYCLING OVER N SUB-SWATHS");
    const k = UI.kpis(root, [["n", "sub-swaths N"], ["r", "r_AZ ≥ (dₐ/2)(N+1)"], ["s", "scalloping (dB)"]]);
    const P = A.view(root, 0.55, 300);
    const c = UI.ctrls(root); let N = 3; const da = 11;
    UI.slider(c, { label: "number of sub-swaths N", min: 2, max: 5, step: 1, value: N, fmt: (v) => v, on: (v) => { N = v; anim.render(); } });
    const anim = UI.player(root, { duration: 10, loop: true, label: (t) => "t = " + t.toFixed(1) + " s", on: draw });
    function draw(t) {
      const Tb = 1, cyc = N * Tb, Ta = (N + 1) * Tb, Tw = 10;
      A.begin(P, [-0.5, Tw + 0.3], [-3.6, N + 1.6]);
      for (let s = 0; s < N; s++) A.t(P, -0.1, s + 0.5, "SW" + (s + 1), { align: "right", size: A.fs(P, 0.85), bold: true, bg: false });
      for (let q = 0; q * Tb < Tw; q++) { const s = q % N, on = t >= q * Tb && t < (q + 1) * Tb; A.rect(P, q * Tb + 0.04, s + 0.1, (q + 1) * Tb - 0.04, s + 0.9, { c: "blue", fill: "blue", fa: on ? 0.75 : t > q * Tb ? 0.35 : 0.1, w: 1 }); }
      // one target in SW1 entering at 0.6
      const t0 = 0.6; A.rect(P, t0, -0.05, t0 + Ta, 0.05, { c: "red", fill: "red", fa: 0.9, w: 0.5 });
      A.dim(P, t0, -0.5, t0 + Ta, -0.5, `target in SW1: in beam for Tₐ = ${(Ta).toFixed(0)} T_b, but recorded only in 1 burst T_b = Tₐ/(N+1)`, { c: "red", size: A.fs(P, 0.8) });
      A.dim(P, 0, N + 0.45, cyc, N + 0.45, `cycle = N·T_b`, { c: "blue", size: A.fs(P, 0.8) });
      A.seg(P, t, -1.0, t, N + 0.2, { c: "ink", w: 1.5, dash: [3, 3] });
      // scalloping: gain of burst-centre for target positions
      const xs = M.linspace(0, Tw, 300), g = xs.map((x) => { const ph = ((x % cyc) / cyc - 0.5) * (N / (N + 1)); const u = ph * 1.8; const s = Math.abs(u) < 1e-6 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u); return s * s; });
      const gy = g.map((v) => -3.2 + 1.6 * v); A.line(P, xs, gy, { c: "purple", w: 2 });
      A.t(P, Tw, -1.4, "scalloping: gain vs target azimuth", { align: "right", c: "purple", size: A.fs(P, 0.8) });
      const sc = 10 * Math.log10(Math.min(...g)); k.set("n", N); k.set("r", (da / 2 * (N + 1)).toFixed(1) + " m (dₐ = 11 m)"); k.set("s", sc.toFixed(1));
    }
    root._redraw = () => anim.render();
  };

  /* 7 · enhanced spotlight */
  W.espot = (root) => {
    UI.head(root, "ENHANCED SPOTLIGHT · STEERING CENTRE BELOW THE SCENE");
    const k = UI.kpis(root, [["i", "irf = R₁/(R₁+R₀)"], ["r", "resolution"], ["m", "mode"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.85, 260), Q = UI.canvas(b, (w) => Math.max(260, w * 0.85));
    const c = UI.ctrls(root); let irf = 0.5;
    UI.slider(c, { label: "irf", min: 0.05, max: 1, step: 0.005, value: irf, fmt: (v) => v.toFixed(3), on: (v) => { irf = v; draw(); } });
    const rs = 2.8, ilim = 0.2374;
    function draw() {
      const R0 = 1, R1 = irf >= 0.999 ? 60 : irf / (1 - irf) * R0;
      A.begin(P, [-2.4, 2.4], [-1.9, 1.3]);
      A.arrow(P, -2.3, 1, 2.3, 1, { c: "muted", w: 1.1, label: "flight path", dy: -11, size: A.fs(P, 0.8) });
      A.seg(P, -2.4, 0, 2.4, 0, { c: "olive", w: 2.5 }); A.t(P, 2.3, 0, "scene", { dy: 12, align: "right", c: "olive" });
      const yA = -R1, pos = [-1.5, 0, 1.5];
      pos.forEach((x) => { const xg = x * (R1 / (R1 + R0)); A.seg(P, x, 1, xg, 0, { c: "blue", w: 1.6 }); A.poly(P, [x, xg - 0.25, xg + 0.25], [1, 0, 0], { c: "blue", fill: "blue", fa: 0.1, w: 0.8 }); A.sat(P, x, 1, { s: 6 }); });
      if (R1 < 1.8) { A.seg(P, 0, 0, 0, yA, { c: "muted", dash: [3, 3], w: 1 }); A.dot(P, 0, yA, { c: "red" }); A.t(P, 0.1, yA, "ASC", { align: "left", c: "red", bold: true }); A.dim(P, -2.1, 0, -2.1, yA, "R₁", { c: "red" }); }
      else A.t(P, 0, -1.4, "ASC far below → stripmap-like", { c: "red" });
      A.dim(P, -2.1, 1, -2.1, 0, "R₀", { c: "ink" });
      // resolution plot
      const xs = M.linspace(0, 1, 200);
      Q.begin({ xlim: [0, 1], ylim: [0, 3.2], xlabel: "irf", ylabel: "azimuth resolution [m]" });
      Q.line(xs, xs.map((x) => Math.max(ilim, x) * rs), { c: "red", w: 2.4 });
      A.t(Q, 0.12, ilim * rs + 0.2, `spotlight limit ${(ilim * rs).toFixed(3)} m`, { c: "purple", size: A.fs(Q, 0.8) });
      A.t(Q, 0.86, rs + 0.18, `stripmap dₐ/2 = ${rs} m`, { c: "blue", size: A.fs(Q, 0.8) });
      Q.vline(ilim, { c: "purple" }); A.dot(Q, irf, Math.max(ilim, irf) * rs, { c: "ink", r: 5 });
      const res = Math.max(ilim, irf) * rs; k.set("i", irf.toFixed(3)); k.set("r", res.toFixed(3) + " m");
      k.set("m", irf <= ilim ? "spotlight (steering limit)" : irf > 0.98 ? "≈ stripmap" : "enhanced spotlight");
    }
    root._redraw = draw; draw();
  };
})();
