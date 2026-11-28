/* Lab 4 · sidelobe level control */
window.SYMBOLS = {};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const N = 100, N1 = 4096;
  const WIN = {
    rect: (n) => 1,
    hann: (n) => 0.5 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1)),
    hamming: (n) => 0.54 - 0.46 * Math.cos(2 * Math.PI * n / (N - 1)),
    blackman: (n) => 0.42 - 0.5 * Math.cos(2 * Math.PI * n / (N - 1)) + 0.08 * Math.cos(4 * Math.PI * n / (N - 1))
  };
  function spec(wf, shift = 0, amp = 1) { const re = new Array(N1).fill(0), im = new Array(N1).fill(0); for (let n = 0; n < N; n++) { const p = 2 * Math.PI * shift * n / N; re[n] = amp * wf(n) * Math.cos(p); im[n] = amp * wf(n) * Math.sin(p); } return { re, im }; }
  function mag(s) { M.fft(s.re, s.im); const o = []; for (let q = 0; q < N1; q++) { const qq = (q + N1 / 2) % N1; o.push(Math.hypot(s.re[qq], s.im[qq])); } return o; }
  const fax = Array.from({ length: N1 }, (_, q) => (q - N1 / 2) * 100 / N1); // MHz (Fc = 100 MHz)
  function sll(y) { const m = Math.max(...y), k0 = N1 / 2; let k = k0; while (k < N1 - 1 && y[k + 1] < y[k]) k++; return 20 * Math.log10(Math.max(...y.slice(k)) / m); }
  function w3(y) { const m = Math.max(...y); let k = N1 / 2; while (y[k] >= m * 0.7079) k++; return 2 * (k - N1 / 2) * 100 / N1; }
  W.windows = (root) => {
    UI.head(root, "WEIGHT WINDOW · SPECTRUM IN dB (N = 100, τ = 1 µs)");
    const k = UI.kpis(root, [["s", "SLL"], ["w", "−3 dB width"], ["r", "width / rect"], ["e", "efficiency η"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(230, w * 0.75)), Q = UI.canvas(b, (w) => Math.max(230, w * 0.75));
    const c = UI.ctrls(root); let wn = "hamming";
    UI.select(c, { label: "window", options: [["rect", "rectangular"], ["hann", "Hann (raised cosine)"], ["hamming", "Hamming"], ["blackman", "Blackman"]], value: wn, on: (v) => { wn = v; draw(); } });
    const yr = mag(spec(WIN.rect)), mr = Math.max(...yr);
    function draw() {
      const wf = WIN[wn], ns = Array.from({ length: N }, (_, n) => n);
      P.begin({ xlim: [0, N], ylim: [0, 1.15], xlabel: "sample n", ylabel: "w[n]" });
      P.line(ns, ns.map(() => 1), { c: "faint", w: 1.5, dash: [4, 3] }); P.line(ns, ns.map(wf), { c: "ink", w: 2.2 });
      if (wn === "hamming") A.call(P, 0, 0.08, 18, 0.3, "pedestal 0.08", { c: "orange", size: A.fs(P, 0.8) });
      const y = mag(spec(wf)), m = Math.max(...y);
      Q.begin({ xlim: [-8, 8], ylim: [-70, 3], xlabel: "frequency [MHz]", ylabel: "dB" });
      Q.line(fax, yr.map((v) => 20 * Math.log10(v / mr + 1e-9)), { c: "blue", w: 1.2 });
      Q.line(fax, y.map((v) => 20 * Math.log10(v / m + 1e-9)), { c: "ink", w: 2.2 });
      const s = sll(y); Q.hline(s, { c: "red", label: `SLL ${s.toFixed(1)} dB` }); Q.hline(-13.26, { c: "blue" });
      A.t(Q, -5, -8, "blue: rectangular", { c: "blue", size: A.fs(Q, 0.8) });
      const ws = ns.map(wf), eta = M.sum(ws) ** 2 / (N * M.sum(ws.map((v) => v * v)));
      const wd = w3(y), wr = w3(yr);
      k.set("s", s.toFixed(2) + " dB"); k.set("w", wd.toFixed(3) + " MHz"); k.set("r", (wd / wr).toFixed(2) + "×"); k.set("e", eta.toFixed(3));
    }
    root._redraw = draw; draw();
  };
  W.masking = (root) => {
    UI.head(root, "MASKING · STRONG + WEAK SCATTERER, RECT vs HAMMING");
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let lev = -25, sep = 3.5;
    UI.slider(c, { label: "weak target level", min: -45, max: -5, step: 1, value: lev, fmt: (v) => v + " dB", on: (v) => { lev = v; draw(); } });
    UI.slider(c, { label: "separation", min: 1, max: 8, step: 0.1, value: sep, fmt: (v) => v.toFixed(1) + " MHz", on: (v) => { sep = v; draw(); } });
    function both(wf) { const a = spec(wf), b = spec(wf, sep, Math.pow(10, lev / 20)); const s = { re: a.re.map((v, i) => v + b.re[i]), im: a.im.map((v, i) => v + b.im[i]) }; return mag(s); }
    function draw() {
      const yr = both(WIN.rect), yh = both(WIN.hamming), mr = Math.max(...yr), mh = Math.max(...yh);
      P.begin({ xlim: [-6, 10], ylim: [-70, 3], xlabel: "position (frequency) [MHz]", ylabel: "dB" });
      P.line(fax, yr.map((v) => 20 * Math.log10(v / mr + 1e-9)), { c: "blue", w: 1.6 });
      P.line(fax, yh.map((v) => 20 * Math.log10(v / mh + 1e-9)), { c: "ink", w: 2.2 });
      P.vline(sep, { c: "red", label: `weak target ${lev} dB` });
      A.t(P, -3, -55, "blue: rectangular\nblack: Hamming", { size: A.fs(P, 0.82) });
    }
    root._redraw = draw; draw();
  };
})();
