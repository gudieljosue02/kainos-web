import { renderScanPixels, LUT_NEW, AR, makeOverlay, ss, clamp, MONO, TAU } from "./scan.js";
export const SANS = "Karla, 'Avenir Next', 'Segoe UI', system-ui, sans-serif";
export const UIW = 2048, UIH = 1331;
export const ui = document.createElement("canvas"); ui.width = UIW; ui.height = UIH;
const ux = ui.getContext("2d");
const uiBase = document.createElement("canvas"); uiBase.width = UIW; uiBase.height = UIH;

const SX = 392, SY = 118, SH = 847, SW = Math.round(SH * AR);
const scanFull = document.createElement("canvas"); scanFull.width = SW; scanFull.height = SH;
const overlay = makeOverlay(SW / 2, SH / 2);
const thumbs = [];
const TW = 300, TH = Math.round(300 / AR), TY = 990;

function rrect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function brandMark(c, x, y, s, col) {
  c.save(); c.translate(x, y); c.scale(s / 40, s / 40);
  c.strokeStyle = col; c.lineWidth = 3.4; c.lineCap = "square";
  c.beginPath(); c.moveTo(13, 27); c.lineTo(20, 9); c.lineTo(27, 27); c.stroke();
  c.fillStyle = "#4fc3f7"; c.beginPath(); c.arc(20, 22, 2.9, 0, TAU); c.fill();
  c.restore();
}
function icon(c, kind, x, y, col) {
  c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3.2; c.lineJoin = "round"; c.lineCap = "round";
  if (kind === "ai") {
    c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(0, -9); c.lineTo(2.6, -2.6); c.lineTo(9, 0); c.lineTo(2.6, 2.6); c.lineTo(0, 9); c.lineTo(-2.6, 2.6); c.lineTo(-9, 0); c.lineTo(-2.6, -2.6); c.closePath(); c.fill();
  } else if (kind === "measure") {
    c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(-8, 1); c.lineTo(-2, 7); c.lineTo(9, -6); c.stroke();
  } else if (kind === "report") {
    rrect(c, -13, -17, 26, 34, 4); c.stroke();
    c.beginPath(); c.moveTo(-7, -6); c.lineTo(7, -6); c.moveTo(-7, 1); c.lineTo(7, 1); c.moveTo(-7, 8); c.lineTo(2, 8); c.stroke();
  } else if (kind === "compare") {
    rrect(c, -17, -13, 16, 26, 3); c.stroke(); rrect(c, 1, -13, 16, 26, 3); c.stroke();
  } else if (kind === "gear") {
    c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.beginPath(); c.moveTo(Math.cos(a) * 14, Math.sin(a) * 14); c.lineTo(Math.cos(a) * 19, Math.sin(a) * 19); c.stroke(); }
  }
  c.restore();
}

export function paintUIBase() {
  const c = uiBase.getContext("2d");
  const g = c.createLinearGradient(0, 0, 0, UIH);
  g.addColorStop(0, "#0a1322"); g.addColorStop(1, "#050a13");
  c.fillStyle = g; c.fillRect(0, 0, UIW, UIH);
  /* top bar */
  brandMark(c, 36, 24, 64, "#eaf4fb");
  c.font = "700 40px " + SANS; c.fillStyle = "#eef5fb"; c.textBaseline = "middle";
  if ("letterSpacing" in c) c.letterSpacing = "7px";
  c.fillText("ALETHIA", 112, 58);
  if ("letterSpacing" in c) c.letterSpacing = "0px";
  c.font = "600 24px " + MONO; c.fillStyle = "#7f98b8"; c.textAlign = "right";
  c.fillText("Señal VGA  60 fps", UIW - 150, 58);
  c.fillStyle = "#4fc3f7"; c.fillRect(UIW - 120, 50, 16, 16);
  c.font = "600 24px " + MONO; c.fillStyle = "#9fdcf8"; c.textAlign = "left";
  c.fillText("En vivo", UIW - 96, 58);
  c.fillStyle = "rgba(140,180,230,.12)"; c.fillRect(0, 100, UIW, 2);
  /* sidebar */
  rrect(c, 30, SY, 336, 1119, 20); c.fillStyle = "rgba(140,180,230,.045)"; c.fill();
  const items = [["ai", "Análisis IA"], ["measure", "Mediciones"], ["report", "Reportes"], ["compare", "Comparar"], ["gear", "Configuración"]];
  items.forEach(([k, label], i) => {
    const y = SY + 40 + i * 96;
    if (i === 0) {
      rrect(c, 46, y, 304, 74, 14);
      const ag = c.createLinearGradient(46, 0, 350, 0); ag.addColorStop(0, "rgba(47,141,255,.55)"); ag.addColorStop(1, "rgba(79,195,247,.22)");
      c.fillStyle = ag; c.fill();
      c.strokeStyle = "rgba(120,200,255,.55)"; c.lineWidth = 2; c.stroke();
    }
    icon(c, k, 92, y + 37, i === 0 ? "#ffffff" : "#8fb0d8");
    c.font = (i === 0 ? "700 " : "600 ") + "31px " + SANS; c.fillStyle = i === 0 ? "#ffffff" : "#b7c8de"; c.textAlign = "left"; c.textBaseline = "middle";
    c.fillText(label, 128, y + 38);
  });
  c.font = "600 21px " + MONO; c.fillStyle = "#58708f"; c.fillText("Modo demostración", 62, SY + 1080);
  /* scan panel frame */
  rrect(c, SX - 6, SY - 6, SW + 12, SH + 12, 16); c.fillStyle = "#020407"; c.fill();
  c.strokeStyle = "rgba(140,180,230,.16)"; c.lineWidth = 2; c.stroke();
  /* right cards */
  const RX = SX + SW + 28, RW = UIW - RX - 30;
  rrect(c, RX, SY - 6, RW, 540, 20); c.fillStyle = "rgba(140,180,230,.055)"; c.fill(); c.strokeStyle = "rgba(140,180,230,.14)"; c.stroke();
  c.font = "700 42px " + SANS; c.fillStyle = "#eef5fb"; c.fillText("Hallazgos", RX + 36, SY + 52);
  c.fillStyle = "rgba(140,180,230,.16)"; c.fillRect(RX + 36, SY + 96, RW - 72, 2);
  rrect(c, RX, SY + 556, RW, SH - 556 + 6, 20); c.fillStyle = "rgba(140,180,230,.055)"; c.fill(); c.strokeStyle = "rgba(140,180,230,.14)"; c.stroke();
  c.font = "700 38px " + SANS; c.fillStyle = "#eef5fb"; c.fillText("Confianza IA", RX + 36, SY + 612);
  /* thumbnail slots */
  for (let i = 0; i < 5; i++) {
    const x = SX + i * (TW + 24);
    if (x + TW > UIW - 30) break;
    rrect(c, x, TY, TW, TH, 12); c.fillStyle = "#03060b"; c.fill(); c.strokeStyle = "rgba(140,180,230,.14)"; c.lineWidth = 2; c.stroke();
  }
}

export function paintUI(d) {
  const c = ux;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.drawImage(uiBase, 0, 0);
  /* scan: a sweep boots the image, then Alethia reads it */
  const sw = ss(0.0, 0.3, d);
  c.save();
  c.beginPath(); c.rect(SX, SY, SW, SH); c.clip();
  if (sw <= 0) {
    c.font = "600 26px " + MONO; c.fillStyle = "#3e5878"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("Esperando señal", SX + SW / 2, SY + SH / 2);
    c.textAlign = "left";
  } else {
    c.translate(SX, SY);
    if (sw >= 1) c.drawImage(scanFull, 0, 0);
    else {
      const e = sw * sw * (3 - 2 * sw), TH0 = 0.585;
      const th = -TH0 - 0.03 + (TH0 * 2 + 0.06) * e;
      c.save(); c.scale(2, 2); overlay.wedge(c, -TH0 - 0.06, th); c.restore();
      c.save(); c.clip(); c.drawImage(scanFull, 0, 0); c.restore();
      c.save(); c.scale(2, 2);
      const Hc = SH / 2, ax = AR * 0.5 * Hc, ay = -0.115 * Hc;
      c.strokeStyle = "rgba(222,243,253,0.85)"; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + Math.sin(th) * 1.7 * Hc, ay + Math.cos(th) * 1.7 * Hc); c.stroke();
      c.restore();
    }
    c.save(); c.scale(2, 2); overlay.drawAI(c, clamp((d - 0.28) / 0.42, 0, 1)); c.restore();
    /* alert pill near the finding */
    const al = ss(0.58, 0.7, d);
    if (al > 0) {
      const fb = overlay.fluidBox;
      const px = Math.min(fb.x1 * 2 + 40, SW - 470), py = fb.y1 * 2 + 26;
      c.globalAlpha = al;
      rrect(c, px, py, 430, 64, 12); c.fillStyle = "rgba(190,36,48,.88)"; c.fill();
      c.strokeStyle = "rgba(255,140,140,.7)"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(px + 38, py + 16); c.lineTo(px + 56, py + 48); c.lineTo(px + 20, py + 48); c.closePath(); c.fill();
      c.fillStyle = "rgba(190,36,48,1)"; c.fillRect(px + 36.5, py + 26, 3, 12); c.fillRect(px + 36.5, py + 41, 3, 3);
      c.font = "700 30px " + SANS; c.fillStyle = "#ffffff"; c.textBaseline = "middle";
      c.fillText("Líquido libre detectado", px + 74, py + 33);
      c.globalAlpha = 1;
    }
  }
  c.restore();
  /* findings */
  const RX = SX + SW + 28;
  const rows = ["Hígado", "Riñón derecho", "Líquido libre", "Espesor " + overlay.cmTxt.replace(" CM", " cm")];
  rows.forEach((label, i) => {
    const a = ss(0.42 + i * 0.07, 0.5 + i * 0.07, d);
    if (a <= 0) return;
    const y = SY + 168 + i * 92;
    c.globalAlpha = a;
    const col = i === 2 ? "#ff6b6b" : "#34d399";
    c.fillStyle = col; c.beginPath(); c.arc(RX + 58, y, 19, 0, TAU); c.fill();
    c.strokeStyle = "#04120c"; c.lineWidth = 4.5; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(RX + 49, y + 1); c.lineTo(RX + 56, y + 8); c.lineTo(RX + 68, y - 7); c.stroke();
    c.font = "600 33px " + SANS; c.fillStyle = "#e3edf8"; c.textBaseline = "middle";
    c.fillText(label, RX + 96, y + 1);
    c.globalAlpha = 1;
  });
  /* confidence ring, honest to the 0.94 reading */
  const rv = 0.94 * ss(0.6, 0.9, d);
  const cxr = RX + 130, cyr = SY + 740;
  c.lineCap = "round";
  c.strokeStyle = "rgba(140,180,230,.15)"; c.lineWidth = 20; c.beginPath(); c.arc(cxr, cyr, 78, 0, TAU); c.stroke();
  if (rv > 0) {
    const rg = c.createLinearGradient(cxr - 80, cyr - 80, cxr + 80, cyr + 80); rg.addColorStop(0, "#2f8dff"); rg.addColorStop(1, "#4fc3f7");
    c.strokeStyle = rg; c.beginPath(); c.arc(cxr, cyr, 78, -Math.PI / 2, -Math.PI / 2 + TAU * rv); c.stroke();
  }
  c.lineCap = "butt";
  c.font = "600 72px " + SANS; c.fillStyle = "#ffffff"; c.textBaseline = "middle";
  c.fillText(Math.round(rv * 100) + "%", cxr + 120, cyr + 2);
  c.font = "600 24px " + MONO; c.fillStyle = "#7f98b8";
  c.fillText("LIQUIDO LIBRE", cxr + 122, cyr + 62);
  /* thumbnails of earlier frames */
  const ta = ss(0.15, 0.35, d);
  if (ta > 0) {
    c.globalAlpha = ta;
    thumbs.forEach((tc, i) => {
      const x = SX + i * (TW + 24);
      c.save(); rrect(c, x, TY, TW, TH, 12); c.clip(); c.drawImage(tc, x, TY, TW, TH); c.restore();
      if (i === 3) { rrect(c, x, TY, TW, TH, 12); c.strokeStyle = "#4fc3f7"; c.lineWidth = 4; c.stroke(); }
    });
    c.globalAlpha = 1;
  }
}

export function buildScanAssets() {
  const sc = scanFull.getContext("2d");
  renderScanPixels(sc, SW, SH, 20260722, LUT_NEW);
  sc.save(); sc.scale(2, 2); overlay.drawChrome(sc); sc.restore();
  [11, 23, 37, 20260722].forEach((seed) => {
    const t = document.createElement("canvas"); t.width = TW; t.height = TH;
    renderScanPixels(t.getContext("2d"), TW, TH, seed, LUT_NEW);
    thumbs.push(t);
  });
}

