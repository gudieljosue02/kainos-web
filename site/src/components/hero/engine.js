/* =====================================================================
   Kainos hero, "Ayer y Hoy".
   Two photographs of the same room: "ayer" (the old cart ultrasound,
   close) and "hoy" (the room with the Alethia tablet). The moment the
   visitor scrolls, the lights of "ayer" go down and a stream of light
   pours in from above the top left corner, widening as it travels. It
   comes down onto the tablet's top left corner, over the darkened room
   and never out of the old machine, and opens across it: behind the
   opening front the tablet is drawn sharp, straight from the
   photograph, while two arms of light trace its outline. When the front
   reaches the far corner the light breaks off the edges, the room of
   "hoy" settles in around the tablet and "ayer" is left behind.

   Three particle styles share the choreography:
     1  cinta    a ribbon of fine light strands with glowing dots,
                 opening as a luminous wave
     2  polvo    stardust, thousands of fine streaks with depth; the
                 tablet condenses out of the dust
     3  pixeles  crisp square pixels on a grid; the tablet assembles
                 cell by cell along a stepped diagonal
   ===================================================================== */

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lin = (e0, e1, x) => clamp((x - e0) / (e1 - e0), 0, 1);
const ss = (e0, e1, x) => {
  const t = lin(e0, e1, x);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const fract = (v) => v - Math.floor(v);
function hash(i, j) {
  let h = (i * 374761393 + j * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* smooth value noise, for the cloudy edge the stardust condenses through */
function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/* scroll timeline, 0..1 across the pinned hero */
const TL = {
  idle: 0.34 /* desktop: a glimmer of the stream already shows at the top left before any scroll */,
  stream: [0, 0.24],
  streamTall: [0.035, 0.25] /* phone: the copy sits on top, so the stream waits for it to clear */,
  copyA: [0.03, 0.12] /* the opening statement survives the first small scroll */,
  dim: [0.01, 0.11] /* "ayer" goes dark and soft before the tablet starts to open over it */,
  reveal: [0.15, 0.53],
  release: [0.5, 0.66],
  rim: [0.53, 0.68],
  room: [0.54, 0.78],
  copyB: [0.64, 0.8],
};

/* how dark "ayer" gets before the reveal: the tablet opens sharp over a
   dark, out of focus field (a pre-blurred copy of the photo takes over as
   the lights go down), never over the old screen */
const DIM_TO = 0.17;

/* per style: particle count, mask cell (css px), reveal edge softness and
   grain, the band of particles behind the front, stream flow speed, and
   how late the last particle lands on the tablet (as reveal progress) */
const LOOKS = {
  1: { n: 1150, strands: 34, cell: 5, soft: 0.05, grain: 0, band: 0.05, flow: 0.045, land: 1 },
  2: { n: 4600, strands: 0, cell: 3, soft: 0.02, grain: 0.05, band: 0.1, flow: 0.06, land: 1 },
  3: { n: 1500, strands: 0, cell: 12, soft: 0.0005, grain: 0.07, band: 0.035, flow: 0.05, land: 0.84 },
};

/**
 * @param {{hero: HTMLElement, stage: HTMLElement, imgA: HTMLImageElement, imgS: HTMLImageElement, imgB: HTMLImageElement, fx: HTMLCanvasElement, copyA: HTMLElement, copyB: HTMLElement}} el
 * @param {any} C scene description in the pixel space of the "hoy" photo
 * @param {number} style 1 cinta, 2 polvo, 3 pixeles
 * @returns {() => void}
 */
export function mountHero(el, C, style) {
  const S = style === 2 || style === 3 ? style : 1;
  const LOOK = LOOKS[S];
  const [IW, IH] = C.size;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { hero, stage, imgA, imgS, imgB, fx, copyA, copyB } = el;
  const c = fx.getContext("2d");
  const ctas = Array.from(copyB.querySelectorAll("a"));
  const [TX0, TY0, TX1, TY1] = C.tablet;
  const TR = C.tabletRadius || 40;
  let alive = true;
  let io = null;

  /* ---------------- views ---------------- */
  let W = 1, H = 1, dpr = 1, portrait = false, WB = 1;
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
    const k = cover * lerp(1, 1.1, easeIO(lin(0, 0.54, p)));
    const fxp = portrait ? 875 : 1000, fyp = portrait ? 300 : 540;
    const sx = W * 0.5, sy = H * (portrait ? 0.6 : 0.5);
    VA.k = k;
    VA.ox = clamp(sx - fxp * k, W - IW * k, 0);
    VA.oy = clamp(sy - fyp * k, H - IH * k, 0);
    /* as the room of "hoy" settles in, "ayer" rushes past the camera from behind the tablet */
    const e = lin(TL.room[0], TL.room[1], p), push = 1 + 0.32 * e * e;
    if (push > 1) {
      VA.ox = T.cx - (T.cx - VA.ox) * push;
      VA.oy = T.cy - (T.cy - VA.oy) * push;
      VA.k *= push;
    }
  }

  /* ---------------- the tablet, in screen space ---------------- */
  const T = { x0: 0, y0: 0, x1: 0, y1: 0, w: 1, h: 1, r: 0, kx: 0, ky: 0, cx: 0, cy: 0, dmax: 1 };
  function layoutTablet() {
    T.x0 = BX(TX0); T.y0 = BY(TY0); T.x1 = BX(TX1); T.y1 = BY(TY1);
    T.w = T.x1 - T.x0; T.h = T.y1 - T.y0; T.r = TR * VB.k;
    T.kx = T.x0 + T.r * 0.3; T.ky = T.y0 + T.r * 0.3;
    T.cx = (T.x0 + T.x1) / 2; T.cy = (T.y0 + T.y1) / 2;
    T.dmax = Math.hypot(T.x1 - T.kx, T.y1 - T.ky);
  }
  function rrect(g, x0, y0, x1, y1, r) {
    g.moveTo(x0 + r, y0);
    g.lineTo(x1 - r, y0); g.arcTo(x1, y0, x1, y0 + r, r);
    g.lineTo(x1, y1 - r); g.arcTo(x1, y1, x1 - r, y1, r);
    g.lineTo(x0 + r, y1); g.arcTo(x0, y1, x0, y1 - r, r);
    g.lineTo(x0, y0 + r); g.arcTo(x0, y0, x0 + r, y0, r);
    g.closePath();
  }

  /* two arms of light that trace the outline, from the top left corner to the bottom right one */
  let ARMS = [], ARM_LEN = 1;
  function buildArms() {
    const { x0, y0, x1, y1, r } = T;
    const q = Math.PI / 4;
    /* each arm as segments: [kind, ...] line: [0, ax, ay, bx, by]; arc: [1, cx, cy, a0, a1] */
    const cw = [
      [1, x0 + r, y0 + r, 5 * q, 6 * q],
      [0, x0 + r, y0, x1 - r, y0],
      [1, x1 - r, y0 + r, 6 * q, 8 * q],
      [0, x1, y0 + r, x1, y1 - r],
      [1, x1 - r, y1 - r, 0, q],
    ];
    const ccw = [
      [1, x0 + r, y0 + r, 5 * q, 4 * q],
      [0, x0, y0 + r, x0, y1 - r],
      [1, x0 + r, y1 - r, 4 * q, 2 * q],
      [0, x0 + r, y1, x1 - r, y1],
      [1, x1 - r, y1 - r, 2 * q, q],
    ];
    ARMS = [cw, ccw].map((segs) => {
      const path = new Path2D();
      const lens = [];
      segs.forEach((s, i) => {
        if (s[0] === 0) {
          if (i === 0) path.moveTo(s[1], s[2]); else path.lineTo(s[1], s[2]);
          path.lineTo(s[3], s[4]);
          lens.push(Math.hypot(s[3] - s[1], s[4] - s[2]));
        } else {
          path.arc(s[1], s[2], r, s[3], s[4], s[4] < s[3]);
          lens.push(Math.abs(s[4] - s[3]) * r);
        }
      });
      return { path, segs, lens };
    });
    ARM_LEN = ARMS[0].lens.reduce((a, b) => a + b, 0);
  }
  function armPoint(arm, d, out) {
    const { segs, lens } = arm;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (d <= lens[i] || i === segs.length - 1) {
        const f = lens[i] ? clamp(d / lens[i], 0, 1) : 0;
        if (s[0] === 0) { out[0] = lerp(s[1], s[3], f); out[1] = lerp(s[2], s[4], f); }
        else { const a = lerp(s[3], s[4], f); out[0] = s[1] + Math.cos(a) * T.r; out[1] = s[2] + Math.sin(a) * T.r; }
        return;
      }
      d -= lens[i];
    }
  }

  /* ---------------- the incoming stream, in screen space ---------------- */
  const MP = 240;
  const PX = new Float32Array(MP), PY = new Float32Array(MP), NX = new Float32Array(MP), NY = new Float32Array(MP);
  const W0 = 0.012, W1 = 0.085;
  /* the stream enters above the top left corner of the screen and comes
     down onto the tablet's corner from above, so it never reads as light
     pouring out of (or into) the old machine's screen; on a phone it hugs
     the left edge */
  function buildPath() {
    const K = [T.kx, T.ky];
    let p0, p1, p2;
    if (portrait) {
      p0 = [0.03 * W, -0.03 * H];
      p1 = [0.06 * W, 0.35 * H];
      p2 = [K[0] + 0.02 * W, K[1] - 0.16 * H];
    } else {
      p0 = [0.06 * W, -0.07 * H];
      p1 = [0.13 * W, 0.12 * H];
      p2 = [K[0] - 0.03 * W, K[1] - 0.22 * H];
    }
    const N = 1200, dx = new Float32Array(N), dy = new Float32Array(N), acc = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), u = 1 - t;
      dx[i] = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * K[0];
      dy[i] = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * K[1];
      acc[i] = i ? acc[i - 1] + Math.hypot(dx[i] - dx[i - 1], dy[i] - dy[i - 1]) : 0;
    }
    const L = acc[N - 1];
    for (let i = 0, j = 0; i < MP; i++) {
      const d = (i / (MP - 1)) * L;
      while (j < N - 2 && acc[j + 1] < d) j++;
      const f = clamp((d - acc[j]) / (acc[j + 1] - acc[j] || 1), 0, 1);
      PX[i] = lerp(dx[j], dx[j + 1], f); PY[i] = lerp(dy[j], dy[j + 1], f);
    }
    for (let i = 0; i < MP; i++) {
      const a = Math.max(0, i - 1), b = Math.min(MP - 1, i + 1);
      const ex = PX[b] - PX[a], ey = PY[b] - PY[a], l = Math.hypot(ex, ey) || 1;
      NX[i] = -ey / l; NY[i] = ex / l;
    }
  }

  /* position on the stream at path parameter u, lane l in -1..1, depth z */
  function streamPt(u, l, z, t, out) {
    const fi = clamp(u, 0, 1) * (MP - 1);
    let i = fi | 0;
    if (i > MP - 2) i = MP - 2;
    const f = fi - i;
    const x = PX[i] + (PX[i + 1] - PX[i]) * f, y = PY[i] + (PY[i + 1] - PY[i]) * f;
    const w = WB * (W0 + (W1 - W0) * Math.pow(u, 0.8));
    let off;
    if (S === 1) {
      const ph = u * 7 - t * 0.8;
      off = w * (l * Math.cos(ph) + 0.1 * Math.sin(u * 13 + l * 2.5 + t * 1.1)) + WB * 0.012 * Math.sin(u * 17 - t * 2);
      out[2] = 0.5 + 0.5 * l * Math.sin(ph);
    } else if (S === 2) {
      off = w * l * (0.45 + 0.95 * z) + WB * 0.02 * z * Math.sin(u * 19 + l * 7 + t * 1.3);
      out[2] = z;
    } else {
      off = w * l * 0.9;
      out[2] = z;
    }
    out[0] = x + NX[i] * off;
    out[1] = y + NY[i] * off;
  }

  /* ---------------- timeline state ---------------- */
  const QPAD = 1 + LOOK.soft + LOOK.grain + 0.02;
  function phase(p, F) {
    F.p = p;
    F.head = portrait
      ? lerp(0, 1, easeOut(lin(TL.streamTall[0], TL.streamTall[1], p)))
      : lerp(TL.idle, 1, easeOut(lin(TL.stream[0], TL.stream[1], p)));
    F.Rn = Math.pow(ss(TL.reveal[0], TL.reveal[1], p), 0.72);
    F.Q = F.Rn * QPAD;
    F.tail = 0.97 * ss(TL.reveal[0] + 0.04, TL.reveal[1] - 0.06, p);
    F.rel = ss(TL.release[0], TL.release[1], p);
    F.vis = 1 - F.rel;
    F.room = ss(TL.room[0], TL.room[1], p);
    /* the stream itself fades as the tablet takes over */
    F.sA = (1 - ss(TL.reveal[0] + 0.1, TL.reveal[1] - 0.04, p)) * F.vis;
    /* the front's ripple grows in once the opening is large enough to carry
       it, so the first opening is a clean arc */
    F.rip = 0.012 * ss(0.25, 0.5, F.Rn);
    return F;
  }
  const FN = {};

  /* ---------------- particles ---------------- */
  let NP = 0, PU, PL, PZ, PS, PPH, PA, PJ, PD;
  function seed() {
    NP = Math.round(LOOK.n * (portrait ? 0.45 : 1));
    PU = new Float32Array(NP); PL = new Float32Array(NP); PZ = new Float32Array(NP); PS = new Float32Array(NP);
    PPH = new Float32Array(NP); PA = new Float32Array(NP); PJ = new Float32Array(NP); PD = new Float32Array(NP);
    for (let i = 0; i < NP; i++) {
      const g = Math.random() + Math.random() + Math.random() - 1.5;
      PU[i] = Math.random();
      PL[i] = clamp(g / 1.5, -1, 1);
      if (S === 3) PL[i] = Math.round(PL[i] * 5) / 5; /* pixels travel in parallel tracks */
      PZ[i] = S === 2 ? Math.pow(Math.random(), 1.7) : Math.random();
      PS[i] = S === 2 ? 0.55 + 0.9 * PZ[i] + Math.random() * 0.2 : 0.75 + Math.random() * 0.5;
      PPH[i] = Math.random() * TAU;
      PA[i] = (i + Math.random()) / NP;
      PJ[i] = Math.random() < 0.2 ? Math.random() * 0.45 : -Math.pow(Math.random(), 1.4);
      PD[i] = Math.random();
    }
  }

  const Q1 = [0, 0, 0], Q2 = [0, 0, 0];
  function frontPt(i, F, t, out) {
    let x, y;
    if (S === 3) {
      const m = F.Q * 2 + PJ[i] * LOOK.band * 2, s = PA[i];
      x = T.x0 + T.w * m * s;
      y = T.y0 + T.h * m * (1 - s);
    } else {
      const phi = 0.02 + PA[i] * (HALF_PI - 0.04);
      let rho = F.Q * T.dmax + PJ[i] * LOOK.band * T.dmax;
      if (S === 1) rho += T.dmax * F.rip * Math.sin(phi * 8 + t * 2.2);
      x = T.kx + rho * Math.cos(phi);
      y = T.ky + rho * Math.sin(phi);
    }
    out[0] = x;
    out[1] = y;
    /* past the tablet's edge the wave dissolves */
    const ox = Math.max(T.x0 - x, 0, x - T.x1), oy = Math.max(T.y0 - y, 0, y - T.y1);
    out[2] = 1 - clamp(Math.hypot(ox, oy) / (T.dmax * 0.06), 0, 1);
    /* the ones that trail the front fade in its wake, so the opened part
       of the tablet is left clean */
    if (PJ[i] < 0) out[2] *= 1 - 0.65 * -PJ[i];
  }
  /* where particle i is at timeline state F and time t:
     x, y, alpha, depth, then its heading (unit vector) and how fast it travels */
  const OUT = new Float32Array(7);
  const TRANSIT = [0, 0.14, 0.16, 0];
  function place(i, F, t, out) {
    const G = clamp((F.Rn - PD[i] * (LOOK.land - 0.14)) / 0.14, 0, 1);
    const flow = fract(PU[i] + t * LOOK.flow * PS[i]);
    let u = F.tail + flow * (F.head - F.tail);
    let a = 1;
    if (G < 0.5) {
      const g1 = G * 2;
      u = lerp(u, 1, g1 * g1);
      streamPt(u, PL[i], PZ[i], t, Q1);
      out[0] = Q1[0]; out[1] = Q1[1]; out[3] = Q1[2];
      const k = Math.min(MP - 1, Math.round(u * (MP - 1)));
      out[4] = NY[k]; out[5] = -NX[k]; out[6] = 1 + 2.5 * g1;
      /* particles still in the stream leave with it, so none is left
         behind on the darkened room once the tablet has opened */
      a = ss(0, 0.05, u) * (u > F.head - 0.02 && G === 0 ? 0.5 : 1) * lerp(F.sA / (F.vis || 1), 1, g1);
    } else {
      streamPt(1, PL[i], PZ[i], t, Q1);
      frontPt(i, F, t, Q2);
      const g2 = easeOut((G - 0.5) * 2);
      let x = lerp(Q1[0], Q2[0], g2), y = lerp(Q1[1], Q2[1], g2);
      /* pixels do not drift across the opened screen: they show only as
         they arrive at the front */
      a = (S === 3 ? ss(0.8, 1, g2) : lerp(TRANSIT[S], 1, g2 * g2)) * lerp(1, Q2[2], g2);
      let hx = Q2[0] - Q1[0], hy = Q2[1] - Q1[1];
      let sp = 0.5 + 1.5 * (1 - g2);
      if (F.rel > 0) {
        const ox = x - T.cx, oy = y - T.cy, ol = Math.hypot(ox, oy) || 1;
        const push = Math.pow(F.rel, 1.3) * (16 + 80 * PZ[i]) * (portrait ? 0.55 : 1);
        x += (ox / ol) * push; y += (oy / ol) * push;
        const h0 = Math.hypot(hx, hy) || 1;
        hx = lerp(hx / h0, ox / ol, F.rel);
        hy = lerp(hy / h0, oy / ol, F.rel);
        sp += F.rel;
      }
      const hl = Math.hypot(hx, hy) || 1;
      out[0] = x; out[1] = y; out[3] = 0.6 + 0.4 * PZ[i];
      out[4] = hx / hl; out[5] = hy / hl; out[6] = sp;
    }
    out[2] = a * Math.pow(F.vis, 1.4);
    return G;
  }

  /* ---------------- the tablet, drawn from the photograph behind the front ---------------- */
  const CROP = document.createElement("canvas"), CX = CROP.getContext("2d");
  const COMP = document.createElement("canvas"), KX = COMP.getContext("2d");
  const MASK = document.createElement("canvas"), MX = MASK.getContext("2d");
  const CB = { bx: 0, by: 0, mx: 0, my: 0, mw: 1, mh: 1 };
  let MID = null, ARR = null, ANG = null, MCOLS = 1, MROWS = 1, cropOK = false;
  let maskKey = "";
  function buildCrop() {
    const bx0 = Math.floor(T.x0 * dpr) - 1, by0 = Math.floor(T.y0 * dpr) - 1;
    const bx1 = Math.ceil(T.x1 * dpr) + 1, by1 = Math.ceil(T.y1 * dpr) + 1;
    CB.bx = bx0; CB.by = by0;
    CROP.width = COMP.width = Math.max(1, bx1 - bx0);
    CROP.height = COMP.height = Math.max(1, by1 - by0);
    cropOK = false;
    if (!imgB.complete || !imgB.naturalWidth) return;
    CX.setTransform(dpr, 0, 0, dpr, -bx0, -by0);
    CX.imageSmoothingEnabled = true;
    CX.imageSmoothingQuality = "high";
    CX.save();
    CX.beginPath(); rrect(CX, T.x0, T.y0, T.x1, T.y1, T.r); CX.clip();
    CX.drawImage(imgB, VB.ox, VB.oy, IW * VB.k, IH * VB.k);
    CX.restore();
    cropOK = true;
    maskKey = "";
  }
  function buildMask() {
    const cs = S === 3 ? (portrait ? 8 : 12) : LOOK.cell;
    MCOLS = Math.ceil(T.w / cs); MROWS = Math.ceil(T.h / cs);
    MASK.width = MCOLS; MASK.height = MROWS;
    MID = MX.createImageData(MCOLS, MROWS);
    ARR = new Float32Array(MCOLS * MROWS);
    ANG = S === 1 ? new Float32Array(MCOLS * MROWS) : null;
    const d = MID.data;
    for (let j = 0; j < MROWS; j++) {
      for (let i = 0; i < MCOLS; i++) {
        const k = j * MCOLS + i, x = (i + 0.5) * cs, y = (j + 0.5) * cs;
        d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = 255;
        if (S === 3) {
          ARR[k] = ((x / T.w + y / T.h) / 2) * (1 - LOOK.grain) + hash(i, j) * LOOK.grain;
        } else {
          const ex = T.x0 + x - T.kx, ey = T.y0 + y - T.ky;
          const r = Math.hypot(ex, ey) / T.dmax;
          const n = S === 2 ? 0.62 * vnoise(x / 26, y / 26) + 0.38 * vnoise(x / 9 + 17, y / 9) : 0;
          ARR[k] = S === 2 ? r * (1 - LOOK.grain) + n * LOOK.grain : r;
          if (ANG) ANG[k] = Math.atan2(ey, ex);
        }
      }
    }
    CB.mx = T.x0 * dpr - CB.bx; CB.my = T.y0 * dpr - CB.by;
    CB.mw = MCOLS * cs * dpr; CB.mh = MROWS * cs * dpr;
    CB.cs = cs;
    maskKey = "";
  }
  /* the mask is only redrawn when the front has moved or its ripple has
     stepped on (the ripple at 30 steps a second is indistinguishable) */
  function renderMask(F, t) {
    const amp = ANG ? F.rip : 0;
    const tq = amp > 0.0002 ? Math.round(t * 30) : 0;
    const key = `${F.Q.toFixed(4)}|${amp.toFixed(5)}|${tq}`;
    if (key === maskKey) return false;
    maskKey = key;
    const d = MID.data, inv = 1 / LOOK.soft, q = F.Q, n = ARR.length;
    if (ANG) {
      const ph = (tq / 30) * 2.2;
      for (let k = 0; k < n; k++) {
        const v = (q + amp * Math.sin(ANG[k] * 8 + ph) - ARR[k]) * inv;
        d[k * 4 + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255;
      }
    } else {
      for (let k = 0; k < n; k++) {
        const v = (q - ARR[k]) * inv;
        d[k * 4 + 3] = v <= 0 ? 0 : v >= 1 ? 255 : v * 255;
      }
    }
    MX.putImageData(MID, 0, 0);
    return true;
  }
  function drawTablet(F, t) {
    let src = CROP;
    if (F.Q < QPAD - 0.0005) {
      if (renderMask(F, t)) {
        KX.globalCompositeOperation = "copy";
        KX.drawImage(CROP, 0, 0);
        KX.globalCompositeOperation = "destination-in";
        KX.imageSmoothingEnabled = S !== 3;
        KX.drawImage(MASK, CB.mx, CB.my, CB.mw, CB.mh);
        KX.globalCompositeOperation = "source-over";
      }
      src = COMP;
    }
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const sh = (1 - F.room) * ss(0, 0.4, F.Rn);
    if (sh > 0.01) {
      c.shadowColor = `rgba(0,4,14,${(0.7 * sh).toFixed(3)})`;
      c.shadowBlur = 46 * dpr;
      c.shadowOffsetY = 18 * dpr;
    }
    c.drawImage(src, CB.bx, CB.by);
    c.restore();
  }

  /* ---------------- light ---------------- */
  function sprite(r, g, b) {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const x = s.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},1)`);
    gr.addColorStop(0.18, `rgba(${r},${g},${b},.7)`);
    gr.addColorStop(0.45, `rgba(${r},${g},${b},.16)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return s;
  }
  const SPR = S === 3 ? null : [sprite(120, 210, 255), sprite(70, 140, 255), sprite(236, 249, 255)];

  /* linear gradients along the stream, kept until its ends move by a pixel */
  const GRADS = new Map();
  function grad(name, x0, y0, x1, y1, stops) {
    const key = `${x0 | 0},${y0 | 0},${x1 | 0},${y1 | 0}`;
    let g = GRADS.get(name);
    if (!g || g.key !== key) {
      const gr = c.createLinearGradient(x0, y0, x1, y1);
      for (const [o, col] of stops) gr.addColorStop(o, col);
      GRADS.set(name, (g = { key, gr }));
    }
    return g.gr;
  }
  const HAZE = [[0, "rgba(40,110,255,0)"], [0.6, "rgba(50,130,255,.7)"], [1, "rgba(110,200,255,1)"]];
  const RIBBON = [[0, "rgba(60,130,255,0)"], [0.45, "rgba(80,170,255,.55)"], [0.85, "rgba(150,220,255,.95)"], [1, "rgba(235,250,255,1)"]];

  /* a soft haze along the stream, so the particles ride a band of light */
  function haze(F, t, strength) {
    const u0 = F.tail, u1 = F.head;
    if (u1 - u0 < 0.01 || strength <= 0.01) return;
    streamPt(u0, 0, 0.5, t, Q1);
    streamPt(u1, 0, 0.5, t, Q2);
    c.strokeStyle = grad("haze", Q1[0], Q1[1], Q2[0], Q2[1], HAZE);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    for (let k = 0; k <= 60; k++) {
      const u = lerp(u0, u1, k / 60), fi = u * (MP - 1), i = Math.min(MP - 2, fi | 0), f = fi - i;
      const x = PX[i] + (PX[i + 1] - PX[i]) * f, y = PY[i] + (PY[i + 1] - PY[i]) * f;
      if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (const [w, a] of [[0.15, 0.03], [0.085, 0.045], [0.035, 0.06]]) {
      c.lineWidth = WB * w;
      c.globalAlpha = a * strength;
      c.stroke();
    }
  }
  function glow(x, y, r, a, which) {
    if (a <= 0.004 || !SPR) return;
    c.globalAlpha = Math.min(1, a);
    c.drawImage(SPR[which], x - r, y - r, r * 2, r * 2);
  }

  /* the outline arms: they run ahead of the front and meet at the far corner */
  const AP = [0, 0];
  /* how far along each arm the front has reached: [clockwise, counter clockwise] as 0..1 */
  const ARMF = [0, 0];
  function armReach(F) {
    if (S === 3) {
      const m = F.Q * 2;
      ARMF[0] = (m <= 1 ? m * T.w : T.w + (m - 1) * T.h) / (T.w + T.h);
      ARMF[1] = (m <= 1 ? m * T.h : T.h + (m - 1) * T.w) / (T.w + T.h);
    } else {
      const rho = F.Q * T.dmax, ax = T.x1 - T.kx, ay = T.y1 - T.ky;
      ARMF[0] = (rho <= ax ? rho : ax + Math.sqrt(rho * rho - ax * ax)) / (ax + ay);
      ARMF[1] = (rho <= ay ? rho : ay + Math.sqrt(rho * rho - ay * ay)) / (ax + ay);
    }
    ARMF[0] = clamp(ARMF[0] * 1.03 + 0.012, 0, 1);
    ARMF[1] = clamp(ARMF[1] * 1.03 + 0.012, 0, 1);
  }
  function strokeArms(lens) {
    for (let k = 0; k < 2; k++) {
      if (lens[k] <= 0.5) continue;
      c.setLineDash([lens[k], ARM_LEN * 4]);
      c.stroke(ARMS[k].path);
    }
  }
  const LENS = [0, 0];
  function drawRim(F, t) {
    if (F.Rn <= 0) return;
    armReach(F);
    LENS[0] = ARMF[0] * ARM_LEN; LENS[1] = ARMF[1] * ARM_LEN;
    const fade = 1 - ss(TL.rim[0], TL.rim[1], F.p);
    if (fade <= 0.005) return;
    const done = ss(0.92, 1, F.Rn);
    c.save();
    c.lineJoin = "round";
    if (S === 3) {
      c.globalCompositeOperation = "source-over";
      c.lineCap = "butt";
      c.lineWidth = 2;
      c.strokeStyle = "#a9e6ff";
      c.globalAlpha = (0.75 + 0.25 * done) * fade;
      strokeArms(LENS);
    } else {
      c.globalCompositeOperation = "lighter";
      c.lineCap = "round";
      c.strokeStyle = "rgb(79,180,255)";
      c.lineWidth = S === 1 ? 9 : 6;
      c.globalAlpha = (0.12 + 0.14 * done) * fade;
      strokeArms(LENS);
      c.strokeStyle = "rgb(225,245,255)";
      c.lineWidth = S === 1 ? 1.5 : 1.1;
      c.globalAlpha = (0.8 + 0.2 * done) * fade;
      strokeArms(LENS);
    }
    c.restore();
    /* the heads of the arms */
    for (let k = 0; k < 2; k++) {
      const len = LENS[k];
      if (len > 0.5 && len < ARM_LEN - 0.5) {
        const a = ARMS[k];
        armPoint(a, len, AP);
        if (S === 3) {
          c.globalAlpha = fade;
          c.fillStyle = "#eefaff";
          const g = CB.cs / 2, gx = Math.round(T.x0), gy = Math.round(T.y0);
          c.fillRect(gx + Math.floor((AP[0] - gx) / g) * g + 1, gy + Math.floor((AP[1] - gy) / g) * g + 1, g - 2, g - 2);
        } else {
          const pulse = 1 + 0.14 * Math.sin(t * 7 + k * 2);
          c.globalCompositeOperation = "lighter";
          glow(AP[0], AP[1], (S === 1 ? 22 : 16) * pulse, 0.9 * fade, 2);
          glow(AP[0], AP[1], (S === 1 ? 60 : 40) * pulse, 0.25 * fade, 0);
        }
      }
    }
    c.globalAlpha = 1;
  }

  /* ---- 1 cinta: strands of light that twist like a ribbon, then a wave across the tablet ---- */
  const LANES = [];
  function drawCinta(F, t) {
    c.globalCompositeOperation = "lighter";
    /* a retina screen draws four times the pixels: fewer strands and no wide halo there */
    const hi = dpr >= 2;
    const nS = Math.round(LOOK.strands * (portrait ? 0.7 : 1) * (hi ? 0.62 : 1));
    if (LANES.length !== nS) { LANES.length = 0; for (let s = 0; s < nS; s++) LANES.push((s / (nS - 1)) * 2 - 1); }
    const sA = F.sA;
    const u0 = F.tail, u1 = F.head;
    haze(F, t, sA * 0.55);
    if (sA > 0.01 && u1 - u0 > 0.005) {
      streamPt(u0, 0, 0.5, t, Q1);
      streamPt(u1, 0, 0.5, t, Q2);
      c.strokeStyle = grad("ribbon", Q1[0], Q1[1], Q2[0], Q2[1], RIBBON);
      const steps = 72;
      for (let pass = hi ? 1 : 0; pass < 2; pass++) {
        for (let s = 0; s < nS; s++) {
          const l = LANES[s], core = 1 - Math.abs(l);
          if (pass === 0 && core < 0.55) continue;
          c.beginPath();
          for (let k = 0; k <= steps; k++) {
            streamPt(lerp(u0, u1, k / steps), l, 0.5, t, Q1);
            if (k === 0) c.moveTo(Q1[0], Q1[1]); else c.lineTo(Q1[0], Q1[1]);
          }
          c.lineWidth = pass === 0 ? 4 : hi ? 1 : 0.85;
          c.globalAlpha = sA * (pass === 0 ? 0.07 : (0.14 + 0.36 * core * core) * (hi ? 1.25 : 1));
          c.stroke();
        }
      }
      /* the bright head of the ribbon, or the source at the corner while it pours in */
      streamPt(u1, 0, 0.5, t, Q2);
      const hb = sA * (0.55 + 0.25 * Math.sin(t * 2.4));
      glow(Q2[0], Q2[1], WB * 0.085, hb * 0.5, 0);
      glow(Q2[0], Q2[1], WB * 0.025, hb, 2);
    }

    /* the wave: a bright crest with two fine strands right behind it. They
       fade within a few percent of the front, so the tablet behind the wave
       is the clean photograph */
    if (F.Rn > 0 && F.Q < QPAD + 0.1) {
      const wf = (1 - ss(0.86, 1, F.Rn)) * F.vis;
      if (wf > 0.01) {
        c.save();
        c.beginPath(); rrect(c, T.x0, T.y0, T.x1, T.y1, T.r); c.clip();
        const NW = 3, sp = T.dmax * 0.013;
        for (let k = NW - 1; k >= 0; k--) {
          const rho0 = F.Q * T.dmax - k * sp;
          if (rho0 <= 2) continue;
          c.beginPath();
          for (let j = 0; j <= 56; j++) {
            const phi = -0.12 + (j / 56) * (HALF_PI + 0.24);
            const rho = rho0 + T.dmax * F.rip * Math.sin(phi * 8 + t * 2.2);
            const x = T.kx + rho * Math.cos(phi), y = T.ky + rho * Math.sin(phi);
            if (j === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
          if (k === 0) {
            c.strokeStyle = "rgb(90,185,255)";
            c.lineWidth = 10;
            c.globalAlpha = 0.16 * wf;
            c.stroke();
            c.strokeStyle = "rgb(236,250,255)";
            c.lineWidth = 1.6;
            c.globalAlpha = 0.95 * wf;
          } else {
            c.strokeStyle = "rgb(110,200,255)";
            c.lineWidth = 0.9;
            c.globalAlpha = (k === 1 ? 0.34 : 0.14) * wf;
          }
          c.stroke();
        }
        c.restore();
      }
    }

    /* glowing dots riding the ribbon and the wave */
    for (let i = 0; i < NP; i++) {
      const G = place(i, F, t, OUT);
      const a = OUT[2];
      if (a < 0.01) continue;
      const depth = OUT[3], z = PZ[i];
      const tw = 0.6 + 0.4 * Math.sin(t * 3 + PPH[i]);
      const r = (1.1 + 2.6 * depth * z + (G > 0.5 ? 0.8 : 0)) * (0.85 + 0.3 * tw);
      glow(OUT[0], OUT[1], r * 2.2, a * (0.35 + 0.65 * depth) * tw, z > 0.82 || G > 0.6 ? 2 : depth > 0.5 ? 0 : 1);
    }
    c.globalAlpha = 1;
  }

  /* Particles are drawn bucket by bucket (color and alpha) straight on the
     main context: each one's bucket and geometry go into arrays allocated
     once, so a frame allocates no paths and no arrays. */
  let BK = null, BG = null, ORD = null;
  const BCOUNT = new Int32Array(64), BSTART = new Int32Array(65);
  function buckets(cap) {
    if (!BK || BK.length < cap) {
      BK = new Uint8Array(cap);
      BG = new Float32Array(cap * 4);
      ORD = new Int32Array(cap);
    }
  }
  /* counting sort of the n recorded items by bucket, into ORD */
  function sortBuckets(n, nb) {
    BCOUNT.fill(0, 0, nb);
    for (let k = 0; k < n; k++) BCOUNT[BK[k]]++;
    BSTART[0] = 0;
    for (let b = 0; b < nb; b++) BSTART[b + 1] = BSTART[b] + BCOUNT[b];
    BCOUNT.fill(0, 0, nb);
    for (let k = 0; k < n; k++) {
      const b = BK[k];
      ORD[BSTART[b] + BCOUNT[b]++] = k;
    }
  }

  /* ---- 2 polvo: stardust, fine motion streaks with depth ---- */
  const DUST = [
    { color: "rgb(80,135,255)", width: 0.75 },
    { color: "rgb(140,210,255)", width: 0.95 },
    { color: "rgb(240,250,255)", width: 1.15 },
  ];
  function drawPolvo(F, t) {
    c.globalCompositeOperation = "lighter";
    const sA = (1 - ss(TL.reveal[0] + 0.08, TL.reveal[1] - 0.06, F.p)) * F.vis;
    haze(F, t, sA * 0.8);
    c.lineCap = "round";
    const NB = 5;
    buckets(NP);
    let n = 0;
    for (let i = 0; i < NP; i++) {
      const z = PZ[i];
      const G = place(i, F, t, OUT);
      const a0 = OUT[2];
      if (a0 < 0.01) continue;
      const x = OUT[0], y = OUT[1];
      /* short streaks: dust, not rain; the ones settling on the tablet are points */
      const len = Math.min(8, (0.6 + 5 * z * z) * OUT[6]) * (G >= 1 ? 0.35 : 1);
      const tw = 0.55 + 0.45 * Math.sin(t * (2 + z * 3) + PPH[i]);
      const a = a0 * (0.3 + 0.7 * z) * (0.45 + 0.55 * tw);
      const zc = z < 0.5 ? 0 : z < 0.9 ? 1 : 2;
      BK[n] = zc * NB + Math.min(NB - 1, (a * NB) | 0);
      BG[n * 4] = x - OUT[4] * len; BG[n * 4 + 1] = y - OUT[5] * len;
      BG[n * 4 + 2] = x; BG[n * 4 + 3] = y;
      n++;
      /* the nearest grains catch the light: a small soft glint, never a star */
      if (z > 0.985 && tw > 0.8) glow(x, y, 4 + 6 * (z - 0.985) * 60, a0 * 0.35, 2);
    }
    sortBuckets(n, 3 * NB);
    for (let b = 0; b < 3 * NB; b++) {
      const e = BSTART[b + 1];
      if (e === BSTART[b]) continue;
      const zc = (b / NB) | 0, ab = b % NB;
      c.strokeStyle = DUST[zc].color;
      c.lineWidth = DUST[zc].width;
      c.globalAlpha = (ab + 0.6) / NB;
      c.beginPath();
      for (let o = BSTART[b]; o < e; o++) {
        const k = ORD[o] * 4;
        c.moveTo(BG[k], BG[k + 1]);
        c.lineTo(BG[k + 2] + 0.01, BG[k + 3] + 0.01);
      }
      c.stroke();
    }
    /* the head of the stream, a soft core of light */
    if (sA > 0.01) {
      streamPt(F.head, 0, 0.5, t, Q2);
      glow(Q2[0], Q2[1], WB * 0.1, 0.35 * sA, 0);
      glow(Q2[0], Q2[1], WB * 0.03, 0.6 * sA, 2);
    }
    c.globalAlpha = 1;
  }

  /* ---- 3 pixeles: square pixels on one grid, the tablet assembles cell by cell ----
     Everything sits on the reveal mask's grid: pixels in the stream on its
     half cells, pixels on the tablet on its full cells, exactly where the
     cells of the photograph appear. */
  const PIX = ["#1d5fd1", "#3d8bff", "#4fc3f7", "#eaf8ff"];
  function drawPix(F, t) {
    c.globalCompositeOperation = "source-over";
    const cs = CB.cs || (portrait ? 8 : 12), hc = cs / 2;
    const gx0 = Math.round(T.x0), gy0 = Math.round(T.y0);
    const cellX = (x, g) => gx0 + Math.floor((x - gx0) / g) * g;
    const cellY = (y, g) => gy0 + Math.floor((y - gy0) / g) * g;
    const NB = 4;
    /* bucket: (on the tablet) x 4 colors x NB alphas; geometry: x, y, size */
    buckets(NP * 3);
    let n = 0;
    const add = (on, col, a, x, y, g) => {
      if (a < 0.08) return;
      BK[n] = (on ? 4 * NB : 0) + col * NB + Math.min(NB - 1, (a * NB) | 0);
      BG[n * 4] = x + 1; BG[n * 4 + 1] = y + 1; BG[n * 4 + 2] = g - 2;
      n++;
    };
    /* once the band of the front has passed, its pixels have handed over to the photograph */
    const settle = 1 - ss(0.86, 1, F.Rn);
    for (let i = 0; i < NP; i++) {
      const z = PZ[i];
      const G = place(i, F, t, OUT);
      let a0 = OUT[2];
      if (a0 < 0.02) continue;
      const on = G > 0.5;
      if (on) a0 *= settle;
      const g = on ? cs : hc;
      const X = cellX(OUT[0], g), Y = cellY(OUT[1], g);
      const blink = fract(t * 0.7 + PPH[i]) < 0.12 ? 1 : 0;
      const col = z > 0.9 || blink ? 3 : z > 0.55 ? 2 : z > 0.22 ? 1 : 0;
      const a = a0 * (col === 3 ? 1 : 0.55 + 0.45 * z);
      add(on, col, a, X, Y, g);
      /* a trail behind each pixel in the stream, in whole cells */
      if (!on && z > 0.3) {
        const sx = Math.round(OUT[4] * 1.2) * g, sy = Math.round(OUT[5] * 1.2) * g;
        if (sx || sy) {
          add(false, Math.max(0, col - 1), a * 0.5, X - sx, Y - sy, g);
          if (z > 0.6) add(false, Math.max(0, col - 2), a * 0.25, X - 2 * sx, Y - 2 * sy, g);
        }
      }
    }
    sortBuckets(n, 8 * NB);
    let clipped = false;
    for (let b = 0; b < 8 * NB; b++) {
      const e = BSTART[b + 1];
      if (e === BSTART[b]) continue;
      /* pixels that have landed stay inside the tablet */
      if (b >= 4 * NB && !clipped) {
        c.save();
        c.beginPath(); rrect(c, T.x0, T.y0, T.x1, T.y1, T.r); c.clip();
        clipped = true;
      }
      const col = ((b % (4 * NB)) / NB) | 0, ab = b % NB;
      c.fillStyle = PIX[col];
      c.globalAlpha = (ab + 1) / NB;
      c.beginPath();
      for (let o = BSTART[b]; o < e; o++) {
        const k = ORD[o] * 4, sz = BG[k + 2];
        c.rect(BG[k], BG[k + 1], sz, sz);
      }
      c.fill();
    }
    if (clipped) c.restore();
    /* the assembling front: cells flash bright as they land, a few scouts run ahead */
    if (F.Rn > 0 && F.Q < QPAD && ARR) {
      const band = 0.05, q = F.Q;
      c.save();
      c.beginPath(); rrect(c, T.x0, T.y0, T.x1, T.y1, T.r); c.clip();
      for (let pass = 0; pass < 3; pass++) {
        c.beginPath();
        for (let j = 0; j < MROWS; j++) {
          for (let i = 0; i < MCOLS; i++) {
            const k = j * MCOLS + i, d = q - ARR[k];
            const x = gx0 + i * cs, y = gy0 + j * cs;
            if (pass < 2 && d > 0 && d < band) {
              if (pass === 0 ? d < band * 0.3 : d >= band * 0.3 && hash(i + 7, j) > (d - band * 0.3) / (band * 0.7)) c.rect(x + 1, y + 1, cs - 2, cs - 2);
            } else if (pass === 2 && d <= 0 && d > -0.03 && hash(i, j + 3) > 0.8) {
              c.rect(x + 1, y + 1, hc - 2, hc - 2);
            }
          }
        }
        c.globalAlpha = [0.95, 0.55, 0.8][pass] * F.vis * settle;
        c.fillStyle = ["#eaf8ff", "#4fc3f7", "#7fd0ff"][pass];
        c.fill();
      }
      c.restore();
    }
    /* the head of the stream: a crisp block of nine half cells */
    const sA = (1 - ss(TL.reveal[0] + 0.08, TL.reveal[1] - 0.06, F.p)) * F.vis;
    if (sA > 0.01) {
      streamPt(F.head, 0, 0.5, t, Q2);
      const X = cellX(Q2[0], hc), Y = cellY(Q2[1], hc);
      c.globalAlpha = sA;
      c.fillStyle = "#eaf8ff";
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) c.fillRect(X + a * hc + 1, Y + b * hc + 1, hc - 2, hc - 2);
    }
    c.globalAlpha = 1;
  }

  function drawFX(F, t) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    if (F.Rn > 0 && F.room < 1 && cropOK) {
      drawTablet(F, t);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    if (F.vis <= 0.002) return;
    if (S === 1) drawCinta(F, t);
    else if (S === 2) drawPolvo(F, t);
    else drawPix(F, t);
    drawRim(F, t);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
  }

  /* ---------------- frame orchestration ---------------- */
  let pT = 0, pS = 0, tLast = 0, raf = 0, visible = true;
  function readScroll() {
    const r = hero.getBoundingClientRect();
    const len = r.height - H;
    pT = len > 0 ? clamp(-r.top / len, 0, 1) : 1;
  }
  const memo = new Map();
  function setStyle(node, prop, v) {
    let m = memo.get(node);
    if (!m) memo.set(node, (m = {}));
    if (m[prop] === v) return;
    m[prop] = v;
    node.style[prop] = v;
  }
  const xf = (v) => `translate(${v.ox.toFixed(2)}px,${v.oy.toFixed(2)}px) scale(${v.k.toFixed(5)})`;

  function apply(p, t) {
    const F = phase(p, FN);
    viewA(p);
    setStyle(imgA, "transform", xf(VA));
    const dk = reduced ? 0 : ss(TL.dim[0], TL.dim[1], p);
    const dim = 1 - (1 - DIM_TO) * dk;
    const aA = dim * (1 - ss(TL.room[0], TL.room[1] - 0.04, p));
    /* the soft copy sits on top and takes over as the lights go down; the
       sharp one under it keeps the total at aA, so nothing dips mid fade.
       Two opacities, no filter: nothing is re-blurred per frame */
    const aS = imgS && imgS.complete && imgS.naturalWidth ? aA * dk : 0;
    const aH = aS < 0.999 ? Math.max(0, (aA - aS) / (1 - aS)) : 0;
    setStyle(imgA, "opacity", aH.toFixed(3));
    setStyle(imgA, "visibility", aH <= 0.001 ? "hidden" : "visible");
    if (imgS) {
      setStyle(imgS, "transform", xf(VA));
      setStyle(imgS, "opacity", aS.toFixed(3));
      setStyle(imgS, "visibility", aS <= 0.001 ? "hidden" : "visible");
    }
    setStyle(imgB, "transform", xf(VB));
    const shownB = F.room;
    setStyle(imgB, "opacity", shownB.toFixed(3));
    setStyle(imgB, "visibility", shownB <= 0.001 ? "hidden" : "visible");

    const aOut = ss(TL.copyA[0], TL.copyA[1], p), bIn = ss(TL.copyB[0], TL.copyB[1], p);
    setStyle(copyA, "opacity", (1 - aOut).toFixed(3));
    setStyle(copyA, "transform", `translateY(${(-14 * aOut).toFixed(2)}px)`);
    setStyle(copyA, "visibility", aOut >= 1 ? "hidden" : "visible");
    setStyle(copyB, "opacity", bIn.toFixed(3));
    setStyle(copyB, "transform", `translateY(${(14 * (1 - bIn)).toFixed(2)}px)`);
    setStyle(copyB, "pointerEvents", bIn > 0.6 ? "auto" : "none");
    stage.style.setProperty("--scrim", (0.3 + 0.7 * Math.max(1 - aOut, bIn)).toFixed(3));

    if (!reduced) drawFX(F, t);
  }

  function frame(now) {
    raf = 0;
    const t = now / 1000, dt = Math.min(0.05, tLast ? t - tLast : 0.016);
    tLast = t;
    readScroll();
    pS += (pT - pS) * (1 - Math.exp(-dt * 9));
    if (Math.abs(pT - pS) < 0.0002) pS = pT;
    apply(pS, t);
    if (visible && alive) raf = requestAnimationFrame(frame);
  }
  const start = () => {
    if (!raf && alive) raf = requestAnimationFrame(frame);
  };

  function resize() {
    W = stage.clientWidth; H = stage.clientHeight;
    const was = portrait;
    portrait = W / H < 0.9;
    stage.classList.toggle("tall", portrait);
    WB = Math.max(Math.min(W, H), 0.62 * Math.max(W, H));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    fx.width = Math.round(W * dpr); fx.height = Math.round(H * dpr);
    viewB();
    layoutTablet();
    buildArms();
    buildPath();
    if (!reduced) {
      buildCrop();
      buildMask();
    }
    if (!NP || was !== portrait) seed();
  }

  function onFocus() {
    if (pT > 0.9) return;
    const r = hero.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + r.top + (r.height - H), behavior: "auto" });
  }
  /* with reduced motion the hero is two still screens, "ayer" with its
     statement and then "hoy": the scroll only picks which one shows */
  let still = -1;
  function onStillScroll() {
    readScroll();
    const k = pT >= 0.5 ? 1 : 0;
    if (k === still) return;
    still = k;
    apply(k, 0);
  }
  function onResize() {
    /* a phone's toolbar showing or hiding fires resize with the stage unchanged */
    const d = Math.min(window.devicePixelRatio || 1, 2);
    if (stage.clientWidth === W && stage.clientHeight === H && d === dpr) return;
    resize();
    if (reduced) {
      still = -1;
      onStillScroll();
    } else apply(pS, performance.now() / 1000);
  }
  function onImgB() {
    if (alive && !reduced) buildCrop();
  }

  function init() {
    if (!alive) return;
    resize();
    ctas.forEach((a) => a.addEventListener("focus", onFocus));
    window.addEventListener("resize", onResize);
    imgB.addEventListener("load", onImgB);
    if (reduced) {
      onStillScroll();
      window.addEventListener("scroll", onStillScroll, { passive: true });
      stage.classList.add("ready");
      return;
    }
    readScroll();
    pS = pT;
    apply(pS, performance.now() / 1000);
    stage.classList.add("ready");
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (es) => {
          visible = es[0].isIntersecting;
          if (visible) start();
        },
        { rootMargin: "80px" },
      );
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
    window.removeEventListener("scroll", onStillScroll);
    imgB.removeEventListener("load", onImgB);
    ctas.forEach((a) => a.removeEventListener("focus", onFocus));
    /* the inline styles stay as they are: a remount (a new style) takes over from them without a flash */
    stage.classList.remove("ready", "tall");
    memo.clear();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, fx.width, fx.height);
    CROP.width = COMP.width = MASK.width = 1;
  };
}
