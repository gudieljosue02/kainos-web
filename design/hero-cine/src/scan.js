/* Shared procedural B-mode scan (FAST view of the hepatorenal recess),
   ported from the approved 2D prototype. Pure canvas, no assets. */
export var TAU = Math.PI * 2;
export var MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
export function clamp(v, a, b){ return v < a ? a : v > b ? b : v; }
export function ss(e0, e1, x){ var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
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

  var AR = 420 / 340;
  var APX = AR * 0.5, APY = -0.115;
  var TH = 0.585;
  var R0 = 0.155, R1 = 1.10;
  var CM_PER_UNIT = 14 / (R1 - R0);
  var LIV = { x:0.50, y:0.38, a:0.52, b:0.40, rot:-0.30 };
  var DIA = { x:0.85, y:0.05, r:0.78 };
  var KID = { x:0.77, y:0.615, a:0.225, b:0.115, rot:0.55 };
  var F0 = 2.05, F1 = 4.50;
  var lco = Math.cos(LIV.rot), lsn = Math.sin(LIV.rot);
  var kco = Math.cos(KID.rot), ksn = Math.sin(KID.rot);

  function fluidInner(ph){ return 1.18 + 0.03 * Math.sin(2.1 * ph + 1.2); }
  function fluidWidth(ph){
    var t = (ph - F0) / (F1 - F0);
    if (t <= 0 || t >= 1) return 0;
    var taper = Math.pow(Math.sin(Math.PI * Math.pow(t, 1.3)), 1.6);
    var rag = 0.70 + 0.30 * vn(ph * 2.6, 0.5, 91);
    var tip0 = ss(0, 0.10 + 0.06 * vn(ph * 7.1, 2.2, 92), t);
    var tip1 = ss(0, 0.13 + 0.07 * vn(ph * 6.3, 4.7, 93), 1 - t);
    return 0.52 * taper * rag * tip0 * tip1;
  }
  var ENH = (function(){
    var ph = 3.2, E = fluidInner(ph) + fluidWidth(ph) + 0.35;
    var s = Math.sqrt(E);
    var xr = Math.cos(ph) * s * KID.a, yr = Math.sin(ph) * s * KID.b;
    var X = KID.x + xr * kco - yr * ksn, Y = KID.y + xr * ksn + yr * kco;
    var dx = X - APX, dy = Y - APY, L = Math.sqrt(dx * dx + dy * dy);
    return { x: X + dx / L * 0.16, y: Y + dy / L * 0.16 };
  })();

  function makeLUT(r, g, b, gamma, lift){
    var L = { r:new Uint8ClampedArray(1024), g:new Uint8ClampedArray(1024), b:new Uint8ClampedArray(1024) };
    for (var i = 0; i < 1024; i++){
      var q = (lift + (1 - lift) * Math.pow(i / 1023, gamma)) * 255;
      L.r[i] = q * r; L.g[i] = q * g; L.b[i] = Math.min(255, q * b);
    }
    return L;
  }
  var LUT_NEW = makeLUT(0.93, 0.99, 1.07, 0.92, 0);
  var LUT_OLD = makeLUT(1.00, 0.96, 0.82, 1.18, 0.06);   /* warm, flat, lifted blacks: an aging tube */

  function renderScanPixels(ctx, PW, PH, seed, LUT){
    var img = ctx.createImageData(PW, PH);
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
          var kLat = PH * (0.168 - 0.062 * v), kRad = PH * (0.120 - 0.024 * v);
          var s1 = vn(th * kLat, r * kRad, seed);
          var s2 = vn(th * kLat * 2.3 + 40, r * kRad * 2.1, seed + 11);
          var mixn = s1 * 0.54 + s2 * 0.31 + hp(px, py, seed + 23) * (0.17 - 0.08 * v);
          var spk = mixn * mixn * 2.15;
          var flat = 0.34 * ss(0.52, 1.0, v);
          spk = spk * (1 - flat) + 0.55 * flat;
          var wob = vn(X * 5.2, Y * 5.2, 71);
          var B = 0.235 + 0.07 * wob;
          if (v < 0.17){
            var nf = 1 - ss(0.10, 0.17, v);
            B = B * (1 - nf) + nf * (0.42 + 0.16 * Math.sin(v * 46 + wob * 2.4));
          }
          var ddx = X - DIA.x, ddy = Y - DIA.y;
          var dDia = Math.sqrt(ddx * ddx + ddy * ddy) + (wob - 0.5) * 0.035;
          var diaG = ss(0.30, 0.55, Y) * (1 - ss(0.62, 0.80, X));
          var ldx = X - LIV.x, ldy = Y - LIV.y;
          var lx = (ldx * lco + ldy * lsn) / LIV.a, ly = (-ldx * lsn + ldy * lco) / LIV.b;
          var EL = lx * lx + ly * ly + (wob - 0.5) * 0.30;
          var liv = (1 - ss(1.06, 1.32, EL)) * ss(0.115, 0.185, v)
                    * (1 - ss(DIA.r - 0.015, DIA.r + 0.02, dDia) * diaG);
          if (liv > 0) B = B + (0.525 - B) * liv;
          var pdx = X - 0.43, pdy = Y - 0.31;
          var pvx = (pdx * 0.955 - pdy * 0.296) / 0.062, pvy = (pdx * 0.296 + pdy * 0.955) / 0.019;
          var EPV = pvx * pvx + pvy * pvy + (wob - 0.5) * 0.45 + (s2 - 0.5) * 0.32;
          if (EPV < 2.6 && liv > 0.3){
            B = B * (1 - 0.80 * (1 - ss(0.48, 1.06, EPV)));
            B += 0.34 * ss(0.80, 1.04, EPV) * (1 - ss(1.28, 1.85, EPV)) * (0.65 + 0.7 * s1);
          }
          var hdx = X - 0.57, hdy = Y - 0.195;
          var hvx = (hdx * 0.989 + hdy * 0.149) / 0.076, hvy = (-hdx * 0.149 + hdy * 0.989) / 0.0135;
          var EHV = hvx * hvx + hvy * hvy + (wob - 0.5) * 0.5 + (s2 - 0.5) * 0.36;
          if (EHV < 1.6 && liv > 0.3) B = B * (1 - 0.72 * (1 - ss(0.5, 1.2, EHV)));
          if (diaG > 0){
            var db = (dDia - DIA.r) / 0.017;
            B += (0.68 + 0.3 * (s1 - 0.5)) * Math.exp(-db * db) * diaG;
            B *= 1 - 0.55 * ss(DIA.r + 0.015, DIA.r + 0.10, dDia) * diaG;
          }
          var kdx = X - KID.x, kdy = Y - KID.y;
          var kxr = (kdx * kco + kdy * ksn) / KID.a, kyr = (-kdx * ksn + kdy * kco) / KID.b;
          var EKc = kxr * kxr + kyr * kyr;
          var EK = EKc + (wob - 0.5) * 0.20;
          if (EK < 2.0){
            var EKs = EKc + (wob - 0.5) * 0.085;
            var cort = 1 - ss(0.80, 1.00, EK);
            var caps = ss(0.90, 1.00, EKs) * (1 - ss(1.04, 1.16, EKs));
            var sinu = 1 - ss(0.26, 0.55, EK);
            B = B * (1 - cort) + cort * 0.26;
            B += caps * (0.42 + 0.22 * s1);
            B = B * (1 - sinu) + sinu * (0.82 + 0.20 * (s1 - 0.3));
          }
          if (EKc > 1.1 && kxr > 0.3) B *= 1 - 0.22 * ss(1.1, 2.0, EKc);
          if (EKc < 6.0){
            var phK = Math.atan2(kyr, kxr);
            if (phK < 0) phK += TAU;
            var fw = fluidWidth(phK);
            if (fw > 0.001){
              var fin = fluidInner(phK), fout = fin + fw;
              var EKf = EKc + (wob - 0.5) * 0.10 + (s2 - 0.5) * 0.07;
              var fm = ss(fin - 0.035, fin + 0.035, EKf) * (1 - ss(fout - 0.035, fout + 0.035, EKf));
              if (fm > 0){
                var core = ss(0.55, 0.95, fm);
                B = B * (1 - fm) + fm * (0.012 + 0.11 * spk * (1 - core));
              }
            }
          }
          var ex = X - ENH.x, ey = Y - ENH.y;
          B *= 1 + 0.20 * Math.exp(-(ex * ex + ey * ey) / 0.0085);
          var rs = (u + 0.56) / 0.052;
          B *= 1 - 0.52 * Math.exp(-rs * rs) * ss(0.07, 0.20, v);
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
        d[i] = LUT.r[idx]; d[i + 1] = LUT.g[idx]; d[i + 2] = LUT.b[idx]; d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }


/* Overlay for a panel of Wc x Hc css units; draw calls expect a context
   already scaled so that one unit is one css pixel of the panel. */
export function makeOverlay(Wc, Hc){
  var fluidPts, fluidLen, fluidBox, calip, cmTxt = "";
    function kidPoint(ph, E){
      var s = Math.sqrt(E);
      var xr = Math.cos(ph) * s * KID.a, yr = Math.sin(ph) * s * KID.b;
      return [(KID.x + xr * kco - yr * ksn) * Hc, (KID.y + xr * ksn + yr * kco) * Hc];
    }
    function liverPoint(ph){
      var s = 1, i, X, Y, w;
      for (i = 0; i < 2; i++){
        var xr = Math.cos(ph) * s * LIV.a, yr = Math.sin(ph) * s * LIV.b;
        X = LIV.x + xr * lco - yr * lsn; Y = LIV.y + xr * lsn + yr * lco;
        w = vn(X * 5.2, Y * 5.2, 71);
        s = Math.sqrt(Math.max(0.25, 1.18 - (w - 0.5) * 0.30));
      }
      return [X * Hc, Y * Hc];
    }
    function buildOverlayGeom(){
      var N = 44, i, ph, p;
      fluidPts = [];
      for (i = 0; i <= N; i++){ ph = F0 + (F1 - F0) * (i / N); fluidPts.push(kidPoint(ph, fluidInner(ph) + fluidWidth(ph))); }
      for (i = N; i >= 0; i--){ ph = F0 + (F1 - F0) * (i / N); fluidPts.push(kidPoint(ph, fluidInner(ph))); }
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
    function drawChrome(c){
            var fs = Math.max(7.5, Math.min(12, Wc * 0.021));
      var pad = Math.round(Wc * 0.03);
      c.textBaseline = "top";
      c.font = "600 " + fs + "px " + MONO;
      c.fillStyle = "rgba(196,208,216,0.92)";
      c.fillText("SIMULACION", pad, pad);
      c.fillStyle = "rgba(150,164,175,0.8)";
      c.fillText("3.5 MHZ", pad, pad + fs * 1.55);
      c.fillText("GAN 62 DB", pad, pad + fs * 3.1);
      c.fillText("PROF 14 CM", pad, pad + fs * 4.65);
      var rx = Wc - Math.max(5, Wc * 0.014);
      var yT = (APY + R0) * Hc, yB = (APY + R1) * Hc;
      c.strokeStyle = "rgba(163,177,188,0.72)";
      c.lineWidth = 1;
      c.beginPath();
      for (var cm = 0; cm <= 14; cm++){
        var vy = Math.round(yT + (cm / 14) * (yB - yT)) + 0.5;
        var L = (cm % 5 === 0) ? fs * 0.62 : fs * 0.3;
        c.moveTo(rx, vy); c.lineTo(rx - L, vy);
      }
      c.stroke();
      c.font = "600 " + (fs * 0.82) + "px " + MONO;
      c.fillStyle = "rgba(163,177,188,0.78)";
      c.textAlign = "right";
      c.fillText("5", rx - fs * 0.85, yT + (5 / 14) * (yB - yT) - fs * 0.38);
      c.fillText("10", rx - fs * 0.85, yT + (10 / 14) * (yB - yT) - fs * 0.38);
      c.textAlign = "left";
      var gy0 = Hc * 0.40, gy1 = Hc * 0.63;
      var grd = c.createLinearGradient(0, gy0, 0, gy1);
      grd.addColorStop(0, "rgba(233,238,241,0.9)");
      grd.addColorStop(1, "rgba(10,13,16,0.9)");
      c.fillStyle = grd;
      c.fillRect(Math.max(4, pad * 0.45), gy0, Math.max(3, fs * 0.32), gy1 - gy0);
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
    function wedge(c, a, b){
      c.beginPath();
      c.moveTo(APX * Hc, APY * Hc);
      for (var i = 0; i <= 14; i++){
        var th = a + (b - a) * i / 14;
        c.lineTo((APX + Math.sin(th) * 1.7) * Hc, (APY + Math.cos(th) * 1.7) * Hc);
      }
      c.closePath();
    }

    function drawAI(c, t){
      if (t <= 0) return;
      var fs = Math.max(7.5, Math.min(12, Wc * 0.021));
      var CY = "79,195,247";
      c.font = "700 " + fs + "px " + MONO;
      var plName = "LIQUIDO LIBRE", plConf = "0.94";
      var wN = c.measureText(plName).width, wC = c.measureText(plConf).width;
      var padX = fs * 0.7, gap = fs * 0.7;
      var pw = wN + gap + wC + padX * 2, phh = fs * 2.05;
      var plx = Math.min(Math.max(fluidBox.x0 - 8, Wc * 0.03), Wc - pw - Wc * 0.05);
      var ply = fluidBox.y0 - 5 - 14 - phh;

      var tH = ss(0.78, 0.98, t);
      if (tH > 0){
        c.save();
        fanClip(c); c.clip();
        c.strokeStyle = "rgba(" + CY + "," + (0.22 * tH) + ")";
        c.lineWidth = 1;
        c.setLineDash([5, 4]);
        c.beginPath();
        for (var i = 0; i <= 60; i++){
          var p = liverPoint(i / 60 * TAU);
          if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]);
        }
        c.closePath();
        c.stroke();
        c.setLineDash([]);
        c.restore();
        c.font = "600 " + (fs * 0.9) + "px " + MONO;
        var hTxt = "HIGADO 0.98";
        var hw = c.measureText(hTxt).width;
        var hpn = liverPoint(2.38);
        var hx = Math.min(Math.max(hpn[0] - hw * 0.2, Wc * 0.035), Wc - hw - Wc * 0.04);
        var hy = hpn[1] + fs * 1.6;
        if (hy > Hc - fs * 0.6) hy = hpn[1] - fs * 0.9;
        if (hx < plx + pw + fs * 0.5 && hx + hw > plx - fs * 0.5 &&
            hy > ply - fs * 0.4 && hy - fs < ply + phh + fs * 0.4){
          hy = ply + phh + fs * 1.6;
          if (hy > Hc - fs * 0.6) hy = ply - fs * 0.7;
        }
        c.fillStyle = "rgba(" + CY + "," + (0.72 * tH) + ")";
        c.fillText(hTxt, hx, hy);
      }
      var tC = ss(0.02, 0.55, t);
      if (tC > 0){
        c.save();
        fanClip(c); c.clip();
        c.strokeStyle = "rgba(" + CY + ",0.95)";
        c.lineWidth = 1.4;
        c.shadowColor = "rgba(" + CY + ",0.55)";
        c.shadowBlur = 5;
        tracePartial(c, fluidPts, fluidLen, tC);
        c.shadowBlur = 0;
        if (tC >= 1){
          c.fillStyle = "rgba(" + CY + ",0.06)";
          c.beginPath();
          c.moveTo(fluidPts[0][0], fluidPts[0][1]);
          for (var j = 1; j < fluidPts.length; j++) c.lineTo(fluidPts[j][0], fluidPts[j][1]);
          c.closePath();
          c.fill();
        }
        c.restore();
      }
      var tB = ss(0.46, 0.64, t);
      if (tB > 0){
        var m = 5, L = 8;
        var bx0 = fluidBox.x0 - m, by0 = fluidBox.y0 - m, bx1 = fluidBox.x1 + m, by1 = fluidBox.y1 + m;
        c.strokeStyle = "rgba(" + CY + "," + (0.8 * tB) + ")";
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(bx0, by0 + L); c.lineTo(bx0, by0); c.lineTo(bx0 + L, by0);
        c.moveTo(bx1 - L, by0); c.lineTo(bx1, by0); c.lineTo(bx1, by0 + L);
        c.moveTo(bx1, by1 - L); c.lineTo(bx1, by1); c.lineTo(bx1 - L, by1);
        c.moveTo(bx0 + L, by1); c.lineTo(bx0, by1); c.lineTo(bx0, by1 - L);
        c.stroke();
      }
      var tL = ss(0.56, 0.78, t);
      if (tL > 0){
        c.save();
        c.globalAlpha = tL;
        c.font = "700 " + fs + "px " + MONO;
        var lyy = ply + (1 - tL) * 6;
        c.fillStyle = "rgba(5,16,27,0.88)";
        c.fillRect(plx, lyy, pw, phh);
        c.strokeStyle = "rgba(" + CY + ",0.9)";
        c.lineWidth = 1;
        c.strokeRect(plx + 0.5, lyy + 0.5, pw - 1, phh - 1);
        c.textBaseline = "middle";
        c.fillStyle = "rgba(240,248,252,0.96)";
        c.fillText(plName, plx + padX, lyy + phh / 2 + 0.5);
        c.fillStyle = "rgba(" + CY + ",1)";
        c.fillText(plConf, plx + padX + wN + gap, lyy + phh / 2 + 0.5);
        c.strokeStyle = "rgba(" + CY + "," + (0.55 * tL) + ")";
        c.beginPath();
        c.moveTo(plx + pw * 0.5, lyy + phh);
        c.lineTo(plx + pw * 0.5, fluidBox.y0 - 6);
        c.stroke();
        c.restore();
        c.textBaseline = "alphabetic";
      }
      var tK = ss(0.72, 0.95, t);
      if (tK > 0){
        var a = calip[0], b = calip[1];
        var mxx = (a[0] + b[0]) / 2 + (b[0] - a[0]) * (tK - 1) / 2;
        var myy = (a[1] + b[1]) / 2 + (b[1] - a[1]) * (tK - 1) / 2;
        c.strokeStyle = "rgba(230,244,252," + (0.9 * tK) + ")";
        c.lineWidth = 1.1;
        c.setLineDash([2, 3]);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(mxx * 2 - a[0], myy * 2 - a[1]); c.stroke();
        c.setLineDash([]);
        crossTick(c, a[0], a[1], 3.4);
        if (tK > 0.98) crossTick(c, b[0], b[1], 3.4);
        c.font = "700 " + (fs * 0.95) + "px " + MONO;
        c.fillStyle = "rgba(240,248,252," + tK + ")";
        c.fillText(cmTxt, fluidBox.x1 + 15, (a[1] + b[1]) / 2 + fs * 0.35);
      }
    }

  buildOverlayGeom();
  return {
    cmTxt: cmTxt, fluidBox: fluidBox,
    drawChrome: drawChrome, drawAI: drawAI, fanClip: fanClip, wedge: wedge
  };
}
export { renderScanPixels, makeLUT, LUT_NEW, LUT_OLD, AR, APX, APY, TH, R0, R1 };
