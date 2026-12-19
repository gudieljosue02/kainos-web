import { ss, clamp, TAU } from "./scan.js";
import { ui, UIW, UIH, paintUIBase, paintUI, buildScanAssets } from "./ui.js";

/* =====================================================================
   Kainos hero, "Ayer y Hoy": the transition layer.
   The scene comes from images (an old ultrasound in a dark room, then a
   tablet). Everything here is described in the pixel space of the
   background image (window.KAINOS_SCENE), so new images only need new
   coordinates. On scroll a glowing ribbon of particles leaves the old
   screen, sweeps through the room, part of it gathers into the tablet,
   and Alethia's app boots on the tablet screen in perspective.
   ===================================================================== */

const C = window.KAINOS_SCENE;
const [IW, IH] = C.size;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hero = document.getElementById("inicio");
const stage = document.getElementById("stage");
const plate = document.getElementById("plate");
const fx = document.getElementById("fx");
const cx = fx.getContext("2d");
const device = document.getElementById("device");
const tabImg = document.getElementById("tablet-img");
const glow = document.getElementById("tab-glow");
const copyA = document.getElementById("copy-a");
const copyB = document.getElementById("copy-b");
const ctas = Array.from(copyB.querySelectorAll("a"));

const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* ---------------- layers ---------------- */
plate.src = C.plate;
plate.width = IW; plate.height = IH;
if (C.tablet) {
  tabImg.src = C.tablet.src;
  device.style.display = "none";
} else {
  tabImg.style.display = "none";
}
ui.id = "app";
ui.setAttribute("aria-hidden", "true");
stage.insertBefore(ui, fx);

/* square to quad homography as a CSS matrix3d (element w x h, quad TL TR BR BL) */
function quadMatrix(w, h, q) {
  const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / den, hh = (dx1 * dy3 - dx3 * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / h},${e / h},0,${hh / h},0,0,1,0,${x0},${y0},0,1)`;
}

/* ---------------- view: how the image covers the stage ---------------- */
let W = 1, H = 1, dpr = 1, portrait = false;
const V = { k: 1, ox: 0, oy: 0 };
function view(p) {
  const base = Math.max(W / IW, H / IH);
  let k = base * lerp(1.08, 1.0, easeOut(ss(0, 0.72, p)));
  let fxp, fyp, sx, sy;
  if (portrait) {
    /* on a phone the frame pans from the cart to the tablet, and may pull back
       below "cover" so the whole tablet fits; the plate's edges fade into the night */
    const f = ss(0.2, 0.62, p);
    fxp = lerp(C.focusStart[0], C.focusEnd[0], f); fyp = lerp(C.focusStart[1], C.focusEnd[1], f);
    const bx = C.body.map((q) => q[0]), tabW = Math.max(...bx) - Math.min(...bx);
    const kFit = (W * 0.94) / tabW;
    k = lerp(base, Math.min(base, kFit), f);
    sx = W * 0.5; sy = H * lerp(0.66, 0.72, f);
    V.k = k;
    V.ox = IW * k >= W ? clamp(sx - fxp * k, W - IW * k, 0) : (W - IW * k) / 2;
    V.oy = IH * k >= H ? clamp(sy - fyp * k, H - IH * k, 0) : sy - fyp * k;
    return;
  } else {
    fxp = lerp(IW * 0.4, IW * 0.5, ss(0.05, 0.6, p)); fyp = lerp(IH * 0.56, IH * 0.5, ss(0.05, 0.6, p));
    sx = W * 0.5; sy = H * 0.5;
  }
  V.k = k;
  V.ox = clamp(sx - fxp * k, W - IW * k, 0);
  V.oy = clamp(sy - fyp * k, H - IH * k, 0);
}
const SX = (x) => x * V.k + V.ox, SY = (y) => y * V.k + V.oy;
const mapQ = (q) => q.map(([x, y]) => [SX(x), SY(y)]);

/* ---------------- the ribbon's path, sampled in image space ---------------- */
const MP = 300;
const P = [], T = [], Nn = [];
(function samplePath() {
  const pts = C.path;
  const cr = (p0, p1, p2, p3, t) => {
    const t2 = t * t, t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  };
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < 40; j++) { const t = j / 40; dense.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]); }
  }
  dense.push(pts[pts.length - 1]);
  const len = [0];
  for (let i = 1; i < dense.length; i++) len.push(len[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  const total = len[len.length - 1];
  let j = 0;
  for (let i = 0; i < MP; i++) {
    const L = (i / (MP - 1)) * total;
    while (j < len.length - 2 && len[j + 1] < L) j++;
    const f = (L - len[j]) / Math.max(1e-6, len[j + 1] - len[j]);
    P.push([lerp(dense[j][0], dense[j + 1][0], f), lerp(dense[j][1], dense[j + 1][1], f)]);
  }
  for (let i = 0; i < MP; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(MP - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    T.push([dx / L, dy / L]); Nn.push([-dy / L, dx / L]);
  }
})();

/* the ribbon swells where it passes closest to the viewer */
const near = (u) => 0.75 + 0.55 * Math.exp(-Math.pow((u - (C.nearest || 0.42)) / 0.22, 2));

/* ---------------- sprites ---------------- */
function sprite(r, g, b) {
  const s = document.createElement("canvas"); s.width = s.height = 64;
  const x = s.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.25, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return s;
}
const SP = [sprite(120, 214, 255), sprite(66, 140, 255), sprite(225, 246, 255)];
const colorAt = (u) => (u < 0.38 ? 0 : 1);

/* ---------------- particles ---------------- */
let S = 30, NSP = 1500, NAS = 1300;
const sp = [], as = [];
function seedParticles() {
  sp.length = 0; as.length = 0;
  for (let i = 0; i < NSP; i++) {
    const g = Math.random() + Math.random() + Math.random() - 1.5;
    sp.push({ u: Math.random(), r: Math.abs(g) * 1.1 + 0.08, a: Math.random() * TAU, v: 0.003 + Math.random() * 0.01, ph: Math.random() * TAU, z: Math.random() });
  }
  /* targets on the tablet: its outline first, then a halftone fill of the screen */
  const B = C.body, Sq = C.screen;
  const edge = [];
  const nEdge = Math.round(NAS * 0.55);
  const per = [];
  let tot = 0;
  for (let i = 0; i < 4; i++) { const a = B[i], b = B[(i + 1) % 4]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); per.push(L); tot += L; }
  for (let i = 0; i < nEdge; i++) {
    let d = (i / nEdge) * tot, e = 0;
    while (d > per[e]) { d -= per[e]; e++; }
    const a = B[e], b = B[(e + 1) % 4], f = d / per[e];
    edge.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), 0]);
  }
  const rest = NAS - nEdge, nx = Math.max(1, Math.round(Math.sqrt(rest * 1.5))), ny = Math.ceil(rest / nx);
  for (let i = 0; i < rest; i++) {
    const u = ((i % nx) + 0.5) / nx, v = (((i / nx) | 0) + 0.5) / ny;
    const top = [lerp(Sq[0][0], Sq[1][0], u), lerp(Sq[0][1], Sq[1][1], u)];
    const bot = [lerp(Sq[3][0], Sq[2][0], u), lerp(Sq[3][1], Sq[2][1], u)];
    edge.push([lerp(top[0], bot[0], v), lerp(top[1], bot[1], v), 1]);
  }
  edge.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const xs = edge.map((e) => e[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const [ua, ub] = C.handoff || [0.34, 0.6];
  for (let i = 0; i < NAS; i++) {
    as.push({ u: ua + (i / NAS) * (ub - ua) + (Math.random() - 0.5) * 0.02, sv: Math.random() * 2 - 1, t: edge[i], d: (edge[i][0] - x0) / Math.max(1, x1 - x0) });
  }
}

/* a point of the ribbon: image space in, stage pixels out */
const out = [0, 0];
function ribbon(u, sv, st) {
  const fi = clamp(u, 0, 1) * (MP - 1), i = Math.min(MP - 2, Math.floor(fi)), f = fi - i;
  const px = lerp(P[i][0], P[i + 1][0], f), py = lerp(P[i][1], P[i + 1][1], f);
  const n = Nn[i];
  const env = ss(0, 0.08, u), nr = near(u);
  const w = st.w * env * nr * (0.68 + 0.32 * Math.sin(u * 9 - st.phi * 0.5));
  const th = u * 2.6 * TAU + st.phi * 0.35;
  const rip = st.amp * env * nr * Math.sin(u * 7 * TAU - st.phi) * (1 + 0.3 * sv);
  const off = sv * w * Math.cos(th) + rip;
  out[0] = SX(px + n[0] * off); out[1] = SY(py + n[1] * off);
  return sv * Math.sin(th);
}

function drawFX(p, t) {
  const c = cx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, W, H);
  c.globalCompositeOperation = "lighter";
  const rev = ss(0.1, 0.42, p), g = ss(0.12, 0.42, p);
  if (rev <= 0) return;
  const st = { phi: p * 24 + t * 0.7, w: (C.width || 70) * (0.35 + 0.65 * g), amp: (C.ripple || 16) * (0.3 + 0.7 * g) };
  const kk = V.k;
  const last = Math.floor(rev * (MP - 1));

  /* haze along the spine */
  c.lineCap = "round"; c.lineJoin = "round";
  for (const [lw, al] of [[46, 0.035], [18, 0.06], [5, 0.12]]) {
    c.beginPath();
    for (let i = 0; i <= last; i += 2) { const x = SX(P[i][0]), y = SY(P[i][1]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.strokeStyle = `rgba(52,128,255,${al * g})`; c.lineWidth = lw * kk * near(0.4); c.stroke();
  }

  /* strands, drawn in short runs so brightness can follow depth */
  const run = 10;
  c.lineWidth = Math.max(0.6, 0.9 * kk);
  for (let s = 0; s < S; s++) {
    const sv = (s / (S - 1)) * 2 - 1, core = Math.max(0, 1 - Math.abs(sv) * 5);
    for (let i0 = 0; i0 < last; i0 += run) {
      const i1 = Math.min(last, i0 + run);
      c.beginPath();
      let zsum = 0;
      for (let i = i0; i <= i1; i++) { const z = ribbon(i / (MP - 1), sv, st); zsum += z; i === i0 ? c.moveTo(out[0], out[1]) : c.lineTo(out[0], out[1]); }
      const depth = (zsum / (i1 - i0 + 1) + 1) * 0.5, u = i0 / (MP - 1);
      const a = (0.05 + 0.2 * depth + core * 0.35) * (0.3 + 0.7 * g);
      c.strokeStyle = u < 0.38 ? `rgba(110,205,255,${a})` : `rgba(70,140,255,${a})`;
      c.stroke();
    }
  }

  /* dots riding the strands */
  for (let s = 0; s < S; s += 2) {
    const sv = (s / (S - 1)) * 2 - 1, core = Math.max(0, 1 - Math.abs(sv) * 5);
    for (let i = (s % 3); i <= last; i += 3) {
      const u = i / (MP - 1);
      const z = ribbon(u, sv, st), depth = (z + 1) * 0.5;
      const head = rev < 1 ? ss(rev - 0.04, rev, u) : 0;
      const r = (1.4 + 2.6 * depth + core * 2 + head * 5) * kk * near(u);
      c.globalAlpha = Math.min(1, (0.18 + 0.5 * depth + core * 0.4) * (0.35 + 0.65 * g) + head * 0.6);
      c.drawImage(SP[head > 0.3 || core > 0.6 ? 2 : colorAt(u)], out[0] - r, out[1] - r, 2 * r, 2 * r);
    }
  }

  /* loose sparkles drifting with the current */
  for (let i = 0; i < NSP; i++) {
    const o = sp[i], u = (o.u + t * o.v + p * 0.25) % 1;
    if (u > rev) continue;
    const fi = u * (MP - 1), j = Math.floor(fi), n = Nn[j];
    const ang = o.a + t * 0.4, rad = o.r * (C.width || 70) * (0.4 + g) * near(u);
    const off = Math.cos(ang) * rad;
    const x = SX(P[j][0] + n[0] * off + T[j][0] * Math.sin(ang) * rad * 0.3), y = SY(P[j][1] + n[1] * off + T[j][1] * Math.sin(ang) * rad * 0.3);
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + o.ph);
    const r = (0.8 + 2.2 * tw * o.z) * kk * near(u);
    c.globalAlpha = (0.2 + 0.8 * tw) * g * ss(0, 0.1, u);
    c.drawImage(SP[tw > 0.85 ? 2 : colorAt(u)], x - r, y - r, 2 * r, 2 * r);
  }

  /* the hand-off: particles leave the ribbon and become the tablet */
  const q = clamp((p - 0.44) / 0.24, 0, 1), fade = ss(0.64, 0.75, p);
  if (fade < 1) {
    for (let i = 0; i < NAS; i++) {
      const o = as[i];
      if (o.u > rev) continue;
      const z = ribbon(o.u, o.sv, st);
      const e = easeIO(clamp((q - 0.5 * o.d) / 0.5, 0, 1));
      const x = lerp(out[0], SX(o.t[0]), e), y = lerp(out[1], SY(o.t[1]), e);
      const r = lerp(1.6 + 2 * (z + 1) * 0.5, o.t[2] ? 1.3 : 1.8, e) * kk;
      c.globalAlpha = lerp((0.2 + 0.35 * (z + 1) * 0.5) * g, o.t[2] ? 0.45 : 0.95, e) * (1 - fade);
      c.drawImage(SP[e > 0.6 ? 2 : 1], x - r, y - r, 2 * r, 2 * r);
    }
  }
  c.globalAlpha = 1;
}

/* ---------------- frame orchestration ---------------- */
let pT = 0, pS = 0, tLast = 0, raf = 0, visible = true, uiQ = -1, ready = false;

function readScroll() {
  const r = hero.getBoundingClientRect();
  const len = r.height - H;
  pT = len > 0 ? clamp(-r.top / len, 0, 1) : 1;
}

function apply(p, t) {
  view(p);
  plate.style.transform = `translate(${V.ox.toFixed(2)}px,${V.oy.toFixed(2)}px) scale(${V.k.toFixed(5)})`;

  const aOut = ss(0.07, 0.2, p), bIn = ss(0.24, 0.36, p);
  copyA.style.opacity = (1 - aOut).toFixed(3);
  copyA.style.transform = `translateY(${(-12 * aOut).toFixed(2)}px)`;
  copyA.style.visibility = aOut >= 1 ? "hidden" : "visible";
  copyB.style.opacity = bIn.toFixed(3);
  copyB.style.transform = `translateY(${(12 * (1 - bIn)).toFixed(2)}px)`;
  copyB.style.pointerEvents = bIn > 0.6 ? "auto" : "none";

  /* the tablet materializes where its particles land, then the app boots */
  const tA = ss(0.6, 0.71, p);
  const body = mapQ(C.body), scr = mapQ(C.screen);
  if (C.tablet) {
    const [x, y, w, h] = C.tablet.rect;
    tabImg.style.transform = `translate(${SX(x).toFixed(2)}px,${SY(y).toFixed(2)}px) scale(${(V.k * w / tabImg.naturalWidth || V.k).toFixed(5)})`;
    tabImg.style.opacity = tA.toFixed(3);
  } else {
    device.style.transform = quadMatrix(1000, 680, body);
    device.style.opacity = tA.toFixed(3);
  }
  ui.style.transform = quadMatrix(UIW, UIH, scr);
  ui.style.opacity = (tA * ss(0.62, 0.72, p)).toFixed(3);
  const cxm = (body[2][0] + body[3][0]) / 2, cym = (body[2][1] + body[3][1]) / 2, bw = Math.hypot(body[2][0] - body[3][0], body[2][1] - body[3][1]);
  glow.style.transform = `translate(${(cxm - bw * 0.7).toFixed(1)}px,${(cym - bw * 0.16).toFixed(1)}px)`;
  glow.style.width = (bw * 1.4).toFixed(1) + "px"; glow.style.height = (bw * 0.34).toFixed(1) + "px";
  glow.style.opacity = (0.9 * ss(0.68, 0.86, p)).toFixed(3);

  const d = clamp((p - 0.68) / 0.26, 0, 1), dq = Math.round(d * 300) / 300;
  if (ready && dq !== uiQ) { uiQ = dq; paintUI(dq); }

  drawFX(p, t);
}

function frame(now) {
  raf = 0;
  const t = now / 1000, dt = Math.min(0.05, tLast ? t - tLast : 0.016);
  tLast = t;
  readScroll();
  pS += (pT - pS) * (1 - Math.exp(-dt * 7));
  if (Math.abs(pT - pS) < 0.0003) pS = pT;
  apply(pS, t);
  if (visible) raf = requestAnimationFrame(frame);
}
const start = () => { if (!raf) raf = requestAnimationFrame(frame); };

function resize() {
  W = stage.clientWidth; H = stage.clientHeight;
  portrait = W / H < 0.9;
  dpr = Math.min(window.devicePixelRatio || 1, portrait ? 1.75 : 2);
  fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
  const nS = portrait ? 20 : 30, nSP = portrait ? 800 : 1500, nAS = portrait ? 900 : 1300;
  if (nS !== S || nSP !== NSP || nAS !== NAS || !as.length) { S = nS; NSP = nSP; NAS = nAS; seedParticles(); }
}

ctas.forEach((el) => el.addEventListener("focus", () => {
  if (reduced || pT > 0.9) return;
  const r = hero.getBoundingClientRect();
  window.scrollTo({ top: window.scrollY + r.top + (r.height - H), behavior: "auto" });
}));

function init() {
  resize();
  paintUIBase();
  paintUI(0);
  setTimeout(() => {
    buildScanAssets();
    ready = true; uiQ = -1;
    if (reduced) apply(1, 0);
  }, 40);
  window.addEventListener("resize", () => { resize(); if (reduced) apply(1, 0); });
  if (reduced) { pS = pT = 1; apply(1, 0); return; }
  readScroll(); pS = pT;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "80px" }).observe(hero);
  }
  start();
}

const imgReady = plate.decode ? plate.decode().catch(() => {}) : Promise.resolve();
Promise.all([document.fonts ? document.fonts.ready : null, imgReady]).then(init);
