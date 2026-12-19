const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

/* =====================================================================
   Kainos hero, "Ayer y Hoy", built on two photographs of the same room.
   "ayer": a close shot of the old cart ultrasound.
   "hoy":  a wider shot of that room with the Alethia tablet in front.
   Everything lives in the pixel space of "hoy" (B space). The "ayer"
   photo is registered into it by matching the old monitor in both
   shots, so one virtual camera can pull back from the old machine to
   the tablet. On scroll a glowing ribbon of particles leaves the old
   screen, part of it draws the tablet, and the tablet comes into focus.
   ===================================================================== */

const C = window.KAINOS_SCENE;
const [IW, IH] = C.size;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hero = document.getElementById("inicio");
const stage = document.getElementById("stage");
const imgA = document.getElementById("ayer");
const imgBb = document.getElementById("hoy-blur");
const imgB = document.getElementById("hoy");
const sweep = document.getElementById("sweep");
const band = sweep.firstElementChild;
const fx = document.getElementById("fx");
const cx = fx.getContext("2d");
const copyA = document.getElementById("copy-a");
const copyB = document.getElementById("copy-b");
const ctas = Array.from(copyB.querySelectorAll("a"));

const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const M = C.match;                                   /* ayer space -> hoy space */
const [TX0, TY0, TX1, TY1] = C.tablet;
const TR = C.tabletRadius || 40;

/* ---------------- language ---------------- */
let lang = "es";
function setLang(l) {
  lang = l;
  document.documentElement.lang = l;
  imgB.src = C.hoy[l];
  document.querySelectorAll("[data-en]").forEach((el) => {
    if (!el.dataset.es) el.dataset.es = el.innerHTML;
    el.innerHTML = l === "en" ? el.dataset.en : el.dataset.es;
  });
  document.querySelectorAll(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === l)));
  try { localStorage.setItem("kainos-lang", l); } catch (e) {}
}
document.querySelectorAll(".lang button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

/* ---------------- images ---------------- */
imgA.src = C.ayer; imgA.width = IW; imgA.height = IH;
imgBb.src = C.hoy.es; imgBb.width = IW; imgBb.height = IH;
imgB.width = IW; imgB.height = IH;
let saved = null;
try { saved = localStorage.getItem("kainos-lang"); } catch (e) {}
setLang(saved === "en" ? "en" : "es");

/* ---------------- camera ---------------- */
let W = 1, H = 1, dpr = 1, portrait = false;
const V = { k: 1, ox: 0, oy: 0 };
const SX = (x) => x * V.k + V.ox, SY = (y) => y * V.k + V.oy;

function camera(p) {
  const cover = Math.max(W / IW, H / IH);
  const cam = portrait ? C.camera.tall : C.camera.wide;
  const e = easeIO(ss(cam.move[0], cam.move[1], p));
  const a = cam.start, b = cam.end;
  const k = cover * Math.exp(lerp(Math.log(a.k), Math.log(b.k), e));
  const fxp = lerp(a.c[0], b.c[0], e), fyp = lerp(a.c[1], b.c[1], e);
  const sx = lerp(a.s[0], b.s[0], e) * W, sy = lerp(a.s[1], b.s[1], e) * H;
  V.k = k * lerp(1.04, 1, ss(0, cam.move[0] + 0.02, p));   /* a breath of push-in while we wait on the old machine */
  V.ox = sx - fxp * V.k;
  V.oy = sy - fyp * V.k;
}

/* ---------------- the ribbon path, sampled in hoy space ---------------- */
const MP = 300;
const P = [], Nn = [], Tg = [];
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
    Tg.push([dx / L, dy / L]); Nn.push([-dy / L, dx / L]);
  }
})();
const near = (u) => 0.75 + 0.55 * Math.exp(-Math.pow((u - (C.nearest || 0.4)) / 0.22, 2));

/* inside the tablet's rounded body (hoy space): the ribbon passes behind it once it is solid */
function inTablet(x, y) {
  if (x < TX0 || x > TX1 || y < TY0 || y > TY1) return 0;
  const qx = Math.max(TX0 + TR - x, 0, x - (TX1 - TR)), qy = Math.max(TY0 + TR - y, 0, y - (TY1 - TR));
  return qx * qx + qy * qy <= TR * TR ? 1 : 0;
}

/* ---------------- sprites ---------------- */
function sprite(r, g, b) {
  const s = document.createElement("canvas"); s.width = s.height = 64;
  const x = s.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${r},${g},${b},1)`); gr.addColorStop(0.25, `rgba(${r},${g},${b},.55)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return s;
}
const SP = [sprite(120, 214, 255), sprite(66, 140, 255), sprite(225, 246, 255)];
const colorAt = (u) => (u < 0.4 ? 0 : 1);

/* ---------------- particles ---------------- */
let S = 30, NSP = 1500, NAS = 1300;
const sp = [], as = [];
function seedParticles() {
  sp.length = 0; as.length = 0;
  for (let i = 0; i < NSP; i++) {
    const g = Math.random() + Math.random() + Math.random() - 1.5;
    sp.push({ u: Math.random(), r: Math.abs(g) * 1.1 + 0.08, a: Math.random() * TAU, v: 0.003 + Math.random() * 0.01, ph: Math.random() * TAU, z: Math.random() });
  }
  /* targets: the tablet's rounded outline, then a halftone fill of its screen */
  const tgt = [];
  const nEdge = Math.round(NAS * 0.55);
  const w = TX1 - TX0, h = TY1 - TY0, sw = w - 2 * TR, sh = h - 2 * TR, arc = Math.PI * TR / 2;
  const per = 2 * sw + 2 * sh + 4 * arc;
  for (let i = 0; i < nEdge; i++) {
    let d = (i + 0.5) / nEdge * per, x, y, q;
    if (d < sw) { x = TX0 + TR + d; y = TY0; }
    else if ((d -= sw) < arc) { q = d / TR - Math.PI / 2; x = TX1 - TR + Math.cos(q) * TR; y = TY0 + TR + Math.sin(q) * TR; }
    else if ((d -= arc) < sh) { x = TX1; y = TY0 + TR + d; }
    else if ((d -= sh) < arc) { q = d / TR; x = TX1 - TR + Math.cos(q) * TR; y = TY1 - TR + Math.sin(q) * TR; }
    else if ((d -= arc) < sw) { x = TX1 - TR - d; y = TY1; }
    else if ((d -= sw) < arc) { q = d / TR + Math.PI / 2; x = TX0 + TR + Math.cos(q) * TR; y = TY1 - TR + Math.sin(q) * TR; }
    else if ((d -= arc) < sh) { x = TX0; y = TY1 - TR - d; }
    else { d -= sh; q = d / TR + Math.PI; x = TX0 + TR + Math.cos(q) * TR; y = TY0 + TR + Math.sin(q) * TR; }
    tgt.push([x, y, 0]);
  }
  const [s0x, s0y, s1x, s1y] = C.screen;
  const rest = NAS - nEdge, nx = Math.max(1, Math.round(Math.sqrt(rest * (s1x - s0x) / (s1y - s0y)))), ny = Math.ceil(rest / nx);
  for (let i = 0; i < rest; i++) tgt.push([s0x + ((i % nx) + 0.5) / nx * (s1x - s0x), s0y + (((i / nx) | 0) + 0.5) / ny * (s1y - s0y), 1]);
  tgt.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const [ua, ub] = C.handoff;
  for (let i = 0; i < NAS; i++) as.push({ u: ua + (i / NAS) * (ub - ua) + (Math.random() - 0.5) * 0.02, sv: Math.random() * 2 - 1, t: tgt[i], d: (tgt[i][0] - TX0) / (TX1 - TX0) });
}

/* a point of the ribbon in hoy space, written to rb[0..1]; returns depth -1..1 */
const rb = [0, 0];
function ribbon(u, sv, st) {
  const fi = clamp(u, 0, 1) * (MP - 1), i = Math.min(MP - 2, Math.floor(fi)), f = fi - i;
  const px = lerp(P[i][0], P[i + 1][0], f), py = lerp(P[i][1], P[i + 1][1], f);
  const n = Nn[i];
  const env = ss(0, 0.07, u), nr = near(u);
  const w = st.w * env * nr * (0.68 + 0.32 * Math.sin(u * 9 - st.phi * 0.5));
  const th = u * 2.6 * TAU + st.phi * 0.35;
  const rip = st.amp * env * nr * Math.sin(u * 7 * TAU - st.phi) * (1 + 0.3 * sv);
  const off = sv * w * Math.cos(th) + rip;
  rb[0] = px + n[0] * off; rb[1] = py + n[1] * off;
  return sv * Math.sin(th);
}

function drawFX(p, t, solid) {
  const c = cx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.globalCompositeOperation = "source-over";
  c.clearRect(0, 0, W, H);
  const rev = ss(0.12, 0.42, p), g = ss(0.14, 0.42, p);
  if (rev <= 0) return;
  c.globalCompositeOperation = "lighter";
  const st = { phi: p * 24 + t * 0.7, w: C.width * (0.35 + 0.65 * g), amp: C.ripple * (0.3 + 0.7 * g) };
  const kk = V.k, last = Math.floor(rev * (MP - 1));
  const hide = (x, y) => 1 - solid * inTablet(x, y);

  /* haze along the spine */
  c.lineCap = "round"; c.lineJoin = "round";
  for (const [lw, al] of [[46, 0.035], [18, 0.06], [5, 0.12]]) {
    c.strokeStyle = `rgba(52,128,255,${al * g})`; c.lineWidth = lw * kk;
    let open = false;
    c.beginPath();
    for (let i = 0; i <= last; i += 2) {
      const vis = hide(P[i][0], P[i][1]) > 0.5;
      if (vis) { open ? c.lineTo(SX(P[i][0]), SY(P[i][1])) : c.moveTo(SX(P[i][0]), SY(P[i][1])); open = true; } else open = false;
    }
    c.stroke();
  }

  /* strands in short runs so brightness can follow depth */
  const run = 10;
  c.lineWidth = Math.max(0.6, 1.1 * kk);
  for (let s = 0; s < S; s++) {
    const sv = (s / (S - 1)) * 2 - 1, core = Math.max(0, 1 - Math.abs(sv) * 5);
    for (let i0 = 0; i0 < last; i0 += run) {
      const i1 = Math.min(last, i0 + run);
      const mid = P[(i0 + i1) >> 1], vis = hide(mid[0], mid[1]);
      if (vis <= 0) continue;
      c.beginPath();
      let zsum = 0;
      for (let i = i0; i <= i1; i++) { zsum += ribbon(i / (MP - 1), sv, st); const x = SX(rb[0]), y = SY(rb[1]); i === i0 ? c.moveTo(x, y) : c.lineTo(x, y); }
      const depth = (zsum / (i1 - i0 + 1) + 1) * 0.5, u = i0 / (MP - 1);
      const a = (0.05 + 0.2 * depth + core * 0.35) * (0.3 + 0.7 * g) * vis;
      c.strokeStyle = u < 0.4 ? `rgba(110,205,255,${a})` : `rgba(70,140,255,${a})`;
      c.stroke();
    }
  }

  /* dots riding the strands */
  for (let s = 0; s < S; s += 2) {
    const sv = (s / (S - 1)) * 2 - 1, core = Math.max(0, 1 - Math.abs(sv) * 5);
    for (let i = s % 3; i <= last; i += 3) {
      const u = i / (MP - 1);
      const z = ribbon(u, sv, st), depth = (z + 1) * 0.5;
      const vis = hide(rb[0], rb[1]);
      if (vis <= 0) continue;
      const head = rev < 1 ? ss(rev - 0.04, rev, u) : 0;
      const r = (1.4 + 2.6 * depth + core * 2 + head * 5) * kk * near(u);
      c.globalAlpha = Math.min(1, (0.18 + 0.5 * depth + core * 0.4) * (0.35 + 0.65 * g) + head * 0.6) * vis;
      c.drawImage(SP[head > 0.3 || core > 0.6 ? 2 : colorAt(u)], SX(rb[0]) - r, SY(rb[1]) - r, 2 * r, 2 * r);
    }
  }

  /* loose sparkles drifting with the current */
  for (let i = 0; i < NSP; i++) {
    const o = sp[i], u = (o.u + t * o.v + p * 0.25) % 1;
    if (u > rev) continue;
    const j = Math.floor(u * (MP - 1)), n = Nn[j], tg = Tg[j];
    const ang = o.a + t * 0.4, rad = o.r * C.width * (0.4 + g) * near(u);
    const x = P[j][0] + n[0] * Math.cos(ang) * rad + tg[0] * Math.sin(ang) * rad * 0.3;
    const y = P[j][1] + n[1] * Math.cos(ang) * rad + tg[1] * Math.sin(ang) * rad * 0.3;
    const vis = hide(x, y);
    if (vis <= 0) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + o.ph), r = (0.8 + 2.2 * tw * o.z) * kk * near(u);
    c.globalAlpha = (0.2 + 0.8 * tw) * g * ss(0, 0.1, u) * vis;
    c.drawImage(SP[tw > 0.85 ? 2 : colorAt(u)], SX(x) - r, SY(y) - r, 2 * r, 2 * r);
  }

  /* the hand-off: particles leave the ribbon and draw the tablet */
  const cam = portrait ? C.camera.tall : C.camera.wide;
  const q = clamp((p - cam.handoff[0]) / (cam.handoff[1] - cam.handoff[0]), 0, 1);
  const fade = ss(cam.focus[0] + 0.03, cam.focus[1] + 0.02, p);
  if (fade < 1) {
    for (let i = 0; i < NAS; i++) {
      const o = as[i];
      if (o.u > rev) continue;
      const z = ribbon(o.u, o.sv, st);
      const e = easeIO(clamp((q - 0.5 * o.d) / 0.5, 0, 1));
      const x = lerp(SX(rb[0]), SX(o.t[0]), e), y = lerp(SY(rb[1]), SY(o.t[1]), e);
      const r = lerp(1.6 + 2 * (z + 1) * 0.5, o.t[2] ? 1.3 : 1.9, e) * kk;
      c.globalAlpha = lerp((0.2 + 0.35 * (z + 1) * 0.5) * g, o.t[2] ? 0.45 : 0.95, e) * (1 - fade);
      c.drawImage(SP[e > 0.6 ? 2 : 1], x - r, y - r, 2 * r, 2 * r);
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

function place(el, k, ox, oy) { el.style.transform = `translate(${ox.toFixed(2)}px,${oy.toFixed(2)}px) scale(${k.toFixed(5)})`; }

function apply(p, t) {
  const cam = portrait ? C.camera.tall : C.camera.wide;
  camera(p);
  /* hoy behind (soft, dim), ayer registered on top, hoy in focus at the end */
  place(imgBb, V.k, V.ox, V.oy);
  place(imgB, V.k, V.ox, V.oy);
  place(imgA, V.k * M.scale, V.ox + M.x * V.k, V.oy + M.y * V.k);
  const solid = ss(cam.focus[0], cam.focus[1], p);
  imgA.style.opacity = (1 - solid).toFixed(3);
  imgB.style.opacity = solid.toFixed(3);
  imgBb.style.opacity = (0.75 * (1 - solid) + 0.25).toFixed(3);

  /* the AI layer wakes up: one light band down the tablet screen */
  const [s0x, s0y, s1x, s1y] = C.screen;
  const sw = ss(cam.focus[1] - 0.02, cam.focus[1] + 0.12, p);
  sweep.style.transform = `translate(${SX(s0x).toFixed(1)}px,${SY(s0y).toFixed(1)}px)`;
  sweep.style.width = ((s1x - s0x) * V.k).toFixed(1) + "px";
  sweep.style.height = ((s1y - s0y) * V.k).toFixed(1) + "px";
  sweep.style.opacity = sw > 0 && sw < 1 ? "1" : "0";
  band.style.top = (-30 + 160 * sw).toFixed(1) + "%";

  const aOut = ss(cam.copyA[0], cam.copyA[1], p), bIn = ss(cam.copyB[0], cam.copyB[1], p);
  copyA.style.opacity = (1 - aOut).toFixed(3);
  copyA.style.transform = `translateY(${(-12 * aOut).toFixed(2)}px)`;
  copyA.style.visibility = aOut >= 1 ? "hidden" : "visible";
  copyB.style.opacity = bIn.toFixed(3);
  copyB.style.transform = `translateY(${(12 * (1 - bIn)).toFixed(2)}px)`;
  copyB.style.pointerEvents = bIn > 0.6 ? "auto" : "none";
  stage.style.setProperty("--scrim", (0.35 + 0.65 * Math.max(1 - aOut, bIn)).toFixed(3));

  drawFX(p, t, solid);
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
  stage.classList.toggle("tall", portrait);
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
  window.addEventListener("resize", () => { resize(); if (reduced) apply(1, 0); });
  if (reduced) { pS = pT = 1; apply(1, 0); return; }
  readScroll(); pS = pT;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) start(); }, { rootMargin: "80px" }).observe(hero);
  }
  start();
}

const ready = [imgA, imgBb].map((im) => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()));
Promise.all([document.fonts ? document.fonts.ready : null, ...ready]).then(init);
