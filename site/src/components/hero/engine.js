/* =====================================================================
   Kainos hero, "Ayer y Hoy".
   Two photographs of the same room: "ayer" (the old cart ultrasound,
   close) and "hoy" (the room with the Alethia tablet). On scroll a
   stream of particles enters from the top left corner, gathers into a
   line of light at the centre of the tablet, and opens like two doors:
   the tablet is revealed sharp behind the opening, then the opening
   keeps growing until the whole room of "hoy" replaces "ayer".
   Three particle styles share the choreography:
     1  cinta    a ribbon of light strands with glowing dots
     2  polvo    stardust, thousands of fine streaks
     3  pixeles  crisp square pixels on a grid, a digital look
   ===================================================================== */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const lin = (e0, e1, x) => clamp((x - e0) / (e1 - e0), 0, 1);
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* scroll timeline, 0..1 across the pinned hero */
const TL = {
  stream: [0.02, 0.3],
  gather: [0.24, 0.42],
  doors: [0.4, 0.58],
  room: [0.62, 0.84],
  copyA: [0.08, 0.2],
  copyB: [0.56, 0.68],
  sweep: [0.58, 0.72],
};

/**
 * @param {{hero: HTMLElement, stage: HTMLElement, imgA: HTMLImageElement, imgB: HTMLImageElement, sweep: HTMLElement, fx: HTMLCanvasElement, copyA: HTMLElement, copyB: HTMLElement}} el
 * @param {any} C scene description in the pixel space of the "hoy" photo
 * @param {number} style 1 cinta, 2 polvo, 3 pixeles
 * @returns {() => void}
 */
export function mountHero(el, C, style) {
  const [IW, IH] = C.size;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { hero, stage, imgA, imgB, sweep, fx, copyA, copyB } = el;
  const band = sweep.firstElementChild;
  const cx = fx.getContext("2d");
  const ctas = Array.from(copyB.querySelectorAll("a"));
  const [TX0, TY0, TX1, TY1] = C.tablet;
  const TR = C.tabletRadius || 40;
  const TCX = (TX0 + TX1) / 2, TCY = (TY0 + TY1) / 2, THW = (TX1 - TX0) / 2;
  let alive = true, io = null;

  /* ---------------- views ---------------- */
  let W = 1, H = 1, dpr = 1, portrait = false;
  const VA = { k: 1, ox: 0, oy: 0 }, VB = { k: 1, ox: 0, oy: 0 };
  const BX = (x) => x * VB.k + VB.ox, BY = (y) => y * VB.k + VB.oy;

  function viewB() {
    const cover = Math.max(W / IW, H / IH);
    const end = (portrait ? C.camera.tall : C.camera.wide).end;
    VB.k = cover * end.k;
    VB.ox = end.s[0] * W - end.c[0] * VB.k;
    VB.oy = end.s[1] * H - end.c[1] * VB.k;
  }
  function viewA(p) {
    const cover = Math.max(W / IW, H / IH);
    const push = lerp(1, 1.1, easeIO(lin(0, 0.62, p)));
    const k = cover * push;
    const fxp = portrait ? 875 : 1000, fyp = portrait ? 300 : 560;
    const sx = W * 0.5, sy = H * (portrait ? 0.62 : 0.5);
    VA.k = k;
    VA.ox = clamp(sx - fxp * k, W - IW * k, 0);
    VA.oy = clamp(sy - fyp * k, H - IH * k, 0);
  }

  /* ---------------- the incoming path, in screen space ---------------- */
  const MP = 220;
  const PX = new Float32Array(MP), PY = new Float32Array(MP), NX = new Float32Array(MP), NY = new Float32Array(MP);
  let TCx = 0, TCy = 0;
  function buildPath() {
    TCx = BX(TCX); TCy = BY(TCY);
    const p0 = portrait ? [-0.12 * W, -0.05 * H] : [-0.06 * W, -0.1 * H];
    const p1 = portrait ? [0.38 * W, 0.08 * H] : [0.24 * W, 0.04 * H];
    const p2 = portrait ? [TCx - 0.25 * W, TCy - 0.22 * H] : [TCx - 0.26 * W, TCy - 0.3 * H];
    const p3 = [TCx, TCy];
    for (let i = 0; i < MP; i++) {
      const t = i / (MP - 1), u = 1 - t;
      const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0];
      const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1];
      PX[i] = x; PY[i] = y;
    }
    for (let i = 0; i < MP; i++) {
      const a = Math.max(0, i - 1), b = Math.min(MP - 1, i + 1);
      const dx = PX[b] - PX[a], dy = PY[b] - PY[a], L = Math.hypot(dx, dy) || 1;
      NX[i] = -dy / L; NY[i] = dx / L;
    }
  }

  /* ---------------- the opening, in "hoy" image space ---------------- */
  const R = { x0: TCX, y0: TY0, x1: TCX, y1: TY1, r: 0 };
  function opening(p) {
    const e = easeIO(lin(TL.doors[0], TL.doors[1], p));
    const g = easeIO(lin(TL.room[0], TL.room[1], p));
    const hw = THW * e;
    R.x0 = lerp(TCX - hw, -60, g); R.x1 = lerp(TCX + hw, IW + 60, g);
    R.y0 = lerp(TY0, -60, g); R.y1 = lerp(TY1, IH + 60, g);
    R.r = lerp(Math.min(TR, hw), 0, g);
    return { e, g };
  }
  /* point at parameter f (0..1) around the opening's rounded perimeter, in screen space */
  const pt = [0, 0];
  function perimeter(f, out) {
    const x0 = BX(R.x0), x1 = BX(R.x1), y0 = BY(R.y0), y1 = BY(R.y1);
    const w = Math.max(0, x1 - x0), h = Math.max(0, y1 - y0), r = Math.min(R.r * VB.k, w / 2, h / 2);
    const sw = w - 2 * r, sh = h - 2 * r, arc = (Math.PI * r) / 2;
    const tot = 2 * sw + 2 * sh + 4 * arc || 1;
    let d = (f - Math.floor(f)) * tot, q;
    if (d < sw) { out[0] = x0 + r + d; out[1] = y0; return; } d -= sw;
    if (d < arc) { q = d / (r || 1) - Math.PI / 2; out[0] = x1 - r + Math.cos(q) * r; out[1] = y0 + r + Math.sin(q) * r; return; } d -= arc;
    if (d < sh) { out[0] = x1; out[1] = y0 + r + d; return; } d -= sh;
    if (d < arc) { q = d / (r || 1); out[0] = x1 - r + Math.cos(q) * r; out[1] = y1 - r + Math.sin(q) * r; return; } d -= arc;
    if (d < sw) { out[0] = x1 - r - d; out[1] = y1; return; } d -= sw;
    if (d < arc) { q = d / (r || 1) + Math.PI / 2; out[0] = x0 + r + Math.cos(q) * r; out[1] = y1 - r + Math.sin(q) * r; return; } d -= arc;
    if (d < sh) { out[0] = x0; out[1] = y1 - r - d; return; } d -= sh;
    q = d / (r || 1) + Math.PI; out[0] = x0 + r + Math.cos(q) * r; out[1] = y0 + r + Math.sin(q) * r;
  }

  /* ---------------- particles ---------------- */
  const LOOK = {
    1: { n: 1700, strands: 26, glow: 1 },
    2: { n: 2800, strands: 0, glow: 0.7 },
    3: { n: 1500, strands: 0, glow: 0 },
  }[style] || { n: 1700, strands: 26, glow: 1 };
  let NP = 0, PU, PL, PS, PPH, PF, PD, PZ;
  function seed() {
    NP = Math.round(LOOK.n * (portrait ? 0.6 : 1));
    PU = new Float32Array(NP); PL = new Float32Array(NP); PS = new Float32Array(NP);
    PPH = new Float32Array(NP); PF = new Float32Array(NP); PD = new Float32Array(NP); PZ = new Float32Array(NP);
    for (let i = 0; i < NP; i++) {
      const g = Math.random() + Math.random() + Math.random() - 1.5;
      PU[i] = Math.random();
      PL[i] = clamp(g / 1.5, -1, 1);
      PS[i] = 0.6 + Math.random() * 0.8;
      PPH[i] = Math.random() * TAU;
      PF[i] = Math.random();
      PD[i] = Math.random() * 0.4;
      PZ[i] = Math.random();
    }
  }
  function sprite(r, g, b) {
    const s = document.createElement("canvas"); s.width = s.height = 64;
    const x = s.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.22, `rgba(${r},${g},${b},.6)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return s;
  }
  const SPR = [sprite(130, 218, 255), sprite(80, 150, 255), sprite(235, 248, 255)];

  /* stream geometry at path parameter u, lane l in -1..1 */
  const sp = [0, 0];
  function streamAt(u, l, t, out) {
    const fi = clamp(u, 0, 1) * (MP - 1), i = Math.min(MP - 2, Math.floor(fi)), f = fi - i;
    const x = lerp(PX[i], PX[i + 1], f), y = lerp(PY[i], PY[i + 1], f);
    const base = Math.min(W, H);
    const w = base * lerp(0.018, 0.11, u);                 /* the stream opens as it travels */
    const tw = Math.cos(u * 9 + t * 0.9);
    const rip = base * 0.012 * Math.sin(u * 22 - t * 2.2);
    const off = l * w * (0.55 + 0.45 * tw) + rip;
    out[0] = x + NX[i] * off; out[1] = y + NY[i] * off;
    return tw;
  }

  function drawFX(p, t) {
    const c = cx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, W, H);
    const head = ss(TL.stream[0], TL.stream[1], p);
    if (head <= 0) return;
    const gath = lin(TL.gather[0], TL.gather[1], p);
    const { e, g } = opening(p);
    const fadeAll = 1 - ss(TL.room[0] + 0.04, TL.room[1], p);
    if (fadeAll <= 0) return;
    c.globalCompositeOperation = style === 3 ? "source-over" : "lighter";

    /* 1: light strands along the stream, fading as the particles gather */
    if (LOOK.strands) {
      const sa = (1 - ss(TL.gather[0], TL.gather[1] - 0.04, p)) * head;
      if (sa > 0.01) {
        const last = Math.floor(head * (MP - 1));
        c.lineWidth = 1;
        for (let s = 0; s < LOOK.strands; s++) {
          const l = (s / (LOOK.strands - 1)) * 2 - 1, core = Math.max(0, 1 - Math.abs(l) * 4);
          c.beginPath();
          for (let i = 0; i <= last; i += 2) {
            streamAt(i / (MP - 1), l, t, sp);
            if (i === 0) c.moveTo(sp[0], sp[1]); else c.lineTo(sp[0], sp[1]);
          }
          c.strokeStyle = `rgba(${core > 0.5 ? "200,236,255" : "90,170,255"},${((0.1 + core * 0.35) * sa).toFixed(3)})`;
          c.stroke();
        }
      }
    }

    /* the edge of the opening: a crisp line of light while the doors open and while the room appears */
    if (e > 0.001 && fadeAll > 0.01) {
      const x0 = BX(R.x0), x1 = BX(R.x1), y0 = BY(R.y0), y1 = BY(R.y1), r = Math.min(R.r * VB.k, (x1 - x0) / 2, (y1 - y0) / 2);
      c.beginPath();
      c.moveTo(x0 + r, y0); c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r);
      c.lineTo(x1, y1 - r); c.quadraticCurveTo(x1, y1, x1 - r, y1);
      c.lineTo(x0 + r, y1); c.quadraticCurveTo(x0, y1, x0, y1 - r);
      c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0);
      const la = (0.55 + 0.45 * (1 - e)) * fadeAll * (1 - g * 0.6);
      if (style !== 3) {
        c.strokeStyle = `rgba(80,170,255,${(0.18 * la).toFixed(3)})`; c.lineWidth = 7; c.stroke();
      }
      c.strokeStyle = `rgba(215,242,255,${(0.9 * la).toFixed(3)})`; c.lineWidth = style === 3 ? 2 : 1.4; c.stroke();
    }

    /* particles: stream, then the seam and the opening's edge */
    const flow = t * 0.07 + p * 1.4;
    const cell = 5;
    for (let i = 0; i < NP; i++) {
      let u = (PU[i] + flow * PS[i]) % 1;
      if (u > head) u = u * head;                       /* the stream is still arriving */
      const tw = streamAt(u, PL[i], t, sp);
      let x = sp[0], y = sp[1];
      const G = easeIO(clamp((gath - PD[i]) / 0.6, 0, 1));
      if (G > 0) {
        perimeter(PF[i] + (style === 2 ? t * 0.004 * PS[i] : 0), pt);
        const scat = g * (40 + 140 * PZ[i]);           /* the edge scatters as the room opens */
        const ox = pt[0] - TCx, oy = pt[1] - TCy, ol = Math.hypot(ox, oy) || 1;
        x = lerp(x, pt[0] + (ox / ol) * scat, G);
        y = lerp(y, pt[1] + (oy / ol) * scat, G);
      }
      const twinkle = 0.55 + 0.45 * Math.sin(t * 3 + PPH[i]);
      let a = (0.35 + 0.65 * twinkle) * fadeAll * (G > 0 ? lerp(1, 1 - g, G) : 1) * ss(0, 0.04, u + G);
      if (a < 0.02) continue;
      const depth = (tw + 1) * 0.5;
      if (style === 3) {
        /* square pixels on a grid, crisp */
        const gx = Math.round(x / cell) * cell, gy = Math.round(y / cell) * cell;
        const sz = PZ[i] > 0.82 ? 4 : PZ[i] > 0.4 ? 3 : 2;
        c.globalAlpha = Math.min(1, a);
        c.fillStyle = PZ[i] > 0.9 ? "#f2fbff" : PZ[i] > 0.5 ? "#6fd0ff" : "#3d8bff";
        c.fillRect(gx - sz / 2, gy - sz / 2, sz, sz);
      } else if (style === 2) {
        /* stardust: a short streak along the direction of travel */
        const fi = Math.min(MP - 2, Math.floor(clamp(u, 0, 1) * (MP - 1)));
        let dx = PX[fi + 1] - PX[fi], dy = PY[fi + 1] - PY[fi];
        const dl = Math.hypot(dx, dy) || 1;
        const len = (3 + 9 * PZ[i]) * (1 - G);
        dx = (dx / dl) * len; dy = (dy / dl) * len;
        c.globalAlpha = Math.min(1, a * (0.6 + 0.4 * depth));
        c.strokeStyle = PZ[i] > 0.85 ? "#ffffff" : "#9fdcff";
        c.lineWidth = 0.7 + PZ[i] * 0.9;
        c.beginPath(); c.moveTo(x - dx, y - dy); c.lineTo(x + 0.01, y + 0.01); c.stroke();
        if (PZ[i] > 0.93) { const rr = 3 + 4 * twinkle; c.drawImage(SPR[2], x - rr, y - rr, rr * 2, rr * 2); }
      } else {
        /* glowing dots riding the ribbon */
        const rr = (1.2 + 2.2 * depth * PZ[i] + G * 0.8) * (0.9 + 0.2 * twinkle);
        c.globalAlpha = Math.min(1, a * (0.5 + 0.5 * depth));
        c.drawImage(SPR[PZ[i] > 0.8 || G > 0.6 ? 2 : u < 0.5 ? 0 : 1], x - rr, y - rr, rr * 2, rr * 2);
      }
    }
    c.globalAlpha = 1;
  }

  /* ---------------- frame orchestration ---------------- */
  let pT = 0, pS = 0, tLast = 0, raf = 0, visible = true;
  function readScroll() {
    const r = hero.getBoundingClientRect();
    const len = r.height - H;
    pT = len > 0 ? clamp(-r.top / len, 0, 1) : 1;
  }
  const place = (node, v) => { node.style.transform = `translate(${v.ox.toFixed(2)}px,${v.oy.toFixed(2)}px) scale(${v.k.toFixed(5)})`; };

  function apply(p, t) {
    viewA(p);
    place(imgA, VA);
    place(imgB, VB);
    const { e } = opening(p);
    if (e <= 0.0005) imgB.style.visibility = "hidden";
    else {
      imgB.style.visibility = "visible";
      const top = Math.max(0, R.y0), left = Math.max(0, R.x0), right = Math.max(0, IW - R.x1), bottom = Math.max(0, IH - R.y1);
      imgB.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${R.r.toFixed(1)}px)`;
    }
    imgA.style.opacity = (1 - ss(TL.room[0] + 0.1, TL.room[1] + 0.04, p)).toFixed(3);

    const [s0x, s0y, s1x, s1y] = C.screen;
    const sw = ss(TL.sweep[0], TL.sweep[1], p);
    sweep.style.transform = `translate(${BX(s0x).toFixed(1)}px,${BY(s0y).toFixed(1)}px)`;
    sweep.style.width = ((s1x - s0x) * VB.k).toFixed(1) + "px";
    sweep.style.height = ((s1y - s0y) * VB.k).toFixed(1) + "px";
    sweep.style.opacity = sw > 0 && sw < 1 ? "1" : "0";
    band.style.top = (-30 + 160 * sw).toFixed(1) + "%";

    const aOut = ss(TL.copyA[0], TL.copyA[1], p), bIn = ss(TL.copyB[0], TL.copyB[1], p);
    copyA.style.opacity = (1 - aOut).toFixed(3);
    copyA.style.transform = `translateY(${(-12 * aOut).toFixed(2)}px)`;
    copyA.style.visibility = aOut >= 1 ? "hidden" : "visible";
    copyB.style.opacity = bIn.toFixed(3);
    copyB.style.transform = `translateY(${(12 * (1 - bIn)).toFixed(2)}px)`;
    copyB.style.pointerEvents = bIn > 0.6 ? "auto" : "none";
    stage.style.setProperty("--scrim", (0.35 + 0.65 * Math.max(1 - aOut, bIn)).toFixed(3));

    if (!reduced) drawFX(p, t);
  }

  function frame(now) {
    raf = 0;
    const t = now / 1000, dt = Math.min(0.05, tLast ? t - tLast : 0.016);
    tLast = t;
    readScroll();
    pS += (pT - pS) * (1 - Math.exp(-dt * 8));
    if (Math.abs(pT - pS) < 0.0003) pS = pT;
    apply(pS, t);
    if (visible && alive) raf = requestAnimationFrame(frame);
  }
  const start = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    const was = portrait;
    portrait = W / H < 0.9;
    stage.classList.toggle("tall", portrait);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
    viewB();
    buildPath();
    if (!NP || was !== portrait) seed();
  }

  function onFocus() {
    if (reduced || pT > 0.9) return;
    const r = hero.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + (r.height - H), behavior: "auto" });
  }
  function onResize() { resize(); apply(reduced ? 1 : pS, performance.now() / 1000); }

  function init() {
    if (!alive) return;
    resize();
    ctas.forEach((a) => a.addEventListener("focus", onFocus));
    window.addEventListener("resize", onResize);
    if (reduced) { pS = pT = 1; apply(1, 0); stage.classList.add("ready"); return; }
    readScroll(); pS = pT;
    apply(pS, performance.now() / 1000);
    stage.classList.add("ready");
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "80px" });
      io.observe(hero);
    }
    start();
  }

  const ready = [imgA, imgB].map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()));
  Promise.all([document.fonts ? document.fonts.ready : null, ...ready]).then(init);

  return function unmount() {
    alive = false;
    visible = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (io) io.disconnect();
    window.removeEventListener("resize", onResize);
    ctas.forEach((a) => a.removeEventListener("focus", onFocus));
    stage.classList.remove("ready", "tall");
    imgB.style.clipPath = "";
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.clearRect(0, 0, fx.width, fx.height);
  };
}
