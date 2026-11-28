/* 04 · SAR focusing: Range Doppler Algorithm */
window.SYMBOLS = {
  gr: { n: "γ — range chirp rate", t: "Hz/s", s: "Slope of the transmitted chirp, B = γTₚ.", code: { m: "gamma = B/Tp;" } },
  ga: { n: "γₐ — azimuth (Doppler) chirp rate", t: "Hz/s", s: "γₐ = 2V²/(λR₀): depends on range.", code: { m: "gamma_a = 2*V^2/(lambda*R0);" } }
};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const D = Math.PI / 180;

  /* ---------- toy point-target simulator shared by raw / rda (sample units) ---------- */
  const SIM = (() => {
    const Nr = 128, Na = 128, Tp = 32, k = 0.8 / Tp, a = 7 / (48 * 48), kap = 3 * Math.PI, Lap = 96;
    const tg = [[50, 64], [80, 40]];
    const z = () => ({ re: new Float64Array(Nr * Na), im: new Float64Array(Nr * Na) });
    const raw = z();
    tg.forEach(([R0, m0]) => { for (let m = 0; m < Na; m++) { if (Math.abs(m - m0) > Lap / 2) continue; const R = R0 + a * (m - m0) ** 2; for (let n = 0; n < Nr; n++) { const d = n - R; if (Math.abs(d) >= Tp / 2) continue; const ph = Math.PI * k * d * d - kap * R; raw.re[m * Nr + n] += Math.cos(ph); raw.im[m * Nr + n] += Math.sin(ph); } } });
    const copy = (s) => ({ re: Float64Array.from(s.re), im: Float64Array.from(s.im) });
    const rowOp = (s, fn) => { const r = new Array(Nr), i = new Array(Nr); for (let m = 0; m < Na; m++) { for (let n = 0; n < Nr; n++) { r[n] = s.re[m * Nr + n]; i[n] = s.im[m * Nr + n]; } fn(r, i, m); for (let n = 0; n < Nr; n++) { s.re[m * Nr + n] = r[n]; s.im[m * Nr + n] = i[n]; } } };
    const colOp = (s, fn) => { const r = new Array(Na), i = new Array(Na); for (let n = 0; n < Nr; n++) { for (let m = 0; m < Na; m++) { r[m] = s.re[m * Nr + n]; i[m] = s.im[m * Nr + n]; } fn(r, i, n); for (let m = 0; m < Na; m++) { s.re[m * Nr + n] = r[m]; s.im[m * Nr + n] = i[m]; } } };
    const ff = (N) => Array.from({ length: N }, (_, q) => (q < N / 2 ? q : q - N) / N);
    // reference spectra
    const rr = new Array(Nr).fill(0), ri = new Array(Nr).fill(0);
    for (let n = 0; n < Nr; n++) { const d = n < Nr / 2 ? n : n - Nr; if (Math.abs(d) < Tp / 2) { rr[n] = Math.cos(Math.PI * k * d * d); ri[n] = Math.sin(Math.PI * k * d * d); } }
    M.fft(rr, ri);
    const ar = new Array(Na).fill(0), ai = new Array(Na).fill(0);
    for (let m = 0; m < Na; m++) { const d = m < Na / 2 ? m : m - Na; if (Math.abs(d) <= Lap / 2) { ar[m] = Math.cos(-kap * a * d * d); ai[m] = Math.sin(-kap * a * d * d); } }
    M.fft(ar, ai);
    const mulConj = (r, i, Hr, Hi) => { for (let q = 0; q < r.length; q++) { const x = r[q] * Hr[q] + i[q] * Hi[q], y = i[q] * Hr[q] - r[q] * Hi[q]; r[q] = x; i[q] = y; } };
    const rc = copy(raw); rowOp(rc, (r, i) => { M.fft(r, i); mulConj(r, i, rr, ri); M.fft(r, i, true); });
    const rd = copy(rc); colOp(rd, (r, i) => M.fft(r, i));
    const fa = ff(Na), fr = ff(Nr), dR = fa.map((f) => Math.PI ** 2 * f * f / (kap * kap * a));
    const rcm = copy(rd); rowOp(rcm, (r, i, m) => { M.fft(r, i); for (let q = 0; q < Nr; q++) { const p = 2 * Math.PI * fr[q] * dR[m], c = Math.cos(p), s = Math.sin(p), x = r[q] * c - i[q] * s, y = r[q] * s + i[q] * c; r[q] = x; i[q] = y; } M.fft(r, i, true); });
    const foc = copy(rcm); colOp(foc, (r, i) => { mulConj(r, i, ar, ai); M.fft(r, i, true); });
    const shiftA = (s) => { const o = { re: new Float64Array(Nr * Na), im: new Float64Array(Nr * Na) }; for (let m = 0; m < Na; m++) { const mm = (m + Na / 2) % Na; for (let n = 0; n < Nr; n++) { o.re[mm * Nr + n] = s.re[m * Nr + n]; o.im[mm * Nr + n] = s.im[m * Nr + n]; } } return o; };
    return { Nr, Na, Tp, a, tg, raw, rc, rd: shiftA(rd), rcm: shiftA(rcm), foc, dR };
  })();
  const toImg = (s, mode, Nr, Na) => { const Z = new Array(Nr * Na); let mx = 0; for (let q = 0; q < Nr * Na; q++) { const v = mode === "re" ? s.re[q] : Math.hypot(s.re[q], s.im[q]); Z[q] = v; mx = Math.max(mx, Math.abs(v)); } return Z.map((v) => (mode === "re" ? v / mx : 20 * Math.log10(Math.abs(v) / mx + 1e-6))); };
  // image rows: azimuth from top (m = 0) to bottom
  function showImg(P, s, mode, title) {
    const { Nr, Na } = SIM; const Z = toImg(s, mode, Nr, Na);
    P.begin({ xlim: [0, Nr], ylim: [Na, 0], xlabel: "range (fast time τ) samples →", ylabel: "azimuth (slow time) samples" });
    P.image(Z, Nr, Na, 0, Nr, Na, 0, mode === "re" ? { cmap: "div", lo: -1, hi: 1 } : { cmap: "magma", lo: -35, hi: 0 });
    A.t(P, 2, 4, title, { align: "left", base: "top", bold: true, size: A.fs(P, 0.85) });
  }

  /* 1 · raw data of two points */
  W.raw = (root) => {
    UI.head(root, "RAW DATA OF TWO POINT TARGETS · (τ, tₐ) PLANE");
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(250, w * 0.95), { pad: [10, 8, 38, 46] }), Q = A.view(b, 0.95, 250);
    function draw() {
      showImg(P, SIM.raw, "re", "Re{pp(τ,tₐ)}");
      SIM.tg.forEach(([R0, m0]) => { const ms = M.linspace(m0 - 48, m0 + 48, 60); A.line(P, ms.map((m) => R0 + SIM.a * (m - m0) ** 2), ms, { c: "green", w: 1.6, dash: [4, 3] }); });
      A.call(P, SIM.tg[0][0] + 6, 20, 104, 12, "2R(tₐ)/c:\nmigration", { c: "green", size: A.fs(P, 0.8) });
      // schematic: one row = chirp, one column = azimuth chirp
      A.begin(Q, [0, 10], [0, 10]);
      const xs = M.linspace(0.6, 9.4, 400);
      A.t(Q, 5, 9.5, "one azimuth line (fixed tₐ): RANGE chirp", { bold: true, size: A.fs(Q, 0.82) });
      A.line(Q, xs, xs.map((x) => 7.6 + 1.1 * Math.cos(Math.PI * 1.9 * (x - 5) ** 2) * (Math.abs(x - 5) < 3.2)), { c: "blue", w: 1.3 });
      A.dim(Q, 1.8, 6.1, 8.2, 6.1, "Tₚ, bandwidth B = γTₚ", { c: "blue", size: A.fs(Q, 0.8) });
      A.t(Q, 5, 4.6, "one range bin (fixed τ): AZIMUTH chirp", { bold: true, size: A.fs(Q, 0.82) });
      A.line(Q, xs, xs.map((x) => 2.6 + 1.1 * Math.cos(Math.PI * 0.9 * (x - 5) ** 2) * (Math.abs(x - 5) < 4.2)), { c: "red", w: 1.3 });
      A.dim(Q, 0.8, 1.0, 9.2, 1.0, "Tₐ, Doppler band B_D = γₐTₐ", { c: "red", size: A.fs(Q, 0.8) });
    }
    root._redraw = draw; draw();
  };

  /* 2 · four domains + ideal focusing */
  W.domains = (root) => {
    UI.head(root, "THE FOUR DOMAINS AND THREE TRAJECTORIES");
    const P = A.view(root, 0.55, 310);
    function draw() {
      A.begin(P, [0, 30], [0, 16]);
      const box = (x, y, t1, t2, c) => { A.rect(P, x - 3, y - 2.6, x + 3, y + 2.6, { c, fill: c, fa: 0.12, w: 1.6 }); A.t(P, x, y + 0.4, t1, { bold: true, bg: false }); A.t(P, x, y - 1, t2, { size: A.fs(P, 0.78), c: "muted", bg: false }); };
      box(4.5, 12.5, "pp(τ, tₐ)", "raw / image", "ink"); box(16, 12.5, "pP(τ, fₐ)", "range-Doppler", "red");
      box(4.5, 3.5, "Pp(f_τ, tₐ)", "range freq.", "blue"); box(16, 3.5, "PP(f_τ, fₐ)", "2-D frequency", "purple");
      A.arrow(P, 7.7, 13, 12.8, 13, { both: true, c: "ink", label: "ℱ (tₐ → fₐ)", dy: -12 });
      A.arrow(P, 7.7, 4, 12.8, 4, { both: true, c: "ink", label: "ℱ (tₐ → fₐ)", dy: -12 });
      A.arrow(P, 4.5, 9.7, 4.5, 6.3, { both: true, c: "ink" }); A.t(P, 4.9, 8, "ℱ (τ → f_τ)", { align: "left" });
      A.arrow(P, 16, 9.7, 16, 6.3, { both: true, c: "ink" }); A.t(P, 16.4, 8, "ℱ (τ → f_τ)", { align: "left" });
      // trajectories
      A.rect(P, 21, 1.2, 29.6, 15.2, { c: "line", fill: "paper", fa: 1, w: 1 });
      A.t(P, 25.3, 14.4, "phase centres 2R(tₐ;R)/c", { bold: true, size: A.fs(P, 0.8) });
      const ts = M.linspace(-1, 1, 60);
      [["green", 22.4, "R_min"], ["red", 24.6, "R₀"], ["blue", 26.8, "R_max"]].forEach(([c, x0, n], i) => {
        A.line(P, ts.map((t) => x0 + (0.9 - 0.2 * i) * t * t), ts.map((t) => 7.5 + 5.6 * t), { c, w: 2 }); A.t(P, x0, 1.7, n, { c, bold: true });
      });
      A.arrow(P, 21.5, 13.5, 29, 13.5, { c: "muted", w: 1, head: 6 }); A.t(P, 28.8, 12.9, "τ", { c: "muted" });
      A.t(P, 25.3, 0.5, "different curvature → different filter", { size: A.fs(P, 0.75), c: "muted" });
    }
    root._redraw = draw; draw();
  };

  /* 3 · migration criterion */
  W.migcrit = (root) => {
    UI.head(root, "RANGE HISTORY OVER THE APERTURE vs ¼ RANGE CELL");
    const k = UI.kpis(root, [["w", "walk VₐT|sinθ₀|/2"], ["c", "curvature"], ["t", "|ΔR|"], ["v", "verdict"]]);
    const P = UI.canvas(root, 290, { pad: [16, 14, 42, 58] });
    const c = UI.ctrls(root); let th = 0, res = 1.5, T = 7.171;
    UI.slider(c, { label: "squint θ₀", min: 0, max: 5, step: 0.05, value: th, fmt: (v) => v.toFixed(2) + "°", on: (v) => { th = v; draw(); } });
    UI.slider(c, { label: "slant range cell δ_R", min: 0.3, max: 15, step: 0.1, value: res, fmt: (v) => v.toFixed(1) + " m", on: (v) => { res = v; draw(); } });
    UI.slider(c, { label: "aperture time T", min: 1, max: 12, step: 0.05, value: T, fmt: (v) => v.toFixed(2) + " s", on: (v) => { T = v; draw(); } });
    const V = 120, Rc = 57368.6;
    function draw() {
      const s = Math.sin(th * D), cc = Math.cos(th * D), wk = V * T / 2 * Math.abs(s), cv = (V * cc) ** 2 * T * T / (8 * Rc), tot = wk + cv;
      const t = M.linspace(-T / 2, T / 2, 300), r = t.map((x) => -V * s * x + (V * cc) ** 2 * x * x / (2 * Rc));
      const ym = Math.max(res / 2, ...r.map(Math.abs)) * 1.25;
      P.begin({ xlim: [-T / 2, T / 2], ylim: [-ym, ym], xlabel: "slow time t [s]", ylabel: "R(t) − R_c [m]" });
      P.fill(t, -res / 8, t.map(() => res / 8), { c: "green", a: 0.18 });
      P.hline(res / 8, { c: "green" }); P.hline(-res / 8, { c: "green", label: "±δ_R/8 (¼ cell)" });
      P.line(t, r, { c: "red", w: 2.6 });
      A.t(P, 0, ym * 0.85, "R(t) = R_c − Vₐsinθ₀ t + (Vₐcosθ₀)² t²/(2R_c)", { c: "red", size: A.fs(P, 0.85) });
      const ok = tot < res / 4;
      k.set("w", wk.toFixed(2) + " m"); k.set("c", cv.toFixed(2) + " m"); k.set("t", tot.toFixed(2) + " m"); k.set("v", ok ? "no RCMC needed ✓" : "RCMC needed");
      A.t(P, 0, -ym * 0.85, ok ? "|ΔR| < δ_R/4 → stays in its range cell" : "|ΔR| > δ_R/4 → migrates through range cells", { c: ok ? "green" : "red", bold: true });
    }
    root._redraw = draw; draw();
  };

  /* 4 · depth of focus: mismatched azimuth filter */
  W.dof = (root) => {
    UI.head(root, "WRONG CHIRP RATE · PHASE ERROR AND DEFOCUSED RESPONSE");
    const k = UI.kpis(root, [["p", "edge error πT²δf_R/4"], ["r", "ratio to π/4"], ["w", "−3 dB width"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(240, w * 0.8)), Q = UI.canvas(b, (w) => Math.max(240, w * 0.8));
    const c = UI.ctrls(root); let e = 0.02;
    UI.slider(c, { label: "mismatch δf_R", min: 0, max: 0.15, step: 0.001, value: e, fmt: (v) => v.toFixed(3) + " Hz/s", on: (v) => { e = v; draw(); } });
    const T = 7.171, Ka = 16.734, PRF = 200, N = 16384;
    function draw() {
      const t = M.linspace(-T / 2, T / 2, 300), ph = t.map((x) => Math.PI * e * x * x);
      P.begin({ xlim: [-T / 2, T / 2], ylim: [0, Math.max(1.2, Math.PI * e * T * T / 4 * 1.25)], xlabel: "tₐ [s]", ylabel: "phase error [rad]" });
      P.line(t, ph, { c: "red", w: 2.4 }); P.hline(Math.PI / 4, { c: "green", label: "π/4" });
      A.dim(P, T / 2 - 0.25, 0, T / 2 - 0.25, Math.PI * e * T * T / 4, "", { c: "red" });
      A.t(P, 0, Math.max(1.05, Math.PI * e * T * T / 4 * 1.12), "δφ(t) = π δf_R t²", { c: "red", bold: true });
      // compressed response with mismatch
      const re = new Array(N).fill(0), im = new Array(N).fill(0), M0 = Math.round(T * PRF);
      for (let q = 0; q < M0; q++) { const x = -T / 2 + q / PRF; re[q] = Math.cos(Math.PI * e * x * x); im[q] = Math.sin(Math.PI * e * x * x); }
      M.fft(re, im); const mag = re.map((r, q) => Math.hypot(r, im[q])); const sh = mag.slice(N / 2).concat(mag.slice(0, N / 2)); const mx = M0;
      const f = Array.from({ length: N }, (_, q) => (q - N / 2) * PRF / N), x = f.map((v) => v / Ka * 120);
      Q.begin({ xlim: [-4, 4], ylim: [-30, 1], xlabel: "along-track x [m]", ylabel: "dB" });
      Q.line(x, sh.map((v) => 20 * Math.log10(v / mx + 1e-9)), { c: "blue", w: 2.2 });
      Q.hline(-3, { c: "green", label: "−3 dB" });
      const pk = Math.max(...sh), above = x.filter((_, q) => sh[q] >= pk * 0.7079); const wd = Math.max(...above) - Math.min(...above);
      A.t(Q, 0, -20, `peak loss ${(20 * Math.log10(pk / mx)).toFixed(2)} dB`, { c: "blue", bold: true, size: A.fs(Q, 0.85) });
      k.set("p", (Math.PI * e * T * T / 4).toFixed(3) + " rad"); k.set("r", (e * T * T).toFixed(2)); k.set("w", wd.toFixed(2) + " m");
    }
    root._redraw = draw; draw();
  };

  /* 5 · RDA stepped */
  W.rda = (root) => {
    UI.head(root, "RANGE DOPPLER ALGORITHM · STEP THROUGH THE PIPELINE");
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(260, w * 1.0), { pad: [10, 8, 38, 46] }), Q = A.view(b, 1.0, 260);
    const st = [
      [SIM.raw, "re", "0 · raw data Re{pp(τ,tₐ)}", "two chirps per target:\nrange chirp (rows),\nazimuth chirp (columns)"],
      [SIM.rc, "abs", "1 · range compressed |pp₁(τ,tₐ)|", "FFT_r × G_r(f_τ) → IFFT_r\nrows become sinc(πBτ):\nthe smile = range migration"],
      [SIM.rd, "abs", "2 · azimuth FFT |pP₁(τ,fₐ)|", "corner turn + FFT_a:\nboth targets at their range\nshare ONE migration curve"],
      [SIM.rcm, "abs", "3 · after RCMC |pP₂(τ,fₐ)|", "shift each Doppler row by\nΔR_f(fₐ) = R₀λ²fₐ²/8V²\n→ straight lines"],
      [SIM.foc, "abs", "4 · azimuth compressed |pp₃|", "× G_a = exp(−jπfₐ²/γₐ)\nIFFT_a → two points\n(2-D sinc, dB scale)"]];
    const anim = UI.player(root, { steps: st.length - 1, stepTime: 2.2, loop: true, label: (s) => `step ${Math.round(s)} / 4`, on: draw });
    function draw(s) {
      s = Math.round(s); const [img, mode, title, txt] = st[s];
      showImg(P, img, mode, title);
      if (s === 1) SIM.tg.forEach(([R0, m0]) => A.t(P, R0 + 8, m0 + 40, "smile", { c: "green", size: A.fs(P, 0.8) }));
      if (s === 2) { A.t(P, 64, 10, "fₐ (centred)", { c: "paper", bg: false, size: A.fs(P, 0.8) }); }
      if (s === 4) SIM.tg.forEach(([R0, m0], i) => A.call(P, R0, m0, R0 + 22, m0 - 14 + 30 * i, `R₀ = ${R0}, x₀ = ${m0}`, { c: "green", size: A.fs(P, 0.8) }));
      A.begin(Q, [0, 10], [0, 10]);
      const blocks = ["raw", "range\ncompr.", "FFT\nazimuth", "RCMC", "azimuth\ncompr."];
      blocks.forEach((t, i) => { const y = 9.0 - i * 1.75; A.box(Q, 2.4, y, 4, 1.35, t, { c: i === s ? "red" : "line", fill: i === s ? "paper" : "paper", tc: i === s ? "red" : "muted", size: A.fs(Q, 0.82) }); if (i < 4) A.arrow(Q, 2.4, y - 0.7, 2.4, y - 1.05, { c: "muted", w: 1.2, head: 6 }); });
      A.t(Q, 7.2, 5.6, txt, { size: A.fs(Q, 0.84), bold: false });
    }
    root._redraw = () => anim.render();
  };

  /* 6 · migration curves in range-Doppler */
  W.rcmc = (root) => {
    UI.head(root, "MIGRATION CURVES IN THE RANGE-DOPPLER DOMAIN");
    const k = UI.kpis(root, [["n", "ΔR at B_D/2, near"], ["f", "ΔR at B_D/2, far"], ["g", "γₐ near / far"]]);
    const P = UI.canvas(root, 290, { pad: [16, 14, 42, 56] });
    const c = UI.ctrls(root); let Rn = 40, Rf = 80;
    UI.slider(c, { label: "near range R₀", min: 20, max: 60, step: 1, value: Rn, fmt: (v) => v + " km", on: (v) => { Rn = v; draw(); } });
    UI.slider(c, { label: "far range R₀", min: 60, max: 120, step: 1, value: Rf, fmt: (v) => v + " km", on: (v) => { Rf = v; draw(); } });
    const lam = 0.03, V = 120, Bd = 120;
    function draw() {
      const fa = M.linspace(-Bd / 2, Bd / 2, 200), cur = (R) => fa.map((f) => R * 1e3 * lam * lam / (8 * V * V) * f * f);
      const cn = cur(Rn), cf = cur(Rf), m = Math.max(...cf) * 1.2;
      P.begin({ xlim: [-0.3, m], ylim: [-Bd / 2, Bd / 2], xlabel: "ΔR_f = R_f(fₐ) − R₀ [m]", ylabel: "Doppler fₐ [Hz]" });
      P.line(cn, fa, { c: "blue", w: 2.4 }); P.line(cf, fa, { c: "red", w: 2.4 });
      A.arrow(P, cf[10], fa[10], 0, fa[10], { c: "red", w: 1.2, head: 6, label: "shift back", dy: -10, size: A.fs(P, 0.8) });
      A.t(P, cn[180], fa[180] - 6, `R₀ = ${Rn} km`, { c: "blue", bold: true, align: "left" });
      A.t(P, cf[185], fa[185] - 6, `R₀ = ${Rf} km`, { c: "red", bold: true, align: "right" });
      A.eq(P, m * 0.55, 5, "ΔR_f = R₀λ² fₐ² / (8V²)");
      A.t(P, m * 0.55, -12, "range-variant: one curve\nper range bin, but the same\nfor every azimuth position", { size: A.fs(P, 0.82), c: "muted" });
      k.set("n", cn[199].toFixed(2) + " m"); k.set("f", cf[199].toFixed(2) + " m");
      k.set("g", `${(2 * V * V / (lam * Rn * 1e3)).toFixed(2)} / ${(2 * V * V / (lam * Rf * 1e3)).toFixed(2)} Hz/s`);
    }
    root._redraw = draw; draw();
  };

  /* 7 · azimuth compression: time-frequency map and output */
  W.azcomp = (root) => {
    UI.head(root, "AZIMUTH COMPRESSION · EACH SCATTERER LANDS AT x₀");
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 56] });
    const c = UI.ctrls(root); let x0 = 150;
    UI.slider(c, { label: "scatterer along-track position x₀", min: -300, max: 300, step: 5, value: x0, fmt: (v) => v + " m", on: (v) => { x0 = v; draw(); } });
    const V = 120, Ka = 16.734, Ta = 7.171;
    function draw() {
      const t0 = x0 / V, ts = M.linspace(t0 - Ta / 2, t0 + Ta / 2, 100);
      P.begin({ xlim: [-6, 6], ylim: [-75, 75], xlabel: "slow time tₐ [s]", ylabel: "Doppler [Hz]" });
      P.line([-3.6, 3.6], [60, -60], { c: "faint", w: 1.5, dash: [5, 4] });
      P.line(ts, ts.map((t) => -Ka * (t - t0)), { c: "red", w: 2.6 });
      A.t(P, t0 - 2.2, 40, "azimuth chirp\nslope −γₐ", { c: "red", size: A.fs(P, 0.85) });
      P.vline(t0, { c: "green", label: `peak at tₐ = x₀/V = ${t0.toFixed(2)} s` });
      const tt = M.linspace(-6, 6, 600); P.line(tt, tt.map((t) => { const u = 120 * (t - t0); return -70 + 45 * Math.abs(u === 0 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u)); }), { c: "blue", w: 2 });
      A.t(P, t0 + 0.4, -30, "|pp₃| = |sinc[πB_D(tₐ − x₀/V)]|", { c: "blue", align: "left", size: A.fs(P, 0.85) });
      A.eq(P, -3.6, -45, "G_a(fₐ) = exp(−jπfₐ²/γₐ)");
      A.t(P, t0 + 0.4, -55, "width 1/B_D = 8.3 ms → V/B_D = 1 m", { c: "blue", align: "left", size: A.fs(P, 0.8) });
    }
    root._redraw = draw; draw();
  };

  /* 8 · stationary phase */
  W.spp = (root) => {
    UI.head(root, "STATIONARY PHASE · WHERE THE INTEGRAL COMES FROM");
    const k = UI.kpis(root, [["n", "numerical |I|"], ["a", "SPP |I|"], ["e", "error"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let K = 40, x0 = 0.3;
    UI.slider(c, { label: "K (phase speed)", min: 5, max: 200, step: 1, value: K, fmt: (v) => v, on: (v) => { K = v; draw(); } });
    UI.slider(c, { label: "stationary point x₀", min: -0.6, max: 0.6, step: 0.01, value: x0, fmt: (v) => v.toFixed(2), on: (v) => { x0 = v; draw(); } });
    function draw() {
      const f = (x) => Math.exp(-x * x * 1.2), g = (x) => (x - x0) ** 2, xs = M.linspace(-1.5, 1.5, 3000);
      const y = xs.map((x) => f(x) * Math.cos(K * g(x)));
      let sr = 0, si = 0; const dx = xs[1] - xs[0]; xs.forEach((x) => { sr += f(x) * Math.cos(K * g(x)) * dx; si += f(x) * Math.sin(K * g(x)) * dx; });
      const spp = f(x0) * Math.sqrt(2 * Math.PI / (K * 2)), num = Math.hypot(sr, si);
      P.begin({ xlim: [-1.5, 1.5], ylim: [-1.15, 1.25], xlabel: "x", ylabel: "f(x) cos(K g(x))" });
      const w = Math.sqrt(Math.PI / K);
      P.rect(x0 - w, -1.15, x0 + w, 1.25, { c: "green", a: 0.12 });
      P.line(xs, y, { c: "blue", w: 1.2 }); P.line(xs, xs.map(f), { c: "orange", w: 2, dash: [5, 3] });
      P.vline(x0, { c: "green" }); A.t(P, x0, -1.05, "x₀: g′(x₀) = 0", { c: "green", bold: true, size: A.fs(P, 0.85) });
      A.t(P, 1.0, -0.9, "fast oscillations cancel", { c: "muted", size: A.fs(P, 0.85) });
      A.t(P, x0, 1.12, "only this zone adds up", { c: "green", bold: true, size: A.fs(P, 0.85) });
      A.t(P, -1.45, 0.98, "f(x) slow envelope", { c: "orange", align: "left", size: A.fs(P, 0.85) });
      k.set("n", num.toFixed(4)); k.set("a", spp.toFixed(4)); k.set("e", (100 * Math.abs(num - spp) / num).toFixed(2) + " %");
    }
    root._redraw = draw; draw();
  };
})();
