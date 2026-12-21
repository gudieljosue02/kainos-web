/*
 * The wave: a front of particles leaves a corner, opens over its target like the
 * beam of an ultrasound probe, and what it crosses appears behind it. Scroll
 * drives everything. It only reads the page and sets inline styles, and it
 * takes them back when it stops. Without WebGL the front is drawn as 2D dust.
 */
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
export function mountOnda(gc, cv) {
  const root = document.documentElement;
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    seg = (v, a, b) => cl((v - a) / (b - a)),
    eo = (t) => 1 - (1 - t) ** 3,
    io = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const g = cv.getContext("2d"),
    dead = new AbortController(),
    on = { signal: dead.signal };
  let vw = 0,
    vh = 0,
    S = 0,
    T = 0,
    rows = [],
    hero,
    wrap,
    big,
    raf = 0,
    maxS = 0,
    live = false,
    dirty = true,
    sh = 0,
    pinY = 0,
    qh = 0,
    qs = 0,
    lastS = -1;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const P = [...Array(900)].map(() => ({
    a: rnd(),
    l: -Math.log(1 - rnd() * 0.99),
    r: 0.4 + rnd() ** 3 * 1.3,
    o: 0.25 + rnd() * 0.75,
    w: rnd() * 6.28,
    v: rnd() * 2 - 1,
  }));

  /* The shape of the front. The same formula runs here and in the shader. */
  /* It is a sector, like the beam of an ultrasound probe: it leaves a corner and opens just enough to take in its target. */
  const fan = (x, y, b) => {
    const m = Math.atan2((b.top + b.bottom) / 2 - y, (b.left + b.right) / 2 - x);
    let lo = 9,
      hi = -9;
    for (const X of [b.left - 14, b.right + 14])
      for (const Y of [b.top - 14, b.bottom + 14]) {
        let d = Math.atan2(Y - y, X - x) - m;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        lo = Math.min(lo, d);
        hi = Math.max(hi, d);
      }
    return [m + (lo + hi) / 2, cl(((hi - lo) / 2) * 1.3 + 0.12, 0.5, 1.6)];
  };
  const MAX = 1.06,
    EDGE = 62; /* once r passes far*MAX+EDGE, everything is fully formed */
  const front = (x, y, r, ph, b) => {
    const w = fan(x, y, b),
      f = { x, y, r, ph: ph + r * 0.0008, w, n: 120, p: [] };
    if (!U)
      for (let i = 0; i <= 120; i++) {
        const a = w[0] + w[1] * (i / 60 - 1);
        f.p.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
    return f;
  };
  /* things do not get cut by the front: they condense behind it, through a soft edge */
  const veil = (el, x, y, rx, ry, inv) => {
    const a = Math.max(0, 1 - EDGE / Math.max(1, rx * 0.97)),
      m = `radial-gradient(${Math.max(1, rx).toFixed(1)}px ${Math.max(1, ry).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px,${inv ? "#0000" : "#000"} ${(a * 96).toFixed(2)}%,${inv ? "#000" : "#0000"} 100%)`;
    if (el._c !== m) {
      el._c = m;
      el.style.webkitMaskImage = m;
      el.style.maskImage = m;
    }
  };
  const bare = (el) => {
    if (el._c !== "") {
      el._c = "";
      el.style.webkitMaskImage = "";
      el.style.maskImage = "";
      el.style.visibility = "";
    }
  };

  /* the light itself */
  const ctx = gc.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }),
    gl = ctx && !ctx.isContextLost() ? ctx : null,
    NP = innerWidth <= 800 ? 40000 : 90000;
  let U = null,
    V = null,
    buf = null,
    k = 1,
    ease = 1,
    slow = 0,
    was = 0;
  if (gl) {
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const FS =
      "precision mediump float;varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.35,d);gl_FragColor=vec4(c.rgb*c.a*a,0.);}";
    const HEAD = `precision highp float;attribute vec4 q;varying vec4 c;uniform vec2 res,o;uniform float r,al,T,ph,k;uniform vec4 box;
void put(vec2 p,float size){gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.);gl_PointSize=max(1.,size*k);}
void off(){gl_Position=vec4(3.,3.,0.,1.);gl_PointSize=1.;c=vec4(0.);}
`;
    /* the wave: crests of particles, one behind the other, that swell and fall like sound */
    const WAVE =
      HEAD +
      `uniform float keep,hide;uniform vec2 cone;
void main(){if(q.w>keep){off();return;}
float h=fract(q.z*57.31+q.x*13.7),v=fract(q.y*91.7+q.w*31.1),n=(h+fract(h*37.)+fract(h*91.))/1.5-1.;
float side=0.,loose=step(.78,v)*(1.-side),e=2.*fract(q.x+T*.003*(q.z-.5))-1.;
float a=cone.x+cone.y*mix(e,sign(e),side)+side*n*.006;
float f=floor(pow(q.y,1.35)*9.),sw=sin(6.*a+ph-T*.8+f*.46)+.5*sin(10.*a-ph*1.7+T*.55-f*.3);
float s=f*46.+n*(9.+f*2.6)+sw*(5.+f*2.4)*min(1.,r/500.);s=mix(s,q.y*r,max(side,loose));float R=r-s;if(R<26.){off();return;}
vec2 d=vec2(cos(a),sin(a)),p=o+d*R+vec2(-d.y,d.x)*sin(T*.7+h*6.28)*3.;
if(hide>0.&&s>-4.&&p.x>box.x&&p.y>box.y&&p.x<box.z&&p.y<box.w){off();return;}
if(hide<0.&&(p.x<box.x||p.y<box.y||p.x>box.z||p.y>box.w)){off();return;}
float lift=.5+.5*sin(5.*a+ph+f*.75-T*.9),tw=.75+.25*sin(T*2.4+h*40.);
float size=mix(1.7,4.4,pow(v,4.))*(.8+.5*lift);
vec3 col=mix(vec3(.86,.95,1.),vec3(.27,.6,1.),min(1.,f*.13+h*.35));
float A=al*exp(-mix(f*.15,q.y*2.2,max(side,loose)))*(.3+.7*lift)*tw*(f<.5?1.:.8)*mix(mix(1.,.55,loose),.8,side)*smoothstep(20.,160.,R)*smoothstep(1.,.62,abs(e));
c=vec4(col,A);put(p,size);}`;
    /* the settling: particles leave the wave, fly ahead of it and draw the card before it exists */
    const LAND =
      HEAD +
      `
void main(){vec2 wh=box.zw-box.xy,t;float h=fract(q.z*57.31+q.x*13.7),rim=step(q.z,.42),e=q.x*2.*(wh.x+wh.y);
if(rim>.5){if(e<wh.x)t=vec2(e,0.);else if(e<wh.x+wh.y)t=vec2(wh.x,e-wh.x);else if(e<2.*wh.x+wh.y)t=vec2(e-wh.x-wh.y,wh.y);else t=vec2(0.,e-2.*wh.x-wh.y);
vec2 m=wh*.5,u=t-m,z=max(abs(u)-(m-20.),0.);float zl=length(z);if(zl>20.)u-=sign(u)*(z-z/zl*20.);t=u+m+(vec2(h,fract(h*31.))-.5)*3.;}
else t=vec2(q.y,fract(q.w*17.3+q.x*5.1))*wh;
t+=box.xy;vec2 d=t-o;float D=length(d);d/=max(D,1.);float b=r-D,g=smoothstep(-330.-90.*h,-10.,b),ez=1.-(1.-g)*(1.-g)*(1.-g);
vec2 n=vec2(-d.y,d.x),p=t-d*(1.-ez)*(140.+230.*h)+n*(1.-ez)*sin(h*50.+T*.9)*90.+n*sin(T*1.1+h*30.)*1.2;
float A=al*g*(1.-smoothstep(20.,100.,b))*mix(.42,.95,rim);if(A<.01){off();return;}
c=vec4(mix(vec3(.9,.96,1.),vec3(.35,.68,1.),h*.8),A);put(p,mix(1.5,3.2,fract(h*7.7))*(1.+.5*(1.-ez)));}`;
    const build = (vs, names) => {
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
      gl.bindAttribLocation(p, 0, "q");
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = { p };
      for (const n of names) u[n] = gl.getUniformLocation(p, n);
      return u;
    };
    const N0 = ["res", "o", "r", "al", "T", "ph", "k", "box"];
    U = build(WAVE, [...N0, "keep", "hide", "cone"]);
    V = build(LAND, N0);
    if (!V) U = null;
    const D = new Float32Array(NP * 4);
    for (let i = 0; i < D.length; i++) D[i] = rnd();
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
  }
  gc.addEventListener(
    "webglcontextlost",
    () => {
      U = null;
    },
    on,
  );
  let lit = false;
  const pass = (u, f, al, b) => {
    gl.useProgram(u.p);
    gl.uniform2f(u.res, vw, vh);
    gl.uniform2f(u.o, f.x, f.y);
    gl.uniform1f(u.r, f.r);
    gl.uniform1f(u.al, al);
    gl.uniform1f(u.T, T % 600);
    gl.uniform1f(u.ph, f.ph);
    gl.uniform1f(u.k, k);
    gl.uniform4f(u.box, ...(b || [0, 0, 0, 0]));
    lit = live = true;
  };
  /* hide 1: nothing on top of the box behind the front. hide -1: only inside the box */
  const shine = (f, al, b, hide = 0) => {
    if (al < 0.01 || f.r < 3) return;
    live = true;
    if (!U) {
      dust(f, al, mob() ? 300 : 700, 260);
      return;
    }
    pass(U, f, al, b);
    gl.uniform1f(U.keep, cl((f.r * f.w[1] * 2 * 21) / NP, 0.03, 1) * ease);
    gl.uniform2f(U.cone, f.w[0], f.w[1]);
    gl.uniform1f(U.hide, hide);
    gl.drawArrays(gl.POINTS, 0, NP);
  };
  const land = (f, b, near, far) => {
    if (!U || f.r < near - 430 || f.r > far + 140 || b.bottom < -80 || b.top > vh + 80) return;
    pass(V, f, 1, [b.left, b.top, b.right, b.bottom]);
    gl.drawArrays(gl.POINTS, 0, Math.min(NP, Math.round((2600 + (b.width * b.height) / 26) * ease)));
  };
  const mob = () => vw <= 800;
  /* the source sits well outside the corner, so what crosses the page is a wide arc. q 0 to 1 takes the front across the box */
  const away = () => Math.min(vw, vh) * 0.55;
  const ride = (x, y, b, q) => {
    const n = Math.max(0, Math.hypot(cl(x, b.left, b.right) - x, cl(y, b.top, b.bottom) - y) - 170),
      R =
        Math.max(
          Math.hypot(x - b.left, y - b.top),
          Math.hypot(x - b.right, y - b.top),
          Math.hypot(x - b.left, y - b.bottom),
          Math.hypot(x - b.right, y - b.bottom),
        ) *
          MAX +
        EDGE;
    return n + (R - n) * q;
  };
  /* dust: carried behind the front, curling as it falls back. It stays off the white cards. */
  const dust = (f, al, n, tail, whites = [], box) => {
    if (al < 0.02 || f.r < 8) return;
    for (let i = 0; i < n; i++) {
      const p = P[i],
        t = ((((p.a + T * 0.004 * p.v) % 1) + 1) % 1) * f.n,
        j = Math.min(f.n - 1, t | 0),
        u = t - j,
        X = f.p[j * 2] + (f.p[j * 2 + 2] - f.p[j * 2]) * u,
        Y = f.p[j * 2 + 1] + (f.p[j * 2 + 3] - f.p[j * 2 + 1]) * u;
      const dx = X - f.x,
        dy = Y - f.y,
        D = Math.hypot(dx, dy) || 1,
        b = p.l * tail * 0.42 - 8,
        sw = Math.sin(b * 0.021 + p.w + T * 0.6) * b * 0.2;
      if (b > D) continue;
      const x = X - (dx / D) * b - (dy / D) * sw,
        y = Y - (dy / D) * b + (dx / D) * sw + Math.sin(T * 0.8 + p.w) * 5;
      if (x < 0 || y < 0 || x > vw || y > vh) continue;
      if (box && (x < box[0] || y < box[1] || x > box[0] + box[2] || y > box[1] + box[3])) continue;
      if (whites.some((w) => x > w.left && x < w.right && y > w.top && y < w.bottom)) continue;
      g.globalAlpha = al * 0.8 * p.o * Math.exp(-p.l * 0.42) * (0.55 + 0.45 * Math.sin(T * 2.2 + p.w * 3));
      g.fillStyle = i % 5 ? "#d4f1ff" : "#7fc4ff";
      g.beginPath();
      g.arc(x, y, p.r * 0.8, 0, 6.283);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const glow = document.createElement("canvas");
  glow.width = glow.height = 96;
  {
    const c = glow.getContext("2d"),
      q = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    q.addColorStop(0, "#fff");
    q.addColorStop(0.12, "#d8f2ffd0");
    q.addColorStop(0.4, "#5fbcff3a");
    q.addColorStop(1, "#5fbcff00");
    c.fillStyle = q;
    c.fillRect(0, 0, 96, 96);
  }
  const light = (x, y, s, a) => {
    if (a <= 0) return;
    g.globalAlpha = a;
    g.drawImage(glow, x - s / 2, y - s / 2, s, s);
    g.globalAlpha = 1;
  };

  const make = (el) => ({ el, face: el.querySelector(".face"), nums: [...el.querySelectorAll("[data-n]")], ell: el.querySelector(".pic ellipse") });
  const text = (el) => ({ el, face: el, nums: [], plain: true });
  const shape = (c) => {
    c.w = c.el.offsetWidth;
    c.h = c.el.offsetHeight;
    c.st = null;
  };
  /* st 0 hidden, 1 done, otherwise the front f is crossing the card */
  const state = (c, st) => {
    if (c.st === st) return;
    c.st = st;
    bare(c.face);
    c.el.style.visibility = st ? "" : "hidden";
    if (c.plain) return;
    c.el.style.setProperty("--sh", st);
    c.up = st;
    for (const n of c.nums) n.textContent = st ? n.dataset.n : "0";
    if (c.ell) {
      c.ell.style.strokeDasharray = st ? "none" : "0 2";
      c.ell.style.fillOpacity = st;
    }
  };
  const sweep = (c, f, b) => {
    /* b: where the card sits on screen right now */
    const nx = cl(f.x, b.left, b.right),
      ny = cl(f.y, b.top, b.bottom),
      near = Math.hypot(nx - f.x, ny - f.y),
      far = Math.max(
        ...[
          [b.left, b.top],
          [b.right, b.top],
          [b.left, b.bottom],
          [b.right, b.bottom],
        ].map((v) => Math.hypot(v[0] - f.x, v[1] - f.y)),
      );
    if (!c.plain) land(f, b, near, far);
    if (f.r >= far * MAX + EDGE) {
      state(c, 1);
      return;
    }
    if (f.r <= near * 0.96) {
      state(c, 0);
      return;
    }
    c.st = 0.5;
    c.el.style.visibility = "";
    const sx = c.w / b.width,
      sy = c.h / b.height;
    veil(c.face, (f.x - b.left) * sx, (f.y - b.top) * sy, f.r * sx, f.r * sy);
    if (c.plain) return;
    const p = seg(f.r, near, far * 1.04 + 60);
    c.el.style.setProperty("--sh", (p * p).toFixed(3));
    c.up = p * p * (3 - 2 * p);
    for (const n of c.nums) n.textContent = (+n.dataset.n * eo(p)).toFixed(n.dataset.n.includes(".") ? 1 : 0);
    if (c.ell) {
      const q = seg(p, 0.5, 1);
      c.ell.style.strokeDasharray = `${q} 2`;
      c.ell.style.fillOpacity = q;
    }
  };

  const pose = (c, b, i, extra = "") => {
    if (c.st === 0 || b.bottom < -200 || b.top > vh + 200) return;
    const m = vw <= 800,
      tall = b.height > vh * 0.72,
      t = cl(((b.top + b.bottom) / 2 - vh / 2) / Math.max(vh, b.bottom - b.top), -0.7, 0.7),
      u = c.plain ? 1 : c.up,
      s = tall ? 0 : cl(480 / Math.max(b.width, b.height * 1.3), 0.2, 1);
    const tf = c.plain
      ? `perspective(1000px) translate3d(0,${(t * (i ? 26 : 46)).toFixed(2)}px,${m ? 14 : 34}px) rotateX(${(-t * 9).toFixed(2)}deg)`
      : `${extra} perspective(1100px) translate3d(0,${(t * (m ? 5 : 12 + (i % 3) * 9) * u + 22 * (1 - u)).toFixed(2)}px,${((tall ? 4 : m ? 9 : 22 * Math.max(0.5, s)) * u).toFixed(2)}px) rotateX(${(-t * (m ? 8 : 15) * s * u).toFixed(2)}deg)`;
    if (c.tf !== tf) {
      c.tf = tf;
      c.el.style.transform = tf;
      if (!c.plain) {
        c.el.style.setProperty("--my", (-t).toFixed(3));
      }
    }
  };
  const tab = make($("#tab"));
  tab.keep = true;
  const steps = $$("#steps .card").map(make);
  const h2 = text($("#how2")),
    groups = $$(".sec .in")
      .filter((e) => !e.closest(".state"))
      .flatMap((e) => {
        const h = [...e.querySelectorAll("h2,h2+.lede")].map(text),
          w = [...e.querySelectorAll("[data-w]")].map((x) => ({ cards: [...x.querySelectorAll(".card")].map(make), first: x.dataset.w === "tab" }));
        return [...(h.length ? [{ cards: h, head: true }] : []), ...w];
      });
  const bigEl = $("#big"),
    stp = $("#steps"),
    tw = $(".tabw"),
    ann1 = $("#ann1"),
    ann2 = $("#ann2"),
    old = $(".old"),
    soft = $("#soft"),
    raw = $("#raw"),
    A = $("#then"),
    B = $("#now"),
    cue = $("#cue"),
    cap = $("#cap"),
    words = $$("#big span"),
    links = $$(".nav .lk").map((e) => ({ e, y: 0, on: false }));
  const doc = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height };
  };
  function layout() {
    vw = root.clientWidth;
    vh = innerHeight;
    const d = Math.min(1.75, devicePixelRatio || 1);
    cv.width = vw * d;
    cv.height = vh * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    k = d;
    gc.width = Math.round(vw * k);
    gc.height = Math.round(vh * k);
    if (U) gl.viewport(0, 0, gc.width, gc.height);
    maxS = root.scrollHeight - vh;
    hero = doc($(".hero"));
    {
      const e = $("#scene"),
        w = $("#wrap");
      sh = e.offsetHeight;
      pinY = Math.max(vw <= 800 ? 80 : 92, (vh - sh) / 2 + (vw <= 800 ? 26 : 34));
      const H = Math.round(sh + vh * 0.95) + "px";
      if (w.style.height !== H) w.style.height = H;
      e.style.top = pinY + "px";
    }
    wrap = doc($("#wrap"));
    $("#big").style.transform = "";
    big = doc($("#big"));
    for (const l of links) l.y = doc($(l.e.getAttribute("href"))).y;
    shape(tab);
    steps.forEach(shape);
    rows = [];
    let side = 1;
    for (const G of groups) {
      for (const c of G.cards) {
        c.el.style.transform = "";
        c.tf = "";
      }
      let row = null;
      for (const c of G.cards) {
        c.d = doc(c.el);
        if (!row || (!G.head && Math.abs(row.y - c.d.y) > 30)) {
          row = { y: c.d.y, b: 0, cards: [], q: 0, first: G.first && !row, head: G.head };
          rows.push(row);
        }
        row.cards.push(c);
        row.b = Math.max(row.b, c.d.y + c.d.h);
      }
    }
    rows.forEach((w, i) => {
      const L = (w.L = Math.min(...w.cards.map((c) => c.d.x))),
        R = (w.Rt = Math.max(...w.cards.map((c) => c.d.x + c.d.w))),
        right = w.first || (!w.head && (side = -side) < 0);
      w.ox = right ? R + away() * 0.7 : L - away() * 0.7;
      w.oy = w.y - away() * (w.head ? 0.8 : 1);
      w.ph = i * 2.4;
      w.n = w.cards.length > 2 ? 0 : i;
      for (const c of w.cards) shape(c);
      const to = Math.min(w.y - vh * (w.head ? 0.66 : vw <= 800 ? 0.62 : 0.6), maxS - 4);
      w.a = Math.min(w.y - vh * 1.04, to - vh * 0.36);
      w.z = to;
    });
    dirty = true;
  }
  const box = (c) => {
    const x = c.d.x,
      y = c.d.y - S;
    return { left: x, top: y, right: x + c.d.w, bottom: y + c.d.h, width: c.d.w, height: c.d.h };
  };
  function draw() {
    g.clearRect(0, 0, vw, vh);
    live = false;
    lit = false;
    if (U) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    const h = qh,
      mob = vw <= 800;
    if (S < hero.h) {
      const top = Math.min(0, hero.h - vh - S),
        z = 1.17 - 0.14 * io(seg(h, 0, 0.5));
      const iw = mob ? 1000 : 2000,
        ih = mob ? 1800 : 1125,
        sc = Math.max(vw / iw, vh / ih),
        ex = (vw - iw * sc) * (mob ? 0.5 : 0.7) + iw * sc * (mob ? 0.51 : 0.704),
        ey = (vh - ih * sc) * (mob ? 0.6 : 0.4) + ih * sc * (mob ? 0.4844 : 0.2743);
      old.style.transformOrigin = soft.style.transformOrigin = `${ex}px ${ey}px`;
      old.style.transform = soft.style.transform = `scale(${z})`;
      /* one: from the monitor, the front turns yesterday into today and carries the first words away */
      const cx = vw + vh * 0.3,
        cy = -vh * 0.5,
        far = Math.hypot(cx, vh - cy) * MAX + EDGE,
        near0 = vh * 0.5,
        u = seg(h, 0.03, 0.4),
        r = near0 + (far - near0) * (0.5 * u + 0.5 * io(u)),
        scr = { left: 0, top: 0, right: vw, bottom: vh };
      if (u <= 0 || u >= 1) {
        bare(soft);
        soft.style.visibility = u ? "" : "hidden";
        bare(A);
        A.style.visibility = u >= 1 ? "hidden" : "";
      } else {
        const f = front(cx, cy + top, r, 0.6, scr);
        soft.style.visibility = "";
        veil(soft, ex + (cx - ex) / z, ey + (cy - ey) / z, r / z, r / z);
        A.style.visibility = "";
        const b = A.getBoundingClientRect();
        veil(A, cx - b.left, cy + top - b.top, r, r, true);
        shine(f, cl(u * 14) * (1 - seg(u, 0.88, 1)));
      }
      light(ex, ey + top, (mob ? 160 : 240) * seg(h, 0.005, 0.05), 1 - seg(h, 0.06, 0.16));
      cue.style.opacity = 1 - seg(h, 0.02, 0.07);
      /* two: the tablet */
      const m = 1 - eo(seg(h, 0.19, 0.64));
      tab.el.style.transform = `translate3d(0,0,${(mob ? 10 : 40) * (1 - m)}px) rotateY(${(mob ? -9 : -16) * m - (mob ? 0 : 9)}deg) rotateX(${8 * m + 3 - 10 * seg(h, 0.7, 1)}deg) scale(${0.86 + 0.12 * (1 - m)})`;
      const v = seg(h, 0.17, 0.52),
        tb = tab.el.getBoundingClientRect(),
        tx = mob ? tb.right + away() * 0.6 : tb.left - away() * 0.8,
        ty = mob ? tb.top - away() : tb.bottom + away() * 0.8,
        an = eo(seg(h, 0.46, 0.7));
      ann1.style.opacity = an;
      ann1.style.transform = `translateZ(${(mob ? 34 : 78) * an}px)`;
      if (v <= 0 || v >= 1) state(tab, v ? 1 : 0);
      else {
        const f = front(tx, ty, ride(tx, ty, tb, v), 3.1, tb);
        sweep(tab, f, tb);
        shine(f, seg(v, 0.04, 0.2) * (1 - seg(v, 0.82, 1)), [tb.left, tb.top, tb.right, tb.bottom], 0);
      }
      /* three: the words, poured out of the tablet */
      const w = seg(h, 0.3, 0.56);
      if (w <= 0 || w >= 1) {
        bare(B);
        B.style.visibility = w ? "" : "hidden";
      } else {
        B.style.visibility = "";
        const b = B.getBoundingClientRect(),
          ox = b.left - away() * 0.7,
          oy = b.top - away(),
          f = front(ox, oy, ride(ox, oy, b, w), 5.2, b);
        veil(B, ox - b.left, oy - b.top, f.r, f.r);
        shine(f, cl(w * 7) * (1 - seg(w, 0.75, 1)) * 0.7);
      }
      const e = seg(h, 0.86, 0.97);
      if (e > 0) light(tb.right - 10, tb.bottom - 10, 80 * e, 0.6 * (1 - seg(S, hero.h - vh * 0.8, hero.h - vh * 0.4)) * e);
    }
    for (const w of rows) {
      const q = w.q;
      if (q <= 0 || q >= 1) {
        w.cards.forEach((c, i) => {
          state(c, q ? 1 : 0);
          if (q) pose(c, box(c), i + w.n);
        });
        continue;
      }
      let ox = w.ox,
        oy = w.oy - S;
      if (w.first) {
        const b = tab.el.getBoundingClientRect();
        ox = b.right - 12;
        oy = b.bottom - 12;
      }
      const t = w.y - S,
        b = w.b - S,
        bb = { left: w.L, right: w.Rt, top: t, bottom: b },
        f = front(ox, oy, ride(ox, oy, bb, 0.35 * q + 0.65 * io(q)), w.ph, bb);
      w.cards.forEach((c, i) => {
        sweep(c, f, box(c));
        pose(c, box(c), i + w.n);
      });
      if (b < -200 || t > vh + 400) continue;
      const al = cl(q * 7) * (1 - seg(q, 0.78, 1)) * (w.head ? 0.7 : 1);
      const e = stp.getBoundingClientRect();
      if (e.bottom > 0 && e.top < vh) shine(f, al, [e.left, e.top, e.right, e.bottom], 1);
      else shine(f, al);
    }
    /* how it works */
    const near = S > wrap.y - vh && S < wrap.y + wrap.h,
      s = qs * 3,
      rb = near ? tw.getBoundingClientRect() : null;
    if (near) {
      const t = cl((rb.top + rb.height / 2 - vh / 2) / vh, -1, 1),
        an = eo(seg(s, 1.75, 2.3));
      tw.firstElementChild.style.transform = `translate3d(0,0,${mob ? 8 : 30}px) rotateY(${mob ? 0 : 9}deg) rotateX(${3 - t * 16}deg)`;
      ann2.style.opacity = an;
      ann2.style.transform = `translateZ(${(mob ? 34 : 84) * an}px)`;
    }
    {
      const p = seg(s, -2.6, -1.7);
      if (!h2.w) shape(h2);
      if (p <= 0 || p >= 1 || !near) state(h2, p > 0 ? 1 : 0);
      else {
        const b = h2.el.getBoundingClientRect(),
          ox = b.left - away() * 0.7,
          oy = b.top - away() * 0.8,
          f = front(ox, oy, ride(ox, oy, b, p), 0.9, b);
        sweep(h2, f, b);
        shine(f, cl(p * 7) * (1 - seg(p, 0.78, 1)) * 0.7);
      }
    }
    steps.forEach((c, i) => {
      const p = i ? seg(s, i - 0.1, i + 0.46) : seg(s, -1.7, -0.8),
        out = i < 2 ? seg(s, i + 0.78, i + 0.95) : 0;
      if (p <= 0 || p >= 1 || !near) state(c, p > 0 ? 1 : 0);
      else {
        const st = $("#steps").getBoundingClientRect(),
          b = { left: st.left, top: st.top, right: st.right, bottom: st.top + c.h, width: c.w, height: c.h },
          rt = i > 0,
          dn = i === 1 && !mob,
          ox = rt ? b.right + away() * 0.7 : b.left - away() * 0.7,
          oy = dn ? b.bottom + away() : b.top - away(),
          f = front(ox, oy, ride(ox, oy, b, p), i * 2 + 1, b);
        sweep(c, f, b);
        shine(f, cl(p * 6) * (1 - seg(p, 0.78, 1)), [b.left, b.top, b.right, b.bottom], 1);
      }
      if (p > 0) {
        c.el.style.opacity = 1 - out;
        if (out) {
          c.el.style.visibility = out >= 1 ? "hidden" : "";
        } else if (p >= 1) c.el.style.visibility = "";
        const st = stp.getBoundingClientRect();
        pose(c, { left: st.left, right: st.right, top: st.top, bottom: st.top + c.h, width: c.w, height: c.h }, 0, `translateY(${-46 * out}px)`);
      }
    });
    if (near) {
      const u = seg(s, 1.1, 2.1),
        ox = rb.left - away() * 0.7,
        oy = rb.top - away();
      raw.style.visibility = u >= 1 ? "hidden" : "";
      cap.dataset.s = s < 1 ? 0 : u < 1 ? 1 : 2;
      if (u <= 0 || u >= 1) {
        bare(raw);
        raw.style.visibility = u >= 1 ? "hidden" : "";
      } else {
        const f = front(ox, oy, ride(ox, oy, rb, u), 1.4, rb);
        raw.style.visibility = "";
        veil(raw, ox - rb.left, oy - rb.top, f.r, f.r, true);
        shine(f, cl(u * 9) * (1 - seg(u, 0.85, 1)), null, 0);
      }
    }
    const wq = seg(S, big.y - vh * 0.82, big.y + big.h - vh * 0.62) * (words.length + 3);
    words.forEach((w, i) => (w.style.opacity = 0.28 + 0.72 * cl((wq - i) / 3)));
    {
      const t = cl((big.y - S + big.h / 2 - vh / 2) / vh, -1, 1);
      bigEl.style.transform = `perspective(900px) translate3d(0,${t * 30}px,20px) rotateX(${-t * 20}deg)`;
    }
    gc.style.visibility = lit ? "" : "hidden";
    const at = links.reduce((m, l) => (S + vh * 0.4 >= l.y ? l : m), null);
    for (const l of links)
      if (l.on !== (l === at)) {
        l.on = l === at;
        if (l.on) l.e.setAttribute("aria-current", "true");
        else l.e.removeAttribute("aria-current");
      }
  }
  const aims = () => [seg(S, hero.y, hero.y + hero.h - vh), (S - wrap.y + pinY) / (wrap.h - sh)];
  function tick(n) {
    /* on a slow machine the light is drawn with fewer pixels */
    if (live && U && n - was < 200) {
      slow = n - was > 26 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 14 && ease > 0.35) {
        ease *= 0.75;
        slow = 0;
      }
    }
    was = n;
    S = scrollY;
    T = n / 1000;
    let mv = dirty;
    dirty = false;
    const to = (a, b) => {
      const n = a + (b - a) * 0.13;
      if (Math.abs(b - n) < 0.0006) return b;
      mv = true;
      return n;
    };
    const [h, s] = aims();
    qh = to(qh, h);
    qs = to(qs, cl(s, -0.9, 1));
    for (const w of rows) w.q = to(w.q, seg(S, w.a, w.z));
    /* while a front is on screen it keeps breathing, even if the scroll stops */
    if (mv || live || S !== lastS) {
      lastS = S;
      draw();
    }
    raf = requestAnimationFrame(tick);
  }
  const jump = () => {
    S = scrollY;
    [qh, qs] = aims();
    qs = cl(qs, -0.9, 1);
    for (const w of rows) w.q = seg(S, w.a, w.z);
  };
  let pw = 0;
  const ro = new ResizeObserver(() => {
    const first = !pw;
    pw = root.clientWidth;
    const keep = rows.map((w) => w.q);
    layout();
    if (first || keep.length !== rows.length) jump();
    else rows.forEach((w, i) => (w.q = keep[i]));
  });
  ro.observe(document.body);
  const again = () => {
    layout();
    jump();
  };
  addEventListener("resize", again, on);
  document.fonts?.ready.then(() => {
    if (!dead.signal.aborted) again();
  });
  again();
  raf = requestAnimationFrame(tick);
  root.classList.add("on");
  /* hand every block back as it was laid out */
  return () => {
    dead.abort();
    ro.disconnect();
    cancelAnimationFrame(raf);
    root.classList.remove("on");
    for (const c of [tab, h2, ...steps, ...groups.flatMap((G) => G.cards)]) {
      c.el.removeAttribute("style");
      c.face.removeAttribute("style");
      c.ell?.removeAttribute("style");
      for (const n of c.nums) n.textContent = n.dataset.n;
    }
    for (const e of [old, soft, raw, A, B, cue, bigEl, ann1, ann2, tw.firstElementChild, $("#scene"), ...words])
      e?.removeAttribute("style");
    cap.dataset.s = 2;
    for (const l of links) l.e.removeAttribute("aria-current");
    g.clearRect(0, 0, cv.width, cv.height);
    if (gl && !gl.isContextLost()) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const u of [U, V]) if (u) gl.deleteProgram(u.p);
      gl.deleteBuffer(buf);
    }
  };
}
