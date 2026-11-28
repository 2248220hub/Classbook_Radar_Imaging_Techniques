/* Home · hero animation (SAR pass → smile → focused point) and the bookshelf with plants and a cat */
(function () {
  const W = (window.WIDGETS = window.WIDGETS || {});
  W.hero = (root) => {
    UI.head(root, "ONE PASS · ECHOES OF A POINT → RANGE MIGRATION → FOCUSED PIXEL");
    const P = A.view(root, 0.5, 230);
    const anim = UI.player(root, { duration: 10, loop: true, label: (t) => (t < 7 ? "acquiring" : "focusing"), on: draw });
    function draw(t) {
      const u = Math.min(1, t / 7), f = Math.max(0, Math.min(1, (t - 7) / 2));
      A.begin(P, [0, 20], [0, 10]);
      // left: geometry
      A.arrow(P, 0.4, 9, 9.4, 9, { c: "muted", w: 1, head: 6 }); A.t(P, 0.5, 9.5, "flight path · slow time tₐ", { align: "left", c: "muted", size: A.fs(P, 0.78) });
      A.seg(P, 0.3, 1.2, 9.6, 1.2, { c: "olive", w: 2.5 });
      const x = 0.8 + 8.4 * u, tx = 5;
      A.poly(P, [x, x - 2.2, x + 2.2], [9, 1.2, 1.2], { c: "orange", fill: "orange", fa: 0.15, w: 1 });
      const inBeam = Math.abs(x - tx) < 2.2;
      if (inBeam) A.seg(P, x, 9, tx, 1.2, { c: "red", w: 1.8 });
      A.sat(P, x, 9, { s: 7 }); A.dot(P, tx, 1.2, { c: "red", r: 5 }); A.t(P, tx, 0.5, "point target", { c: "red", size: A.fs(P, 0.75) });
      if (inBeam) A.t(P, (x + tx) / 2 + 0.25, 5, "R(tₐ)", { c: "red", align: "left", bold: true, size: A.fs(P, 0.8) });
      // right: raw data plane
      A.rect(P, 11, 1, 19.6, 9, { c: "line", fill: "paper", fa: 1, w: 1 });
      A.t(P, 15.3, 9.5, f < 0.05 ? "raw data (τ, tₐ)" : "after RDA focusing", { bold: true, size: A.fs(P, 0.8) });
      A.t(P, 19.5, 0.5, "range τ →", { align: "right", c: "muted", size: A.fs(P, 0.72) });
      const ys = [];
      for (let i = 0; i <= 60; i++) { const xx = 0.8 + 8.4 * (i / 60); if (i / 60 > u) break; if (Math.abs(xx - tx) < 2.2) ys.push([xx, i]); }
      ys.forEach(([xx]) => { const d = xx - tx, yy = 1.6 + (xx - 0.8) / 8.4 * 7, rr = 13.2 + (1 - f) * 0.35 * d * d; const w = (1 - f) * 1.1 + 0.12; A.rect(P, rr - w / 2, yy - 0.06, rr + w / 2, yy + 0.06, { c: "none", fill: "blue", fa: 0.35 + 0.65 * (1 - f) }); });
      if (f > 0.6) { A.dot(P, 13.2, 1.6 + (tx - 0.8) / 8.4 * 7, { c: "red", r: 3 + 6 * f }); A.t(P, 16.4, 4.5, "focused:\nsinc × sinc", { c: "red", bold: true, size: A.fs(P, 0.8) }); }
      else if (u > 0.75) A.t(P, 16.8, 6.8, "smile =\nrange migration\n+ azimuth chirp", { c: "blue", size: A.fs(P, 0.78) });
    }
    root._redraw = () => anim.render();
  };

  /* ---------------- bookshelf ---------------- */
  const svgLamp = '<svg class="lamp" viewBox="0 0 70 46"><line x1="35" y1="0" x2="35" y2="14" stroke="#6b6157" stroke-width="2"/><path d="M18 26 Q35 6 52 26 Z" fill="#3b3732"/><ellipse class="glow" cx="35" cy="30" rx="22" ry="7" fill="#ffd77a"/><circle cx="35" cy="27" r="4" fill="#fff3c4"/></svg>';
  const plant = (h = 70, v = 0) => `<svg class="deco" width="${Math.round(h * 0.7)}" height="${h}" viewBox="0 0 50 72">
    <path d="M25 44 C22 30 14 22 6 20 C14 30 18 38 24 46" fill="#5fa86a"/>
    <path d="M25 44 C28 28 36 18 46 16 C38 28 32 38 26 46" fill="#4b9358"/>
    <path d="M25 46 C24 30 26 14 25 ${v ? 4 : 8} C29 18 29 32 26 46" fill="#6cbf75"/>
    ${v ? '<path d="M25 46 C18 40 10 40 4 36 C12 44 18 46 24 48" fill="#3f8a4d"/>' : '<path d="M25 46 C33 40 41 41 47 37 C40 45 33 47 26 48" fill="#3f8a4d"/>'}
    <path d="M12 46 H38 L35 70 H15 Z" fill="#c8794b" stroke="#8a4f2c" stroke-width="1.5"/><rect x="10" y="44" width="30" height="6" rx="2" fill="#d98b5c" stroke="#8a4f2c" stroke-width="1.5"/></svg>`;
  const cat = `<svg class="deco cat" width="64" height="74" viewBox="0 0 64 74">
    <path class="tail" d="M12 60 C2 58 0 44 8 40 C4 48 8 54 16 56" fill="#3b3732"/>
    <ellipse cx="30" cy="54" rx="17" ry="17" fill="#3b3732"/>
    <circle cx="34" cy="30" r="13" fill="#3b3732"/>
    <path d="M23 24 L24 10 L32 19 Z M36 19 L44 10 L45 24 Z" fill="#3b3732"/><path d="M25.5 20 L26 14 L30 18 Z M38 18 L42 14 L42.5 20 Z" fill="#d98b8b"/>
    <ellipse class="eye" cx="29.5" cy="29" rx="2.4" ry="3" fill="#ffd77a"/><ellipse class="eye" cx="38.5" cy="29" rx="2.4" ry="3" fill="#ffd77a"/>
    <path d="M32.5 34 L35.5 34 L34 35.6 Z" fill="#d98b8b"/>
    <path d="M22 35 H14 M22 37 L15 39 M46 35 H54 M46 37 L53 39" stroke="#a59b8d" stroke-width="0.8"/>
    <ellipse cx="25" cy="70" rx="6" ry="3.4" fill="#3b3732"/><ellipse cx="38" cy="70" rx="6" ry="3.4" fill="#3b3732"/></svg>`;
  const SPINE = { "01": "Intro", "02": "SAR basics", "03": "Modes & design", "04": "RDA focusing", "05": "Autofocus", "06": "ISAR", "07": "Speckle & models", L1: "Chirp", L2: "Compression", L3: "Interpolation", L4: "Sidelobes", L5: "Statistics", L6: "Doppler chirp" };
  function build() {
    const box = document.getElementById("shelf"); if (!box) return;
    const C = window.COURSE, enc = (f) => f.split("/").map(encodeURIComponent).join("/");
    const groups = [["Part I · Formation", (u) => /^0[1-6]$/.test(u.id)], ["Part II · Information", (u) => u.id === "07"], ["Labs · MATLAB", (u) => /^L/.test(u.id)]];
    const H = [150, 168, 140, 160, 172, 146, 158, 138, 164, 150, 170, 144, 156];
    box.innerHTML = groups.map(([name, fn], g) => {
      const us = C.units.filter(fn);
      const books = us.map((u) => {
        const i = C.units.indexOf(u), h = H[i % H.length], w = 38 + ((i * 7) % 4) * 4, no = u.label ? u.label.replace(/[^0-9]/g, "") && "L" + u.label.replace(/[^0-9]/g, "") : u.id;
        const n = u.subs ? u.subs.length : 0;
        return `<a class="book" data-w="${w}" href="${enc(u.folder)}/index.html" style="height:${h}px;width:${w}px;background:${u.color}">
          <span class="band" style="top:14px"></span><span class="sp">${SPINE[u.id] || u.name}</span><span class="no">${no}</span><span class="band" style="bottom:22px"></span>
          <span class="cover"><b>${u.label ? u.label + " " : u.id + ". "}${u.name}</b>${u.blurb || ""}<i>${n} lessons · ${u.part || ""}</i></span></a>`;
      }).join("");
      const deco = g === 0 ? plant(66, 0) : g === 1 ? plant(84, 1) + plant(58, 0) : cat;
      const pre = g === 1 ? plant(62, 0) : "";
      return `<div class="case">${svgLamp}<div class="row">${pre}${books}${deco}</div><div class="lbl">${name}</div></div>`;
    }).join("");
    fit();
  }
  function fit() {
    document.querySelectorAll("#shelf .row").forEach((row) => {
      const books = [...row.querySelectorAll(".book")], decos = [...row.querySelectorAll(".deco")];
      const avail = row.clientWidth - 20 - decos.reduce((s, d) => s + d.getBoundingClientRect().width, 0) - 3 * (books.length + decos.length);
      const want = books.reduce((s, b) => s + +b.dataset.w, 0), k = Math.min(1, avail / want);
      books.forEach((b) => { b.style.width = Math.max(18, Math.floor(+b.dataset.w * k)) + "px"; });
    });
  }
  window.addEventListener("resize", fit);
  document.addEventListener("DOMContentLoaded", build);
})();
