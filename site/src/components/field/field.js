/*
 * The halftone dot ribbon of the approved "cinta de puntos 3D" design,
 * ported from the reference prototype (design/prototipos/organismo-final-cinta-3d.html).
 * It lives on a fixed canvas behind the paper sections and draws nothing
 * while the dark hero still covers the screen. Also drives the .rv reveals
 * and the [data-drift] counter drift of the paper sections.
 */

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {() => void} cleanup
 */
export function mountField(canvas) {
  var alive = true;
  var io = null;
  var ac = new AbortController();
  function on(target, type, fn, opts){
    target.addEventListener(type, fn, Object.assign({ signal: ac.signal }, opts || {}));
  }


  /* ============================================================
     Halftone wave ribbon.
     A horizontal band of dots crossing the viewport with calm
     canvas above and below. The wave phase travels along X so the
     ribbon flows right to left: a barely-alive drift at rest,
     multiplied by scroll velocity through a lerp/inertia system.
     The ribbon's height is keyframed per section and tracked at
     two rates so depth bands separate during scroll.
     ============================================================ */

  
  var ctx = canvas.getContext("2d");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var DPR_CAP = 1.75;
  var dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);

  /* ---- deterministic value noise, precomputed table ---- */
  var NS = 96;
  var ntab = new Float32Array(NS * NS);
  (function(){
    var s = 1234567;
    for (var i = 0; i < NS * NS; i++){
      s = (s * 16807) % 2147483647;
      ntab[i] = (s % 10000) / 10000;
    }
  })();
  function smoo(t){ return t * t * (3 - 2 * t); }
  function noise2(x, y){
    x = x - Math.floor(x / NS) * NS;
    y = y - Math.floor(y / NS) * NS;
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = smoo(x - xi), yf = smoo(y - yi);
    var x1 = (xi + 1) % NS, y1 = (yi + 1) % NS;
    var a = ntab[yi * NS + xi], b = ntab[yi * NS + x1];
    var c = ntab[y1 * NS + xi], d = ntab[y1 * NS + x1];
    return a + (b - a) * xf + (c + (d - c) * xf - (a + (b - a) * xf)) * yf;
  }
  function fnoise(x, y){
    return noise2(x * 7.3, y * 7.3) * 0.68 + noise2(x * 19.1 + 31.7, y * 19.1 + 11.3) * 0.32;
  }

  /* ---- geometry ---- */
  function bandRamp(t, c){
    var s = Math.max(0, Math.min(1, (t - (c - 0.05)) / 0.1));
    return s * s * (3 - 2 * s);
  }
  var W = 0, H = 0, cols = 0, rows = 0;
  var unit = 0, thick = 0, FL = 1.2, Z_NEAR = 1.6, Z_FAR = 7.0;
  var rowT = [], rowProj = [], rowRate = [], rowMix = [], rowEdge = [];
  var quality = 0; /* 0 full, 1 and 2 shed points — via alpha-fade masks, never a re-grid */
  var qFade = 0;   /* animated shed level: follows quality over ~400 ms so adaptation is invisible */
  var glowRow = null, bufA = null, bufB = null;
  var botF0 = 0, botF1 = 0; /* feathered bottom fade: a clean canvas strip always survives below */

  function rebuild(){
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var mobile = W < 720;
    cols = mobile ? 60 : 104;
    rows = mobile ? 27 : 40;
    unit = H * (mobile ? 0.40 : 0.50);      /* wave amplitude scale, px */
    thick = H * (mobile ? 0.15 : 0.19);     /* ribbon depth spread on screen, px */
    glowRow = new Float32Array(cols);       /* pulse glow cache, one row (fix: single pulse pass) */
    bufA = new Float32Array(cols);          /* height row buffers, reused every frame */
    bufB = new Float32Array(cols);
    botF0 = H * 0.945; botF1 = H * 0.985;
    rowT.length = rows; rowProj.length = rows; rowRate.length = rows;
    rowMix.length = rows; rowEdge.length = rows;
    for (var j = 0; j < rows; j++){
      var t = j / (rows - 1);                       /* 0 far, 1 near */
      var z = Z_FAR + (Z_NEAR - Z_FAR) * Math.pow(t, 0.82);
      rowT[j] = t;
      rowProj[j] = FL / z;
      /* three parallax depth bands, blended over a +-0.05 t ramp so no
         hard horizontal seam appears mid-flow: back rows flow slower,
         front rows faster, both along X and in vertical tracking */
      rowRate[j] = 0.58 + 0.42 * bandRamp(t, 0.34) + 0.48 * bandRamp(t, 0.67);
      rowMix[j] = (rowRate[j] - 0.58) / 0.90;
      /* thickness envelope: dense spine, feathered top and bottom edges */
      var e0 = Math.min(1, t / 0.30), e1 = Math.min(1, (1 - t) / 0.30);
      rowEdge[j] = smoo(e0) * smoo(e1);
    }
  }

  /* ---- scroll narrative keyframes: character and height per section ---- */
  /* amp, noise, harmonic weights, wave numbers along X, tilt env, alignment,
     cy = ribbon centerline as fraction of viewport height */
  var KEYS = [
    { p:0.00, amp:0.30, nse:0.045, a2:0.34, a3:0.14, k1:2.5, k2:5.4, k3:9.5,  env:0.0, ali:0.0, cy:0.80 },
    { p:0.22, amp:0.34, nse:0.240, a2:0.62, a3:0.50, k1:3.2, k2:7.2, k3:12.5, env:0.0, ali:0.0, cy:0.52 },
    { p:0.48, amp:0.30, nse:0.035, a2:0.48, a3:0.26, k1:2.8, k2:5.8, k3:11.0, env:0.2, ali:1.0, cy:0.74 },
    { p:0.74, amp:0.28, nse:0.110, a2:0.50, a3:0.28, k1:3.0, k2:6.2, k3:10.5, env:1.0, ali:0.4, cy:0.38 },
    { p:1.00, amp:0.21, nse:0.028, a2:0.30, a3:0.12, k1:2.3, k2:4.8, k3:8.5,  env:0.0, ali:0.7, cy:0.68 }
  ];
  var P = {};
  function paramsAt(p){
    p = Math.max(0, Math.min(1, p));
    var i = 0;
    while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    var A = KEYS[i], B = KEYS[i + 1];
    var s = smoo(Math.max(0, Math.min(1, (p - A.p) / (B.p - A.p))));
    for (var k in A){ if (k !== "p") P[k] = A[k] + (B[k] - A[k]) * s; }
    /* harmonic phase ratios proportional to wave numbers: all components
       translate at the same u-speed, so the current reads as one motion */
    P.r2 = P.k2 / P.k1;
    P.r3 = P.k3 / P.k1;
  }

  function targetCy(){
    /* clamp the centerline so near rows plus a trough never eat the bottom
       edge: the reference's free space below the band is always spent */
    var c = P.cy * H;
    var maxC = H - thick * 0.5 - P.amp * unit * 0.62 - H * 0.05;
    return c < maxC ? c : maxC;
  }

  /* ---- state ---- */
  var phase = 0;
  var DRIFT = 0.00008;           /* base phase speed, rad per ms: slow but legible right-to-left */
  var FLOW_MAX = 0.0024;         /* ceiling for scroll-driven flow speed */
  var flow = 0;
  var turb = 0;
  var progress = 0, scrollYNow = 0, prevSy = 0;
  var cyT = 0, cySlow = 0, cyFast = 0;
  var probeX = -9999, probeY = -9999, probeTX = -9999, probeTY = -9999;
  var probeAmp = 0, probeAmpT = 0;
  var pulses = [];
  var running = false, lastTS = 0;
  var frameEMA = 16, qCool = 0, emaLowSince = 0;

  var heroEnd = 0;   /* document y where the dark hero ends; the ribbon lives below it */
  function measureHero(){
    var hero = document.getElementById("inicio");
    if (!hero){ heroEnd = 0; return; }
    var r = hero.getBoundingClientRect();
    heroEnd = r.bottom + (window.scrollY || document.documentElement.scrollTop || 0);
  }
  function readScroll(){
    var sy = window.scrollY || document.documentElement.scrollTop || 0;
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var start = Math.max(0, heroEnd - window.innerHeight);
    scrollYNow = sy;
    progress = Math.max(0, Math.min(1, (sy - start) / Math.max(1, max - start)));
  }
  function heroCovers(){ return heroEnd - scrollYNow >= H - 1; }

  /* ---- height of the ribbon surface at (u, t) for a given band phase ----
     the primary undulation runs along u (X); +ph with a growing phase makes
     every crest travel right to left */
  var prevRow = null, curRow = null;
  function heightAt(u, t, ph){
    var inv = 1 - P.ali;                       /* alignment unifies rows into one harmonic */
    var w = Math.sin(u * P.k1 + ph + t * 1.15 * inv);
    w += P.a2 * Math.sin(u * P.k2 + ph * P.r2 + 2.1 + t * 2.5 * inv);
    w += P.a3 * Math.sin(u * P.k3 + ph * P.r3 + 4.6 + t * 3.6 * inv);
    var n = fnoise(u * 0.30 - ph * 0.05, t * 0.55 + ph * 0.011);
    w += (n * 2 - 1) * (P.nse + turb) * 3.2;
    return w * P.amp / (1 + P.a2 + P.a3);
  }

  /* pulses live in ribbon space (u, t) */
  function pulseAt(u, t, out){
    var lift = 0, glow = 0;
    for (var i = 0; i < pulses.length; i++){
      var pu = pulses[i];
      var du = (u - pu.u), dv = (t - pu.t) * 0.55;
      var d = Math.sqrt(du * du + dv * dv);
      var R = pu.age * 1.25;
      var g = Math.exp(-((d - R) * (d - R)) / 0.02);
      var decay = Math.exp(-pu.age * 1.55);
      lift += 0.55 * g * decay * Math.cos((d - R) * 9);
      glow += g * decay;
      if (pu.age > 0.85){                       /* fainter returning echo */
        var Re = Math.max(0, R - (pu.age - 0.85) * 2.2);
        var g2 = Math.exp(-((d - Re) * (d - Re)) / 0.018);
        var dec2 = Math.exp(-(pu.age - 0.85) * 2.1);
        lift += 0.22 * g2 * dec2;
        glow += 0.5 * g2 * dec2;
      }
    }
    out.lift = lift; out.glow = Math.min(1, glow);
  }

  var po = { lift:0, glow:0 };
  var INK_R = 10, INK_G = 20, INK_B = 40;
  var CY_R = 79, CY_G = 195, CY_B = 247;

  /* ---- screen-space calm zones ----
     Copy blocks get a radial alpha falloff so no text sits on
     medium-density dots; elevated cards get a soft exclusion halo so
     the ribbon reads as passing behind boxes, never through gutters. */
  var scrimEls = [], scrimBoxes = [], scrimDocBoxes = [];
  var flowBoost = 0;   /* 0 at rest -> 1 at full flow; hardens scrims while scrolling */
  function collectScrims(){
    scrimEls = [];
    function add(sel, s, m, card){
      var els = document.querySelectorAll(sel);
      for (var i = 0; i < els.length; i++) scrimEls.push({ el: els[i], s: s, m: m, card: !!card });
    }
    add(".card", 0.9, 26, true);
    add(".sec-head, .sub-head, .footnote", 0.66, 34);
  }
  /* document-space boxes: layout is read only on scroll/resize/idle,
     never inside the render loop */
  function gatherScrims(){
    var off = window.scrollY || document.documentElement.scrollTop || 0;
    scrimDocBoxes.length = 0;
    var cardsL = [];
    for (var i = 0; i < scrimEls.length; i++){
      var sc = scrimEls[i];
      var r = sc.el.getBoundingClientRect();
      if (r.width === 0) continue;
      var b = { x0: r.left, y0: r.top + off, x1: r.right, y1: r.bottom + off, s: sc.s, m: sc.m, card: sc.card };
      if (sc.card) cardsL.push(b); else scrimDocBoxes.push(b);
    }
    /* union pass: sibling cards in a row or column fuse into one exclusion
       box, so no faint dot strips survive in the gutters between them */
    var merged = true;
    while (merged){
      merged = false;
      for (var a = 0; a < cardsL.length && !merged; a++){
        for (var c = a + 1; c < cardsL.length; c++){
          var A = cardsL[a], B = cardsL[c];
          var gx = Math.max(A.x0, B.x0) - Math.min(A.x1, B.x1);
          var gy = Math.max(A.y0, B.y0) - Math.min(A.y1, B.y1);
          if ((gx <= 48 && gy <= 0) || (gy <= 48 && gx <= 0)){
            A.x0 = Math.min(A.x0, B.x0); A.y0 = Math.min(A.y0, B.y0);
            A.x1 = Math.max(A.x1, B.x1); A.y1 = Math.max(A.y1, B.y1);
            cardsL.splice(c, 1); merged = true; break;
          }
        }
      }
    }
    for (var k = 0; k < cardsL.length; k++) scrimDocBoxes.push(cardsL[k]);
  }
  /* per-frame: viewport slice of the cached boxes — zero layout reads */
  function viewportScrims(){
    scrimBoxes.length = 0;
    for (var i = 0; i < scrimDocBoxes.length; i++){
      var b = scrimDocBoxes[i];
      var y0 = b.y0 - scrollYNow, y1 = b.y1 - scrollYNow;
      if (y1 < -b.m || y0 > H + b.m) continue;
      scrimBoxes.push({ x0: b.x0, y0: y0, x1: b.x1, y1: y1, s: b.s, m: b.m, card: b.card });
    }
  }
  function scrimKeep(sx, sy){
    var keep = 1, inCard = false;
    for (var i = 0; i < scrimBoxes.length; i++){
      var b = scrimBoxes[i];
      if (sx < b.x0 - b.m || sx > b.x1 + b.m || sy < b.y0 - b.m || sy > b.y1 + b.m) continue;
      var dx = 0, dyv = 0;
      if (sx < b.x0) dx = b.x0 - sx; else if (sx > b.x1) dx = sx - b.x1;
      if (sy < b.y0) dyv = b.y0 - sy; else if (sy > b.y1) dyv = sy - b.y1;
      if (b.card && dx === 0 && dyv === 0) inCard = true;
      var f = 1 - Math.sqrt(dx * dx + dyv * dyv) / b.m;
      if (f > 0){
        f = f * f * (3 - 2 * f);
        /* scrims harden with flow so the accelerated, widened band never
           threads dots behind copy mid-scroll */
        keep *= 1 - (b.s + (1 - b.s) * flowBoost) * f;
      }
    }
    /* ghost floor: outside the literal card plates the ribbon dims but
       never dies, keeping the band continuous across the frame at rest */
    var fl = 0.12 * (1 - flowBoost);
    if (!inCard && keep < fl) keep = fl;
    return keep;
  }

  var cleared = false;
  function render(){
    if (heroCovers()){
      if (!cleared){ ctx.clearRect(0, 0, W, H); cleared = true; }
      return;
    }
    cleared = false;
    paramsAt(progress);
    viewportScrims();
    ctx.clearRect(0, 0, W, H);
    flowBoost = Math.min(1, flow / FLOW_MAX);
    var velCyan = Math.min(0.5, flow * 260);   /* cyan only when the current is driven */
    var qf1 = qFade < 1 ? qFade : 1;           /* shed masks, animated 0..1 */
    var qf2 = qFade > 1 ? qFade - 1 : 0;
    var du = 2.7 / (cols - 1);
    var hasPulse = pulses.length > 0;
    var hasProbe = probeAmp > 0.001;
    var sigma2 = (W * 0.11) * (W * 0.11) * 2;
    var tiltPx = P.env * H * 0.05;             /* rising envelope: right side lifts */
    prevRow = null;
    for (var j = 0; j < rows; j++){
      var t = rowT[j], proj = rowProj[j];
      var ph = phase * rowRate[j];
      var halfSpan = W * 0.5 * (0.72 + 0.45 * proj);
      /* dual-rate vertical tracking: front band follows scroll faster than
         the back band, so depth separates in motion and rejoins at rest */
      var syBase = cySlow + (cyFast - cySlow) * rowMix[j] + (t - 0.5) * thick;
      var edge = rowEdge[j];
      var rowShed = (qf2 > 0 && j % 3 === 2) ? 1 - qf2 : 1;
      curRow = (j & 1) ? bufB : bufA;
      /* first pass: heights for this row; pulse glow cached per column so
         the color pass never re-evaluates the pulse field */
      for (var i = 0; i < cols; i++){
        var u = -1.35 + i * du;
        var h = heightAt(u, t, ph);
        if (hasPulse){ pulseAt(u, t, po); h += po.lift; glowRow[i] = po.glow; }
        curRow[i] = h;
      }
      /* second pass: project, slope, draw */
      var prevH = curRow[0];
      for (var i2 = 0; i2 < cols; i2++){
        var u2 = -1.35 + i2 * du;
        var h2 = curRow[i2];
        var sx = W * 0.5 + u2 * halfSpan;
        var sy = syBase - u2 * tiltPx - h2 * proj * unit;
        /* cursor probe: gentle amplitude lift, radial falloff in screen space */
        if (hasProbe){
          var pdx = sx - probeX, pdy = sy - probeY;
          var lift2 = probeAmp * Math.exp(-(pdx * pdx + pdy * pdy) / sigma2);
          sy -= lift2 * proj * unit;
          h2 += lift2;
        }
        if (sy < -8 || sy > H + 8 || sx < -8 || sx > W + 8){ prevH = h2; continue; }
        var su = Math.abs(h2 - prevH) / du;
        var sv = prevRow ? Math.abs(h2 - prevRow[i2]) * (rows - 1) : 0;
        var slope = Math.min(1.6, (su * 0.55 + sv * 0.9) * 1.15);
        var depthA = Math.min(0.62, 0.12 + proj * 0.55);
        var alpha = depthA * (0.40 + 0.72 * slope) * edge;
        /* governor shed: masked dots fade out/in instead of re-gridding */
        var shed = rowShed;
        if (qf1 > 0 && (i2 & 3) === 3) shed *= 1 - qf1;
        if (shed < 1){
          if (shed < 0.03){ prevH = h2; continue; }
          alpha *= shed;
        }
        /* feathered bottom fade: the band never touches the viewport floor */
        if (sy > botF0){
          var bf = (botF1 - sy) / (botF1 - botF0);
          if (bf <= 0){ prevH = h2; continue; }
          alpha *= bf * bf * (3 - 2 * bf);
        }
        if (alpha < 0.012){ prevH = h2; continue; }
        var r = (0.8 + 3.1 * proj) * (0.72 + 0.42 * slope);
        /* cyan only on active crests and pulse fronts */
        var mix = 0;
        if (velCyan > 0.02){
          var crest = (h2 / (P.amp + 0.0001)) - 0.35;
          if (crest > 0) mix += velCyan * Math.min(1, crest * 2.2);
        }
        if (hasPulse){ mix += glowRow[i2] * 0.9; }
        if (mix > 0.85) mix = 0.85;
        var cr, cg, cb;
        if (mix > 0.01){
          cr = (INK_R + (CY_R - INK_R) * mix) | 0;
          cg = (INK_G + (CY_G - INK_G) * mix) | 0;
          cb = (INK_B + (CY_B - INK_B) * mix) | 0;
          alpha = Math.min(0.85, alpha + mix * 0.25 * edge);
        } else { cr = INK_R; cg = INK_G; cb = INK_B; }
        var keep = scrimKeep(sx, sy);
        if (keep < 0.995){
          alpha *= keep;
          if (alpha < 0.014){ prevH = h2; continue; }
        }
        ctx.fillStyle = "rgba(" + cr + "," + cg + "," + cb + "," + alpha.toFixed(3) + ")";
        if (r < 0.9){
          ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r);
        } else {
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, 6.2832);
          ctx.fill();
        }
        prevH = h2;
      }
      prevRow = curRow;
    }
  }

  /* ---- the loop: the drift never sleeps, so the ribbon always breathes ---- */
  function step(ts){
    if (!alive){ running = false; return; }
    var dt = Math.min(50, ts - lastTS || 16);
    lastTS = ts;
    /* adaptive governor, two-way: shed points if frames run long, restore
       a level once the EMA holds below ~14 ms for a few seconds. The EMA is
       never reset, so it keeps reporting whether shedding actually helped. */
    frameEMA = frameEMA * 0.92 + dt * 0.08;
    if (ts > qCool){
      if (frameEMA > 22 && quality < 2){
        quality++; qCool = ts + 900; emaLowSince = 0;
      } else if (frameEMA < 14 && quality > 0){
        if (!emaLowSince) emaLowSince = ts;
        else if (ts - emaLowSince > 2500){
          quality--; qCool = ts + 900; emaLowSince = 0;
        }
      } else if (frameEMA >= 14){
        emaLowSince = 0;
      }
    }
    /* quality steps never re-grid: masked dots alpha-fade over ~400 ms,
       so adaptation is invisible instead of a density pop */
    if (qFade < quality) qFade = Math.min(quality, qFade + dt / 400);
    else if (qFade > quality) qFade = Math.max(quality, qFade - dt / 400);

    /* scroll velocity multiplies the flow: fast attack, slow inertial
       release, so the ribbon streams while scrolling and eases back to
       the calm drift when the page stops */
    var sv = Math.abs(scrollYNow - prevSy) / dt;
    prevSy = scrollYNow;
    var flowT = Math.min(FLOW_MAX, sv * 0.0011);
    flow += (flowT - flow) * (flowT > flow ? 0.20 : 0.035);
    phase += (DRIFT + flow) * dt;

    /* ribbon height tracks scroll at two well-separated rates so the
       depth planes visibly shear during scroll and rejoin at rest */
    paramsAt(progress);
    cyT = targetCy();
    cySlow += (cyT - cySlow) * 0.045;
    cyFast += (cyT - cyFast) * 0.20;

    turb *= 0.90;
    probeAmp += (probeAmpT - probeAmp) * 0.11;
    probeX += (probeTX - probeX) * 0.16;
    probeY += (probeTY - probeY) * 0.16;
    for (var i = pulses.length - 1; i >= 0; i--){
      pulses[i].age += dt / 1000;
      if (pulses[i].age > 2.6) pulses.splice(i, 1);
    }
    render();
    requestAnimationFrame(step);
  }
  function wake(){
    if (running || reduced || !alive) return;
    running = true;
    emaLowSince = 0;
    lastTS = performance.now();
    requestAnimationFrame(step);
  }

  /* ---- DOM counter drift: a direct function of scroll, freezes with it ---- */
  var driftEls = [];
  function collectDrift(){
    /* element centers cached in document space here (init/resize), so
       applyDrift itself is a pure write pass with zero layout reads */
    driftEls = [];
    var off = window.scrollY || 0;
    var els = document.querySelectorAll("[data-drift]");
    for (var i = 0; i < els.length; i++){
      var el = els[i], r = el.getBoundingClientRect();
      driftEls.push({
        el: el,
        rate: parseFloat(el.getAttribute("data-drift")) || 1,
        c: off + r.top + r.height * 0.5 - (parseFloat(el.dataset.dy || 0))
      });
    }
  }
  function applyDrift(){
    if (reduced) return;
    var vc = scrollYNow + H * 0.5;
    for (var i = 0; i < driftEls.length; i++){
      var d = driftEls[i];
      /* soft tanh falloff instead of a hard clamp: mid-viewport blocks stay
         in the responsive range and the limit is only approached, never hit,
         so counter-drift reads as graded parallax rather than a static offset */
      var dy = 14 * Math.tanh((vc - d.c) * 0.030 * d.rate / 14);
      d.el.dataset.dy = dy;
      d.el.style.transform = "translate3d(0," + dy.toFixed(2) + "px,0)";
    }
  }

  /* ---- input wiring ---- */
  var scrollRAF = false, scrimIdleT = 0;
  on(window, "scroll", function(){
    /* reduced motion: the etched frame was drawn once at load with a fixed
       phase and never re-renders on scroll, so it is genuinely static */
    if (reduced) return;
    var prevSyEvt = scrollYNow;
    readScroll();
    /* scroll velocity feeds temporary turbulence that decays */
    turb = Math.min(0.22, turb + Math.abs(scrollYNow - prevSyEvt) * 0.0022);
    if (!scrollRAF){
      scrollRAF = true;
      requestAnimationFrame(function(){
        scrollRAF = false;
        gatherScrims();   /* all layout reads batched here, before any write */
        applyDrift();     /* pure writes */
      });
    }
    clearTimeout(scrimIdleT);
    scrimIdleT = setTimeout(gatherScrims, 900);  /* catch post-scroll reveal settles */
    wake();
  }, { passive: true });

  on(window, "mousemove", function(e){
    if (reduced) return;
    probeTX = e.clientX; probeTY = e.clientY;
    if (probeX < -999){ probeX = probeTX; probeY = probeTY; }
    probeAmpT = 0.13;
    wake();
  }, { passive: true });

  on(document, "mouseleave", function(){
    probeAmpT = 0;
    wake();
  });

  on(window, "click", function(e){
    if (reduced) return;
    var tg = e.target;
    while (tg && tg !== document.body){
      var tag = tg.tagName;
      if (tag === "A" || tag === "BUTTON" || tag === "INPUT" || tag === "TEXTAREA" || tag === "LABEL" || tag === "SELECT") return;
      tg = tg.parentElement;
    }
    /* screen point to ribbon space, close enough for a wavefront origin */
    var t = 0.5 + (e.clientY - cySlow) / (thick * 2.2);
    t = Math.max(-0.1, Math.min(1.1, t));
    var tc = Math.max(0, Math.min(1, t));
    var proj = FL / (Z_FAR + (Z_NEAR - Z_FAR) * Math.pow(tc, 0.82));
    var u = (e.clientX - W * 0.5) / (W * 0.5 * (0.72 + 0.45 * proj));
    pulses.push({ u: u, t: t, age: 0 });
    if (pulses.length > 4) pulses.shift();
    wake();
  });

  var resizeRAF = false;
  on(window, "resize", function(){
    if (resizeRAF) return;
    resizeRAF = true;
    requestAnimationFrame(function(){
      resizeRAF = false;
      rebuild();
      measureHero();
      readScroll();
      collectDrift();
      gatherScrims();
      paramsAt(progress);
      cyT = targetCy(); cySlow = cyT; cyFast = cyT;
      if (reduced){ render(); return; }   /* keep the load-time phase fixed */
      applyDrift(); render();
    });
  });

  /* ---- reveals ---- */
  var rvs = document.querySelectorAll(".rv");
  if (reduced || !("IntersectionObserver" in window)){
    for (var i = 0; i < rvs.length; i++) rvs[i].classList.add("in");
  } else {
    io = new IntersectionObserver(function(entries){
      for (var i = 0; i < entries.length; i++){
        if (entries[i].isIntersecting){
          entries[i].target.classList.add("in");
          io.unobserve(entries[i].target);
        }
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -4% 0px" });
    for (var i2 = 0; i2 < rvs.length; i2++) io.observe(rvs[i2]);
  }

  /* ---- first frame, then the slow current begins ---- */
  rebuild();
  measureHero();
  collectDrift();
  collectScrims();
  readScroll();
  gatherScrims();
  prevSy = scrollYNow;
  phase = 2.1;                 /* a composed opening pose */
  paramsAt(progress);
  cyT = targetCy(); cySlow = cyT; cyFast = cyT;
  render();
  if (!reduced){ applyDrift(); wake(); }

  return function unmount(){
    alive = false;
    ac.abort();
    if (io) io.disconnect();
    clearTimeout(scrimIdleT);
  };
}
