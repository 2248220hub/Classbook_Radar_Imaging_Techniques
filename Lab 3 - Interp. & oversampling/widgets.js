/* Lab 3 · interpolation and oversampling */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  function dft(x, Nf) { const re = new Array(Nf).fill(0), im = new Array(Nf).fill(0); x.forEach((v, i) => (re[i] = v)); M.fft(re, im); const o = []; for (let q = 0; q < Nf; q++) { const qq = (q + Nf / 2) % Nf; o.push(Math.hypot(re[qq], im[qq])); } return o; }
  W.zpad = (root) => {
    UI.head(root, "RECT PULSE N = 100 · DFT SAMPLES vs ZERO-PADDED SPECTRUM");
    const k = UI.kpis(root, [["d", "frequency step Fc/N₁"], ["p", "samples per lobe"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let N1 = 1024;
    UI.select(c, { label: "N₁ (with zeros)", options: [["128", "128"], ["256", "256"], ["1024", "1024"], ["4096", "4096"]], value: "1024", on: (v) => { N1 = +v; draw(); } });
    const N = 100, Fc = 100;
    function draw() {
      const x = new Array(N).fill(1), Nf0 = 128;
      // exact DFT on N points (100 not power of 2): direct evaluation at k/N
      const f0 = [], y0 = []; for (let kk = -50; kk < 50; kk++) { const f = kk * Fc / N; f0.push(f); y0.push(kk === 0 ? 1 : 0); }
      const yp = dft(x, N1), fp = yp.map((_, q) => (q - N1 / 2) * Fc / N1), m = Math.max(...yp);
      P.begin({ xlim: [-6, 6], ylim: [0, 1.15], xlabel: "frequency [MHz]", ylabel: "|C(f)| / max" });
      P.line(fp, yp.map((v) => v / m), { c: "red", w: 1.8 }); P.pts(fp, yp.map((v) => v / m), { c: "red", r: 2 });
      P.pts(f0, y0, { c: "blue", r: 5 });
      A.t(P, 3.5, 1.0, "blue: N = 100 samples\n(1 MHz apart, on the nulls!)", { c: "blue", size: A.fs(P, 0.8) });
      A.t(P, -3.5, 0.75, "red: N₁ points → the sinc", { c: "red", size: A.fs(P, 0.8) });
      A.dim(P, -1, 0.08, 1, 0.08, "main lobe 2/τ = 2 MHz", { c: "ink", off: -14, size: A.fs(P, 0.8) });
      k.set("d", (Fc / N1).toFixed(3) + " MHz"); k.set("p", (N1 / N).toFixed(1));
    }
    root._redraw = draw; draw();
  };
  W.overs = (root) => {
    UI.head(root, "BAND-LIMITED SIGNAL · ZEROS IN THE SPECTRUM → FINER TIME GRID");
    const k = UI.kpis(root, [["n", "samples"], ["e", "max |error| at original samples"]]);
    const P = UI.canvas(root, 270, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let ov = 4;
    UI.slider(c, { label: "overs", min: 1, max: 8, step: 1, value: ov, fmt: (v) => "×" + v, on: (v) => { ov = v; draw(); } });
    const N = 32, R = M.rng(3), sig = Array.from({ length: N }, (_, n) => Math.cos(2 * Math.PI * 3 * n / N + 0.3) + 0.6 * Math.sin(2 * Math.PI * 7 * n / N) + 0.3 * Math.cos(2 * Math.PI * 11 * n / N + 1));
    function draw() {
      const re = sig.slice(), im = new Array(N).fill(0); M.fft(re, im);
      const L = N * ov, r2 = new Array(L).fill(0), i2 = new Array(L).fill(0);
      for (let q = 0; q < N / 2; q++) { r2[q] = re[q]; i2[q] = im[q]; r2[L - N / 2 + q] = re[N / 2 + q]; i2[L - N / 2 + q] = im[N / 2 + q]; }
      M.fft(r2, i2, true); const y = r2.map((v) => v * ov), t2 = y.map((_, q) => q / ov);
      P.begin({ xlim: [0, N], ylim: [-2.4, 2.4], xlabel: "time [original samples]", ylabel: "s" });
      P.line(t2, y, { c: "red", w: 1.6 }); P.pts(t2, y, { c: "red", r: 1.6 }); P.pts(sig.map((_, n) => n), sig, { c: "blue", r: 4.5 });
      A.t(P, 24, 2.1, "blue: original · red: ×" + ov, { size: A.fs(P, 0.82) });
      let e = 0; sig.forEach((v, n) => (e = Math.max(e, Math.abs(v - y[n * ov]))));
      k.set("n", `${N} → ${L}`); k.set("e", e.toExponential(1));
    }
    root._redraw = draw; draw();
  };
  W.spec2d = (root) => {
    UI.head(root, "2-D SPECTRUM OF A SAR IMAGE · WHERE THE ZEROS GO");
    const P = A.view(root, 0.55, 300);
    const c = UI.ctrls(root); let cen = 0.25;
    UI.slider(c, { label: "Doppler centroid offset (fraction of PRF)", min: -0.4, max: 0.4, step: 0.01, value: cen, fmt: (v) => v.toFixed(2), on: (v) => { cen = v; draw(); } });
    function draw() {
      A.begin(P, [0, 30], [0, 16]);
      const box = (x0, y0, w, h, lbl) => { A.rect(P, x0, y0, x0 + w, y0 + h, { c: "ink", w: 1.4 }); A.t(P, x0 + w / 2, y0 + h + 0.7, lbl, { bold: true, size: A.fs(P, 0.82) }); };
      // left: as acquired (azimuth band shifted, wrapped)
      const x0 = 1.5, y0 = 2.5, w = 11, h = 10.5, occ = 0.78;
      box(x0, y0, w, h, "FFT (unshifted): empty band");
      const eAz = (u) => { const f = ((u - cen) % 1 + 1) % 1; return f > occ / 2 && f < 1 - occ / 2; };
      for (let i = 0; i < 60; i++) { const u = i / 60; if (eAz(u)) A.rect(P, x0, y0 + h - (i + 1) * h / 60, x0 + w, y0 + h - i * h / 60, { c: "none", fill: "red", fa: 0.35 }); }
      A.rect(P, x0 + w * occ / 2, y0, x0 + w * (1 - occ / 2), y0 + h, { c: "none", fill: "red", fa: 0.35 });
      A.t(P, x0 + w / 2, y0 - 0.9, "range freq. (empty band in the middle ✓)", { size: A.fs(P, 0.74), c: "muted" });
      A.arrow(P, 13.4, 7.7, 16.4, 7.7, { c: "orange", w: 2, label: `circshift by centro`, dy: -12, size: A.fs(P, 0.78) });
      // right: shifted
      const x1 = 17.5; box(x1, y0, w, h, "after shift: zeros go in the middle");
      A.rect(P, x1, y0 + h * occ / 2, x1 + w, y0 + h * (1 - occ / 2), { c: "none", fill: "green", fa: 0.35 });
      A.rect(P, x1 + w * occ / 2, y0, x1 + w * (1 - occ / 2), y0 + h, { c: "none", fill: "green", fa: 0.35 });
      A.t(P, x1 + w / 2, y0 + h / 2, "insert (overs−1)·N\nzero rows / columns\nHERE", { bold: true, c: "green", size: A.fs(P, 0.82) });
      A.t(P, 1, 0.6, `red/green: empty part of the band (occupied ≈ 78 %); azimuth band offset ${cen.toFixed(2)} PRF`, { align: "left", size: A.fs(P, 0.74), c: "muted" });
      A.t(P, x0 + 0.3, y0 + h - 0.6, "↕ azimuth freq.", { align: "left", size: A.fs(P, 0.7), c: "muted" });
    }
    root._redraw = draw; draw();
  };
})();
