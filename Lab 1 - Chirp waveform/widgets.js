/* Lab 1 · chirp waveform */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  W.chirpTime = (root) => {
    UI.head(root, "CHIRP B = 100 MHz, τ = 1 µs · REAL PART, PHASE, INSTANTANEOUS FREQUENCY");
    const k = UI.kpis(root, [["f", "Fc = N/τ"], ["r", "Fc / B"], ["p", "max phase πμ(τ/2)²"]]);
    const P = UI.canvas(root, 200, { pad: [12, 14, 30, 56] }), Q = UI.canvas(root, 190, { pad: [12, 14, 40, 56] });
    const c = UI.ctrls(root); let N = 128;
    UI.select(c, { label: "samples N", options: [["64", "64 (Fc = 0.64 B → aliasing!)"], ["128", "128 (Fc = 1.28 B)"], ["1024", "1024 (Fc = 10.24 B)"]], value: "128", on: (v) => { N = +v; draw(); } });
    const B = 100, tau = 1, mu = B / tau;    // MHz, µs
    function draw() {
      const Tc = tau / N, t = Array.from({ length: N }, (_, i) => i * Tc - tau / 2), tf = M.linspace(-0.5, 0.5, 2000);
      P.begin({ xlim: [-0.5, 0.5], ylim: [-1.3, 1.3], ylabel: "Re{c}" });
      P.line(tf, tf.map((x) => Math.cos(Math.PI * mu * x * x)), { c: "faint", w: 1 });
      P.line(t, t.map((x) => Math.cos(Math.PI * mu * x * x)), { c: "blue", w: 1.4 }); P.pts(t, t.map((x) => Math.cos(Math.PI * mu * x * x)), { c: "blue", r: 2 });
      A.dim(P, -0.5, 1.15, 0.5, 1.15, "τ = 1 µs", { c: "ink", size: A.fs(P, 0.85) });
      A.t(P, 0, -1.1, "slow oscillation at the centre, fast at the edges", { size: A.fs(P, 0.78), c: "muted" });
      // instantaneous frequency (wrapped by sampling)
      const fi = t.map((x) => { let f = mu * x; const Fc = 1 / Tc; f = ((f + Fc / 2) % Fc + Fc) % Fc - Fc / 2; return f; });
      Q.begin({ xlim: [-0.5, 0.5], ylim: [-80, 80], xlabel: "time t [µs]", ylabel: "f_ist [MHz]" });
      Q.line([-0.5, 0.5], [-50, 50], { c: "red", w: 2, dash: [5, 3] }); Q.pts(t, fi, { c: "blue", r: 2.2 });
      Q.hline(N / tau / 2, { c: "green", label: "+Fc/2" }); Q.hline(-N / tau / 2, { c: "green" });
      A.t(Q, -0.25, 60, "red: μt from −B/2 to +B/2", { c: "red", size: A.fs(Q, 0.8) });
      if (N / tau < B) A.t(Q, 0.2, -60, "Fc < B: frequencies fold back!", { c: "red", bold: true, size: A.fs(Q, 0.85) });
      k.set("f", (N / tau) + " MHz"); k.set("r", (N / tau / B).toFixed(2)); k.set("p", (Math.PI * mu * 0.25).toFixed(2) + " rad (25π)");
    }
    root._redraw = draw; draw();
  };
  W.chirpSpec = (root) => {
    UI.head(root, "|C(f)| · ALMOST RECT OVER B, FRESNEL RIPPLES AT THE EDGES");
    const k = UI.kpis(root, [["bt", "time-bandwidth Bτ"], ["r", "max ripple"]]);
    const P = UI.canvas(root, 270, { pad: [16, 14, 42, 56] });
    const c = UI.ctrls(root); let tau = 1;
    UI.slider(c, { label: "duration τ (B = 100 MHz)", min: 0.08, max: 2, step: 0.02, value: tau, fmt: (v) => v.toFixed(2) + " µs", on: (v) => { tau = v; draw(); } });
    const B = 100;
    function draw() {
      const mu = B / tau, Fs = 400, Nf = 8192, Tc = 1 / Fs, N = Math.round(tau * Fs), re = new Array(Nf).fill(0), im = new Array(Nf).fill(0);
      for (let n = 0; n < N; n++) { const t = n * Tc - tau / 2, p = Math.PI * mu * t * t; re[n] = Math.cos(p); im[n] = Math.sin(p); }
      M.fft(re, im); const f = [], y = []; for (let q = 0; q < Nf; q++) { const qq = (q + Nf / 2) % Nf; f.push((q - Nf / 2) * Fs / Nf); y.push(Math.hypot(re[qq], im[qq]) * Tc * Math.sqrt(mu)); }
      P.begin({ xlim: [-100, 100], ylim: [0, 1.5], xlabel: "frequency f [MHz]", ylabel: "|C(f)|·√μ" });
      P.line([-100, -50, -50, 50, 50, 100], [0, 0, 1, 1, 0, 0], { c: "red", w: 1.6, dash: [5, 3] }); P.line(f, y, { c: "blue", w: 1.8 });
      A.dim(P, -50, 1.32, 50, 1.32, "B = 100 MHz", { c: "red" });
      A.eq(P, 72, 1.1, "|C| ≈ rect_B(f)/√μ", { size: A.fs(P, 0.85) });
      const inside = y.filter((_, q) => Math.abs(f[q]) < 40); k.set("bt", (B * tau).toFixed(0)); k.set("r", (Math.max(...inside) - 1).toFixed(3));
    }
    root._redraw = draw; draw();
  };
})();
