/*
 * Scroll treatments for the card groups ([data-fx-group]) of the paper sections.
 *   1  apilar       cards pin one over the other; the ones underneath step back
 *   2  horizontal   the group pins and slides sideways while you scroll down
 *   3  profundidad  cards rise out of depth (scale, blur, opacity) and numbers count up
 */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * @param {HTMLElement} root
 * @param {number} mode
 * @returns {() => void}
 */
export function mountSectionFx(root, mode) {
  const groups = Array.from(root.querySelectorAll("[data-fx-group]"));
  const ac = new AbortController();
  const on = (t, type, fn, o) => t.addEventListener(type, fn, Object.assign({ signal: ac.signal }, o || {}));
  const cardsOf = (g) => Array.from(g.children).filter((c) => c.classList.contains("card"));
  const navH = () => (document.querySelector(".nav") || { offsetHeight: 58 }).offsetHeight;
  let raf = 0, alive = true;

  function measure() {
    if (mode !== 2) return;
    for (const g of groups) {
      const sticky = g.parentElement, wrap = sticky && sticky.parentElement;
      if (!wrap) continue;
      wrap.classList.remove("h-static");
      g.style.transform = "";
      const overflow = Math.max(0, g.scrollWidth - sticky.clientWidth);
      if (overflow < 40) {
        wrap.classList.add("h-static");
        wrap.style.removeProperty("--hh");
        g.dataset.ov = "0";
      } else {
        wrap.style.setProperty("--hh", overflow + sticky.clientHeight + "px");
        g.dataset.ov = String(overflow);
      }
    }
  }

  function countUp(card) {
    card.dataset.counted = "1";
    const n = card.querySelector("[data-count]");
    if (!n) return;
    const target = n.dataset.count || "";
    const val = parseFloat(target.replace(/,/g, ""));
    if (!isFinite(val)) return;
    const dec = (target.split(".")[1] || "").length;
    const t0 = performance.now(), D = 1100;
    (function tick(now) {
      if (!alive) { n.textContent = target; return; }
      const q = clamp((now - t0) / D, 0, 1), e = 1 - Math.pow(1 - q, 3);
      n.textContent = q < 1 ? (val * e).toFixed(dec) : target;
      if (q < 1) requestAnimationFrame(tick);
    })(t0);
  }

  function update() {
    raf = 0;
    if (!alive) return;
    const H = window.innerHeight;
    if (mode === 1) {
      const top0 = navH() + 24;
      for (const g of groups) {
        const cs = cardsOf(g);
        const stuck = cs.map((c, i) => c.getBoundingClientRect().top <= top0 + i * 16 + 1.5);
        for (let i = 0; i < cs.length; i++) {
          let depth = 0;
          if (stuck[i]) for (let j = i + 1; j < cs.length; j++) if (stuck[j]) depth++;
          const d = Math.min(depth, 4);
          cs[i].style.transform = d ? `scale(${(1 - d * 0.04).toFixed(3)})` : "";
          cs[i].style.filter = d ? `brightness(${(1 - d * 0.14).toFixed(2)})` : "";
        }
      }
    } else if (mode === 2) {
      const top = navH();
      for (const g of groups) {
        const sticky = g.parentElement, wrap = sticky && sticky.parentElement;
        if (!wrap || wrap.classList.contains("h-static")) continue;
        const range = wrap.offsetHeight - sticky.clientHeight;
        const prog = range > 0 ? clamp(-(wrap.getBoundingClientRect().top - top) / range, 0, 1) : 0;
        g.style.transform = `translate3d(${(-prog * Number(g.dataset.ov || 0)).toFixed(1)}px,0,0)`;
      }
    } else if (mode === 3) {
      for (const g of groups) {
        cardsOf(g).forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const k = clamp((H - r.top - (i % 4) * 40) / (H * 0.5), 0, 1);
          const e = 1 - Math.pow(1 - k, 3);
          c.style.opacity = (0.06 + 0.94 * e).toFixed(3);
          c.style.transform = e < 0.999 ? `translate3d(0,${((1 - e) * 80).toFixed(1)}px,0) scale(${(0.9 + 0.1 * e).toFixed(4)})` : "";
          c.style.filter = e < 0.995 ? `blur(${((1 - e) * 10).toFixed(2)}px)` : "";
          if (e > 0.55 && !c.dataset.counted) countUp(c);
        });
      }
    }
  }
  const sched = () => { if (!raf) raf = requestAnimationFrame(update); };

  measure();
  update();
  on(window, "scroll", sched, { passive: true });
  on(window, "resize", () => { measure(); sched(); });
  const ro = "ResizeObserver" in window ? new ResizeObserver(() => { measure(); sched(); }) : null;
  if (ro) groups.forEach((g) => ro.observe(g));

  return function unmount() {
    alive = false;
    ac.abort();
    if (ro) ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    for (const g of groups) {
      g.style.transform = "";
      const wrap = g.parentElement && g.parentElement.parentElement;
      if (wrap) { wrap.style.removeProperty("--hh"); wrap.classList.remove("h-static"); }
      for (const c of cardsOf(g)) {
        c.style.transform = ""; c.style.filter = ""; c.style.opacity = "";
        delete c.dataset.counted;
        const n = c.querySelector("[data-count]");
        if (n) n.textContent = n.dataset.count || n.textContent;
      }
    }
  };
}
