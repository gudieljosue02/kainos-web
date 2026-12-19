/*
 * The Alethia screen of the approved design, ported from the reference
 * prototype: a procedural B-mode ultrasound frame (FAST view of the
 * hepatorenal recess) rendered pixel by pixel, with Alethia's cyan
 * reading traced on top once it scrolls into view. A click grabs the
 * next frame. Labels come from the dictionary.
 */

/**
 * @param {HTMLElement} eco
 * @param {{sim:string,freq:string,gain:string,depth:string,frozen:string,fluid:string,liver:string}} L
 * @returns {() => void} cleanup
 */
export function mountEco(eco, LBL) {
  var io = null, ro = null;


  /* ============================================================
     The Alethia screen.
     A procedural B-mode ultrasound frame (right upper quadrant,
     FAST view of Morison's pouch) rendered pixel by pixel on
     canvas, with Alethia's cyan inference layer drawn on top.
     Static at rest; the frozen frame is the diegesis. A click
     grabs the next frame: one sweep, fresh speckle, quick
     re-trace. Nothing loops.
     ============================================================ */

  var alive = true;
  var cvB = eco.querySelector("canvas[data-layer='scan']");
  var cvA = eco.querySelector("canvas[data-layer='ai']");
  var bx = cvB.getContext("2d");
  var ox = cvA.getContext("2d");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";

  /* ---- deterministic hash + value noise ---- */
  function hp(ix, iy, s){
    var n = (ix * 374761393 + iy * 668265263 + s * 974711) | 0;
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    n = (n ^ (n >>> 16)) >>> 0;
    return n / 4294967296;
  }
  function vn(x, y, s){
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    var a = hp(xi, yi, s), b = hp(xi + 1, yi, s);
    var c = hp(xi, yi + 1, s), d = hp(xi + 1, yi + 1, s);
    var t1 = a + (b - a) * u, t2 = c + (d - c) * u;
    return t1 + (t2 - t1) * w;
  }
  function ss(e0, e1, x){
    var t = (x - e0) / (e1 - e0);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    return t * t * (3 - 2 * t);
  }

  /* ---- geometry in Y-normalized units (1 = panel css height) ---- */
  var AR = 420 / 340;
  var APX = AR * 0.5, APY = -0.115;          /* virtual probe apex */
  var TH = 0.585;                            /* fan half-angle, rad */
  var R0 = 0.155, R1 = 1.10;                 /* radial range of the fan */
  var CM_PER_UNIT = 14 / (R1 - R0);          /* PROF 14 CM across the fan depth */

  var LIV = { x:0.50, y:0.38, a:0.52, b:0.40, rot:-0.30 };   /* liver body (its lower-right edge shows) */
  var DIA = { x:0.85, y:0.05, r:0.78 };                       /* diaphragm arc centre + radius */
  var KID = { x:0.77, y:0.615, a:0.225, b:0.115, rot:0.55 };
  var F0 = 2.05, F1 = 4.50;                  /* fluid crescent angular span, kidney frame */
  var lco = Math.cos(LIV.rot), lsn = Math.sin(LIV.rot);
  var kco = Math.cos(KID.rot), ksn = Math.sin(KID.rot);

  function fluidInner(ph){ return 1.18 + 0.03 * Math.sin(2.1 * ph + 1.2); }
  function fluidWidth(ph){
    /* thin tapered stripe hugging the capsule; both tips ragged, body irregular */
    var t = (ph - F0) / (F1 - F0);
    if (t <= 0 || t >= 1) return 0;
    var taper = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.3)), 1.6);
    var rag = 0.70 + 0.30 * vn(ph * 2.6, 0.5, 91);
    var tip0 = ss(0, 0.10 + 0.06 * vn(ph * 7.1, 2.2, 92), t);
    var tip1 = ss(0, 0.13 + 0.07 * vn(ph * 6.3, 4.7, 93), 1 - t);
    return 0.52 * taper * rag * tip0 * tip1;
  }
  function kidPoint(ph, E){                  /* kidney-frame angle+level -> css px */
    var s = Math.sqrt(E);
    var xr = Math.cos(ph) * s * KID.a, yr = Math.sin(ph) * s * KID.b;
    return [(KID.x + xr * kco - yr * ksn) * Hc, (KID.y + xr * ksn + yr * kco) * Hc];
  }
  function liverPoint(ph){                   /* liver boundary incl. the same wobble the scan uses */
    var s = 1, i, X, Y, w;
    for (i = 0; i < 2; i++){
      var xr = Math.cos(ph) * s * LIV.a, yr = Math.sin(ph) * s * LIV.b;
      X = LIV.x + xr * lco - yr * lsn; Y = LIV.y + xr * lsn + yr * lco;
      w = vn(X * 5.2, Y * 5.2, 71);
      s = Math.sqrt(Math.max(0.25, 1.18 - (w - 0.5) * 0.30));
    }
    return [X * Hc, Y * Hc];
  }

  /* posterior acoustic enhancement centre: just deep to the fluid */
  var ENH = (function(){
    var ph = 3.2, E = fluidInner(ph) + fluidWidth(ph) + 0.35;
    var s = Math.sqrt(E);
    var xr = Math.cos(ph) * s * KID.a, yr = Math.sin(ph) * s * KID.b;
    var X = KID.x + xr * kco - yr * ksn, Y = KID.y + xr * ksn + yr * kco;
    var dx = X - APX, dy = Y - APY, L = Math.sqrt(dx * dx + dy * dy);
    return { x: X + dx / L * 0.16, y: Y + dy / L * 0.16 };
  })();

  /* ---- output LUT: gamma + a cool machine tint ---- */
  var LR = new Uint8ClampedArray(1024), LG = new Uint8ClampedArray(1024), LB = new Uint8ClampedArray(1024);
  (function(){
    for (var i = 0; i < 1024; i++){
      var q = Math.pow(i / 1023, 0.92) * 255;
      LR[i] = q * 0.93; LG[i] = q * 0.99; LB[i] = Math.min(255, q * 1.07);
    }
  })();

  var Wc = 0, Hc = 0, PW = 0, PH = 0, DPR = 1;
  function sizes(){
    Wc = eco.clientWidth; Hc = eco.clientHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    PW = Math.max(2, Math.round(Wc * DPR));
    PH = Math.max(2, Math.round(Hc * DPR));
    cvA.width = PW; cvA.height = PH;
  }

  /* ============================ the scan ============================ */
  function renderScan(seed){
    cvB.width = PW; cvB.height = PH;
    var img = bx.createImageData(PW, PH);
    var d = img.data;
    var i = 0, px, py;
    for (py = 0; py < PH; py++){
      var Y = py / PH;
      for (px = 0; px < PW; px++, i += 4){
        var X = px / PH;
        var dx = X - APX, dy = Y - APY;
        var r = Math.sqrt(dx * dx + dy * dy);
        var th = Math.atan2(dx, dy);
        var ath = th < 0 ? -th : th;
        var fanA = (1 - ss(TH - 0.006, TH, ath)) * ss(R0, R0 + 0.010, r) * (1 - ss(R1 - 0.012, R1, r));
        var g;
        if (fanA <= 0.001){
          g = 0.012 + 0.008 * hp(px, py, seed);
        } else {
          var u = th / TH;
          var v = (r - R0) / (R1 - R0);

          /* anisotropic speckle: fine across the beam, smeared along it;
             grains widen laterally and lose contrast with depth (resolution falloff) */
          var kLat = PH * (0.168 - 0.062 * v), kRad = PH * (0.120 - 0.024 * v);
          var s1 = vn(th * kLat, r * kRad, seed);
          var s2 = vn(th * kLat * 2.3 + 40, r * kRad * 2.1, seed + 11);
          var mixn = s1 * 0.54 + s2 * 0.31 + hp(px, py, seed + 23) * (0.17 - 0.08 * v);
          var spk = mixn * mixn * 2.15;
          var flat = 0.34 * ss(0.52, 1.0, v);
          spk = spk * (1 - flat) + 0.55 * flat;

          var wob = vn(X * 5.2, Y * 5.2, 71);
          var B = 0.235 + 0.07 * wob;

          /* near field: skin, fat, muscle laminae */
          if (v < 0.17){
            var nf = 1 - ss(0.10, 0.17, v);
            B = B * (1 - nf) + nf * (0.42 + 0.16 * Math.sin(v * 46 + wob * 2.4));
          }

          /* diaphragm arc distance (specular boundary, lower-left) */
          var ddx = X - DIA.x, ddy = Y - DIA.y;
          var dDia = Math.sqrt(ddx * ddx + ddy * ddy) + (wob - 0.5) * 0.035;
          var diaG = ss(0.30, 0.55, Y) * (1 - ss(0.62, 0.80, X));   /* only lower-left */

          /* liver parenchyma: bounded by its lower-right edge and the diaphragm */
          var ldx = X - LIV.x, ldy = Y - LIV.y;
          var lx = (ldx * lco + ldy * lsn) / LIV.a, ly = (-ldx * lsn + ldy * lco) / LIV.b;
          var EL = lx * lx + ly * ly + (wob - 0.5) * 0.30;
          var liv = (1 - ss(1.06, 1.32, EL)) * ss(0.115, 0.185, v)
                    * (1 - ss(DIA.r - 0.015, DIA.r + 0.02, dDia) * diaG);
          if (liv > 0) B = B + (0.525 - B) * liv;

          /* portal vein branch: dark lumen inside a thin bright textured wall, oblique */
          var pdx = X - 0.43, pdy = Y - 0.31;
          var pvx = (pdx * 0.955 - pdy * 0.296) / 0.062, pvy = (pdx * 0.296 + pdy * 0.955) / 0.019;
          var EPV = pvx * pvx + pvy * pvy + (wob - 0.5) * 0.45 + (s2 - 0.5) * 0.32;
          if (EPV < 2.6 && liv > 0.3){
            B = B * (1 - 0.80 * (1 - ss(0.48, 1.06, EPV)));
            B += 0.34 * ss(0.80, 1.04, EPV) * (1 - ss(1.28, 1.85, EPV)) * (0.65 + 0.7 * s1);
          }
          /* hepatic vein: thin dark branch, wall-less, ragged margins */
          var hdx = X - 0.57, hdy = Y - 0.195;
          var hvx = (hdx * 0.989 + hdy * 0.149) / 0.076, hvy = (-hdx * 0.149 + hdy * 0.989) / 0.0135;
          var EHV = hvx * hvx + hvy * hvy + (wob - 0.5) * 0.5 + (s2 - 0.5) * 0.36;
          if (EHV < 1.6 && liv > 0.3) B = B * (1 - 0.72 * (1 - ss(0.5, 1.2, EHV)));

          /* the diaphragm line itself, and airless dark beyond it */
          if (diaG > 0){
            var db = (dDia - DIA.r) / 0.017;
            B += (0.68 + 0.3 * (s1 - 0.5)) * Math.exp(-db * db) * diaG;
            B *= 1 - 0.55 * ss(DIA.r + 0.015, DIA.r + 0.10, dDia) * diaG;
          }

          /* kidney: capsule, cortex, bright fatty sinus */
          var kdx = X - KID.x, kdy = Y - KID.y;
          var kxr = (kdx * kco + kdy * ksn) / KID.a, kyr = (-kdx * ksn + kdy * kco) / KID.b;
          var EKc = kxr * kxr + kyr * kyr;
          var EK = EKc + (wob - 0.5) * 0.20;
          if (EK < 2.0){
            /* the capsule rides a calmer level so it stays a continuous bright line */
            var EKs = EKc + (wob - 0.5) * 0.085;
            var cort = 1 - ss(0.80, 1.00, EK);
            var caps = ss(0.90, 1.00, EKs) * (1 - ss(1.04, 1.16, EKs));
            var sinu = 1 - ss(0.26, 0.55, EK);
            B = B * (1 - cort) + cort * 0.26;
            B += caps * (0.42 + 0.22 * s1);
            B = B * (1 - sinu) + sinu * (0.82 + 0.20 * (s1 - 0.3));
          }
          /* retroperitoneum deep to the kidney: quieter */
          if (EKc > 1.1 && kxr > 0.3) B *= 1 - 0.22 * ss(1.1, 2.0, EKc);

          /* THE FINDING: anechoic free fluid in the hepatorenal recess */
          if (EKc < 6.0){
            var phK = Math.atan2(kyr, kxr);
            if (phK < 0) phK += 6.28318;
            var fw = fluidWidth(phK);
            if (fw > 0.001){
              var fin = fluidInner(phK), fout = fin + fw;
              /* margins jittered by the speckle field so edges break up;
                 the core stays anechoic */
              var EKf = EKc + (wob - 0.5) * 0.10 + (s2 - 0.5) * 0.07;
              var fm = ss(fin - 0.035, fin + 0.035, EKf) * (1 - ss(fout - 0.035, fout + 0.035, EKf));
              if (fm > 0){
                var core = ss(0.55, 0.95, fm);
                B = B * (1 - fm) + fm * (0.012 + 0.11 * spk * (1 - core));
              }
            }
          }

          /* posterior enhancement deep to the fluid */
          var ex = X - ENH.x, ey = Y - ENH.y;
          B *= 1 + 0.20 * Math.exp(-(ex * ex + ey * ey) / 0.0085);

          /* rib shadow: one soft dark ray from the near field down */
          var rs = (u + 0.56) / 0.052;
          B *= 1 - 0.52 * Math.exp(-rs * rs) * ss(0.07, 0.20, v);

          /* gains: lateral falloff, depth attenuation + TGC band, wavefronts, element streaks */
          var au = u < 0 ? -u : u;
          var latg = 0.46 + 0.54 * (1 - ss(0.70, 1.0, au));
          var tgc = (v - 0.52) / 0.13;
          var nb = (v - 0.055) / 0.10;
          var depth = (1.10 - 0.50 * v + 0.09 * Math.exp(-tgc * tgc) + 0.11 * Math.exp(-nb * nb)) * (1 - 0.34 * ss(0.84, 1.0, v));
          var bandc = 1 + 0.042 * Math.sin(r * 92);
          var eg = 1 + 0.10 * (vn(u * 30 + 7, 0.5, seed + 13) - 0.5);
          g = B * (0.30 + spk) * latg * depth * bandc * eg * fanA + 0.014;
        }
        var idx = (g <= 0 ? 0 : g >= 1 ? 1 : g) * 1023 | 0;
        d[i] = LR[idx]; d[i + 1] = LG[idx]; d[i + 2] = LB[idx]; d[i + 3] = 255;
      }
    }
    bx.putImageData(img, 0, 0);
    drawChrome();
  }

  /* ===================== machine chrome (diegetic) ===================== */
  function drawChrome(){
    bx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var fs = Math.max(8.5, Math.min(12, Wc * 0.021));
    var pad = Math.round(Wc * 0.03);
    bx.textBaseline = "top";
    bx.font = "600 " + fs + "px " + MONO;
    bx.fillStyle = "rgba(196,208,216,0.92)";
    bx.fillText(LBL.sim, pad, pad);
    bx.fillStyle = "rgba(150,164,175,0.8)";
    bx.fillText(LBL.freq, pad, pad + fs * 1.55);
    bx.fillText(LBL.gain, pad, pad + fs * 3.1);
    bx.fillText(LBL.depth, pad, pad + fs * 4.65);
    /* frozen-frame indicator */
    bx.textAlign = "right";
    bx.fillStyle = "rgba(216,228,235,0.95)";
    var fx = Wc - pad - fs * 0.95;
    bx.fillText(LBL.frozen, fx, pad);
    bx.fillRect(fx + fs * 0.42, pad + fs * 0.12, fs * 0.5, fs * 0.66);
    bx.textAlign = "left";
    /* depth ruler along the right edge, 14 cm */
    var rx = Wc - Math.max(5, Wc * 0.014);
    var yT = (APY + R0) * Hc, yB = (APY + R1) * Hc;
    bx.strokeStyle = "rgba(163,177,188,0.72)";
    bx.lineWidth = 1;
    bx.beginPath();
    for (var cm = 0; cm <= 14; cm++){
      var vy = Math.round(yT + (cm / 14) * (yB - yT)) + 0.5;
      var L = (cm % 5 === 0) ? fs * 0.62 : fs * 0.3;
      bx.moveTo(rx, vy); bx.lineTo(rx - L, vy);
    }
    bx.stroke();
    bx.font = "600 " + (fs * 0.82) + "px " + MONO;
    bx.fillStyle = "rgba(163,177,188,0.78)";
    bx.textAlign = "right";
    bx.fillText("5", rx - fs * 0.85, yT + (5 / 14) * (yB - yT) - fs * 0.38);
    bx.fillText("10", rx - fs * 0.85, yT + (10 / 14) * (yB - yT) - fs * 0.38);
    bx.textAlign = "left";
    /* grayscale reference bar */
    var gy0 = Hc * 0.40, gy1 = Hc * 0.63;
    var grd = bx.createLinearGradient(0, gy0, 0, gy1);
    grd.addColorStop(0, "rgba(233,238,241,0.9)");
    grd.addColorStop(1, "rgba(10,13,16,0.9)");
    bx.fillStyle = grd;
    bx.fillRect(Math.max(4, pad * 0.45), gy0, Math.max(3, fs * 0.32), gy1 - gy0);
    /* probe orientation mark */
    bx.fillStyle = "rgba(163,177,188,0.85)";
    bx.beginPath();
    bx.arc((APX - (R0 + 0.05) * Math.sin(TH)) * Hc - fs * 0.5, (APY + (R0 + 0.05) * Math.cos(TH)) * Hc, fs * 0.2, 0, 6.29);
    bx.fill();
    bx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ===================== Alethia's layer ===================== */
  var fluidPts = null, fluidLen = null, fluidBox = null, calip = null, cmTxt = "";
  function buildOverlayGeom(){
    var N = 44, i, ph, p;
    fluidPts = [];
    for (i = 0; i <= N; i++){
      ph = F0 + (F1 - F0) * (i / N);
      fluidPts.push(kidPoint(ph, fluidInner(ph) + fluidWidth(ph)));
    }
    for (i = N; i >= 0; i--){
      ph = F0 + (F1 - F0) * (i / N);
      fluidPts.push(kidPoint(ph, fluidInner(ph)));
    }
    fluidLen = [0];
    var tot = 0;
    for (i = 1; i < fluidPts.length; i++){
      tot += Math.hypot(fluidPts[i][0] - fluidPts[i - 1][0], fluidPts[i][1] - fluidPts[i - 1][1]);
      fluidLen.push(tot);
    }
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (i = 0; i < fluidPts.length; i++){
      p = fluidPts[i];
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    }
    fluidBox = { x0: x0, y0: y0, x1: x1, y1: y1 };
    var phm = 3.18;
    calip = [kidPoint(phm, fluidInner(phm) + 0.03), kidPoint(phm, fluidInner(phm) + fluidWidth(phm) - 0.03)];
    var dcm = Math.hypot(calip[1][0] - calip[0][0], calip[1][1] - calip[0][1]) / Hc * CM_PER_UNIT;
    cmTxt = dcm.toFixed(1) + " CM";
  }
  function fanClip(c){
    var i, th, N = 36;
    c.beginPath();
    for (i = 0; i <= N; i++){
      th = -TH + 2 * TH * i / N;
      var mx = (APX + R0 * Math.sin(th)) * Hc, my = (APY + R0 * Math.cos(th)) * Hc;
      if (i === 0) c.moveTo(mx, my); else c.lineTo(mx, my);
    }
    for (i = N; i >= 0; i--){
      th = -TH + 2 * TH * i / N;
      c.lineTo((APX + R1 * Math.sin(th)) * Hc, (APY + R1 * Math.cos(th)) * Hc);
    }
    c.closePath();
  }
  function tracePartial(c, pts, lens, frac){
    var target = lens[lens.length - 1] * frac;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++){
      if (lens[i] <= target){ c.lineTo(pts[i][0], pts[i][1]); }
      else {
        var seg = lens[i] - lens[i - 1];
        var t = (target - lens[i - 1]) / seg;
        c.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t);
        break;
      }
    }
    if (frac >= 1) c.closePath();
    c.stroke();
  }
  function crossTick(c, x, y, s){
    c.beginPath();
    c.moveTo(x - s, y - s); c.lineTo(x + s, y + s);
    c.moveTo(x - s, y + s); c.lineTo(x + s, y - s);
    c.stroke();
  }
  function drawAI(t){
    ox.setTransform(DPR, 0, 0, DPR, 0, 0);
    ox.clearRect(0, 0, Wc, Hc);
    var fs = Math.max(8.5, Math.min(12, Wc * 0.021));
    var CY = "79,195,247";

    /* label-plate rect, computed up front so other labels can dodge it */
    ox.font = "700 " + fs + "px " + MONO;
    var plName = LBL.fluid, plConf = "0.94";
    var wN = ox.measureText(plName).width, wC = ox.measureText(plConf).width;
    var padX = fs * 0.7, gap = fs * 0.7;
    var pw = wN + gap + wC + padX * 2, phh = fs * 2.05;
    var plx = Math.min(Math.max(fluidBox.x0 - 8, Wc * 0.03), Wc - pw - Wc * 0.05);
    var ply = fluidBox.y0 - 5 - 14 - phh;

    /* dim second detection: liver outline */
    var tH = ss(0.78, 0.98, t);
    if (tH > 0){
      ox.save();
      fanClip(ox); ox.clip();
      ox.strokeStyle = "rgba(" + CY + "," + (0.22 * tH) + ")";
      ox.lineWidth = 1;
      ox.setLineDash([5, 4]);
      ox.beginPath();
      for (var i = 0; i <= 60; i++){
        var p = liverPoint(i / 60 * 6.28318);
        if (i === 0) ox.moveTo(p[0], p[1]); else ox.lineTo(p[0], p[1]);
      }
      ox.closePath();
      ox.stroke();
      ox.setLineDash([]);
      ox.restore();
      ox.font = "600 " + (fs * 0.9) + "px " + MONO;
      var hTxt = LBL.liver + " 0.98";
      var hw = ox.measureText(hTxt).width;
      /* anchor on the visible dashed liver boundary, lower left of the fan */
      var hpn = liverPoint(2.38);
      var hx = Math.min(Math.max(hpn[0] - hw * 0.2, Wc * 0.035), Wc - hw - Wc * 0.04);
      var hy = hpn[1] + fs * 1.6;
      if (hy > Hc - fs * 0.6) hy = hpn[1] - fs * 0.9;
      /* overlap-avoidance against the LIQUIDO LIBRE plate */
      if (hx < plx + pw + fs * 0.5 && hx + hw > plx - fs * 0.5 &&
          hy > ply - fs * 0.4 && hy - fs < ply + phh + fs * 0.4){
        hy = ply + phh + fs * 1.6;
        if (hy > Hc - fs * 0.6) hy = ply - fs * 0.7;
      }
      ox.fillStyle = "rgba(" + CY + "," + (0.72 * tH) + ")";
      ox.fillText(hTxt, hx, hy);
    }

    /* the fluid contour, traced */
    var tC = ss(0.02, 0.55, t);
    if (tC > 0){
      ox.save();
      fanClip(ox); ox.clip();
      ox.strokeStyle = "rgba(" + CY + ",0.95)";
      ox.lineWidth = 1.4;
      ox.shadowColor = "rgba(" + CY + ",0.55)";
      ox.shadowBlur = 5;
      tracePartial(ox, fluidPts, fluidLen, tC);
      ox.shadowBlur = 0;
      if (tC >= 1){
        ox.fillStyle = "rgba(" + CY + ",0.06)";
        ox.beginPath();
        ox.moveTo(fluidPts[0][0], fluidPts[0][1]);
        for (var j = 1; j < fluidPts.length; j++) ox.lineTo(fluidPts[j][0], fluidPts[j][1]);
        ox.closePath();
        ox.fill();
      }
      ox.restore();
    }

    /* corner brackets on the bounding box */
    var tB = ss(0.46, 0.64, t);
    if (tB > 0){
      var m = 5, L = 8;
      var bx0 = fluidBox.x0 - m, by0 = fluidBox.y0 - m, bx1 = fluidBox.x1 + m, by1 = fluidBox.y1 + m;
      ox.strokeStyle = "rgba(" + CY + "," + (0.8 * tB) + ")";
      ox.lineWidth = 1.2;
      ox.beginPath();
      ox.moveTo(bx0, by0 + L); ox.lineTo(bx0, by0); ox.lineTo(bx0 + L, by0);
      ox.moveTo(bx1 - L, by0); ox.lineTo(bx1, by0); ox.lineTo(bx1, by0 + L);
      ox.moveTo(bx1, by1 - L); ox.lineTo(bx1, by1); ox.lineTo(bx1 - L, by1);
      ox.moveTo(bx0 + L, by1); ox.lineTo(bx0, by1); ox.lineTo(bx0, by1 - L);
      ox.stroke();
    }

    /* label plate */
    var tL = ss(0.56, 0.78, t);
    if (tL > 0){
      ox.save();
      ox.globalAlpha = tL;
      ox.font = "700 " + fs + "px " + MONO;
      var name = plName, conf = plConf;
      var lx = plx;
      var lyy = ply + (1 - tL) * 6;
      ox.fillStyle = "rgba(5,16,27,0.88)";
      ox.fillRect(lx, lyy, pw, phh);
      ox.strokeStyle = "rgba(" + CY + ",0.9)";
      ox.lineWidth = 1;
      ox.strokeRect(lx + 0.5, lyy + 0.5, pw - 1, phh - 1);
      ox.textBaseline = "middle";
      ox.fillStyle = "rgba(240,248,252,0.96)";
      ox.fillText(name, lx + padX, lyy + phh / 2 + 0.5);
      ox.fillStyle = "rgba(" + CY + ",1)";
      ox.fillText(conf, lx + padX + wN + gap, lyy + phh / 2 + 0.5);
      /* leader down to the box */
      ox.strokeStyle = "rgba(" + CY + "," + (0.55 * tL) + ")";
      ox.beginPath();
      ox.moveTo(lx + pw * 0.5, lyy + phh);
      ox.lineTo(lx + pw * 0.5, fluidBox.y0 - 6);
      ox.stroke();
      ox.restore();
      ox.textBaseline = "alphabetic";
    }

    /* caliper across the fluid depth */
    var tK = ss(0.72, 0.95, t);
    if (tK > 0){
      var a = calip[0], b = calip[1];
      var mxx = (a[0] + b[0]) / 2 + (b[0] - a[0]) * (tK - 1) / 2;
      var myy = (a[1] + b[1]) / 2 + (b[1] - a[1]) * (tK - 1) / 2;
      ox.strokeStyle = "rgba(230,244,252," + (0.9 * tK) + ")";
      ox.lineWidth = 1.1;
      ox.setLineDash([2, 3]);
      ox.beginPath(); ox.moveTo(a[0], a[1]); ox.lineTo(mxx * 2 - a[0], myy * 2 - a[1]); ox.stroke();
      ox.setLineDash([]);
      crossTick(ox, a[0], a[1], 3.4);
      if (tK > 0.98) crossTick(ox, b[0], b[1], 3.4);
      ox.font = "700 " + (fs * 0.95) + "px " + MONO;
      ox.fillStyle = "rgba(240,248,252," + tK + ")";
      ox.fillText(cmTxt, fluidBox.x1 + 15, (a[1] + b[1]) / 2 + fs * 0.35);
    }
    ox.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ===================== sweep (next-frame grab) ===================== */
  function wedge(c, a, b){
    c.beginPath();
    c.moveTo(APX * Hc, APY * Hc);
    for (var i = 0; i <= 14; i++){
      var th = a + (b - a) * i / 14;
      c.lineTo((APX + Math.sin(th) * 1.7) * Hc, (APY + Math.cos(th) * 1.7) * Hc);
    }
    c.closePath();
  }
  function drawSweep(th){
    ox.save();
    fanClip(ox); ox.clip();
    for (var k = 5; k >= 1; k--){
      var a2 = th - k * 0.03;
      ox.strokeStyle = "rgba(170,224,248," + (0.20 * (1 - k / 6)) + ")";
      ox.lineWidth = 2.2;
      ox.beginPath();
      ox.moveTo(APX * Hc, APY * Hc);
      ox.lineTo((APX + Math.sin(a2) * 1.7) * Hc, (APY + Math.cos(a2) * 1.7) * Hc);
      ox.stroke();
    }
    ox.strokeStyle = "rgba(222,243,253,0.85)";
    ox.lineWidth = 1.4;
    ox.beginPath();
    ox.moveTo(APX * Hc, APY * Hc);
    ox.lineTo((APX + Math.sin(th) * 1.7) * Hc, (APY + Math.cos(th) * 1.7) * Hc);
    ox.stroke();
    ox.restore();
  }

  /* ===================== orchestration ===================== */
  var seed = 20260722, busy = false, revealed = false;

  function buildAll(){
    sizes();
    buildOverlayGeom();
    renderScan(seed);
    if (revealed) drawAI(1);
  }

  function onClick(){
    if (busy || !revealed || !alive) return;
    busy = true;
    var old = document.createElement("canvas");
    old.width = PW; old.height = PH;
    old.getContext("2d").drawImage(cvB, 0, 0);
    seed = (Math.imul(seed, 48271) >>> 1) % 2147483647 || 7919;
    renderScan(seed);
    if (reduced){ drawAI(1); busy = false; return; }
    var t0 = performance.now(), SW = 620, RT = 460;
    function stepSweep(now){
      var t = (now - t0) / SW;
      if (t < 1){
        ox.setTransform(DPR, 0, 0, DPR, 0, 0);
        ox.clearRect(0, 0, Wc, Hc);
        var e = t * t * (3 - 2 * t);
        var thS = -TH - 0.02 + (TH * 2 + 0.04) * e;
        ox.save();
        wedge(ox, thS, TH + 0.03);
        ox.clip();
        ox.drawImage(old, 0, 0, Wc, Hc);
        ox.restore();
        drawSweep(thS);
        ox.setTransform(1, 0, 0, 1, 0, 0);
        requestAnimationFrame(stepSweep);
      } else {
        var t1 = performance.now();
        function stepTrace(n2){
          var q = (n2 - t1) / RT;
          if (q >= 1){ drawAI(1); busy = false; return; }
          drawAI(q);
          requestAnimationFrame(stepTrace);
        }
        requestAnimationFrame(stepTrace);
      }
    }
    requestAnimationFrame(stepSweep);
  }
  eco.addEventListener("click", onClick);

  buildAll();

  if (reduced || !("IntersectionObserver" in window)){
    revealed = true;
    drawAI(1);
  } else {
    io = new IntersectionObserver(function(es){
      for (var i = 0; i < es.length; i++){
        if (es[i].isIntersecting && !revealed){
          revealed = true;
          io.unobserve(eco);
          var t0 = performance.now(), DUR = 1200;
          (function run(){
            if (!alive) return;
            var q = (performance.now() - t0) / DUR;
            if (q >= 1){ drawAI(1); return; }
            drawAI(q);
            requestAnimationFrame(run);
          })();
        }
      }
    }, { threshold: 0.3 });
    io.observe(eco);
  }

  var rsRAF = false;
  if ("ResizeObserver" in window){
    ro = new ResizeObserver(function(){
      if (rsRAF) return;
      rsRAF = true;
      requestAnimationFrame(function(){
        rsRAF = false;
        if (alive && (eco.clientWidth !== Wc || eco.clientHeight !== Hc)) buildAll();
      });
    }).observe(eco);
  }

  return function unmount(){
    alive = false;
    eco.removeEventListener("click", onClick);
    if (io) io.disconnect();
    if (ro) ro.disconnect();
  };
}
