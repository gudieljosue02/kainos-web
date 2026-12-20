/*
 * Scroll treatments for the paper sections. The markup is shared: the class
 * fx-N on .paper sets the layout (fx.css) and this module drives the motion.
 *
 *   1  Apilar       decks: cards pin and slide over each other, the ones
 *                   underneath step back and dim; the section title holds
 *                   beside the deck and leaves with it
 *   2  Horizontal   a pinned stage whose track (title first, then the cards)
 *                   travels sideways with a progress rail; rows that already
 *                   fit the screen glide in from the side instead
 *   3  Profundidad  nothing pins: cards rise out of depth in perspective,
 *                   large cards hinge up like a screen, numbers count up
 *
 * Every write is a transform, an opacity or a custom property; layout is
 * only read in measure() and through untransformed ancestors, so the loop
 * never feeds back on its own output. The loop only runs while something
 * is still moving.
 */

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* where each treatment applies; groups that are not listed keep the plain reveal */
const DECKS = ["problema", "pasos", "capacidades", "modelo"];
const PINS = ["problema", "capacidades", "modelo"];
const GLIDES = { pasos: -1, impacto: 1, mercado: 1 };
/* scroll spent per pixel of sideways travel: well under 1 keeps the pins short */
const RUN = 0.6;

/**
 * @param {HTMLElement} root
 * @param {number} mode
 */
export function mountSectionFx(root, mode) {
  const ac = new AbortController();
  const on = (t, type, fn, o) => t.addEventListener(type, fn, Object.assign({ signal: ac.signal }, o || {}));
  const group = (name) => root.querySelector(`[data-fx-group="${name}"]`);
  const cardsOf = (g) => (g ? Array.from(g.children).filter((c) => c.classList.contains("card")) : []);
  const navH = () => {
    const n = document.querySelector(".nav");
    return n ? n.offsetHeight : 58;
  };
  /* every element this module writes to, so destroy() can hand them back clean */
  const touched = new Set();
  const PROPS = ["transform", "opacity", "filter", "--dim", "--fade", "--px", "--deck-h", "--hh"];
  const put = (el, prop, v) => {
    touched.add(el);
    if (prop.startsWith("--")) el.style.setProperty(prop, v);
    else el.style[prop] = v;
  };

  /* untransformed top of an element in the viewport: its offset inside an
     ancestor that this module never transforms, plus that ancestor's rect */
  let tops = new Map();
  function ltop(el) {
    const p = el.offsetParent;
    if (!p) return el.getBoundingClientRect().top;
    let t = tops.get(p);
    if (t === undefined) {
      t = p.getBoundingClientRect().top;
      tops.set(p, t);
    }
    return t + el.offsetTop;
  }

  /* column of each card inside its row, for staggering entrances */
  function columns(cards) {
    const cols = new Map();
    let rowTop = null, col = 0;
    for (const c of cards) {
      const t = c.offsetTop;
      if (rowTop === null || Math.abs(t - rowTop) > 4) {
        rowTop = t;
        col = 0;
      }
      cols.set(c, col++);
    }
    return cols;
  }

  let snap = true;
  const fx = mode === 1 ? decks() : mode === 2 ? slides() : depth();

  /* ---------------------------------------------------------------- 1 */
  function decks() {
    const ds = DECKS.map(group)
      .filter(Boolean)
      .map((g) => ({ g, cards: cardsOf(g), head: g.parentElement.querySelector(":scope > .sec-head"), H: 0, gap: 0, top: 0, peek: 12 }));

    function measure() {
      for (const d of ds) {
        d.g.style.removeProperty("--deck-h");
        d.g.classList.remove("deck-off");
      }
      for (const d of ds) {
        let h = 0;
        for (const c of d.cards) h = Math.max(h, c.offsetHeight);
        /* with the title holding beside the deck, the cards match its height
           so the two leave the screen together */
        if (d.head && getComputedStyle(d.head).position === "sticky") h = Math.max(h, Math.min(d.head.offsetHeight, window.innerHeight * 0.72));
        d.H = Math.ceil(h);
        d.gap = parseFloat(getComputedStyle(d.g).rowGap) || 0;
        d.top = d.cards.length ? parseFloat(getComputedStyle(d.cards[0]).top) || navH() + 24 : 0;
        d.peek = window.innerWidth < 640 ? 9 : 13;
        /* a card taller than the room under the nav would be covered before
           it could be read: that deck stays a plain column on this screen */
        d.off = d.H > window.innerHeight - d.top - 16;
      }
      for (const d of ds) {
        if (d.off) d.g.classList.add("deck-off");
        else put(d.g, "--deck-h", d.H + "px");
      }
    }

    function frame() {
      for (const d of ds) {
        const n = d.cards.length;
        if (n < 2 || d.off) {
          for (const c of d.cards) {
            put(c, "transform", "");
            put(c, "--dim", "0");
            put(c, "--fade", "0");
          }
          continue;
        }
        const gt = ltop(d.g);
        const step = d.H + d.gap;
        let acc = 0;
        /* walk from the top card down: each card is pushed back by how much
           of it every later card already covers */
        for (let i = n - 1; i >= 0; i--) {
          const k = Math.min(acc, 3);
          const c = d.cards[i];
          put(c, "transform", k > 0.001 ? `translate3d(0,${(-k * d.peek).toFixed(2)}px,0) scale(${(1 - k * 0.042).toFixed(4)})` : "none");
          put(c, "--dim", (Math.min(k, 2) * 0.24).toFixed(3));
          /* the content of a covered card fades out before the next card can
             slice through a line of it: only the card edges stack */
          put(c, "--fade", clamp((k - 0.3) / 0.5, 0, 1).toFixed(3));
          if (i > 0) acc += clamp((d.top + d.H - (gt + i * step)) / d.H, 0, 1);
        }
      }
      return false;
    }

    return { measure, frame };
  }

  /* ---------------------------------------------------------------- 2 */
  function slides() {
    const pins = PINS.map((id) => {
      const wrap = root.querySelector(`#${id} .hwrap`);
      if (!wrap) return null;
      const stage = wrap.querySelector(".hsticky");
      const track = wrap.querySelector(".htrack");
      if (!stage || !track) return null;
      const g = track.querySelector("[data-fx-group]");
      return {
        wrap,
        stage,
        track,
        g,
        mover: track,
        head: track.querySelector(":scope > .sec-head"),
        cards: cardsOf(g),
        rail: wrap.querySelector(".hbar"),
        bar: wrap.querySelector(".hbar i"),
        live: false, ov: 0, range: 0, sw: 0, headR: 0, offs: [], cur: 0,
      };
    }).filter(Boolean);

    const glides = [];
    for (const name of Object.keys(GLIDES)) {
      for (const c of cardsOf(group(name))) glides.push({ el: c, ref: c, dir: GLIDES[name], name, col: 0, dist: 0, cur: 0 });
    }
    const cmp = root.querySelector('[data-fx-solo="compare"]');
    if (cmp) {
      const a = cmp.querySelector(".ca"), b = cmp.querySelector(".cb");
      if (a) glides.push({ el: a, ref: cmp, dir: -1, half: true, col: 0, dist: 0, cur: 0 });
      if (b) glides.push({ el: b, ref: cmp, dir: 1, half: true, col: 1, dist: 0, cur: 0 });
    }

    function measure() {
      /* the runway (--hh) stays while measuring: nothing measured here reads
         the wrap's height, and collapsing it would let the browser's scroll
         anchoring throw the reader into another section */
      for (const p of pins) {
        p.track.style.transform = "";
        if (p.g) p.g.style.transform = "";
        if (p.head) p.head.style.opacity = "";
        for (const c of p.cards) c.style.removeProperty("--px");
        if (p.bar) p.bar.style.transform = "";
        if (p.rail) p.rail.style.opacity = "";
        p.stage.scrollLeft = 0;
        p.wrap.classList.remove("h-static");
      }
      for (const p of pins) {
        /* wide screens move the whole track, title first; narrow ones keep
           the title still on top of the stage and move only the cards */
        const column = getComputedStyle(p.track).flexDirection === "column";
        p.mover = column && p.g ? p.g : p.track;
        p.sw = p.stage.clientWidth;
        p.ov = Math.max(0, p.mover.offsetWidth - p.sw);
        const fits = p.stage.scrollHeight <= p.stage.clientHeight + 2;
        p.live = p.ov > 40 && fits && getComputedStyle(p.stage).position === "sticky";
        p.stageH = p.stage.clientHeight;
        p.offs = p.cards.map((c) => [c.offsetLeft, c.offsetWidth]);
        p.headR = p.head && p.mover === p.track ? p.head.offsetLeft + p.head.offsetWidth : Infinity;
      }
      for (const p of pins) {
        if (!p.live) {
          p.wrap.style.removeProperty("--hh");
          p.wrap.classList.add("h-static");
          continue;
        }
        /* a short hold at both ends: the stage settles before the cards
           start, and the last card rests before the stage leaves */
        p.holdA = Math.round(Math.min(90, p.ov * RUN * 0.12));
        p.holdB = Math.round(Math.min(60, p.ov * RUN * 0.06));
        p.range = Math.round(p.ov * RUN) + p.holdA + p.holdB;
        put(p.wrap, "--hh", p.stageH + p.range + "px");
        p.cur = Math.min(0, Math.max(-p.ov, p.cur));
      }
      const W = window.innerWidth;
      const byName = {};
      for (const gl of glides) if (gl.name) (byName[gl.name] = byName[gl.name] || []).push(gl.el);
      const cols = new Map();
      for (const k of Object.keys(byName)) columns(byName[k]).forEach((v, el) => cols.set(el, v));
      for (const gl of glides) {
        if (gl.half) {
          gl.dist = gl.el.offsetWidth * 0.28;
          continue;
        }
        gl.col = cols.get(gl.el) || 0;
        gl.dist = Math.min(W * 0.34, 440);
        /* one card per row on a phone: alternate the side they come from */
        gl.dir = W < 720 ? (byName[gl.name].indexOf(gl.el) % 2 ? -1 : 1) : GLIDES[gl.name];
      }
    }

    function frame(dt) {
      const k = snap ? 1 : 1 - Math.exp(-dt / 80);
      let more = false;
      const top = navH();
      const H = window.innerHeight;
      for (const p of pins) {
        if (!p.live) continue;
        const r = p.wrap.getBoundingClientRect();
        const run = p.range - p.holdA - p.holdB;
        const tgt = -clamp((top - r.top - p.holdA) / run, 0, 1) * p.ov;
        p.cur += (tgt - p.cur) * k;
        if (Math.abs(tgt - p.cur) < 0.25) p.cur = tgt;
        else more = true;
        put(p.mover, "transform", `translate3d(${p.cur.toFixed(2)}px,0,0)`);
        if (p.bar) put(p.bar, "transform", `scaleX(${(-p.cur / p.ov).toFixed(4)})`);
        const mid = p.sw / 2;
        p.cards.forEach((c, i) => {
          const [x, w] = p.offs[i];
          const dx = clamp((x + w / 2 + p.cur - mid) / p.sw, -1.1, 1.1);
          put(c, "--px", (dx * -24).toFixed(1) + "px");
        });
        /* the title slides off solid with the track and only fades in the
           last stretch, so it never hangs on screen as a washed ghost */
        if (p.head && p.headR !== Infinity) {
          const f = clamp((p.headR + p.cur) / (p.sw * 0.12), 0, 1);
          put(p.head, "opacity", f > 0.995 ? "" : (f * f * f).toFixed(3));
        }
        /* the progress rail belongs to the pinned stage: it fades in as the
           stage settles under the nav and out as soon as it starts to leave */
        if (p.rail) {
          const enter = clamp(1 - (r.top - top) / (p.stageH * 0.15), 0, 1);
          const leave = clamp((r.bottom - top - p.stageH * 0.88) / (p.stageH * 0.12), 0, 1);
          const o = Math.min(enter, leave);
          put(p.rail, "opacity", o > 0.995 ? "" : o.toFixed(3));
        }
      }
      for (const gl of glides) {
        const t = clamp((H * 1.02 - ltop(gl.ref)) / (H * 0.46) - gl.col * 0.16, 0, 1);
        gl.cur += (t - gl.cur) * k;
        if (Math.abs(t - gl.cur) < 0.002) gl.cur = t;
        else more = true;
        const e = easeOut(gl.cur);
        put(gl.el, "transform", e < 0.999 ? `translate3d(${((1 - e) * gl.dist * gl.dir).toFixed(1)}px,0,0)` : "none");
        put(gl.el, "opacity", e < 0.999 ? (gl.half ? e * e : clamp(e * 2, 0, 1)).toFixed(3) : "");
      }
      return more;
    }

    /* find in page or a screen reader can scroll the clipped stage sideways
       to reach a card. That offset is handed to the page scroll instead, so
       the track shows the same card and stays in step with its rail. */
    for (const p of pins) {
      on(p.stage, "scroll", () => {
        const sl = p.stage.scrollLeft;
        if (!sl) return;
        p.stage.scrollLeft = 0;
        if (!p.live) return;
        const run = p.range - p.holdA - p.holdB;
        const want = clamp((-p.cur + sl) / p.ov, 0, 1);
        p.cur = -want * p.ov;
        const y = p.wrap.getBoundingClientRect().top + window.scrollY - navH() + p.holdA + want * run;
        window.scrollTo({ top: Math.round(y), behavior: "instant" });
        snap = true;
        kick();
      }, { passive: true });
    }

    return { measure, frame };
  }

  /* ---------------------------------------------------------------- 3 */
  function depth() {
    const items = [];
    for (const g of root.querySelectorAll("[data-fx-group]")) {
      for (const c of cardsOf(g)) items.push({ el: c, hinge: false, col: 0, cur: 0, n: c.querySelector("[data-count]"), counted: false, start: null });
    }
    for (const s of root.querySelectorAll("[data-fx-solo], .scanfig")) items.push({ el: s, hinge: true, col: 0, cur: 0, n: null, counted: false });
    let narrow = false;

    function measure() {
      narrow = window.innerWidth < 900;
      for (const g of root.querySelectorAll("[data-fx-group]")) {
        const cols = columns(cardsOf(g));
        for (const it of items) if (cols.has(it.el)) it.col = cols.get(it.el);
      }
    }

    function frame(dt) {
      const k = snap ? 1 : 1 - Math.exp(-dt / 95);
      const H = window.innerHeight;
      let more = false;
      for (const it of items) {
        /* phones see a card for longer before it fills the screen, so the
           depth plays over a longer stretch there */
        const span = (it.hinge ? 0.5 : 0.55) * (narrow ? 1.3 : 1);
        const t = clamp((H * 1.02 - ltop(it.el)) / (H * span) - it.col * 0.14, 0, 1);
        it.cur += (t - it.cur) * k;
        if (Math.abs(t - it.cur) < 0.0015) it.cur = t;
        else more = true;
        const e = easeOut(it.cur);
        const el = it.el;
        if (e >= 0.999) {
          if (!el.classList.contains("fx-done")) {
            put(el, "transform", "");
            put(el, "opacity", "");
            put(el, "filter", "");
            el.classList.add("fx-done");
          }
        } else {
          el.classList.remove("fx-done");
          const q = 1 - e;
          if (it.hinge) {
            put(el, "transform", `perspective(1600px) translate3d(0,${(q * 90).toFixed(1)}px,0) rotateX(${(q * 34).toFixed(2)}deg) scale(${(0.88 + 0.12 * e).toFixed(4)})`);
          } else if (narrow) {
            /* a phone has no room for depth along z, so the card leans back
               further, rises from lower down and grows into place */
            put(el, "transform", `perspective(900px) translate3d(0,${(q * 180).toFixed(1)}px,0) rotateX(${(q * 32).toFixed(2)}deg) scale(${(0.9 + 0.1 * e).toFixed(4)})`);
          } else {
            put(el, "transform", `perspective(1300px) translate3d(0,${(q * 130).toFixed(1)}px,${(-q * 420).toFixed(1)}px) rotateX(${(q * 24).toFixed(2)}deg)`);
          }
          /* opaque early: the card comes out of the dark, it never turns to mist.
             The focus pull is short and light, so the copy reads while the card
             is still low on the screen */
          put(el, "opacity", clamp(e * 3.4, 0, 1).toFixed(3));
          const bl = 6 * Math.max(0, 0.5 - e);
          const br = `brightness(${(0.5 + 0.5 * e).toFixed(3)})`;
          put(el, "filter", q <= 0.02 ? "" : bl > 0.05 ? `blur(${bl.toFixed(2)}px) ${br}` : br);
        }
        /* The figure drops to its starting state on the first frame the card
           shows, while the card is still faint, and the count runs once the
           card is sharp, so the final figure is never seen before its count.
           A card already in view when this mode mounts keeps its figure. */
        if (it.n && !it.counted) {
          if (!it.start && it.cur > 0) {
            if (it.cur < 0.5) it.start = primeCount(it.n);
            if (!it.start) it.counted = true;
          }
          if (it.start && it.cur > 0.2) {
            it.counted = true;
            it.start();
            it.start = null;
          }
        }
      }
      return more;
    }

    return { measure, frame };
  }

  /* Whole numbers with no multiplier (66 %, 30 x) count up once, right
     aligned in their final width like a meter, and land on the sourced value
     without lingering on the ones before it. A decimal or a figure in
     thousands, millions or billions would pass through values no source
     gives, so those come into focus at their final value instead. Only the
     text node's value changes, so React keeps owning the node. */
  const counting = new Set();
  /* Sets the figure to where its count starts and returns the function that
     runs the count, or null when the node is not a plain text figure. */
  function primeCount(n) {
    const tn = n.firstChild;
    const target = n.dataset.count || "";
    const val = Number(target);
    if (!tn || tn.nodeType !== 3) return null;
    const unit = n.nextElementSibling ? n.nextElementSibling.textContent || "" : "";
    const plain = /^\d+$/.test(target) && val >= 10 && !/[KMB]/i.test(unit);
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
    /* right aligned in its final width, so the count does not shift the unit */
    n.style.minWidth = n.offsetWidth + "px";
    n.style.textAlign = "end";
    tn.nodeValue = "0";
    return () => {
      const t0 = performance.now(), D = 900;
      const tick = (now) => {
        if (!alive) return;
        const q = clamp((now - t0) / D, 0, 1);
        const e = 1 - Math.pow(1 - q, 3);
        /* the count snaps to the figure for the last stretch */
        tn.nodeValue = e < 0.9 ? String(Math.floor(val * e / 0.9 * 0.97)) : target;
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

  /* ---------------------------------------------------------------- loop */
  let raf = 0, last = 0, alive = true, mraf = 0;
  function loop(now) {
    raf = 0;
    if (!alive) return;
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    tops = new Map();
    const more = fx.frame(dt);
    snap = false;
    if (more) raf = requestAnimationFrame(loop);
    else last = 0;
  }
  const kick = () => {
    if (!raf && alive) raf = requestAnimationFrame(loop);
  };
  /* A remeasure can change how tall the sections are (a runway, a deck).
     The browser's own scroll anchoring cannot follow that reliably, so it is
     switched off for the measure and the reader is put back by hand: the
     section under the nav keeps how far into it they were, or the page
     keeps its distance from the bottom past the last section. */
  function holdPlace() {
    const de = document.documentElement;
    const nav = navH();
    let el = null, top0 = 0, frac = -1;
    for (const s of root.querySelectorAll("section[id]")) {
      const r = s.getBoundingClientRect();
      if (r.bottom > nav + 1) {
        el = s;
        top0 = r.top;
        frac = r.top < nav ? (nav - r.top) / r.height : -1;
        break;
      }
    }
    const fromEnd = de.scrollHeight - window.scrollY;
    const prev = de.style.overflowAnchor;
    de.style.overflowAnchor = "none";
    return () => {
      let d = 0;
      if (el) {
        const r = el.getBoundingClientRect();
        d = r.top - (frac >= 0 ? nav - frac * r.height : top0);
      } else {
        d = de.scrollHeight - fromEnd - window.scrollY;
      }
      if (Math.abs(d) > 0.5) window.scrollTo({ top: Math.round(window.scrollY + d), behavior: "instant" });
      de.style.overflowAnchor = prev;
    };
  }
  function remeasure() {
    if (!alive) return;
    const back = holdPlace();
    fx.measure();
    back();
    snap = true;
    kick();
  }
  const soon = () => {
    if (mraf || !alive) return;
    mraf = requestAnimationFrame(() => {
      mraf = 0;
      remeasure();
    });
  };

  fx.measure();
  tops = new Map();
  fx.frame(16);
  snap = false;
  kick();
  on(window, "scroll", kick, { passive: true });
  on(window, "resize", soon);
  const ro = "ResizeObserver" in window ? new ResizeObserver(soon) : null;
  if (ro) root.querySelectorAll("[data-fx-group], [data-fx-group] > .card, .sec-head").forEach((el) => ro.observe(el));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);

  return {
    refresh: remeasure,
    destroy() {
      alive = false;
      ac.abort();
      if (ro) ro.disconnect();
      if (raf) cancelAnimationFrame(raf);
      if (mraf) cancelAnimationFrame(mraf);
      for (const el of touched) for (const p of PROPS) el.style.removeProperty(p);
      root.querySelectorAll(".fx-done").forEach((el) => el.classList.remove("fx-done"));
      root.querySelectorAll(".h-static").forEach((el) => el.classList.remove("h-static"));
      root.querySelectorAll(".deck-off").forEach((el) => el.classList.remove("deck-off"));
      for (const n of counting) {
        n.style.minWidth = "";
        n.style.textAlign = "";
        n.style.opacity = "";
        if (n.firstChild) n.firstChild.nodeValue = n.dataset.count || n.firstChild.nodeValue;
      }
    },
  };
}
