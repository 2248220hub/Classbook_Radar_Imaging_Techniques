/* 05 · Autofocus */
window.SYMBOLS = {
  aR: { n: "a_R — radial acceleration", t: "m/s²", s: "Unknown acceleration of the platform along the line of sight; changes the focus parameter: Δβ/β = R₀a_R/Vₐ².", code: { m: "dbeta = beta*R0*aR/Va^2;" } },
  SCR: { n: "SCR — signal-to-clutter ratio", t: "—", s: "Peak of the compressed target over the mean clutter background.", code: { m: "SCR = max(I)/mean(Ibg);" } }
};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const lam = 0.03, V = 120, R0 = 57368.6, Ta = 7.171, PRF = 200, beta0 = 2 * Math.PI * V * V / (R0 * lam);
  // compressed azimuth response of a residual phase error e(t) (|t| ≤ Ta/2), returned on along-track axis x [m]
  function response(err, Np = 8192) {
    const re = new Array(Np).fill(0), im = new Array(Np).fill(0), n = Math.round(Ta * PRF);
    for (let q = 0; q < n; q++) { const t = -Ta / 2 + q / PRF, p = err(t); re[q] = Math.cos(p); im[q] = Math.sin(p); }
    M.fft(re, im); const mag = re.map((r, q) => Math.hypot(r, im[q]) / n);
    const Ka = 2 * V * V / (lam * R0), x = [], y = [];
    for (let q = 0; q < Np; q++) { const qq = (q + Np / 2) % Np, f = (q - Np / 2) * PRF / Np; x.push(-f / Ka * V); y.push(mag[qq]); }
    return { x, y };
  }

  /* 1 · actual vs expected track */
  W.track = (root) => {
    UI.head(root, "UNKNOWN TRAJECTORY · RANGE ERROR → PHASE ERROR → DEFOCUS");
    const k = UI.kpis(root, [["d", "ΔR at aperture edge"], ["p", "Δφ = 4πΔR/λ"], ["l", "peak loss"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.85, 250), Q = UI.canvas(b, (w) => Math.max(250, w * 0.85));
    const c = UI.ctrls(root); let aR = 0.0005;
    UI.slider(c, { label: "radial acceleration a_R", min: 0, max: 0.002, step: 0.00002, value: aR, fmt: (v) => (v * 1000).toFixed(1) + " mm/s²", on: (v) => { aR = v; draw(); } });
    function draw() {
      const dR = aR * (Ta / 2) ** 2 / 2, dp = 4 * Math.PI * dR / lam;
      A.begin(P, [-1.2, 1.2], [-1.25, 1.2]);
      A.seg(P, -1, 0.8, 1, 0.8, { c: "muted", dash: [5, 4], w: 1.4 }); A.t(P, -1, 0.8, "expected track x = Vₐt", { dy: -12, align: "left", c: "muted", size: A.fs(P, 0.82) });
      const ts = M.linspace(-1, 1, 80), bend = Math.min(0.5, dR * 60);
      A.line(P, ts, ts.map((t) => 0.8 + bend * t * t), { c: "red", w: 2.2 }); A.t(P, 1, 0.8 + bend, "actual track", { c: "red", align: "right", dy: -12, size: A.fs(P, 0.82) });
      A.dot(P, 0, -1, { c: "ink", r: 5 }); A.t(P, 0, -1, "target", { dy: 13 });
      A.seg(P, 0.8, 0.8, 0, -1, { c: "blue", w: 1.4 }); A.seg(P, 0.8, 0.8 + bend * 0.64, 0, -1, { c: "red", w: 1.4, dash: [4, 3] });
      A.t(P, 0.62, -0.1, "R", { c: "blue", bold: true }); A.t(P, 0.25, 0.25, "R′", { c: "red", bold: true });
      A.dim(P, 0.95, 0.8, 0.95, 0.8 + bend * 0.9, "", { c: "red" }); A.t(P, 0.88, 0.8 + bend * 0.45 + 0.02, "y = a_Rt²/2", { align: "right", c: "red", size: A.fs(P, 0.8) });
      A.eq(P, -0.45, -0.45, "ΔR = R − R′  →  Δφ = −4πΔR/λ", { size: A.fs(P, 0.85) });
      const r0 = response(() => 0), r1 = response((t) => 4 * Math.PI / lam * aR * t * t / 2), pk = Math.max(...r0.y);
      Q.begin({ xlim: [-6, 6], ylim: [-30, 1], xlabel: "along-track x [m]", ylabel: "dB" });
      Q.line(r0.x, r0.y.map((v) => 20 * Math.log10(v / pk + 1e-9)), { c: "faint", w: 1.6, dash: [5, 3] });
      Q.line(r1.x, r1.y.map((v) => 20 * Math.log10(v / pk + 1e-9)), { c: "red", w: 2.2 });
      A.t(Q, 3.2, -4, "dashed: focused\nred: with a_R", { size: A.fs(Q, 0.8) });
      k.set("d", (dR * 1000).toFixed(2) + " mm"); k.set("p", dp.toFixed(2) + " rad"); k.set("l", (20 * Math.log10(Math.max(...r1.y) / pk)).toFixed(2) + " dB");
    }
    root._redraw = draw; draw();
  };

  /* 2 · α and β errors */
  W.alphabeta = (root) => {
    UI.head(root, "DOPPLER CENTROID α SHIFTS · FOCUS ERROR Δβ BLURS");
    const k = UI.kpis(root, [["s", "azimuth shift"], ["f", "Δβ/β"], ["b", "β = 2πVₐ²/(R₀λ)"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(250, w * 0.85)), Q = UI.canvas(b, (w) => Math.max(250, w * 0.85));
    const c = UI.ctrls(root); let VR = 0.005, aR = 0.0005;
    UI.slider(c, { label: "radial velocity V_R", min: -0.02, max: 0.02, step: 0.0005, value: VR, fmt: (v) => v.toFixed(3) + " m/s", on: (v) => { VR = v; draw(); } });
    UI.slider(c, { label: "radial acceleration a_R", min: 0, max: 0.002, step: 0.00002, value: aR, fmt: (v) => v.toFixed(5) + " m/s²", on: (v) => { aR = v; draw(); } });
    function draw() {
      const al = 4 * Math.PI * VR / lam, db = beta0 * R0 * aR / (V * V);
      const t = M.linspace(-Ta / 2, Ta / 2, 100);
      P.begin({ xlim: [-Ta / 2, Ta / 2], ylim: [-80, 80], xlabel: "t [s]", ylabel: "ω(t)/2π [Hz]" });
      P.line(t, t.map((x) => -2 * beta0 * x / (2 * Math.PI)), { c: "faint", w: 1.6, dash: [5, 3] });
      P.line(t, t.map((x) => (-al - 2 * (beta0 + db) * x) / (2 * Math.PI)), { c: "red", w: 2.4 });
      A.t(P, 0, 70, "ω(t) = −α − 2(β+Δβ)t", { c: "red", bold: true, size: A.fs(P, 0.85) });
      A.t(P, -1.2, -60, "dashed: nominal", { c: "muted", size: A.fs(P, 0.8) });
      const r0 = response(() => 0), r = response((x) => al * x + db * x * x), pk = Math.max(...r0.y);
      Q.begin({ xlim: [-8, 8], ylim: [-30, 1], xlabel: "along-track x [m]", ylabel: "dB" });
      Q.line(r0.x, r0.y.map((v) => 20 * Math.log10(v / pk + 1e-9)), { c: "faint", w: 1.4, dash: [5, 3] });
      Q.line(r.x, r.y.map((v) => 20 * Math.log10(v / pk + 1e-9)), { c: "blue", w: 2.2 });
      const shift = -al / (2 * Math.PI) / (2 * V * V / (lam * R0)) * V;
      A.arrow(Q, 0, -2, shift, -2, { c: "orange", w: 1.6, head: 6 }); A.t(Q, shift / 2, -5, `shift ${shift.toFixed(2)} m`, { c: "orange", size: A.fs(Q, 0.8) });
      k.set("s", shift.toFixed(2) + " m"); k.set("f", (100 * db / beta0).toFixed(2) + " %"); k.set("b", beta0.toFixed(2) + " rad/s²");
    }
    root._redraw = draw; draw();
  };

  /* 3 · PGA on simulated range bins */
  W.pga = (root) => {
    UI.head(root, "PHASE GRADIENT AUTOFOCUS · ITERATIONS ON 24 RANGE BINS");
    const k = UI.kpis(root, [["i", "iteration"], ["r", "rms residual error"], ["w", "window"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(250, w * 0.85)), Q = UI.canvas(b, (w) => Math.max(250, w * 0.85), { pad: [12, 8, 38, 40] });
    const Na = 128, Nb = 24, R = M.rng(7), t = Array.from({ length: Na }, (_, i) => i / Na - 0.5);
    const pe = t.map((x) => 14 * x * x * Math.PI + 2.2 * Math.sin(2 * Math.PI * 2.3 * x) + 1.5 * Math.cos(2 * Math.PI * 4.1 * x));
    const S = []; for (let n = 0; n < Nb; n++) { const re = new Array(Na).fill(0), im = new Array(Na).fill(0); const sc = [[1, Math.floor(R() * Na)]]; for (let q = 0; q < 6; q++) sc.push([0.18 * R(), Math.floor(R() * Na)]); sc.forEach(([amp, kk]) => { const ph0 = 2 * Math.PI * R(); for (let i = 0; i < Na; i++) { const p = 2 * Math.PI * kk * i / Na + ph0 + pe[i]; re[i] += amp * Math.cos(p); im[i] += amp * Math.sin(p); } }); for (let i = 0; i < Na; i++) { re[i] += 0.05 * R.normal(); im[i] += 0.05 * R.normal(); } S.push([re, im]); }
    const detrend = (p) => { const m = M.mean(p), tm = M.mean(t); let num = 0, den = 0; t.forEach((x, i) => { num += (x - tm) * (p[i] - m); den += (x - tm) ** 2; }); const sl = num / den; return p.map((v, i) => v - m - sl * (t[i] - tm)); };
    const states = []; let est = new Array(Na).fill(0), win = 64;
    const snapshot = (it) => { const img = []; S.forEach(([re0, im0]) => { const re = re0.map((r, i) => r * Math.cos(-est[i]) - im0[i] * Math.sin(-est[i])), im = re0.map((r, i) => r * Math.sin(-est[i]) + im0[i] * Math.cos(-est[i])); M.fft(re, im); img.push(re.map((r, i) => Math.hypot(r, im[i]))); }); const res = detrend(pe.map((p, i) => p - est[i])); states.push({ it, est: detrend(est.slice()), img, rms: Math.sqrt(M.mean(res.map((v) => v * v))), win }); };
    snapshot(0);
    for (let it = 1; it <= 3; it++) {
      const num = new Array(Na).fill(0), den = new Array(Na).fill(0);
      S.forEach(([re0, im0]) => {
        let re = re0.map((r, i) => r * Math.cos(-est[i]) - im0[i] * Math.sin(-est[i])), im = re0.map((r, i) => r * Math.sin(-est[i]) + im0[i] * Math.cos(-est[i]));
        M.fft(re, im); const mag = re.map((r, i) => Math.hypot(r, im[i])); const pk = mag.indexOf(Math.max(...mag));
        const r2 = new Array(Na), i2 = new Array(Na); for (let q = 0; q < Na; q++) { const src = (q + pk) % Na, d = q < Na / 2 ? q : q - Na; const wv = Math.abs(d) <= win / 2 ? 1 : 0; r2[q] = re[src] * wv; i2[q] = im[src] * wv; }
        M.fft(r2, i2, true);
        for (let q = 0; q < Na - 1; q++) { const dr = r2[q + 1] - r2[q], di = i2[q + 1] - i2[q]; num[q] += r2[q] * di - i2[q] * dr; den[q] += r2[q] ** 2 + i2[q] ** 2; }
      });
      let acc = 0; const inc = [0]; for (let q = 0; q < Na - 1; q++) { acc += num[q] / (den[q] + 1e-12); inc.push(acc); }
      const incd = detrend(inc); est = est.map((v, i) => v + incd[i]); win = Math.max(16, win / 2); snapshot(it);
    }
    const anim = UI.player(root, { steps: states.length - 1, stepTime: 1.6, loop: true, label: (s) => `iteration ${Math.round(s)}`, on: draw });
    function draw(s) {
      const st = states[Math.round(s)], tp = detrend(pe);
      P.begin({ xlim: [-0.5, 0.5], ylim: [-8, 8], xlabel: "t / T", ylabel: "phase [rad]" });
      P.line(t, tp, { c: "ink", w: 2.4 }); P.line(t, st.est, { c: "red", w: 2, dash: [5, 3] });
      A.t(P, 0, 7, "black: true φₑ(t) · red dashed: PGA estimate", { size: A.fs(P, 0.8) });
      A.t(P, 0, -7, `rms residual = ${st.rms.toFixed(2)} rad`, { c: st.rms < 0.4 ? "green" : "red", bold: true });
      const Z = []; let mx = 0; st.img.forEach((row) => row.forEach((v) => (mx = Math.max(mx, v))));
      st.img.forEach((row) => { const sh = row.slice(Na / 2).concat(row.slice(0, Na / 2)); sh.forEach((v) => Z.push(20 * Math.log10(v / mx + 1e-6))); });
      Q.begin({ xlim: [0, Na], ylim: [Nb, 0], xlabel: "azimuth (image)", ylabel: "range bin" });
      Q.image(Z, Na, Nb, 0, Na, Nb, 0, { cmap: "magma", lo: -30, hi: 0 });
      A.t(Q, 2, 1.5, st.it === 0 ? "defocused image" : "image after correction", { align: "left", c: "paper", bg: false, bold: true, size: A.fs(Q, 0.82) });
      k.set("i", st.it); k.set("r", st.rms.toFixed(3) + " rad"); k.set("w", st.win + " samples");
    }
    root._redraw = () => anim.render();
  };

  /* helpers for look-based techniques (normalised T = 1 s, N samples) */
  const N = 256, T = 1, tt = Array.from({ length: N }, (_, i) => -T / 2 + (i + 0.5) * T / N);
  function spec(sig, Nf = 2048) { const re = new Array(Nf).fill(0), im = new Array(Nf).fill(0); sig.forEach(([r, i], q) => { re[q] = r; im[q] = i; }); M.fft(re, im); const fs = N / T, f = [], y = []; for (let q = 0; q < Nf; q++) { const qq = (q + Nf / 2) % Nf; f.push((q - Nf / 2) * fs / Nf); y.push(Math.hypot(re[qq], im[qq])); } return { f, y }; }

  /* 4 · map drift */
  W.mapdrift = (root) => {
    UI.head(root, "MAP DRIFT · TWO LOOKS DRIFT APART BY ΔβT");
    const k = UI.kpis(root, [["t", "true Δβ"], ["d", "measured drift Δf"], ["e", "β̂ = 2πΔf/T"]]);
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let db = 150;
    UI.slider(c, { label: "focus error Δβ", min: -300, max: 300, step: 5, value: db, fmt: (v) => v + " rad/s²", on: (v) => { db = v; draw(); } });
    function draw() {
      const half = (sgn) => tt.filter((x) => (sgn < 0 ? x < 0 : x >= 0)).map((x) => { const p = -db * x * x; return [Math.cos(p), Math.sin(p)]; });
      const L1 = spec(half(-1)), L2 = spec(half(1)), n1 = Math.max(...L1.y);
      const f = L1.f; let best = 0, bl = 0;
      for (let lag = -400; lag <= 400; lag++) { let s = 0; for (let q = 0; q < f.length; q++) { const q2 = q + lag; if (q2 >= 0 && q2 < f.length) s += L1.y[q] * L2.y[q2]; } if (s > best) { best = s; bl = lag; } }
      const df = bl * (f[1] - f[0]);
      P.begin({ xlim: [-80, 80], ylim: [0, 1.25], xlabel: "Doppler frequency [Hz] (azimuth position)", ylabel: "|look|" });
      P.line(f, L1.y.map((v) => v / n1), { c: "blue", w: 2.2 }); P.line(f, L2.y.map((v) => v / n1), { c: "red", w: 2.2 });
      const p1 = f[L1.y.indexOf(n1)], p2 = f[L2.y.indexOf(Math.max(...L2.y))];
      A.dim(P, p1, 1.1, p2, 1.1, `drift Δf = ${df.toFixed(1)} Hz`, { c: "ink" });
      A.t(P, p1, 0.5, "look 1\n(t < 0)", { c: "blue", size: A.fs(P, 0.82) }); A.t(P, p2, 0.3, "look 2\n(t > 0)", { c: "red", size: A.fs(P, 0.82) });
      A.eq(P, -55, 0.85, "ω₁,₂ = −α ∓ βT/2");
      k.set("t", db + " rad/s²"); k.set("d", df.toFixed(2) + " Hz"); k.set("e", (2 * Math.PI * df / T).toFixed(1) + " rad/s²");
    }
    root._redraw = draw; draw();
  };

  /* 5 · phase difference */
  W.phdiff = (root) => {
    UI.head(root, "PHASE DIFFERENCE · PRODUCT OF THE LOOKS IS A TONE AT βT/2π");
    const k = UI.kpis(root, [["t", "true β"], ["p", "peak f"], ["e", "β̂ = 2πf/T"]]);
    const P = UI.canvas(root, 270, { pad: [16, 14, 42, 50] });
    const c = UI.ctrls(root); let b = 120, scr = 10;
    UI.slider(c, { label: "focus error β", min: -300, max: 300, step: 5, value: b, fmt: (v) => v + " rad/s²", on: (v) => { b = v; draw(); } });
    UI.slider(c, { label: "SCR per range bin", min: -5, max: 25, step: 1, value: scr, fmt: (v) => v + " dB", on: (v) => { scr = v; draw(); } });
    function draw() {
      const R = M.rng(3), nb = 16, Nf = 2048, sum = new Array(Nf).fill(0), sg = Math.pow(10, -scr / 20);
      let f;
      for (let n = 0; n < nb; n++) {
        const a0 = 2 * Math.PI * R(), al = 40 * R.normal();
        const s = tt.map((x) => { const p = a0 - al * x - b * x * x; return [Math.cos(p) + sg * R.normal(), Math.sin(p) + sg * R.normal()]; });
        const h = N / 2, prod = []; for (let i = 0; i < h; i++) { const [r1, i1] = s[i], [r2, i2] = s[i + h]; prod.push([r1 * r2 + i1 * i2, i1 * r2 - r1 * i2]); }
        const sp = spec(prod, Nf); f = sp.f; sp.y.forEach((v, q) => (sum[q] += v));
      }
      const mx = Math.max(...sum), pk = f[sum.indexOf(mx)];
      P.begin({ xlim: [-60, 60], ylim: [0, 1.2], xlabel: "frequency of s_diff [Hz]", ylabel: "Σ |S_diff| (16 bins)" });
      P.line(f, sum.map((v) => v / mx), { c: "purple", w: 2.2 });
      P.vline(b * T / (2 * Math.PI), { c: "green", label: "βT/2π" });
      A.call(P, pk, 1, pk + 18, 1.1, `peak ${pk.toFixed(2)} Hz`, { c: "purple", bold: true });
      A.eq(P, -38, 0.7, "s₁(t−T/4)·s₂*(t+T/4) = A²e^{jαT/2}e^{jβTt}".replace("e^{jαT/2}e^{jβTt}", "exp(jαT/2)·exp(jβTt)"), { size: A.fs(P, 0.82) });
      k.set("t", b + " rad/s²"); k.set("p", pk.toFixed(2) + " Hz"); k.set("e", (2 * Math.PI * pk / T).toFixed(1) + " rad/s²");
    }
    root._redraw = draw; draw();
  };

  /* 6 · contrast optimisation */
  W.contrast = (root) => {
    UI.head(root, "CONTRAST vs TRIAL FOCUS PARAMETER");
    const k = UI.kpis(root, [["t", "true error"], ["e", "β̂ (max contrast)"], ["c", "max contrast"]]);
    const sp = UI.el("div", "split"); root.append(sp); const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(240, w * 0.85)), Q = UI.canvas(b, (w) => Math.max(240, w * 0.85));
    const c = UI.ctrls(root); let b0 = 160;
    UI.slider(c, { label: "unknown focus error", min: -300, max: 300, step: 5, value: b0, fmt: (v) => v + " rad/s²", on: (v) => { b0 = v; draw(); } });
    const R = M.rng(11), clut = tt.map(() => [0.12 * R.normal(), 0.12 * R.normal()]), sc2 = [[0.45, 30], [0.35, -60]];
    function img(bt) { const s = tt.map((x, i) => { let r = clut[i][0], im = clut[i][1]; const add = (amp, f) => { const p = 2 * Math.PI * f * x - b0 * x * x + bt * x * x; r += amp * Math.cos(p); im += amp * Math.sin(p); }; add(1, 0); sc2.forEach(([aa, ff]) => add(aa, ff)); return [r, im]; }); return spec(s, 1024); }
    function contrast(y) { const I = y.map((v) => v * v), m = M.mean(I); return Math.sqrt(M.mean(I.map((v) => (v - m) ** 2))) / m; }
    function draw() {
      const bts = M.linspace(-400, 400, 161), C = bts.map((bt) => contrast(img(bt).y)), cm = Math.max(...C), bh = bts[C.indexOf(cm)];
      P.begin({ xlim: [-400, 400], ylim: [0, cm * 1.15], xlabel: "trial β [rad/s²]", ylabel: "contrast" });
      P.line(bts, C, { c: "ink", w: 2.2 }); P.vline(bh, { c: "green", label: "max → β̂" });
      [[bh - 160, "blue"], [bh, "green"], [bh + 160, "red"]].forEach(([x, cc]) => A.dot(P, x, C[Math.max(0, Math.min(160, Math.round((x + 400) / 5)))], { c: cc, r: 5 }));
      Q.begin({ xlim: [-90, 90], ylim: [0, 1.05], xlabel: "azimuth (Hz)", ylabel: "|A(m,β)|" });
      const ref = Math.max(...img(bh).y);
      [[bh - 160, "blue"], [bh + 160, "red"], [bh, "green"]].forEach(([x, cc]) => { const s = img(x); Q.line(s.f, s.y.map((v) => v / ref), { c: cc, w: cc === "green" ? 2.4 : 1.4 }); });
      A.t(Q, 45, 0.9, "green: max contrast\n(sharpest, highest peak)\nblue/red: ±160 rad/s²", { size: A.fs(Q, 0.78) });
      k.set("t", b0 + " rad/s²"); k.set("e", bh.toFixed(0) + " rad/s²"); k.set("c", cm.toFixed(2));
    }
    root._redraw = draw; draw();
  };

  /* 7 · accuracy law */
  W.accuracy = (root) => {
    UI.head(root, "CLUTTER-LIMITED ACCURACY · rms δβ vs APERTURE T");
    const P = UI.canvas(root, 280, { pad: [16, 14, 42, 62] });
    const c = UI.ctrls(root); let scr = 20;
    UI.slider(c, { label: "SCR", min: 0, max: 40, step: 1, value: scr, fmt: (v) => v + " dB", on: (v) => { scr = v; draw(); } });
    const cs = [["PPP", 40, "green"], ["PGA, PD", 80, "blue"], ["CO", 90, "purple"], ["MLR", 96, "red"]];
    function draw() {
      const T = M.logspace(-1, 1, 100), S = Math.pow(10, scr / 10);
      P.begin({ xlim: [0.1, 10], ylim: [1e-4, 1e3], xlog: true, ylog: true, xlabel: "aperture T [s]", ylabel: "rms δβ [rad/s²]" });
      cs.forEach(([n, cc, col]) => P.line(T, T.map((x) => Math.sqrt(cc / (S * x ** 5))), { c: col, w: 2 }));
      P.legendBox(cs.map(([n, cc, col]) => [col, `${n} (c = ${cc})`]), { left: false });
      A.eq(P, 0.5, 2e-3, "⟨δβ²⟩ ≈ c / (SCR · T⁵)");
      A.t(P, 0.22, 0.03, "slope −5/2:\nlonger aperture =\nmuch better", { size: A.fs(P, 0.82), c: "muted" });
    }
    root._redraw = draw; draw();
  };
})();
