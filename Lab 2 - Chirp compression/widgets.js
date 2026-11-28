/* Lab 2 · chirp compression */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const sinc = (u) => (Math.abs(u) < 1e-12 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
  W.mf = (root) => {
    UI.head(root, "MATCHED FILTER OUTPUT · B = 133.5 MHz, τ = 1 µs");
    const k = UI.kpis(root, [["p", "peak √(Bτ)"], ["w4", "−4 dB width"], ["b", "1/B"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let z = 0.05;
    UI.slider(c, { label: "time window ±", min: 0.02, max: 1, step: 0.01, value: z, fmt: (v) => v.toFixed(2) + " µs", on: (v) => { z = v; draw(); } });
    const B = 133.5, tau = 1, mu = B / tau;
    function draw() {
      const t = M.linspace(-z, z, 1500), g = t.map((x) => Math.abs(x) > tau ? 0 : Math.sqrt(B * tau) * (1 - Math.abs(x) / tau) * Math.abs(sinc(mu * x * (tau - Math.abs(x)))));
      const pk = Math.sqrt(B * tau);
      P.begin({ xlim: [-z, z], ylim: [0, pk * 1.18], xlabel: "time [µs]", ylabel: "|g(t)|" });
      P.line([-0.5, -0.5, 0.5, 0.5].map((v) => Math.max(-z, Math.min(z, v))), [0, 1, 1, 0], { c: "red", w: 1.6 });
      P.line(t, g, { c: "green", w: 2.4 });
      const l4 = pk * Math.pow(10, -4 / 20); P.hline(l4, { c: "orange", label: "−4 dB" });
      const w4 = 1 / B; if (z < 0.2) A.dim(P, -w4 / 2, l4, w4 / 2, l4, `${(w4 * 1000).toFixed(2)} ns`, { c: "orange", off: -16 });
      A.t(P, z * 0.55, 1.6, "red: uncompressed |c(t)| = 1", { c: "red", size: A.fs(P, 0.8) });
      A.t(P, z * 0.55, pk * 0.9, "green: compressed\npeak √(Bτ) = 11.55", { c: "green", bold: true, size: A.fs(P, 0.82) });
      k.set("p", pk.toFixed(2)); k.set("w4", (w4 * 1000).toFixed(2) + " ns"); k.set("b", (1000 / B).toFixed(2) + " ns");
    }
    root._redraw = draw; draw();
  };
  W.dechirp = (root) => {
    UI.head(root, "DECHIRPING · TIME–FREQUENCY LINES AND BEAT SPECTRUM");
    const k = UI.kpis(root, [["dt", "Δt"], ["df", "Δf = μΔt"], ["r", "range offset"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(240, w * 0.85)), Q = UI.canvas(b, (w) => Math.max(240, w * 0.85));
    const c = UI.ctrls(root); let dR = 40;
    UI.slider(c, { label: "target offset from scene centre", min: -100, max: 100, step: 1, value: dR, fmt: (v) => v + " m", on: (v) => { dR = v; draw(); } });
    const B = 133.5, tau = 1, mu = B / tau, S = 200, c0 = 300; // m/µs
    function draw() {
      const dt = 2 * dR / c0, T1 = 2 * S / c0 + tau, df = mu * dt;
      P.begin({ xlim: [-T1 / 2, T1 / 2], ylim: [-110, 110], xlabel: "t − t₀ [µs]", ylabel: "frequency [MHz]" });
      P.line([-T1 / 2, T1 / 2], [-mu * T1 / 2, mu * T1 / 2], { c: "red", w: 2, dash: [5, 3] });
      P.line([dt - tau / 2, dt + tau / 2], [-B / 2, B / 2], { c: "blue", w: 2.6 });
      A.t(P, -T1 / 2 + 0.05, 95, "red dashed: reference (T₁)\nblue: echo (τ, delayed Δt)", { align: "left", size: A.fs(P, 0.78) });
      A.dim(P, 0, 0, dt, 0, "Δt", { c: "ink", off: 14 }); A.dim(P, dt, mu * dt, dt, 0, "Δf", { c: "purple", off: -14 });
      const Fs = 600, Nf = 8192, re = new Array(Nf).fill(0), im = new Array(Nf).fill(0), N = Math.round(T1 * Fs);
      for (let n = 0; n < N; n++) { const t = -T1 / 2 + n / Fs; if (Math.abs(t - dt) >= tau / 2) continue; const p = Math.PI * mu * ((t - dt) ** 2 - t * t); re[n] = Math.cos(p); im[n] = Math.sin(p); }
      M.fft(re, im); const f = [], y = []; for (let q = 0; q < Nf; q++) { const qq = (q + Nf / 2) % Nf; f.push((q - Nf / 2) * Fs / Nf); y.push(Math.hypot(re[qq], im[qq])); }
      const mx = Math.max(...y);
      Q.begin({ xlim: [-100, 100], ylim: [0, 1.15], xlabel: "beat frequency [MHz]", ylabel: "|B(f)|" });
      Q.line(f, y.map((v) => v / mx), { c: "purple", w: 2 });
      const pk = f[y.indexOf(mx)]; A.call(Q, pk, 1, pk + (pk > 0 ? -40 : 40), 1.07, `${Math.abs(pk).toFixed(1)} MHz → ${(Math.abs(pk) * c0 / (2 * mu)).toFixed(1)} m`, { c: "purple", bold: true, size: A.fs(Q, 0.82) });
      A.t(Q, 0, 0.5, "τ sinc[π(f − Δf)τ]", { size: A.fs(Q, 0.8), c: "muted" });
      k.set("dt", (dt * 1000).toFixed(1) + " ns"); k.set("df", df.toFixed(2) + " MHz"); k.set("r", dR + " m");
    }
    root._redraw = draw; draw();
  };
})();
