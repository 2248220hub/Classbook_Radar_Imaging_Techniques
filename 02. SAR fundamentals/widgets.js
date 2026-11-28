/* 02 · SAR fundamentals — annotated geometry, resolution and Doppler sketches */
window.SYMBOLS = {
  SgR: { n: "S_gR — ground swath width", t: "m", s: "Ground distance between near and far edge of the illuminated strip.", code: { m: "SgR = h*(tan(aF)-tan(aN));" } },
  SR: { n: "S_R — slant swath width", t: "m", s: "R_F − R_N: the range extent recorded in each echo window.", code: { m: "SR = RF - RN;" } }
};
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  const D = Math.PI / 180, c0 = 3e8;

  /* 1 · flat-Earth side-looking geometry */
  W.geom = (root) => {
    UI.head(root, "SIDE-LOOKING GEOMETRY · ELEVATION PLANE (DRA AIRBORNE)");
    const k = UI.kpis(root, [["n", "near range R_N"], ["f", "far range R_F"], ["s", "slant swath S_R"], ["g", "ground swath S_gR"]]);
    const P = A.view(root, 0.55, 300);
    const c = UI.ctrls(root); let a0 = 40, h = 10;
    UI.slider(c, { label: "off-nadir α₀", min: 15, max: 60, step: 0.5, value: a0, fmt: (v) => v + "°", on: (v) => { a0 = v; draw(); } });
    UI.slider(c, { label: "altitude h", min: 3, max: 14, step: 0.5, value: h, fmt: (v) => v + " km", on: (v) => { h = v; draw(); } });
    const pe = 0.1722; // rad, λ/de
    function draw() {
      const aN = a0 * D - pe / 2, aF = a0 * D + pe / 2, xN = h * Math.tan(aN), xF = h * Math.tan(aF), xM = h * Math.tan(a0 * D);
      const RN = h / Math.cos(aN), RF = h / Math.cos(aF);
      A.fit(P, -0.6 * xF - 3.5, xF * 1.15 + 1, -0.22 * h - 1.2, h * 1.15);
      A.seg(P, -0.35 * xF - 5, 0, xF * 1.3, 0, { c: "olive", w: 2.5 });
      A.seg(P, 0, 0, 0, h, { c: "muted", dash: [4, 4], w: 1 }); A.t(P, 0, 0, "nadir", { dy: 12, c: "muted" });
      A.poly(P, [0, xN, xF], [h, 0, 0], { c: "none", fill: "orange", fa: 0.18 });
      A.arrow(P, 0, h, xN, 0, { c: "blue", w: 1.8 }); A.arrow(P, 0, h, xF, 0, { c: "red", w: 1.8 }); A.seg(P, 0, h, xM, 0, { c: "ink", w: 1, dash: [6, 4] });
      A.plane(P, 0, h, { s: 13 });
      A.angle(P, 0, h, 0, 0, xN, 0, "α_N", { r: 40, c: "blue", lr: 16 });
      A.angle(P, 0, h, 0, 0, xF, 0, "α_F", { r: 66, c: "red", lr: 16 });
      A.angle(P, 0, h, xN, 0, xF, 0, "ψₑ", { r: 100, c: "orange", lr: 14 });
      A.seg(P, xF, 0, xF, h * 0.35, { c: "muted", dash: [3, 3], w: 1 });
      A.angle(P, xF, 0, xF, 1, 0, h, "θ_F", { r: 30, c: "red", lr: 14 });
      A.t(P, xN / 2 - 0.08 * h, h / 2, `R_N = ${RN.toFixed(2)} km`, { c: "blue", align: "right", bold: true });
      A.t(P, xF * 0.62 + 0.06 * h, h * 0.42, `R_F = ${RF.toFixed(2)} km`, { c: "red", align: "left", bold: true });
      A.dim(P, xN, 0, xF, 0, `S_gR = ${(xF - xN).toFixed(2)} km`, { off: 22, c: "ink" });
      A.t(P, xN, 0, "N", { dy: -12, bold: true, c: "blue" }); A.t(P, xF, 0, "F", { dy: -12, bold: true, c: "red" }); A.t(P, xM, 0, "M", { dy: -12, bold: true });
      A.dim(P, -0.45 * xF - 2.2, 0, -0.45 * xF - 2.2, h, `h = ${h} km`, { c: "muted" });
      A.eq(P, -0.55 * xF - 3, -0.15 * h - 0.6, `α_N,F = α₀ ∓ ψₑ/2 = ${(aN / D).toFixed(2)}°, ${(aF / D).toFixed(2)}°   ψₑ = λ/dₑ = 0.031/0.18 = 9.87°`, { align: "left", size: A.fs(P, 0.92) });
      k.set("n", RN.toFixed(2) + " km"); k.set("f", RF.toFixed(2) + " km"); k.set("s", (RF - RN).toFixed(2) + " km"); k.set("g", (xF - xN).toFixed(2) + " km");
    }
    root._redraw = draw; draw();
  };

  /* 2 · spaceborne spherical geometry (schematic, values exact) */
  W.sphere = (root) => {
    UI.head(root, "SPACEBORNE GEOMETRY · TRIANGLE EARTH CENTRE – SATELLITE – GROUND (ERS-1)");
    const k = UI.kpis(root, [["t", "θ_N … θ_F"], ["r", "R_N … R_F"], ["s", "slant swath"], ["g", "ground swath"]]);
    const P = A.view(root, 0.62, 320);
    const c = UI.ctrls(root); let a0 = 20.22;
    UI.slider(c, { label: "off-nadir α₀ (beam = 1.9 ψₑ = 6.17°)", min: 10, max: 40, step: 0.01, value: a0, fmt: (v) => v.toFixed(2) + "°", on: (v) => { a0 = v; draw(); } });
    const RE = 6378.137, h = 785, pe = 1.9 * 0.0567;
    const geo = (a) => { const th = Math.asin((RE + h) / RE * Math.sin(a)), g = th - a; return { th, g, R: (RE + h) * Math.sin(g) / Math.sin(th) }; };
    function draw() {
      const aN = a0 * D - pe / 2, aF = a0 * D + pe / 2, N = geo(aN), F = geo(aF);
      // schematic: earth radius 10, orbit radius 13 (not to scale)
      const re = 10, rs = 13.2;
      A.fit(P, -6, 12, -1, 14.4);
      const arc = M.linspace(-0.5, 1.0, 120); A.line(P, arc.map((u) => re * Math.sin(u)), arc.map((u) => re * Math.cos(u)), { c: "olive", w: 3 });
      A.dot(P, 0, 0, { c: "ink" }); A.t(P, 0, 0, "O (Earth centre)", { dy: 12 });
      // schematic angles: exaggerate γ ×6 for visibility
      const ex = 12, gN = N.g * ex, gF = F.g * ex;
      const pt = (g) => [re * Math.sin(g), re * Math.cos(g)];
      const [xN, yN] = pt(gN), [xF, yF] = pt(gF);
      A.seg(P, 0, 0, 0, rs, { c: "muted", dash: [4, 4], w: 1 }); A.seg(P, 0, 0, xF, yF, { c: "muted", dash: [4, 4], w: 1 });
      A.sat(P, 0, rs, { s: 9 }); A.t(P, 0, rs, "S", { dx: 22, bold: true });
      A.poly(P, [0, xN, xF], [rs, yN, yF], { c: "none", fill: "orange", fa: 0.2 });
      A.arrow(P, 0, rs, xN, yN, { c: "blue", w: 1.8 }); A.arrow(P, 0, rs, xF, yF, { c: "red", w: 1.8 });
      A.angle(P, 0, rs, 0, 0, xF, yF, "α_F", { r: 70, c: "red" }); A.angle(P, 0, rs, 0, 0, xN, yN, "α_N", { r: 44, c: "blue" });
      A.angle(P, 0, 0, 0, 5, xF, yF, "γ_F", { r: 46, c: "purple" });
      A.seg(P, xF, yF, xF * 1.12, yF * 1.12, { c: "muted", w: 1 }); A.t(P, xF * 1.14, yF * 1.14, "local vertical", { size: A.fs(P, 0.8), c: "muted", align: "left" });
      A.angle(P, xF, yF, xF * 2, yF * 2, 0, rs, "θ_F", { r: 30, c: "red" });
      A.dim(P, 0, 0, -0.01, re, "R_E = 6378 km", { off: -46, c: "olive", size: A.fs(P, 0.85) });
      A.dim(P, -0.01, re, -0.01, rs, "h = 785 km", { off: -46, c: "muted", size: A.fs(P, 0.85) });
      A.t(P, xN / 2 - 1.6, (yN + rs) / 2 + 0.5, `R_N = ${N.R.toFixed(1)} km`, { c: "blue", align: "right", bold: true });
      A.t(P, xF / 2 + 1.6, (yF + rs) / 2 + 0.4, `R_F = ${F.R.toFixed(1)} km`, { c: "red", align: "left", bold: true });
      A.t(P, 6.5, 4.2, `ground swath = R_E(γ_F−γ_N)\n= ${(RE * (F.g - N.g)).toFixed(1)} km`, { bold: true });
      A.eq(P, 3.2, 13.9, "sin θ = (R_E+h)/R_E · sin α", { size: A.fs(P, 0.95), align: "left" });
      A.eq(P, 3.2, 12.8, "γ = θ − α ;  R = (R_E+h) sinγ / sinθ", { size: A.fs(P, 0.95), align: "left" });
      A.t(P, 14, -0.6, "angles γ exaggerated ×12 · not to scale", { align: "right", c: "muted", size: A.fs(P, 0.8) });
      A.t(P, 14, 1.2, `α_N = ${(aN / D).toFixed(2)}°  θ_N = ${(N.th / D).toFixed(2)}°  γ_N = ${(N.g / D).toFixed(3)}°\nα_F = ${(aF / D).toFixed(2)}°  θ_F = ${(F.th / D).toFixed(2)}°  γ_F = ${(F.g / D).toFixed(3)}°`, { align: "right", size: A.fs(P, 0.85) });
      k.set("t", `${(N.th / D).toFixed(2)}° … ${(F.th / D).toFixed(2)}°`); k.set("r", `${N.R.toFixed(1)} … ${F.R.toFixed(1)} km`);
      k.set("s", (F.R - N.R).toFixed(2) + " km"); k.set("g", (RE * (F.g - N.g)).toFixed(1) + " km");
    }
    root._redraw = draw; draw();
  };

  /* 3 · range resolution: two compressed echoes */
  W.rangeres = (root) => {
    UI.head(root, "TWO POINT TARGETS IN RANGE · ARE THEY RESOLVED?");
    const k = UI.kpis(root, [["r", "δ_R = c/2B"], ["g", "δ_gR = δ_R / sinθ"], ["d", "separation / δ_R"]]);
    const P = UI.canvas(root, 270);
    const c = UI.ctrls(root); let B = 15.5, sep = 14, th = 23;
    UI.slider(c, { label: "bandwidth B", min: 5, max: 150, step: 0.5, value: B, fmt: (v) => v + " MHz", on: (v) => { B = v; draw(); } });
    UI.slider(c, { label: "target separation ΔR (slant)", min: 1, max: 40, step: 0.25, value: sep, fmt: (v) => v + " m", on: (v) => { sep = v; draw(); } });
    UI.slider(c, { label: "incidence θ", min: 15, max: 60, step: 0.5, value: th, fmt: (v) => v + "°", on: (v) => { th = v; draw(); } });
    const sinc = (u) => (Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
    function draw() {
      const dR = c0 / (2 * B * 1e6), x = M.linspace(-40, 60, 900);
      const p1 = x.map((r) => sinc(r / dR) ** 2), p2 = x.map((r) => sinc((r - sep) / dR) ** 2), s = x.map((_, i) => p1[i] + p2[i]);
      P.begin({ xlim: [-40, 60], ylim: [0, 1.6], xlabel: "slant range r [m]", ylabel: "compressed power" });
      P.fill(x, 0, p1, { c: "blue", a: 0.15 }); P.fill(x, 0, p2, { c: "red", a: 0.15 });
      P.line(x, p1, { c: "blue", w: 1.4, dash: [5, 3] }); P.line(x, p2, { c: "red", w: 1.4, dash: [5, 3] }); P.line(x, s, { c: "ink", w: 2.4 });
      A.dim(P, -dR / 2, 0.5, dR / 2, 0.5, "", { c: "blue" }); A.t(P, 0, 0.5, `δ_R = ${dR.toFixed(2)} m`, { dy: -14, c: "blue", bold: true });
      A.dim(P, 0, 1.18, sep, 1.18, `ΔR = ${sep} m`, { c: "ink" });
      const mid = Math.round((sep / 2 + 40) / 100 * 899), dip = s[mid] / Math.max(...s);
      const res = sep >= dR;
      A.t(P, 45, 1.45, res ? "RESOLVED: two peaks" : "NOT RESOLVED: one blob", { c: res ? "green" : "red", bold: true });
      A.t(P, 45, 1.3, `dip at midpoint: ${(10 * Math.log10(dip)).toFixed(1)} dB`, { c: "muted" });
      A.eq(P, -22, 1.4, "δ_R = c / 2B", { size: A.fs(P, 1.05) });
      k.set("r", dR.toFixed(2) + " m"); k.set("g", (dR / Math.sin(th * D)).toFixed(2) + " m"); k.set("d", (sep / dR).toFixed(2));
    }
    root._redraw = draw; draw();
  };

  /* 4 · real aperture radar footprint */
  W.rar = (root) => {
    UI.head(root, "REAL APERTURE RADAR · AZIMUTH RESOLUTION = FOOTPRINT");
    const k = UI.kpis(root, [["p", "ψₐ = λ/dₐ"], ["r", "rₐ = ψₐR"], ["n", "dₐ for rₐ = 25 m"]]);
    const P = A.view(root, 0.45, 260);
    const c = UI.ctrls(root); let da = 10, R = 845;
    UI.slider(c, { label: "antenna length dₐ (log)", min: 0, max: 3.4, step: 0.01, value: 1, fmt: (v) => Math.pow(10, v).toFixed(1) + " m", on: (v) => { da = Math.pow(10, v); draw(); } });
    UI.slider(c, { label: "slant range R", min: 826, max: 865, step: 1, value: R, fmt: (v) => v + " km", on: (v) => { R = v; draw(); } });
    function draw() {
      const lam = 0.0567, pa = lam / da, ra = pa * R * 1000;
      A.begin(P, [-1, 21], [-1, 10]);
      A.arrow(P, 0, 8.6, 20, 8.6, { c: "ink", w: 1.6, label: "flight path (azimuth x)", dy: -12 });
      A.sat(P, 4, 8.6, { s: 8 });
      const half = Math.min(9, 0.5 * ra / 600);
      A.poly(P, [4, 4 - half, 4 + half], [8.6, 2.2, 2.2], { c: "orange", fill: "orange", fa: 0.15, w: 1.2 });
      A.ell(P, 4, 2.2, Math.max(half, 0.12), 0.7, { c: "orange", fill: "orange", fa: 0.3 });
      A.dim(P, 4 - half, 1.0, 4 + half, 1.0, `rₐ = ψₐR = ${ra >= 1000 ? (ra / 1000).toFixed(3) + " km" : ra.toFixed(1) + " m"}`, { c: "red" });
      A.angle(P, 4, 8.6, 4 - half, 2.2, 4 + half, 2.2, "ψₐ", { r: 40, c: "orange" });
      A.dot(P, 3.4, 2.2, { c: "ink" }); A.dot(P, 4.6, 2.2, { c: "ink" });
      A.t(P, 4, 3.2, ra > 120 ? "2 targets → 1 echo" : "", { size: A.fs(P, 0.8) });
      A.t(P, 11, 6.6, "RAR uses only the echo amplitude:\ntwo targets inside the same beam\nat the same range are not separated.", { align: "left", size: A.fs(P, 0.9) });
      A.eq(P, 14.5, 4.4, `rₐ = λR/dₐ = 0.0567·${R}e3 / ${da.toFixed(1)}`);
      A.t(P, 14.5, 2.6, `for 25 m: dₐ = λR/25\n= ${(lam * R * 1000 / 25).toFixed(0)} m → unfeasible!`, { c: "red", bold: true });
      k.set("p", (pa / D).toFixed(4) + "°"); k.set("r", ra >= 1000 ? (ra / 1000).toFixed(3) + " km" : ra.toFixed(1) + " m"); k.set("n", (lam * R * 1000 / 25).toFixed(0) + " m");
    }
    root._redraw = draw; draw();
  };

  /* 5 · animation: platform passes a target → Doppler history */
  W.doppler = (root) => {
    UI.head(root, "WATCH · PLATFORM PASSES A POINT TARGET (LAB 6 AIRBORNE SAR)");
    const k = UI.kpis(root, [["x", "position x = Vt"], ["r", "R − R₀"], ["f", "Doppler f_D"]]);
    const P1 = A.view(root, 0.3, 170), P2 = UI.canvas(root, 230);
    const lam = 0.03, V = 120, R0 = 57368.6, da = 2, Ls = lam * R0 / da, Ta = Ls / V, Ka = 2 * V * V / (lam * R0);
    const anim = UI.player(root, { duration: 9, loop: true, label: (t) => `tₐ = ${(-Ta / 2 + Ta * Math.min(1, t / 8)).toFixed(2)} s`, on: draw });
    function draw(tt) {
      const u = Math.min(1, tt / 8), t = -Ta / 2 + Ta * u, x = V * t, R = Math.hypot(R0, x), fd = -2 * V * V * t / (lam * R);
      // top: geometry (compressed in range for display)
      A.begin(P1, [-650, 650], [-1.4, 10]);
      A.arrow(P1, -620, 8.4, 620, 8.4, { c: "muted", w: 1, label: "flight path x", dy: -11, size: A.fs(P1, 0.85) });
      A.dim(P1, -Ls / 2, 9.3, Ls / 2, 9.3, `synthetic aperture Ls = λR₀/dₐ = ${Ls.toFixed(1)} m`, { c: "orange", size: A.fs(P1, 0.85) });
      A.dot(P1, 0, 1, { c: "red", r: 5 }); A.t(P1, 0, 1, "target", { dy: 14, c: "red" });
      const hb = 0.5 * Ls; A.poly(P1, [x, x - hb, x + hb], [8.4, 1, 1], { c: "orange", fill: "orange", fa: 0.15, w: 1 });
      A.seg(P1, x, 8.4, 0, 1, { c: fd > 0 ? "blue" : "purple", w: 2 });
      A.plane(P1, x, 8.4, { s: 12 });
      A.t(P1, -560, 4.5, "A: approaching\nf_D = +V/dₐ = +60 Hz", { align: "left", c: "blue", size: A.fs(P1, 0.82) });
      A.t(P1, 560, 4.5, "C: leaving\nf_D = −60 Hz", { align: "right", c: "purple", size: A.fs(P1, 0.82) });
      A.t(P1, 0, 5.3, "B: closest R₀, f_D = 0", { size: A.fs(P1, 0.82) });
      // bottom: Doppler line and illustrative phase
      const ts = M.linspace(-Ta / 2, Ta / 2, 600);
      P2.begin({ xlim: [-Ta / 2, Ta / 2], ylim: [-75, 75], xlabel: "slow time tₐ [s]", ylabel: "f_D [Hz]" });
      P2.line(ts, ts.map((s) => -Ka * s), { c: "faint", w: 1.5, dash: [4, 4] });
      const tsn = ts.filter((s) => s <= t);
      P2.line(tsn, tsn.map((s) => -Ka * s), { c: "red", w: 2.6 });
      P2.line(tsn, tsn.map((s) => 18 * Math.cos(Math.PI * 1.2 * s * s * 8)), { c: "blue", w: 1, a: 0.5 });
      A.dot(P2, t, fd, { c: "red", r: 5 });
      A.t(P2, Ta / 4, 55, `slope −Kₐ = −2V²/λR₀ = −${Ka.toFixed(3)} Hz/s`, { c: "red", bold: true });
      A.dim(P2, -Ta / 2, -62, Ta / 2, -62, `Tₐ = Ls/V = ${Ta.toFixed(3)} s`, { c: "orange" });
      A.dim(P2, -Ta / 2 + 0.25, -60, -Ta / 2 + 0.25, 60, "B_d = KₐTₐ = 120 Hz", { c: "ink", dx: 72, size: A.fs(P2, 0.85) });
      A.t(P2, -Ta / 4, -38, "blue: Re{s} (illustrative,\ntrue chirp ≈ 108 cycles in Tₐ)", { c: "blue", size: A.fs(P2, 0.8) });
      k.set("x", x.toFixed(1) + " m"); k.set("r", (R - R0).toFixed(3) + " m"); k.set("f", fd.toFixed(1) + " Hz");
    }
    root._redraw = () => anim.render();
  };

  /* 6 · synthetic aperture grows with range */
  W.aperture = (root) => {
    UI.head(root, "SYNTHETIC APERTURE · NEAR AND FAR TARGET");
    const k = UI.kpis(root, [["L", "Ls far"], ["T", "Tₐ far"], ["b", "B_d = 2V/dₐ"], ["d", "δₐ = dₐ/2"]]);
    const P = A.view(root, 0.5, 280);
    const c = UI.ctrls(root); let da = 2, Rf = 57.4;
    UI.slider(c, { label: "antenna length dₐ", min: 0.5, max: 6, step: 0.1, value: da, fmt: (v) => v.toFixed(1) + " m", on: (v) => { da = v; draw(); } });
    UI.slider(c, { label: "far target range R₀", min: 30, max: 90, step: 0.5, value: Rf, fmt: (v) => v + " km", on: (v) => { Rf = v; draw(); } });
    const lam = 0.03, V = 120, Rn = 25;
    function draw() {
      const Ln = lam * Rn * 1000 / da, Lf = lam * Rf * 1000 / da;
      const X = Math.max(900, Lf * 0.75); A.begin(P, [-X, X], [-12, 104]);
      A.arrow(P, -0.97 * X, 96, 0.97 * X, 96, { c: "muted", w: 1.2, label: "flight path", dy: -11 });
      const tri = (R, L, cc, nm) => {
        A.poly(P, [-L / 2, L / 2, 0], [92, 92, 92 - R], { c: cc, fill: cc, fa: 0.12, w: 1.4 });
        A.dot(P, 0, 92 - R, { c: cc, r: 5 }); A.t(P, 0, 92 - R, nm, { dy: 14, c: cc, bold: true });
        A.dim(P, -L / 2, 92, L / 2, 92, `Ls = ${L.toFixed(0)} m`, { off: 12 + (cc === "red" ? 22 : 0), c: cc });
      };
      tri(Rf, Lf, "red", `far R₀ = ${Rf} km`); tri(Rn, Ln, "blue", `near R₀ = ${Rn} km`);
      A.angle(P, 0, 92 - Rf, -Lf / 2, 92, Lf / 2, 92, "ψₐ", { r: 34, c: "red" });
      A.eq(P, 0.6 * X, 40, "Ls = ψₐR₀ = λR₀/dₐ", {});
      A.eq(P, 0.6 * X, 28, "δₐ = V/B_d = dₐ/2", {});
      A.t(P, 0.6 * X, 14, `same δₐ = ${(da / 2).toFixed(2)} m at both ranges`, { c: "green", bold: true });
      A.t(P, -0.6 * X, 20, "longer aperture at far range\n↔ slower Doppler rate", { size: A.fs(P, 0.85), c: "muted" });
      k.set("L", Lf.toFixed(1) + " m"); k.set("T", (Lf / V).toFixed(3) + " s"); k.set("b", (2 * V / da).toFixed(1) + " Hz"); k.set("d", (da / 2).toFixed(2) + " m");
    }
    root._redraw = draw; draw();
  };

  /* 7 · Doppler spectrum with squint and PRF aliasing */
  W.squint = (root) => {
    UI.head(root, "SQUINT · DOPPLER CENTROID AND ALIASING BY THE PRF");
    const k = UI.kpis(root, [["c", "true f_DC"], ["a", "apparent f_DC"], ["k", "ambiguity k"], ["b", "B_d"], ["d", "δₐ"]]);
    const P = UI.canvas(root, 280);
    const c = UI.ctrls(root); let th = 2, prf = 1000;
    UI.slider(c, { label: "squint θ₀", min: -10, max: 10, step: 0.05, value: th, fmt: (v) => v.toFixed(2) + "°", on: (v) => { th = v; draw(); } });
    UI.slider(c, { label: "PRF", min: 150, max: 1500, step: 10, value: prf, fmt: (v) => v + " Hz", on: (v) => { prf = v; draw(); } });
    const lam = 0.03, V = 120, da = 2;
    function draw() {
      const fdc = 2 * V * Math.sin(th * D) / lam, Bd = 2 * V * Math.cos(th * D) / da;
      const kk = Math.round(fdc / prf), app = fdc - kk * prf;
      const lim = 2000, f = M.linspace(-lim, lim, 2400);
      const sp = (fc) => f.map((x) => { const u = (x - fc) / Bd; const s = Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u); return s * s; });
      P.begin({ xlim: [-lim, lim], ylim: [0, 1.35], xlabel: "Doppler frequency f [Hz]", ylabel: "azimuth spectrum" });
      P.rect(-prf / 2, 0, prf / 2, 1.35, { c: "green", a: 0.08 });
      for (let n = -4; n <= 4; n++) { const y = sp(fdc + n * prf); P.line(f, y, { c: n === 0 ? "red" : "faint", w: n === 0 ? 2.4 : 1.2, dash: n === 0 ? [] : [4, 3] }); }
      A.dim(P, -prf / 2, 1.22, prf / 2, 1.22, `PRF = ${prf} Hz (observable window)`, { c: "green" });
      A.call(P, fdc, 1, fdc + 300, 1.08, `true f_DC = ${fdc.toFixed(1)} Hz`, { c: "red", bold: true });
      if (kk !== 0) A.call(P, app, 0.95, app - 250, 0.75, `seen at ${app.toFixed(1)} Hz (k = ${kk})`, { c: "purple", bold: true });
      A.dim(P, fdc - Bd / 2, 0.5, fdc + Bd / 2, 0.5, `B_d = ${Bd.toFixed(1)} Hz`, { c: "red" });
      A.eq(P, -1400, 0.95, "f_DC = 2V sinθ₀ / λ");
      A.eq(P, -1400, 0.75, "B_d = 2V cosθ₀ / dₐ");
      if (prf < Bd) A.t(P, 0, 0.12, "PRF < B_d → spectra overlap: azimuth ambiguities!", { c: "red", bold: true });
      k.set("c", fdc.toFixed(1) + " Hz"); k.set("a", app.toFixed(1) + " Hz"); k.set("k", kk); k.set("b", Bd.toFixed(1) + " Hz"); k.set("d", (da / 2 / Math.cos(th * D)).toFixed(3) + " m");
    }
    root._redraw = draw; draw();
  };

  /* 8 · iso-range / iso-Doppler + range migration */
  W.isolines = (root) => {
    UI.head(root, "IMAGE GRID (TOP VIEW) AND RANGE CELL MIGRATION");
    const sp = UI.el("div", "split"); root.append(sp);
    const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = A.view(a, 0.9, 260), Q = UI.canvas(b, (w) => Math.max(260, w * 0.9));
    const c = UI.ctrls(root); let th = 3;
    UI.slider(c, { label: "squint θ₀ (right plot)", min: 0, max: 15, step: 0.1, value: th, fmt: (v) => v.toFixed(1) + "°", on: (v) => { th = v; draw(); } });
    const lam = 0.03, V = 120, R0 = 57368.6, Ta = 7.171;
    function draw() {
      const h = 1; A.fit(P, -4.2, 4.2, -4.2, 4.2);
      for (let r = 1.25; r <= 6; r += 0.5) { const g = Math.sqrt(r * r - h * h), u = M.linspace(0, 2 * Math.PI, 160); A.line(P, u.map((v) => g * Math.cos(v)), u.map((v) => g * Math.sin(v)), { c: "blue", w: 1, a: 0.55 }); }
      for (let q = -0.9; q <= 0.91; q += 0.15) { // x / R = q  → x² (1−q²) = q² (y² + h²)
        const ys = M.linspace(-4.2, 4.2, 200), xs = ys.map((y) => Math.sign(q) * Math.sqrt(q * q * (y * y + h * h) / (1 - q * q)));
        A.line(P, xs, ys, { c: "red", w: 1, a: 0.55 });
      }
      A.arrow(P, -4, 0, 4, 0, { c: "ink", w: 2.2 }); A.plane(P, 0, 0, { s: 12 });
      A.t(P, 3.2, 0.35, "flight", { bold: true }); A.rect(P, 1.6, 1.6, 3.2, 3.2, { c: "green", w: 2, fill: "green", fa: 0.08 });
      A.t(P, 2.4, 3.6, "side-looking:\northogonal ✓", { c: "green", bold: true, size: A.fs(P, 0.85) });
      A.rect(P, 2.6, -0.5, 4.1, 0.5, { c: "red", w: 2, dash: [4, 3] }); A.t(P, 2.6, -1.0, "forward: parallel ✗", { c: "red", bold: true, size: A.fs(P, 0.85) });
      A.t(P, -2.6, -3.7, "blue: iso-range\nred: iso-Doppler", { size: A.fs(P, 0.85), align: "left" });
      // RCM
      const t = M.linspace(-Ta / 2, Ta / 2, 300), s = Math.sin(th * D), cc = Math.cos(th * D);
      const walk = t.map((x) => -V * s * x), curv = t.map((x) => (V * cc) ** 2 * x * x / (2 * R0)), tot = t.map((_, i) => walk[i] + curv[i]);
      const m = Math.max(3, ...tot.map(Math.abs));
      Q.begin({ xlim: [-m * 1.1, m * 1.1], ylim: [-Ta / 2, Ta / 2], xlabel: "R(t) − R(0) [m]", ylabel: "slow time tₐ [s]" });
      Q.line(walk, t, { c: "orange", w: 1.6, dash: [5, 3] }); Q.line(curv, t, { c: "purple", w: 1.6, dash: [5, 3] }); Q.line(tot, t, { c: "ink", w: 2.6 });
      const cw = (V * cc) ** 2 * (Ta / 2) ** 2 / (2 * R0), ww = V * s * Ta / 2;
      A.t(Q, 0, Ta / 2 * 0.85, `curvature Δr_q = ${cw.toFixed(2)} m`, { c: "purple", bold: true, size: A.fs(Q, 0.85) });
      A.t(Q, 0, -Ta / 2 * 0.85, `walk Δr₁ = ±${ww.toFixed(1)} m`, { c: "orange", bold: true, size: A.fs(Q, 0.85) });
      A.eq(Q, 0, 0.5, "R(t)−R(0) = −(λ/2)f_DC t − (λ/4)f_R t²", { size: A.fs(Q, 0.8) });
    }
    root._redraw = draw; draw();
  };

  /* 9 · 2-D PSF with cuts */
  W.psf = (root) => {
    UI.head(root, "POINT SPREAD FUNCTION · IMAGE AND CUTS");
    const sp = UI.el("div", "split"); root.append(sp);
    const a = UI.el("div"), b = UI.el("div"); sp.append(a, b);
    const P = UI.canvas(a, (w) => Math.max(240, w * 0.85), { pad: [14, 10, 36, 44] }), Q = UI.canvas(b, (w) => Math.max(240, w * 0.85));
    const c = UI.ctrls(root); let rr = 1.5, ra = 1;
    UI.slider(c, { label: "range resolution δ_R", min: 0.5, max: 3, step: 0.05, value: rr, fmt: (v) => v.toFixed(2) + " m", on: (v) => { rr = v; draw(); } });
    UI.slider(c, { label: "azimuth resolution δₐ", min: 0.5, max: 3, step: 0.05, value: ra, fmt: (v) => v.toFixed(2) + " m", on: (v) => { ra = v; draw(); } });
    const sinc = (u) => (Math.abs(u) < 1e-9 ? 1 : Math.sin(Math.PI * u) / (Math.PI * u));
    function draw() {
      const n = 121, L = 8, Z = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const y = L - 2 * L * i / (n - 1), x = -L + 2 * L * j / (n - 1); const v = sinc(x / ra) * sinc(y / rr); Z.push(Math.max(-40, 20 * Math.log10(Math.abs(v) + 1e-9))); }
      P.begin({ xlim: [-L, L], ylim: [-L, L], xlabel: "azimuth x [m]", ylabel: "range r [m]" });
      P.image(Z, n, n, -L, L, -L, L, { cmap: "magma", lo: -40, hi: 0 });
      A.t(P, 0, L * 0.82, "|h(x,r)| dB (−40…0)", { c: "ink", size: A.fs(P, 0.85) });
      A.dim(P, -ra * 0.443, -L * 0.7, ra * 0.443, -L * 0.7, "", { c: "paper" });
      const Lc = 4 * Math.max(rr, ra), x = M.linspace(-Lc, Lc, 600);
      Q.begin({ xlim: [-Lc, Lc], ylim: [-40, 3], xlabel: "distance from peak [m]", ylabel: "dB" });
      Q.line(x, x.map((u) => 20 * Math.log10(Math.abs(sinc(u / ra)) + 1e-9)), { c: "blue", w: 2 });
      Q.line(x, x.map((u) => 20 * Math.log10(Math.abs(sinc(u / rr)) + 1e-9)), { c: "red", w: 2, dash: [5, 3] });
      Q.hline(-3, { c: "green", label: "−3 dB" }); Q.hline(-13.26, { c: "orange", label: "first sidelobe −13.26 dB" });
      A.dim(Q, -0.443 * ra, -3, 0.443 * ra, -3, "", { c: "blue" });
      A.t(Q, 0, -6.8, `azimuth −3 dB: ${(0.886 * ra).toFixed(2)} m`, { c: "blue", bold: true, size: A.fs(Q, 0.85) });
      A.t(Q, 0, -20, `range −3 dB: ${(0.886 * rr).toFixed(2)} m`, { c: "red", bold: true, size: A.fs(Q, 0.85) });
      A.t(Q, 0, -30, "−3 dB width = 0.886 × resolution", { c: "muted", size: A.fs(Q, 0.8) });
    }
    root._redraw = draw; draw();
  };
})();
