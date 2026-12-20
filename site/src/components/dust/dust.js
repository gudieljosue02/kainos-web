/*
 * The page dust: one river of stardust that runs the whole length of the
 * page, behind the cards and the copy, and makes each block appear the way
 * it made the tablet appear in the hero.
 *
 * The river leaves the bottom of the hero where the tablet's pour crosses
 * it (the hero publishes that point as data-dust-exit) and winds down the
 * page through every block marked with data-dust, in reading order:
 *
 *   text   a run of copy (eyebrow, title, lead, footnote): a slanted front
 *          of dust sweeps it in line by line, the copy sharp behind it
 *   card   a blue card: the dust converges on its top left corner and
 *          fills its shape, a front opens across it from that corner with
 *          the card drawn sharp behind, two arms of light trace its
 *          outline, and the card rises out of depth into place; whole
 *          figures count up once it is sharp
 *   panel  a large card (the live ultrasound, the comparison, the form):
 *          the same, but it hinges up like a screen
 *
 * then the dust gathers at the block's far corner and flows on to the next.
 * Blocks side by side split the river into branches that join again below
 * them. Each reveal is scrubbed by the scroll position (smoothed, and it
 * plays backwards when the reader scrolls back up); a block that sits fully
 * on screen for a moment always ends fully revealed. Scroll speed drives
 * the flow and the length of the streaks; at rest the river keeps a gentle
 * drift, and after a while without input the loop sleeps.
 *
 * Geometry. The river is a line in "flow space" (s, in px of travel) made
 * of segments: a transit between two stages, then the content of a stage
 * (its blocks, and the short transits between blocks stacked in one
 * column). Grain i sits at s = (i + jitter) * D + phase, so the grains in
 * any stretch of the river are a contiguous run of indices and a frame
 * only visits the ones on screen. Each grain also has a lane (which branch
 * it takes and where across the stream it rides), a depth, and a role
 * inside a block: front (rides the front and fills the shape ahead of it),
 * feed (flows in from the corner behind the front) or arm (runs along the
 * outline of a card).
 *
 * The reveals are purely visual: a transform and an opacity on the block,
 * and a veil drawn over the part not revealed yet (see veils below), never
 * display or visibility, so the copy stays in the DOM for screen readers
 * and find in page, and nothing moves in layout. Layout is read only when
 * measuring (mount, resize, fonts, language, reflow); a frame reads the
 * scroll position and writes transforms, opacities and pixels.
 */

import { FLOW, stepFlow } from "./flow";

const HALF_PI = Math.PI / 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lin = (e0, e1, x) => clamp((x - e0) / (e1 - e0), 0, 1);
const ss = (e0, e1, x) => {
  const t = lin(e0, e1, x);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const fmod = (a, n) => a - Math.floor(a / n) * n;
const fract = (v) => v - Math.floor(v);

const TEXT = 0, CARD = 1, PANEL = 2;
const KINDS = { text: TEXT, card: CARD, panel: PANEL };

/* phases of a reveal, as fractions of its progress r:
   0..A_END   the dust arrives at the corner and spreads into the shape
   A_END..F_END  the front opens across the block
   F_END..1   the dust gathers at the far corner and flows on */
const A_END = 0.14;
const F_END = 0.84;
/* in a grain's own cycle through a block (q, 0..1): it travels in from
   the corner until Q_IN, then rides, then leaves after Q_OUT */
const Q_IN = 0.18;
const Q_OUT = 0.86;
/* grains per px of river, and the share a phone draws */
const DENSITY = 0.38;
const PHONE_SHARE = 0.45;
const DPR_CAP = 1.75;
/* the loop sleeps after this long without scroll, pointer or resize */
const IDLE_MS = 20000;
/* veils draw at no more than this pixel ratio */
const VD_CAP = 1.5;

/**
 * @param {HTMLCanvasElement} canvas
 */
export function mountDust(canvas) {
  const ctx = canvas.getContext("2d");
  const ac = new AbortController();
  const on = (t, type, fn, o) => t.addEventListener(type, fn, Object.assign({ signal: ac.signal }, o || {}));
  let alive = true;

  /* ------------------------------------------------------------ state */
  let W = 1, H = 1, dpr = 1, narrow = false, phone = false;
  let navH = 58, heroEnd = 0, exitX = 0, exitW = 12;
  /** @type {any[]} */ let blocks = [];
  /** @type {any[]} */ let stages = [];
  /** @type {any[]} */ let segs = [];
  let L = 1, N = 0, D = 1;
  let PJ, PL, PZ, PPH, PR, PW, PV, PXp, PYp, PT;
  let sy = 0, syPrev = 0, frameNo = 0, snap = true, lastInput = 0, lastMove = 0;
  let measured = false;

  /* ------------------------------------------------------------ sprites */
  function sprite(stops) {
    const s = document.createElement("canvas");
    s.width = s.height = 64;
    const x = s.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 64);
    return s;
  }
  /* a glint that reads on light paper: a pale cyan core in a blue halo */
  const GLINT = sprite([
    [0, "rgba(214,242,255,1)"],
    [0.16, "rgba(127,208,255,.85)"],
    [0.42, "rgba(29,95,209,.2)"],
    [1, "rgba(29,95,209,0)"],
  ]);

  /* ------------------------------------------------------------ measuring */
  /* untransformed position of an element in the document */
  function docBox(el, out) {
    let x = 0, y = 0, n = el;
    while (n) {
      x += n.offsetLeft;
      y += n.offsetTop;
      n = n.offsetParent;
    }
    out.x = x;
    out.y = y;
    out.w = el.offsetWidth;
    out.h = el.offsetHeight;
    return out;
  }
  /* right edge of the inked text of an element, in the document */
  function inkRight(el) {
    const rg = document.createRange();
    rg.selectNodeContents(el);
    const rs = rg.getClientRects();
    let r = -Infinity;
    for (let k = 0; k < rs.length; k++) if (rs[k].width > 0) r = Math.max(r, rs[k].right);
    return r === -Infinity ? null : r + window.scrollX;
  }

  function collect() {
    const els = Array.from(document.querySelectorAll("[data-dust]"));
    const out = [];
    for (const el of els) {
      const kind = KINDS[el.dataset.dust];
      if (kind === undefined) continue;
      const prev = out[out.length - 1];
      /* copy that follows copy in the same container is one run */
      if (kind === TEXT && prev && prev.kind === TEXT && prev.els[prev.els.length - 1].nextElementSibling === el) {
        prev.els.push(el);
        continue;
      }
      const old = blocks.find((b) => b.el === el);
      out.push(
        old
          ? Object.assign(old, { els: [el] })
          : {
              kind,
              el,
              els: [el],
              subs: [],
              x: 0, y: 0, w: 1, h: 1, rad: 0, dmax: 1, diag: 0, arm: 1,
              dx: 1, dy: 0, S: 1, soft: 24,
              r: 0, tgt: 0, latch: false, inside: 0, col: 0, vOn: false, vAny: false,
              f: 0, fill: 0, rel: 0, silh: 0, reach0: 0, reach1: 0, eddy: 0, wait: 0,
              P: 1300, ty: 0, tz: 0, ca: 1, sa: 0, sc: 1, flat: true,
              count: el.querySelector("[data-count]"), counted: false, start: null,
              landT: -1e9, landed: false, key: "", force: 0,
            },
      );
    }
    /* blocks that are gone (a re-render) hand their nodes back clean */
    for (const b of blocks) if (!out.includes(b)) release(b);
    blocks = out;
  }

  const BOX = { x: 0, y: 0, w: 0, h: 0 };
  function measureBlock(b) {
    if (b.kind === TEXT) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, lh = 0;
      b.subs = b.els.map((el) => {
        docBox(el, BOX);
        const ink = inkRight(el);
        const cs = getComputedStyle(el);
        const fsz = parseFloat(cs.fontSize) || 16;
        lh += parseFloat(cs.lineHeight) || fsz * 1.2;
        x0 = Math.min(x0, BOX.x);
        x1 = Math.max(x1, ink === null ? BOX.x + BOX.w : Math.min(BOX.x + BOX.w, ink));
        y0 = Math.min(y0, BOX.y);
        y1 = Math.max(y1, BOX.y + BOX.h);
        return { el, x: BOX.x, y: BOX.y, w: BOX.w, h: BOX.h, s0: 0, S: 1 };
      });
      lh /= b.subs.length;
      b.x = x0; b.y = y0; b.w = Math.max(1, x1 - x0); b.h = Math.max(1, y1 - y0);
      /* the front is a slanted line: each line of copy starts after the
         one above it has travelled a good part of the way */
      const lag = clamp(0.42 * b.w, 2.5 * lh, 12 * lh);
      const n = Math.hypot(lh, lag);
      b.dx = lh / n;
      b.dy = lag / n;
      b.S = b.w * b.dx + b.h * b.dy;
      b.soft = clamp(0.5 * lh, 10, 30);
      for (const s of b.subs) {
        s.s0 = (s.x - b.x) * b.dx + (s.y - b.y) * b.dy;
        s.S = Math.max(1, s.w * b.dx + s.h * b.dy);
      }
      b.silh = 0.05;
    } else {
      /* a card's exact box, read with its transform set aside for a moment,
         so its veil lines up with its edges to the fraction of a pixel */
      const el = b.el, tf = el.style.transform;
      if (tf) el.style.transform = "none";
      const rc = el.getBoundingClientRect();
      if (tf) el.style.transform = tf;
      b.x = rc.left + window.scrollX; b.y = rc.top + window.scrollY; b.w = Math.max(1, rc.width); b.h = Math.max(1, rc.height);
      b.rad = Math.min(parseFloat(getComputedStyle(b.el).borderTopLeftRadius) || 0, b.w / 2, b.h / 2);
      b.dmax = Math.hypot(b.w, b.h);
      b.diag = Math.atan2(b.h, b.w);
      b.soft = clamp(0.06 * b.dmax, 12, 30);
      /* the two arms of the outline, each from the top left corner to the bottom right one */
      b.arm = b.w + b.h + (Math.PI - 4) * b.rad;
      b.silh = 1;
    }
  }

  function measure() {
    W = window.innerWidth;
    H = window.innerHeight;
    narrow = W < 900;
    phone = W < 720;
    const nav = document.querySelector(".nav");
    navH = nav ? nav.offsetHeight : 58;
    sy = window.scrollY;
    const hero = document.getElementById("inicio");
    if (hero) {
      docBox(hero, BOX);
      heroEnd = BOX.y + BOX.h;
      const ex = (hero.dataset.dustExit || "").split(",").map(Number);
      exitX = ex.length === 2 && isFinite(ex[0]) ? ex[0] : W * 0.7;
      exitW = ex.length === 2 && isFinite(ex[1]) ? ex[1] : 14;
    } else {
      heroEnd = 0;
      exitX = W * 0.5;
      exitW = 14;
    }
    collect();
    blocks.forEach((b, k) => {
      b.idx = k;
      measureBlock(b);
    });
    BONE = getComputedStyle(document.body).backgroundColor || BONE;
    buildStages();
    buildRiver();
    resizeCanvas();
    measured = true;
  }

  /* ------------------------------------------------------------ stages */
  /* Blocks whose heights overlap share a stage; inside it, blocks that
     overlap horizontally share a track (a column), read top to bottom. */
  function buildStages() {
    const order = blocks.slice().sort((a, b) => a.y - b.y || a.x - b.x);
    stages = [];
    let cur = null;
    for (const b of order) {
      if (cur && b.y < cur.bottom - 6) {
        cur.blocks.push(b);
        cur.bottom = Math.max(cur.bottom, b.y + b.h);
      } else {
        cur = { blocks: [b], top: b.y, bottom: b.y + b.h, tracks: [] };
        stages.push(cur);
      }
    }
    for (const st of stages) {
      const byX = st.blocks.slice().sort((a, b) => a.x - b.x);
      for (const b of byX) {
        let tr = st.tracks.find((t) => Math.min(t.x1, b.x + b.w) - Math.max(t.x0, b.x) > 8);
        if (!tr) st.tracks.push((tr = { x0: b.x, x1: b.x + b.w, blocks: [], items: [] }));
        tr.blocks.push(b);
        tr.x0 = Math.min(tr.x0, b.x);
        tr.x1 = Math.max(tr.x1, b.x + b.w);
      }
      st.tracks.sort((a, b) => a.x0 - b.x0);
      st.tracks.forEach((tr, ti) => {
        tr.blocks.sort((a, b) => a.y - b.y);
        for (const b of tr.blocks) b.col = ti;
      });
    }
  }

  /* ------------------------------------------------------------ the river */
  const blockLen = (b) => (b.kind === TEXT ? 1.0 : b.kind === CARD ? 1.8 : 1.4) * (b.w + b.h);
  const PAIR = 14; /* floats per transit curve: E, P1, P2, A, w0, wm, w1, vis, amb, len */
  function transit(fromSt, toSt) {
    const ka = fromSt < 0 ? 1 : stages[fromSt].tracks.length;
    const kb = toSt >= stages.length ? 1 : stages[toSt].tracks.length;
    /* the branches in use: the pairs of tracks whose share of the lanes overlap */
    const used = [];
    for (let i = 0; i < ka; i++) for (let j = 0; j < kb; j++) if (Math.max(i / ka, j / kb) < Math.min((i + 1) / ka, (j + 1) / kb)) used.push((i * kb + j) * PAIR);
    return { type: 0, from: fromSt, to: toSt, ka, kb, used, pairs: new Float64Array(ka * kb * PAIR), s0: 0, s1: 0, y0: 0, y1: 0 };
  }
  function buildRiver() {
    segs = [];
    let s = 0;
    const exitPt = (st, ti) => {
      if (st < 0) return [exitX, heroEnd];
      const tr = stages[st].tracks[ti];
      const b = tr.blocks[tr.blocks.length - 1];
      return [b.x + b.w, b.y + b.h];
    };
    const entryPt = (st, ti) => {
      if (st >= stages.length) {
        const last = stages[stages.length - 1];
        return [Math.min(W - 20, last.tracks[0].x1 + 60), last.bottom + 260];
      }
      const b = stages[st].tracks[ti].blocks[0];
      return [b.x, b.y];
    };
    const addTransit = (a, b) => {
      const t = transit(a, b);
      let len = 0, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < t.ka; i++) {
        for (let j = 0; j < t.kb; j++) {
          const E = exitPt(a, i), A = entryPt(b, j);
          len += Math.hypot(A[0] - E[0], A[1] - E[1]) * 1.18;
          y0 = Math.min(y0, E[1], A[1]);
          y1 = Math.max(y1, E[1], A[1]);
        }
      }
      len = Math.max(40, len / (t.ka * t.kb));
      /* out of the hero the river runs denser and slower, as dense as the
         pour it continues */
      if (a < 0) len *= 2.2;
      t.s0 = s;
      t.s1 = s += len;
      t.y0 = y0 - 120;
      t.y1 = y1 + 220;
      segs.push(t);
    };
    if (!stages.length) {
      L = 1;
      return;
    }
    addTransit(-1, 0);
    stages.forEach((st, si) => {
      let total = 0;
      for (const tr of st.tracks) {
        tr.items = [];
        let acc = 0;
        tr.blocks.forEach((b, k) => {
          if (k > 0) {
            const p = tr.blocks[k - 1];
            const len = Math.max(30, Math.hypot(b.x - p.x - p.w, b.y - p.y - p.h) * 1.18);
            tr.items.push({ type: 0, a: p, b, c0: acc, c1: (acc += len), pair: new Float64Array(PAIR) });
          }
          tr.items.push({ type: 1, b, c0: acc, c1: (acc += blockLen(b)) });
        });
        for (const it of tr.items) {
          it.c0 /= acc;
          it.c1 /= acc;
        }
        tr.len = acc;
        total += acc;
      }
      segs.push({ type: 1, st, si, s0: s, s1: (s += total), y0: st.top - 160, y1: st.bottom + 260 });
      addTransit(si, si + 1);
    });
    L = s;
    allocGrains();
  }

  function allocGrains() {
    const n = Math.max(1, Math.round(L * DENSITY * (phone ? PHONE_SHARE : 1)));
    D = L / n;
    if (n === N) return;
    N = n;
    PJ = new Float32Array(N); PL = new Float32Array(N); PZ = new Float32Array(N); PPH = new Float32Array(N);
    PR = new Float32Array(N); PW = new Float32Array(N); PV = new Float32Array(N);
    PXp = new Float32Array(N); PYp = new Float32Array(N); PT = new Int32Array(N);
    for (let i = 0; i < N; i++) {
      PJ[i] = Math.random();
      PL[i] = Math.random();
      PZ[i] = Math.pow(Math.random(), 1.6);
      PPH[i] = Math.random() * Math.PI * 2;
      PR[i] = Math.random();
      PW[i] = Math.random();
      PV[i] = 0.4 + Math.random() * 1.2;
      PT[i] = -10;
    }
    allocBuckets(Math.min(N, 30000));
  }

  /* ------------------------------------------------------------ veils
     The part of a block the dust has not revealed yet is hidden by a veil:
     a small canvas laid over the block (in the document, above the paper)
     that paints the paper itself there, with a dusty edge along the front,
     and draws the block's dust on it. A card's veil is projected through
     the same perspective as the card, so it sits exactly on it as the card
     rises. The blocks themselves only ever change transform and opacity,
     which the compositor handles without repainting them, and a veil
     exists only while its block is part way through appearing. */
  const VEILS = new Map();
  function veilOf(b) {
    let v = VEILS.get(b);
    if (!v) {
      const cv = document.createElement("canvas");
      cv.className = "dz-veil";
      cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
      const g = cv.getContext("2d");
      v = { cv, g, grain: g.createPattern(GRAIN, "repeat"), on: false, x: 0, y: 0, w: 0, h: 0, vd: 1 };
      VEILS.set(b, v);
    }
    return v;
  }
  /* a veil is the size of its block with a small margin; a card's follows
     the card as it rises (its projection never outgrows the card) */
  function placeVeil(b, v) {
    const m = b.kind === TEXT ? 2 : 6;
    const w = Math.ceil(b.w + 2 * m), h = Math.ceil(b.h + 2 * m);
    const vd = Math.min(dpr, VD_CAP);
    const cw = Math.max(1, Math.round(w * vd)), ch = Math.max(1, Math.round(h * vd));
    if (v.cv.width !== cw || v.cv.height !== ch) {
      v.cv.width = cw;
      v.cv.height = ch;
    }
    if (v.cv.style.width !== w + "px") {
      v.cv.style.width = w + "px";
      v.cv.style.height = h + "px";
    }
    let x0 = b.x - m, y0 = b.y - m;
    if (b.kind !== TEXT && !b.flat) {
      let mx = Infinity, my = Infinity;
      for (let c = 0; c < 4; c++) {
        proj(b, c & 1 ? b.w : 0, c & 2 ? b.h : 0, EXA);
        mx = Math.min(mx, EXA[0]);
        my = Math.min(my, EXA[1]);
      }
      x0 = Math.floor(mx - m);
      y0 = Math.floor(my - m);
    }
    if (v.x !== x0 || v.y !== y0) v.cv.style.transform = `translate(${x0}px,${y0}px)`;
    v.x = x0; v.y = y0; v.w = w; v.h = h; v.vd = vd;
  }
  function veilShow(b) {
    const v = veilOf(b);
    placeVeil(b, v);
    if (!v.on) {
      v.on = true;
      v.cv.classList.add("on");
    }
    return v;
  }
  function veilHide(b) {
    const v = VEILS.get(b);
    if (!v || !v.on) return;
    /* hidden without touching layout, and its pixels let go */
    v.on = false;
    v.cv.classList.remove("on");
    v.cv.width = v.cv.height = 1;
    v.w = v.h = 0;
  }
  /* a fine grain the front's edge breaks up through */
  const GRAIN = (() => {
    const n = 64, c = document.createElement("canvas");
    c.width = c.height = n;
    const x = c.getContext("2d"), id = x.createImageData(n, n);
    for (let k = 0; k < n * n; k++) {
      const v = Math.random();
      id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = 255;
      id.data[k * 4 + 3] = v < 0.45 ? 0 : v > 0.8 ? 255 : ((v - 0.45) / 0.35) * 255;
    }
    x.putImageData(id, 0, 0);
    return c;
  })();
  let BONE = "#f6f4ef";

  /* hand a block back to plain layout: no inline styles, no classes */
  function release(b) {
    b.vOn = false;
    for (const sb of b.subs) sb.vOn = false;
    veilHide(b);
    for (const el of b.els) {
      el.style.removeProperty("opacity");
      el.style.removeProperty("transform");
      el.classList.remove("dz-live", "dz-land");
    }
  }

  /* per frame values of a block that the grains and the styles share */
  function shape(b, now) {
    const r = b.r;
    b.fill = ss(0, A_END, r);
    b.f = lin(A_END, F_END, r);
    b.rel = ss(F_END, 1, r);
    if (b.kind !== TEXT) {
      const e = easeOut(lin(0, F_END, r)), q = 1 - e;
      let a;
      if (b.kind === PANEL) {
        b.P = 1600; b.ty = 80 * q; b.tz = 0; a = 30 * q; b.sc = 0.9 + 0.1 * e;
      } else if (narrow) {
        b.P = 900; b.ty = 150 * q; b.tz = 0; a = 28 * q; b.sc = 0.9 + 0.1 * e;
      } else {
        b.P = 1300; b.ty = 110 * q; b.tz = -360 * q; a = 20 * q; b.sc = 1;
      }
      b.adeg = a;
      b.ca = Math.cos((a * Math.PI) / 180);
      b.sa = Math.sin((a * Math.PI) / 180);
      b.flat = q < 0.0005;
      /* how far each arm of the outline has been traced, as 0..1 */
      const rho = b.f * b.dmax, w = b.w, h = b.h;
      b.reach0 = clamp(((rho <= w ? rho : w + Math.sqrt(rho * rho - w * w)) / (w + h)) * 1.03 + 0.01 * (b.f > 0), 0, 1);
      b.reach1 = clamp(((rho <= h ? rho : h + Math.sqrt(rho * rho - h * h)) / (w + h)) * 1.03 + 0.01 * (b.f > 0), 0, 1);
      b.eddy = b.landed ? Math.exp(-(now - b.landT) / 2600) : 0;
    }
  }

  /* a block's styles for its progress; only written when they change */
  function paint(b, now) {
    const r = b.r;
    const key = r <= 0 ? "0" : r >= 1 ? "1" : r.toFixed(4);
    if (key === b.key) return;
    b.key = key;
    if (r <= 0) {
      for (const el of b.els) {
        el.classList.remove("dz-live", "dz-land");
        el.style.removeProperty("transform");
        el.style.opacity = "0";
      }
      for (const sb of b.subs) sb.vOn = false;
      b.vOn = false;
      b.landed = false;
      return;
    }
    if (r >= 1) {
      release(b);
      if (!b.landed) {
        b.landed = true;
        b.landT = now;
        /* a light passes through the card once it lands */
        if (b.kind !== TEXT) b.el.classList.add("dz-land");
      }
      return;
    }
    if (r < 0.5 && b.landed) {
      b.landed = false;
      b.el.classList.remove("dz-land");
    }
    if (b.kind === TEXT) {
      /* each line of copy is hidden until the front reaches it, veiled
         while the front crosses it, and left alone once it is past */
      const c = b.f * (b.S + b.soft);
      for (const sb of b.subs) {
        const el = sb.el;
        if (c <= sb.s0) {
          el.style.opacity = "0";
          sb.vOn = false;
        } else {
          el.style.removeProperty("opacity");
          sb.vOn = c - b.soft < sb.s0 + sb.S;
        }
      }
      return;
    }
    const el = b.el;
    if (!el.classList.contains("dz-live")) el.classList.add("dz-live");
    el.style.transform = b.flat
      ? "none"
      : `perspective(${b.P}px) translate3d(0,${b.ty.toFixed(1)}px,${b.tz.toFixed(1)}px) rotateX(${b.adeg.toFixed(2)}deg) scale(${b.sc.toFixed(4)})`;
    /* before the front opens the card is only its swarm of dust */
    const R = b.f * (b.dmax + b.soft);
    if (R <= 0.5) {
      el.style.opacity = "0";
      b.vOn = false;
    } else {
      el.style.removeProperty("opacity");
      b.vOn = R - b.soft < b.dmax;
    }
  }

  /* the outline of a card, projected, as a path on its veil: its rounded
     corners in short arcs, its edges straight (a straight line stays
     straight through a perspective) */
  let OX = 0, OY = 0;
  function cardPath(g, b, out) {
    const w = b.w, h = b.h, r = b.rad;
    g.beginPath();
    /* corners clockwise from the top right one */
    for (let c = 0; c < 4; c++) {
      const cx = c < 2 ? w - r : r, cy = c === 0 || c === 3 ? r : h - r;
      for (let k = 0; k <= 4; k++) {
        const a = (c - 1) * HALF_PI + (HALF_PI * k) / 4;
        proj(b, cx + Math.cos(a) * (r + out), cy + Math.sin(a) * (r + out), EXA);
        if (c === 0 && k === 0) g.moveTo(EXA[0] - OX, EXA[1] - OY);
        else g.lineTo(EXA[0] - OX, EXA[1] - OY);
      }
    }
    g.closePath();
  }
  /* an arc of the front at radius rr around the card's top left corner,
     projected, appended to the current path */
  function frontArc(g, b, rr, rev, move) {
    const n = 18;
    for (let k = 0; k <= n; k++) {
      const a = (HALF_PI * (rev ? n - k : k)) / n;
      proj(b, Math.cos(a) * rr, Math.sin(a) * rr, EXA);
      if (move && k === 0) g.moveTo(EXA[0] - OX, EXA[1] - OY);
      else g.lineTo(EXA[0] - OX, EXA[1] - OY);
    }
  }
  function veilCard(b, v) {
    const g = v.g, sft = b.soft;
    const R = b.f * (b.dmax + sft), r0 = R - sft;
    OX = v.x;
    OY = v.y;
    g.setTransform(v.vd, 0, 0, v.vd, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, v.w, v.h);
    g.save();
    cardPath(g, b, 1.5);
    g.clip();
    g.fillStyle = BONE;
    g.fill();
    g.globalCompositeOperation = "destination-out";
    if (r0 > 0) {
      g.beginPath();
      proj(b, 0, 0, EXA);
      g.moveTo(EXA[0] - OX, EXA[1] - OY);
      frontArc(g, b, r0, false, false);
      g.closePath();
      g.fill();
    }
    /* the soft edge, in four steps */
    g.lineWidth = (sft / 4) * b.sc;
    for (let k = 0; k < 4; k++) {
      const rr = r0 + ((k + 0.5) * sft) / 4;
      if (rr <= 0) continue;
      g.globalAlpha = 0.8 - 0.2 * k;
      g.beginPath();
      frontArc(g, b, rr, false, true);
      g.stroke();
    }
    /* and the grain it breaks up through */
    g.beginPath();
    frontArc(g, b, R + sft * 0.3, false, true);
    if (r0 > 0) frontArc(g, b, r0, true, false);
    else {
      proj(b, 0, 0, EXA);
      g.lineTo(EXA[0] - OX, EXA[1] - OY);
    }
    g.closePath();
    g.clip();
    g.globalAlpha = 0.85;
    g.fillStyle = v.grain;
    g.fillRect(0, 0, v.w, v.h);
    g.restore();
    veilDust(g, b.idx);
  }
  function veilText(b, v) {
    const g = v.g, vd = v.vd;
    const c = b.f * (b.S + b.soft), sft = b.soft, dx = b.dx, dy = b.dy, BIG = 1e4;
    OX = v.x;
    OY = v.y;
    g.setTransform(vd, 0, 0, vd, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.clearRect(0, 0, v.w, v.h);
    for (const sb of b.subs) {
      if (!sb.vOn) continue;
      const x0 = sb.x - OX, y0 = sb.y - OY;
      g.save();
      g.beginPath();
      g.rect(x0 - 1, y0 - 1, sb.w + 2, sb.h + 2);
      g.clip();
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      g.fillStyle = BONE;
      g.fillRect(x0 - 1, y0 - 1, sb.w + 2, sb.h + 2);
      /* along the front: u runs across it (toward the bottom right), v along it */
      g.setTransform(vd * dx, vd * dy, -vd * dy, vd * dx, vd * (b.x - OX), vd * (b.y - OY));
      g.globalCompositeOperation = "destination-out";
      g.fillRect(-BIG, -BIG, c - sft + BIG, 2 * BIG);
      for (let k = 0; k < 4; k++) {
        g.globalAlpha = 0.8 - 0.2 * k;
        g.fillRect(c - sft + (k * sft) / 4, -BIG, sft / 4, 2 * BIG);
      }
      g.globalAlpha = 0.85;
      g.fillStyle = v.grain;
      g.fillRect(c - sft, -BIG, sft * 1.3, 2 * BIG);
      g.restore();
    }
    veilDust(g, b.idx);
  }
  /* a block's dust recorded this frame, drawn only where its veil is */
  function veilDust(g, bi) {
    const s0 = VSTART[bi], s1 = VSTART[bi + 1];
    if (s1 <= s0) return;
    g.globalCompositeOperation = "source-atop";
    g.lineCap = "butt";
    for (let cls = 0; cls < COLORS.length; cls++) {
      for (let lvl = 0; lvl < 2; lvl++) {
        let any = false;
        g.beginPath();
        for (let m = s0; m < s1; m++) {
          const o = VORD[m] * 6;
          if (VB[o + 5] !== cls || (VB[o + 4] >= 0.4 ? 1 : 0) !== lvl) continue;
          g.moveTo(VB[o] - OX, VB[o + 1] - OY);
          g.lineTo(VB[o + 2] - OX, VB[o + 3] - OY);
          any = true;
        }
        if (!any) continue;
        g.strokeStyle = COLORS[cls].color;
        g.lineWidth = COLORS[cls].width;
        g.globalAlpha = lvl ? 0.8 : 0.4;
        g.stroke();
      }
    }
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
  }
  /* the veils of the blocks on screen that are part way through appearing */
  function veils() {
    /* the recorded grains, grouped by block */
    const nb = blocks.length;
    VSTART.fill(0, 0, nb + 2);
    for (let k = 0; k < NV; k++) VSTART[VBI[k] + 1]++;
    for (let b = 0; b < nb; b++) VSTART[b + 1] += VSTART[b];
    VFILL.fill(0, 0, nb);
    for (let k = 0; k < NV; k++) {
      const b = VBI[k];
      VORD[VSTART[b] + VFILL[b]++] = k;
    }
    for (const b of blocks) {
      if (!b.vAny) {
        veilHide(b);
        continue;
      }
      if (b.y + b.h + 200 < sy || b.y - 200 > sy + H) continue;
      const v = veilShow(b);
      if (b.kind === TEXT) veilText(b, v);
      else veilCard(b, v);
    }
  }

  /* where a reveal should be for the current scroll position */
  function target(b, dt, now, rest) {
    const top = b.y - sy, bottom = top + b.h;
    const span = clamp(0.38 * H, 160, 400);
    let t = (H - top) / span - (b.kind === TEXT ? 0 : b.col * 0.09);
    /* fully on screen for a moment: always complete; and once the reader
       stops, so does everything in the upper part of the screen, so a
       stop or a jump never leaves copy half made */
    if (top >= navH - 4 && bottom <= H + 2) b.inside += dt;
    else b.inside = 0;
    if (b.inside > 260 || (rest && top < H * 0.85 && bottom > navH)) b.latch = true;
    /* reached by keyboard or find in page: revealed whatever the scroll does */
    if (now < b.force) b.latch = true;
    else if (top > H) b.latch = false;
    if (b.latch) t = 1;
    return clamp(t, 0, 1);
  }

  /* reveal at once the block holding an element the reader has reached by
     keyboard or find in page */
  function revealAt(node) {
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    if (!el) return;
    for (const b of blocks) {
      if (b.els.some((e) => e.contains(el))) {
        b.force = performance.now() + 2500;
        if (b.r >= 1) continue;
        b.latch = true;
        b.r = b.tgt = 1;
        b.key = "";
        kick();
      }
    }
  }

  /* ------------------------------------------------------------ figures */
  /* Whole numbers with no multiplier (66 %, 30 x) count up once, right
     aligned in their final width like a meter, and land on the sourced
     value. A decimal or a figure in thousands, millions or billions would
     pass through values no source gives, so those come into focus at their
     final value instead. Only the text node's value changes, so React
     keeps owning the node. */
  const counting = new Set();
  function primeCount(n) {
    const tn = n.firstChild;
    const goal = n.dataset.count || "";
    const val = Number(goal);
    if (!tn || tn.nodeType !== 3) return null;
    const unit = n.nextElementSibling ? n.nextElementSibling.textContent || "" : "";
    const plain = /^\d+$/.test(goal) && val >= 10 && !/[KMB]/i.test(unit);
    counting.add(n);
    if (!plain) {
      n.style.opacity = "0";
      return () => {
        const done = () => {
          n.style.opacity = "";
          counting.delete(n);
        };
        n.animate(
          [
            { opacity: 0, filter: "blur(8px)", transform: "translate3d(0,0.12em,0) scale(0.94)" },
            { opacity: 1, filter: "blur(0px)", transform: "none" },
          ],
          { duration: 760, easing: "cubic-bezier(0.22, 0.72, 0.24, 1)" },
        ).finished.then(done, done);
      };
    }
    n.style.minWidth = n.offsetWidth + "px";
    n.style.textAlign = "end";
    tn.nodeValue = "0";
    return () => {
      const t0 = performance.now(), DUR = 900;
      const tick = (now) => {
        if (!alive) return;
        const q = clamp((now - t0) / DUR, 0, 1);
        const e = 1 - Math.pow(1 - q, 3);
        /* the count snaps to the figure for the last stretch */
        tn.nodeValue = e < 0.9 ? String(Math.floor(((val * e) / 0.9) * 0.97)) : goal;
        if (q < 1) requestAnimationFrame(tick);
        else {
          n.style.minWidth = "";
          n.style.textAlign = "";
          counting.delete(n);
        }
      };
      requestAnimationFrame(tick);
    };
  }
  function figures(b) {
    if (!b.count || b.counted) return;
    /* the figure drops to its starting value on the first frame the card
       shows and counts once the card is sharp; a card that is already
       revealed when the reader gets to it keeps its figure */
    if (!b.start && b.r > 0) {
      if (b.r < 0.5) b.start = primeCount(b.count);
      if (!b.start) b.counted = true;
    }
    if (b.start && b.r > 0.62) {
      b.counted = true;
      b.start();
      b.start = null;
    }
  }

  /* ------------------------------------------------------------ geometry of a block */
  const P2 = new Float64Array(2);
  /* a local point of a block to the document, through its transform */
  function proj(b, lx, ly, out) {
    if (b.kind === TEXT || b.flat) {
      out[0] = b.x + lx;
      out[1] = b.y + ly;
      return;
    }
    const X0 = (lx - b.w / 2) * b.sc, Y0 = (ly - b.h) * b.sc;
    const y2 = Y0 * b.ca + b.ty, z2 = Y0 * b.sa + b.tz;
    const w = 1 - z2 / b.P;
    out[0] = b.x + b.w / 2 + X0 / w;
    out[1] = b.y + b.h + y2 / w;
  }
  /* point u (0..1, top right end to bottom left end) of the front at value f */
  function contour(b, f, u, out) {
    if (b.kind === TEXT) {
      const c = f * b.S, dx = b.dx, dy = b.dy;
      let ax, ay, bx, by;
      if (c <= b.w * dx) { ax = c / dx; ay = 0; } else { ax = b.w; ay = (c - b.w * dx) / dy; }
      if (c <= b.h * dy) { bx = 0; by = c / dy; } else { bx = (c - b.h * dy) / dx; by = b.h; }
      out[0] = ax + (bx - ax) * u;
      out[1] = ay + (by - ay) * u;
      return;
    }
    const R = f * b.dmax;
    let p0 = R > b.w ? Math.acos(b.w / R) : 0;
    let p1 = R > b.h ? Math.asin(Math.min(1, b.h / R)) : HALF_PI;
    if (p0 > p1) p0 = p1 = b.diag;
    const phi = p0 + (p1 - p0) * u;
    out[0] = R * Math.cos(phi);
    out[1] = R * Math.sin(phi);
  }
  /* distance d along arm k of a card's outline, pushed out by off */
  function armPt(b, k, d, off, out) {
    const w = b.w, h = b.h, r = b.rad, q = Math.PI / 4;
    const e1 = (k ? h : w) - 2 * r, e2 = (k ? w : h) - 2 * r;
    const L1 = r * q, L2 = L1 + e1, L3 = L2 + r * 2 * q, L4 = L3 + e2;
    const R = r + off;
    let a, cx, cy;
    if (d < L1) {
      a = k ? 5 * q - d / Math.max(r, 0.01) : 5 * q + d / Math.max(r, 0.01);
      cx = r; cy = r;
    } else if (d < L2) {
      const t = d - L1;
      if (k) { out[0] = -off; out[1] = r + t; } else { out[0] = r + t; out[1] = -off; }
      return;
    } else if (d < L3) {
      const t = (d - L2) / Math.max(r, 0.01);
      if (k) { a = 4 * q - t; cx = r; cy = h - r; } else { a = 6 * q + t; cx = w - r; cy = r; }
    } else if (d < L4) {
      const t = d - L3;
      if (k) { out[0] = r + t; out[1] = h + off; } else { out[0] = w + off; out[1] = r + t; }
      return;
    } else {
      const t = Math.min(d - L4, L1) / Math.max(r, 0.01);
      a = k ? 2 * q - t : t;
      cx = w - r; cy = h - r;
    }
    out[0] = cx + Math.cos(a) * R;
    out[1] = cy + Math.sin(a) * R;
  }

  /* ------------------------------------------------------------ transits */
  /* a curve from E (leaving along dirE) to A (arriving into a block's
     corner), its widths and how visible it is */
  function setPair(p, o, Ex, Ey, ox, oy, Ax, Ay, w0, vis, amb) {
    const dx = Ax - Ex, dy = Ay - Ey, len = Math.hypot(dx, dy);
    /* the handles follow the drop, so a long sideways run stays a gentle
       S between the two corners and never climbs back above its start */
    const k1 = Math.min(clamp(0.5 * Math.abs(dy) + 0.06 * Math.abs(dx), 14, 180), Math.max(14, 0.9 * dy));
    /* coming from the right the river curls down into the corner from
       above and to the right, otherwise it slides in along the diagonal */
    let ix = -0.6, iy = 0.8;
    if (dx > -40) { ix = 0.7071; iy = 0.7071; }
    p[o] = Ex; p[o + 1] = Ey;
    p[o + 2] = Ex + ox * k1; p[o + 3] = Ey + oy * k1;
    p[o + 4] = Ax - ix * k1; p[o + 5] = Ay - iy * k1;
    p[o + 6] = Ax; p[o + 7] = Ay;
    p[o + 8] = w0;
    p[o + 9] = clamp(0.03 * len, 8, 28);
    p[o + 10] = 3;
    p[o + 11] = vis;
    p[o + 12] = amb;
    p[o + 13] = len;
  }
  const EXA = new Float64Array(2), ENA = new Float64Array(2);
  function exitOf(st, ti) {
    const tr = stages[st].tracks[ti];
    const b = tr.blocks[tr.blocks.length - 1];
    proj(b, b.w, b.h, EXA);
    return b;
  }
  function updateTransit(t, amb) {
    for (let i = 0; i < t.ka; i++) {
      let src = null, Ex, Ey, ox = 0.447, oy = 0.894, w0 = 3, rE = 1;
      if (t.from < 0) {
        Ex = exitX; Ey = heroEnd; ox = 0; oy = 1; w0 = exitW;
      } else {
        src = exitOf(t.from, i);
        Ex = EXA[0]; Ey = EXA[1]; rE = src.r;
      }
      for (let j = 0; j < t.kb; j++) {
        let Ax, Ay, rA = 1, dst = null;
        if (t.to >= stages.length) {
          const last = stages[stages.length - 1];
          Ax = Math.min(W - 20, last.tracks[0].x1 + 60);
          Ay = last.bottom + 260;
        } else {
          dst = stages[t.to].tracks[j].blocks[0];
          proj(dst, 0, 0, ENA);
          Ax = ENA[0]; Ay = ENA[1]; rA = dst.r;
        }
        /* the river runs toward a block once the one before it has let
           go, or as soon as the block itself starts to appear */
        const vis = t.from < 0 ? 1 : Math.max(dst ? ss(0, 0.04, rA) : 0, ss(0.78, 0.96, rE));
        const up = dst ? lerp(1, amb, ss(0.92, 1, rA)) : amb;
        setPair(t.pairs, (i * t.kb + j) * PAIR, Ex, Ey, ox, oy, Ax, Ay, w0, vis, up);
        if (dst) dst.wait = Math.max(dst.wait, vis);
      }
    }
  }
  function updateInner(it, amb) {
    const a = it.a, b = it.b;
    proj(a, a.w, a.h, EXA);
    proj(b, 0, 0, ENA);
    const vis = Math.max(ss(0, 0.04, b.r), ss(0.78, 0.96, a.r));
    setPair(it.pair, 0, EXA[0], EXA[1], 0.447, 0.894, ENA[0], ENA[1], 3, vis, lerp(1, amb, ss(0.92, 1, b.r)));
    b.wait = Math.max(b.wait, vis);
  }

  /* a grain on a transit curve: position, heading, alpha */
  function onCurve(p, o, u, lane, z, ph, t, out) {
    const v = 1 - u;
    const x = v * v * v * p[o] + 3 * v * v * u * p[o + 2] + 3 * v * u * u * p[o + 4] + u * u * u * p[o + 6];
    const y = v * v * v * p[o + 1] + 3 * v * v * u * p[o + 3] + 3 * v * u * u * p[o + 5] + u * u * u * p[o + 7];
    let tx = 3 * v * v * (p[o + 2] - p[o]) + 6 * v * u * (p[o + 4] - p[o + 2]) + 3 * u * u * (p[o + 6] - p[o + 4]);
    let ty = 3 * v * v * (p[o + 3] - p[o + 1]) + 6 * v * u * (p[o + 5] - p[o + 3]) + 3 * u * u * (p[o + 7] - p[o + 5]);
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    /* pinched at both ends, widest midway; grains nearer the eye spread wider */
    const mid = Math.sin(Math.PI * u);
    const w = u < 0.5 ? lerp(p[o + 8], p[o + 9], Math.pow(mid, 0.7)) : lerp(p[o + 10], p[o + 9], Math.pow(mid, 0.7));
    /* most grains ride the middle of the stream; scrolling scatters them */
    const g = lane * 2 - 1;
    const gs = g < 0 ? -Math.pow(-g, 1.7) : Math.pow(g, 1.7);
    const off = gs * w * (0.55 + 0.9 * z) * (1 + 0.6 * FLOW.energy) + (2 + 5 * z) * Math.sin(u * 11 + ph + t * 0.9) * mid;
    out[0] = x - ty * off;
    out[1] = y + tx * off;
    out[2] = tx;
    out[3] = ty;
    out[4] = p[o + 11] * p[o + 12];
  }

  /* ------------------------------------------------------------ a grain in a block */
  /* q: the grain's own progress through the block, u: where across the
     front it rides, i: its index (role, spread, depth, phase); out: x, y in
     the document, -, -, alpha, over the card, on the front */
  function inBlock(b, q, u, i, t, out) {
    const z = PZ[i], role = PR[i];
    let a = 1, lx, ly, band = 0;
    const kind = b.kind;
    const isArm = kind !== TEXT && role >= 0.86;
    const isFeed = !isArm && role >= 0.56;
    const qr = clamp(q / Q_OUT, 0, 1);
    if (isArm) {
      const k = u < 0.5 ? 0 : 1;
      const reach = (k ? b.reach1 : b.reach0) * b.arm;
      const swirl = b.eddy * (6 + 10 * Math.sin(t * 1.3 + PPH[i]));
      armPt(b, k, reach * qr, 3 + 11 * z + swirl, P2);
      lx = P2[0];
      ly = P2[1];
      a = 0.72;
    } else if (isFeed) {
      contour(b, b.f * qr, u, P2);
      lx = P2[0];
      ly = P2[1];
      a = kind === TEXT ? 0.3 : 0.6;
    } else {
      /* nearly half ride the front as a thin cloud across its edge; the
         rest fill the part of the shape the front has not reached yet, so
         an unrevealed card shows as a swarm in its own shape */
      const j = PW[i];
      let fv;
      if (j < 0.45) fv = b.f + (j / 0.45 - 0.35) * 0.05 * (b.f > 0 ? 1 : 0);
      else fv = b.f + (1 - b.f) * Math.pow((j - 0.45) / 0.55, 1.15) * b.fill * b.silh;
      fv = clamp(fv, 0, 1);
      contour(b, fv, u, P2);
      lx = P2[0];
      ly = P2[1];
      /* in from the corner */
      if (q < Q_IN) {
        const e = easeOut(q / Q_IN);
        lx *= e;
        ly *= e;
      }
      band = Math.exp(-((fv - b.f) * (fv - b.f)) / 0.0009);
      a = (0.5 + 0.5 * band) * (1 - ss(0.9, 1, b.r));
    }
    /* the dust that waits at a corner swirls in a small knot */
    const k0 = 1 - clamp((lx + ly) / 40, 0, 1);
    if (k0 > 0) {
      const rr = (5 + 14 * z) * k0;
      lx += Math.cos(PPH[i] + t * (0.8 + z)) * rr;
      ly += Math.sin(PPH[i] + t * (0.8 + z)) * rr * 0.7;
    }
    /* out through the far corner; until the block lets go the grains fade where they are */
    if (q > Q_OUT) {
      const e = (q - Q_OUT) / (1 - Q_OUT);
      const m = ss(0, 1, e) * b.rel;
      lx = lerp(lx, b.w, m);
      ly = lerp(ly, b.h, m);
      a *= lerp(1 - e, 1, b.rel);
    }
    /* a gentle drift so nothing sits still */
    lx += Math.sin(t * PV[i] + PPH[i]) * (0.6 + 1.6 * z);
    ly += Math.cos(t * PV[i] * 0.8 + PPH[i]) * (0.6 + 1.6 * z);
    /* whether it lies over the card itself, and how close to the front */
    out[5] = b.kind !== TEXT && lx > 0 && ly > 0 && lx < b.w && ly < b.h ? 1 : 0;
    out[6] = band;
    proj(b, lx, ly, out);
    if (b.r <= 0) a *= b.wait * 0.75;
    else if (b.r >= 1) {
      /* once a card has landed, its dust keeps drifting behind it and shows
         faintly through the glass; behind copy it stays sparse */
      if (isArm) a *= (0.75 + 0.6 * b.eddy) * AMB;
      else if (isFeed && kind !== TEXT) a = 0.9;
      else a *= AMB;
    }
    out[4] = a;
  }

  /* ------------------------------------------------------------ drawing */
  /* depth classes on paper: far grains small and faint in the light blue,
     near grains larger in deep navy; and a clear royal blue for a few
     grains everywhere and most of them just under the hero, where the dust
     comes in from the dark (the glints are sprites, drawn on top) */
  const COLORS = [
    { color: "rgb(29,95,209)", width: 0.8 },
    { color: "rgb(22,69,138)", width: 1.05 },
    { color: "rgb(14,45,97)", width: 1.35 },
    { color: "rgb(47,124,240)", width: 1.15 },
  ];
  const NA = 5, NBK = COLORS.length * NA;
  let BK = null, BG = null, ORD = null, NG = 0;
  const BCOUNT = new Int32Array(NBK), BSTART = new Int32Array(NBK + 1);
  const GL = new Float32Array(3 * 400);
  function allocBuckets(cap) {
    if (!BK || BK.length < cap) {
      BK = new Uint8Array(cap);
      BG = new Float32Array(cap * 4);
      ORD = new Int32Array(cap);
    }
  }
  let nItems = 0;
  let AMB = 0.4;
  const OUTP = new Float64Array(7);
  /* the grains of veiled blocks, recorded for the veils: the streak's
     two ends in the document, alpha and colour class; the block each
     belongs to; and the order that groups them by block */
  const VCAP = 12000;
  const VB = new Float32Array(VCAP * 6), VBI = new Int16Array(VCAP), VORD = new Int32Array(VCAP);
  const VSTART = new Int32Array(258), VFILL = new Int32Array(257);
  let NV = 0;
  /* flags: 1 a second copy of the grain in another branch (it keeps no
     trail of its own), 2 only for its block's veil */
  function emit(i, X, Y, a, hx, hy, frontBand, vb, flags) {
    if (a < 0.02 || nItems >= BK.length) return;
    const z = PZ[i];
    const x = X;
    /* depth: grains nearer the eye drift further from the middle of the screen */
    const ys = Y - sy;
    const y = ys + (ys - H * 0.55) * (z - 0.5) * 0.06;
    const copy = flags & 1;
    if (x < -12 || x > W + 12 || y < -12 || y > H + 12) {
      if (!copy) PT[i] = -10;
      return;
    }
    /* streak along the grain's own travel, longer with scroll speed */
    let len = 0.8 + 2.2 * z * z;
    if (!copy && PT[i] === frameNo - 1) {
      const dx = X - PXp[i], dy = Y - PYp[i], d = Math.hypot(dx, dy);
      if (d > 0.05 && d < 160) {
        hx = dx / d;
        hy = dy / d;
        len += d * (0.25 + 0.5 * z);
      }
    }
    len = Math.min(len + FLOW.vel * (0.6 + 2 * z), (1.2 + 4 * z) * (1 + 0.9 * FLOW.energy));
    let a1 = a;
    /* behind copy the dust is sparse and still: points, never strokes
       that could read as lines through the words */
    if (frontBand < 0.3) {
      for (let m = 0; m < NTX; m++) {
        const o = m * 4;
        if (X > TX[o] && X < TX[o + 2] && Y > TX[o + 1] && Y < TX[o + 3]) {
          a1 *= 0.3;
          len = Math.min(len, 0.9);
          break;
        }
      }
    }
    if (!copy) {
      PXp[i] = X;
      PYp[i] = Y;
      PT[i] = frameNo;
    }
    const tw = 0.6 + 0.4 * Math.sin(T * (1.6 + 2.4 * z) + PPH[i]);
    /* where the dust crosses in from the dark hero it is still bright: more
       of it in the clear royal blue, and fuller */
    const near = clamp(1 - (Y - heroEnd) / 300, 0, 1);
    const al = Math.min(1, a1 * (0.32 + 0.68 * z) * (0.55 + 0.45 * tw) * (1 + 0.8 * near));
    const cy = PW[i] < 0.035 + 0.8 * near * near ? 3 : z < 0.45 ? 0 : z < 0.86 ? 1 : 2;
    if (!(flags & 2)) {
      BK[nItems] = cy * NA + Math.min(NA - 1, (al * NA) | 0);
      const o = nItems * 4;
      BG[o] = x - hx * len;
      BG[o + 1] = y - hy * len;
      BG[o + 2] = x;
      BG[o + 3] = y;
      nItems++;
    }
    if (vb >= 0 && NV < VCAP && blocks[vb].vAny) {
      /* in the document: the grain's screen point plus the scroll */
      const v = NV * 6, yd = y + sy;
      VB[v] = x - hx * len;
      VB[v + 1] = yd - hy * len;
      VB[v + 2] = x;
      VB[v + 3] = yd;
      VB[v + 4] = al;
      VB[v + 5] = cy;
      VBI[NV++] = vb;
    }
    /* the nearest grains on a front catch the light */
    if (NG < 400 && ((frontBand > 0.6 && z > 0.93 && tw > 0.75) || (z > 0.985 && tw > 0.9))) {
      GL[NG * 3] = x;
      GL[NG * 3 + 1] = y;
      GL[NG * 3 + 2] = a * (0.5 + 0.5 * tw) * (3 + 6 * z);
      NG++;
    }
  }

  /* rects of the copy on screen, in the document, padded a little */
  const TX = new Float64Array(4 * 64);
  let NTX = 0;
  function textRects() {
    NTX = 0;
    for (const b of blocks) {
      if (b.kind !== TEXT || b.r <= 0 || NTX >= 64) continue;
      if (b.y + b.h < sy - 20 || b.y > sy + H + 20) continue;
      for (const s of b.subs) {
        if (NTX >= 64) break;
        const o = NTX * 4;
        TX[o] = s.x - 4;
        TX[o + 1] = s.y - 4;
        TX[o + 2] = Math.min(s.x + s.w, b.x + b.w) + 4;
        TX[o + 3] = s.y + s.h + 4;
        NTX++;
      }
    }
  }

  let T = 0;
  function grains() {
    const phase = FLOW.phase;
    const top = sy - 40, bot = sy + H + 40;
    for (const sg of segs) {
      if (sg.y1 < top || sg.y0 > bot) continue;
      if (sg.type === 0) updateTransit(sg, AMB);
      else for (const tr of sg.st.tracks) for (const it of tr.items) if (it.type === 0) updateInner(it, AMB);
    }
    for (const sg of segs) {
      if (sg.y1 < top || sg.y0 > bot) continue;
      const s0 = sg.s0, s1 = sg.s1, span = s1 - s0;
      const i0 = Math.floor(fmod(s0 - phase, L) / D) - 1;
      const cnt = Math.ceil(span / D) + 3;
      for (let k = 0; k < cnt; k++) {
        let i = i0 + k;
        if (i >= N) i -= N;
        else if (i < 0) i += N;
        const s = fmod((i + PJ[i]) * D + phase, L);
        if (s < s0 || s >= s1) continue;
        const f = (s - s0) / span;
        const lane = PL[i];
        if (sg.type === 0) {
          /* where the river splits toward blocks side by side, or joins
             again below them, every branch carries the whole stream, each
             at its own phase, so no branch runs thin */
          const used = sg.used;
          for (let n = 0; n < used.length; n++) {
            const u = n ? fract(f + 0.382 * n) : f;
            onCurve(sg.pairs, used[n], u, n ? fract(lane + 0.618 * n) : lane, PZ[i], PPH[i], T, OUTP);
            let a = OUTP[4];
            if (sg.to >= stages.length) a *= (1 - u) * (1 - u);
            emit(i, OUTP[0], OUTP[1], a, OUTP[2], OUTP[3], 0, -1, n ? 1 : 0);
          }
        } else {
          const tracks = sg.st.tracks, kt = tracks.length;
          const ti = Math.min(kt - 1, (lane * kt) | 0);
          const sub = clamp(lane * kt - ti, 0, 1);
          const tr = tracks[ti];
          let it = tr.items[0];
          for (let m = 1; m < tr.items.length; m++) if (f >= tr.items[m].c0) it = tr.items[m];
          const q = clamp((f - it.c0) / (it.c1 - it.c0), 0, 0.9999);
          if (it.type === 0) {
            onCurve(it.pair, 0, q, sub, PZ[i], PPH[i], T, OUTP);
            emit(i, OUTP[0], OUTP[1], OUTP[4], OUTP[2], OUTP[3], 0, -1, 0);
          } else {
            const b = it.b;
            inBlock(b, q, sub, i, T, OUTP);
            /* a grain over a veiled card only shows on its veil */
            emit(i, OUTP[0], OUTP[1], OUTP[4], 0.447, 0.894, OUTP[6], b.idx, b.vOn && OUTP[5] ? 2 : 0);
          }
        }
      }
    }
  }

  /* the outline of a card traced in step with its front */
  function rims() {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const b of blocks) {
      if (b.kind === TEXT || b.r <= A_END || b.r >= 1) continue;
      if (b.y + b.h + 200 < sy || b.y - 100 > sy + H) continue;
      const fade = 1 - ss(0.9, 1, b.r);
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let k = 0; k < 2; k++) {
          const len = (k ? b.reach1 : b.reach0) * b.arm;
          if (len < 1) continue;
          const n = Math.max(2, Math.ceil(len / 9));
          for (let m = 0; m <= n; m++) {
            armPt(b, k, (len * m) / n, 1, P2);
            proj(b, P2[0], P2[1], EXA);
            const x = EXA[0], y = EXA[1] - sy;
            if (m === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        if (pass === 0) {
          ctx.strokeStyle = "rgba(29,95,209,0.16)";
          ctx.lineWidth = 6;
          ctx.globalAlpha = fade;
        } else {
          ctx.strokeStyle = "rgb(84,170,255)";
          ctx.lineWidth = 1.2;
          ctx.globalAlpha = 0.9 * fade;
        }
        ctx.stroke();
      }
      /* the heads of the arms */
      for (let k = 0; k < 2; k++) {
        const r = k ? b.reach1 : b.reach0;
        if (r <= 0.002 || r >= 0.998) continue;
        armPt(b, k, r * b.arm, 1, P2);
        proj(b, P2[0], P2[1], EXA);
        const s = 11 * (1 + 0.12 * Math.sin(T * 7 + k * 2));
        ctx.globalAlpha = 0.95 * fade;
        ctx.drawImage(GLINT, EXA[0] - s, EXA[1] - sy - s, s * 2, s * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    if (!N || !stages.length) return;
    textRects();
    nItems = 0;
    NG = 0;
    NV = 0;
    for (const b of blocks) b.vAny = b.r > 0 && b.r < 1 && (b.kind === TEXT ? b.subs.some((sb) => sb.vOn) : b.vOn);
    grains();
    rims();
    /* counting sort by bucket, then one stroke per bucket */
    BCOUNT.fill(0);
    for (let k = 0; k < nItems; k++) BCOUNT[BK[k]]++;
    BSTART[0] = 0;
    for (let b = 0; b < NBK; b++) BSTART[b + 1] = BSTART[b] + BCOUNT[b];
    BCOUNT.fill(0);
    for (let k = 0; k < nItems; k++) {
      const b = BK[k];
      ORD[BSTART[b] + BCOUNT[b]++] = k;
    }
    ctx.lineCap = "butt";
    for (let b = 0; b < NBK; b++) {
      const e = BSTART[b + 1];
      if (e === BSTART[b]) continue;
      const c = COLORS[(b / NA) | 0];
      ctx.strokeStyle = c.color;
      ctx.lineWidth = c.width;
      ctx.globalAlpha = ((b % NA) + 0.6) / NA;
      ctx.beginPath();
      for (let o = BSTART[b]; o < e; o++) {
        const k = ORD[o] * 4;
        ctx.moveTo(BG[k], BG[k + 1]);
        ctx.lineTo(BG[k + 2], BG[k + 3]);
      }
      ctx.stroke();
    }
    for (let g = 0; g < NG; g++) {
      const s = GL[g * 3 + 2];
      ctx.globalAlpha = 0.8;
      ctx.drawImage(GLINT, GL[g * 3] - s, GL[g * 3 + 1] - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
    veils();
  }

  /* ------------------------------------------------------------ the loop */
  let raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    if (!alive) return;
    if (!measured) measure();
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    T = now / 1000;
    frameNo++;
    stepFlow(now);
    sy = window.scrollY;
    /* a jump (a link, find in page) lands with everything in place */
    if (Math.abs(sy - syPrev) > H * 1.2) snap = true;
    if (sy !== syPrev) lastMove = now;
    syPrev = sy;
    const rest = now - lastMove > 300;
    AMB = 0.55 + 0.35 * FLOW.energy;
    let moving = FLOW.vel > 0;
    const k = 1 - Math.exp(-dt / 130), kl = 1 - Math.exp(-dt / 85);
    for (const b of blocks) {
      b.tgt = target(b, dt, now, rest);
      if (snap) b.r = b.tgt;
      else {
        /* a reveal that has to complete (a stop, a jump) runs a little faster */
        b.r += (b.tgt - b.r) * (b.latch ? kl : k);
        if (Math.abs(b.tgt - b.r) < 0.0015) b.r = b.tgt;
        else moving = true;
      }
      b.wait = 0;
      shape(b, now);
      paint(b, now);
      figures(b);
      if (b.eddy > 0.02) moving = true;
    }
    snap = false;
    if (sy + H > heroEnd) draw();
    if (alive && !document.hidden && (moving || now - lastInput < IDLE_MS)) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function kick() {
    lastInput = performance.now();
    if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

  }

  let mraf = 0;
  function remeasure() {
    if (mraf || !alive) return;
    mraf = requestAnimationFrame(() => {
      mraf = 0;
      if (!alive) return;
      measure();
      for (const b of blocks) b.key = "";
      kick();
    });
  }

  /* ------------------------------------------------------------ wiring */
  measure();
  syPrev = sy;
  kick();
  on(window, "scroll", kick, { passive: true });
  on(window, "resize", remeasure);
  on(window, "pointermove", kick, { passive: true });
  on(window, "kainos:dust-exit", remeasure);
  on(document, "visibilitychange", kick);
  on(document, "focusin", (e) => revealAt(e.target));
  on(document, "selectionchange", () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && !sel.isCollapsed) revealAt(sel.anchorNode);
  });
  const ro = "ResizeObserver" in window ? new ResizeObserver(remeasure) : null;
  if (ro) {
    const paper = document.querySelector(".paper");
    if (paper) ro.observe(paper);
    const foot = document.querySelector(".foot");
    if (foot) ro.observe(foot);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);

  return {
    refresh: remeasure,
    destroy() {
      alive = false;
      ac.abort();
      if (ro) ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (mraf) cancelAnimationFrame(mraf);
      for (const b of blocks) release(b);
      for (const v of VEILS.values()) v.cv.remove();
      VEILS.clear();
      for (const n of counting) {
        n.style.minWidth = "";
        n.style.textAlign = "";
        n.style.opacity = "";
        if (n.firstChild) n.firstChild.nodeValue = n.dataset.count || n.firstChild.nodeValue;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
