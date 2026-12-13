import { createArcade } from './games.js';

/* ======== Cambiá acá el nombre y la nota ======== */
const NOMBRE = 'Jacinta';
const NOTA =
  '¡Te hice esta Pokédex para vos! Están todos los Pokémon, hay juegos y podés guardar las fotos de tus cartas y muñequitos. ¡Que la disfrutes mucho!';
const FIRMA = 'Con mucho cariño, Franco';
/* ================================================ */

const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = Math.random;
const rnd = (n) => Math.floor(R() * n);
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const sp = (id) => {
  const j = (id - 1) % 64;
  return `background-image:url(sp/s${Math.floor((id - 1) / 64)}.webp);background-position:${((j % 8) * 100) / 7}% ${(Math.floor(j / 8) * 100) / 7}%`;
};
const spDiv = (id, cls = '', lab = '') =>
  `<div class="sp ${cls}" style="${sp(id)}"${lab ? ` role="img" aria-label="${esc(lab)}"` : ''}></div>`;
const hd = (id, sh) => {
  const i = id - 1,
    k = Math.floor(i / 32),
    j = i % 32;
  return `background-image:url(hd/${sh ? 's' : 'n'}${k}.webp);background-position:${((j % 4) * 100) / 3}% ${(Math.floor(j / 4) * 100) / 7}%`;
};
const pad = (n) => '#' + String(n).padStart(4, '0');
const canVT = !!document.startViewTransition && !reduce;
let lastKey = false;
addEventListener(
  'keydown',
  () => {
    lastKey = true;
  },
  true,
);
addEventListener(
  'pointerdown',
  () => {
    lastKey = false;
  },
  true,
);

const TYPES = {
  1: ['Normal', '#a8a77a'],
  2: ['Lucha', '#d23b2e'],
  3: ['Volador', '#8e7fe6'],
  4: ['Veneno', '#a347b0'],
  5: ['Tierra', '#d9b45a'],
  6: ['Roca', '#b8a038'],
  7: ['Bicho', '#9cb51f'],
  8: ['Fantasma', '#6b55a8'],
  9: ['Acero', '#8f9fc0'],
  10: ['Fuego', '#ff7a2e'],
  11: ['Agua', '#4f8bf5'],
  12: ['Planta', '#4fbf4a'],
  13: ['Eléctrico', '#f6c700'],
  14: ['Psíquico', '#f8527f'],
  15: ['Hielo', '#58cfd0'],
  16: ['Dragón', '#6a3cf0'],
  17: ['Siniestro', '#6a5444'],
  18: ['Hada', '#ec8fc0'],
};
/* partículas por tipo: [clase, colores] */
const TFX = {
  1: ['orb', ['#ffffff', '#fff3c9']],
  2: ['spark', ['#ffd2a0', '#ff8a3d']],
  3: ['streak', ['#ffffff', '#dfe8ff']],
  4: ['bubble', ['#e2a6ff', '#c56ad6']],
  5: ['dust', ['#ffe3a6', '#d8b062']],
  6: ['dust', ['#efe0b0', '#bfae6a']],
  7: ['firefly', ['#efff8a', '#c6f03a']],
  8: ['wisp', ['#c7a8ff', '#8f6ee0']],
  9: ['glint', ['#ffffff', '#dfe6ff']],
  10: ['ember', ['#ffe07a', '#ff8a1a', '#ff4d00']],
  11: ['bubble', ['#e4f6ff', '#a6dcff']],
  12: ['leaf', ['#a8e868', '#5cc44c', '#d4f58a']],
  13: ['spark', ['#fff59a', '#ffe100', '#ffffff']],
  14: ['ring', ['#ffc2dc', '#ff7fb0']],
  15: ['snow', ['#ffffff', '#dcf8ff']],
  16: ['orb', ['#c4b2ff', '#8f6bff', '#ffd36b']],
  17: ['wisp', ['#9a8576', '#4a3b31']],
  18: ['star', ['#ffd6ee', '#ffffff', '#ffe9a8']],
};
const GENS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Teselia', 'Kalos', 'Alola', 'Galar', 'Paldea'];
const STATS = ['PS', 'Ataque', 'Defensa', 'Ataque esp.', 'Defensa esp.', 'Velocidad'];
const tcol = (t) => (TYPES[t] || ['', '#888'])[1];
const tname = (t) => (TYPES[t] || ['?'])[0];
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
};
const grad = (p) => {
  const a = tcol(p.t[0]);
  const b = p.t[1] ? tcol(p.t[1]) : shade(a, 0.6);
  return `--c1:${a};--c2:${p.t[1] ? shade(b, 0.8) : b}`;
};
const sceneBg = (p) => {
  const a = tcol(p.t[0]),
    b = p.t[1] ? tcol(p.t[1]) : a;
  return `background:radial-gradient(120% 85% at 50% 40%,${shade(a, 1.15)} 0%,${shade(a, 0.78)} 36%,${shade(b, 0.36)} 100%);--gc:${shade(a, 1.6)}aa`;
};

$('#logoName').innerHTML = 'Pokédex <span>de ' + esc(NOMBRE) + '</span>';
$('#hiName strong').textContent = NOMBRE + '!';
$('#noteText').textContent = NOTA;
$('#noteSig').textContent = FIRMA;
$('#footName').textContent = NOMBRE;
document.title = 'Pokédex de ' + NOMBRE;

let P = [],
  byId = {},
  chains = {};
const transient = new Map();
const store = {
  get(k, d) {
    if (transient.has(k)) return transient.get(k);
    try {
      const value = localStorage.getItem('pkj-' + k);
      return value == null ? d : JSON.parse(value);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem('pkj-' + k, JSON.stringify(v));
      transient.delete(k);
    } catch {
      transient.set(k, v);
    }
  },
};

/* ---------- toast ---------- */
let toastT;
function toast(t) {
  const el = $('#toast');
  el.textContent = t;
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove('on'), 2600);
}

/* ---------- confetti y estrellitas (pantalla completa) ---------- */
const fx = $('#fx');
const ctx = fx.getContext('2d');
let parts = [],
  fxOn = false;
const DPR = () => Math.min(devicePixelRatio || 1, 2);
function fxSize() {
  fx.width = innerWidth * DPR();
  fx.height = innerHeight * DPR();
}
function confetti(n = 120) {
  if (reduce) return;
  if (!fxOn) fxSize();
  const d = DPR(),
    cols = ['#ef3b24', '#ffcc1a', '#3d7dff', '#4fbf4a', '#f8527f', '#ffffff'];
  for (let i = 0; i < n; i++)
    parts.push({
      x: fx.width / 2 + (R() - 0.5) * fx.width * 0.3,
      y: fx.height * 0.55,
      vx: ((R() - 0.5) * 26 * d) / 2,
      vy: ((-R() * 30 - 12) * d) / 2,
      g: (0.9 * d) / 2,
      s: (6 + R() * 8) * d,
      c: cols[rnd(cols.length)],
      r: R() * 6,
      life: 110 + rnd(40),
      star: R() < 0.35,
    });
  runFx();
}
function popAt(x, y, n = 26, cols = ['#fff6b0', '#ffffff', '#ffd84d', '#ffb3e0']) {
  if (reduce) return;
  if (!fxOn) fxSize();
  const d = DPR();
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2,
      v = ((3 + R() * 9) * d) / 2;
    parts.push({
      x: x * d,
      y: y * d,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 2 * d,
      g: (0.25 * d) / 2,
      s: (5 + R() * 7) * d,
      c: cols[rnd(cols.length)],
      r: R() * 6,
      life: 45 + rnd(30),
      star: true,
    });
  }
  runFx();
}
function runFx() {
  if (!fxOn) {
    fxOn = true;
    requestAnimationFrame(tick);
  }
}
function tick() {
  ctx.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter((p) => p.life-- > 0);
  for (const p of parts) {
    p.vy += p.g;
    p.vx *= 0.975;
    p.x += p.vx;
    p.y += p.vy;
    p.r += 0.15;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.r);
    ctx.fillStyle = p.c;
    ctx.globalAlpha = Math.min(1, p.life / 25);
    if (p.star) starPath(ctx, 0, 0, p.s, 0.42);
    else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    ctx.restore();
  }
  if (parts.length) requestAnimationFrame(tick);
  else {
    fxOn = false;
    ctx.clearRect(0, 0, fx.width, fx.height);
  }
}
function starPath(g, x, y, s, inner, pts = 5) {
  g.beginPath();
  for (let k = 0; k < pts * 2; k++) {
    const rr = k % 2 ? s * inner : s;
    const a = (k * Math.PI) / pts - Math.PI / 2;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

/* ---------- escenas con partículas según el tipo ---------- */
const glowCache = {};
function glowImg(c) {
  if (glowCache[c]) return glowCache[c];
  const s = document.createElement('canvas');
  s.width = s.height = 64;
  const g = s.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, c);
  r.addColorStop(0.22, c + 'cc');
  r.addColorStop(1, c + '00');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return (glowCache[c] = s);
}
class Scene {
  constructor(cv, cfg) {
    this.cv = cv;
    this.g = cv.getContext('2d');
    this.ps = [];
    this.on = false;
    this.w = 1;
    this.h = 1;
    this.set(cfg);
    this.fit();
    this.ro = new ResizeObserver(() => this.fit());
    this.ro.observe(cv);
  }
  set(cfg) {
    this.k = cfg[0];
    this.c = cfg[1];
    this.ps = this.ps.filter((p) => p.b);
  }
  fit() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    const r = this.cv.getBoundingClientRect();
    if (!r.width) return;
    this.d = d;
    this.w = r.width;
    this.h = r.height;
    this.cv.width = Math.round(r.width * d);
    this.cv.height = Math.round(r.height * d);
  }
  start() {
    if (this.on || reduce) return;
    this.on = true;
    const L = () => {
      if (!this.on) return;
      this.step();
      this.raf = requestAnimationFrame(L);
    };
    this.raf = requestAnimationFrame(L);
  }
  stop() {
    this.on = false;
    cancelAnimationFrame(this.raf);
  }
  destroy() {
    this.stop();
    this.ro.disconnect();
  }
  spawn(init) {
    const k = this.k,
      w = this.w,
      h = this.h;
    const p = { k, c: this.c[rnd(this.c.length)], t: 0 };
    const yy = init ? R() * h : null;
    switch (k) {
      case 'ember':
        Object.assign(p, {
          x: R() * w,
          y: yy ?? h + 10,
          vx: (R() - 0.5) * 0.5,
          vy: -(0.6 + R() * 1.5),
          s: 2 + R() * 4,
          life: 170 + rnd(130),
          ph: R() * 6,
        });
        break;
      case 'bubble':
        Object.assign(p, {
          x: R() * w,
          y: yy ?? h + 20,
          vx: 0,
          vy: -(0.35 + R() * 0.9),
          s: 4 + R() * 13,
          life: 520,
          ph: R() * 6,
        });
        break;
      case 'leaf':
        Object.assign(p, {
          x: R() * w,
          y: yy ?? -20,
          vx: (R() - 0.3) * 0.9,
          vy: 0.5 + R() * 0.9,
          s: 6 + R() * 7,
          r: R() * 6,
          vr: (R() - 0.5) * 0.07,
          life: 620,
          ph: R() * 6,
        });
        break;
      case 'snow':
        Object.assign(p, {
          x: R() * w,
          y: yy ?? -10,
          vx: (R() - 0.5) * 0.3,
          vy: 0.4 + R() * 0.9,
          s: 1.6 + R() * 3.2,
          life: 700,
          ph: R() * 6,
        });
        break;
      case 'spark':
        Object.assign(p, {
          x: R() * w,
          y: R() * h,
          s: 24 + R() * 46,
          a: R() * Math.PI * 2,
          life: 9 + rnd(10),
        });
        break;
      case 'star':
      case 'glint':
        Object.assign(p, {
          x: R() * w,
          y: R() * h,
          s: (k === 'star' ? 3 : 2) + R() * (k === 'star' ? 6 : 5),
          life: 60 + rnd(90),
        });
        break;
      case 'orb':
        Object.assign(p, {
          x: R() * w,
          y: R() * h,
          vx: (R() - 0.5) * 0.35,
          vy: (R() - 0.5) * 0.35,
          s: 8 + R() * 26,
          life: 300 + rnd(240),
        });
        break;
      case 'firefly':
        Object.assign(p, {
          x: R() * w,
          y: R() * h,
          vx: R() - 0.5,
          vy: R() - 0.5,
          s: 5 + R() * 7,
          life: 320,
          ph: R() * 6,
        });
        break;
      case 'wisp':
        Object.assign(p, {
          x: R() * w,
          y: yy ?? h + 40,
          vx: (R() - 0.5) * 0.3,
          vy: -(0.25 + R() * 0.5),
          s: 26 + R() * 46,
          life: 480,
        });
        break;
      case 'dust':
        Object.assign(p, {
          x: R() * w,
          y: yy ?? h,
          vx: (R() - 0.5) * 0.4,
          vy: -(0.2 + R() * 0.6),
          s: 1.2 + R() * 2.6,
          life: 360,
        });
        break;
      case 'streak':
        Object.assign(p, {
          x: init ? R() * w : -120,
          y: R() * h,
          vx: 4 + R() * 7,
          vy: 0,
          s: 40 + R() * 90,
          life: 240,
        });
        break;
      case 'ring':
        Object.assign(p, { x: R() * w, y: R() * h, s: 2, vs: 0.5 + R() * 0.7, life: 90 + rnd(40) });
        break;
    }
    if (init && p.life) p.t = rnd(Math.max(1, p.life / 2));
    this.ps.push(p);
  }
  burst(x, y, n = 36, cols, shape) {
    if (reduce) return;
    const c = cols || this.c;
    const sh =
      shape ||
      {
        leaf: 'leaf',
        bubble: 'bubble',
        snow: 'star6',
        star: 'star',
        glint: 'star',
        spark: 'star',
        ember: 'glow',
        firefly: 'glow',
        orb: 'glow',
        ring: 'ringb',
      }[this.k] ||
      'glow';
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2,
        v = 2 + R() * 7;
      this.ps.push({
        b: 1,
        sh,
        c: c[rnd(c.length)],
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1.5,
        s: 4 + R() * 7,
        r: R() * 6,
        t: 0,
        life: 50 + rnd(35),
      });
    }
    if (!this.on) {
      this.start();
    }
  }
  step() {
    const g = this.g,
      d = this.d || 1,
      w = this.w,
      h = this.h,
      k = this.k;
    const dens = { spark: 70000, streak: 26000, ring: 30000, wisp: 26000, orb: 16000 }[k] || 8000;
    const target = Math.min(70, Math.round((w * h) / dens));
    let amb = 0;
    for (const p of this.ps) if (!p.b) amb++;
    if (!this.seeded) {
      this.seeded = 1;
      for (let i = 0; i < target; i++) this.spawn(true);
    } else if (amb < target && R() < (k === 'spark' ? 0.25 : 0.6)) this.spawn(false);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    this.ps = this.ps.filter(
      (p) => p.t++ < p.life && p.y > -160 && p.y < h + 160 && p.x > -260 && p.x < w + 260,
    );
    for (const p of this.ps) {
      const al = Math.max(0, Math.min(1, p.t / 18, (p.life - p.t) / 30));
      g.globalAlpha = al;
      g.globalCompositeOperation = 'source-over';
      if (p.b) {
        p.vx *= 0.93;
        p.vy = p.vy * 0.93 + 0.09;
        p.x += p.vx;
        p.y += p.vy;
        p.r += 0.12;
        if (p.sh === 'leaf') this.leaf(g, p);
        else if (p.sh === 'bubble') this.bubble(g, p);
        else if (p.sh === 'star' || p.sh === 'star6') {
          g.globalCompositeOperation = 'lighter';
          g.fillStyle = p.c;
          g.save();
          g.translate(p.x, p.y);
          g.rotate(p.r);
          starPath(g, 0, 0, p.s, p.sh === 'star' ? 0.4 : 0.5, p.sh === 'star' ? 4 : 6);
          g.restore();
        } else if (p.sh === 'ringb') {
          g.strokeStyle = p.c;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(p.x, p.y, p.s, 0, 7);
          g.stroke();
        } else {
          g.globalCompositeOperation = 'lighter';
          const s = p.s * 2.4;
          g.drawImage(glowImg(p.c), p.x - s, p.y - s, s * 2, s * 2);
        }
        continue;
      }
      switch (p.k) {
        case 'ember':
          p.ph += 0.05;
          p.x += p.vx + Math.sin(p.ph) * 0.4;
          p.y += p.vy;
          g.globalCompositeOperation = 'lighter';
          {
            const s = p.s * (1.6 + Math.sin(p.ph * 3) * 0.3) * 2;
            g.drawImage(glowImg(p.c), p.x - s, p.y - s, s * 2, s * 2);
          }
          break;
        case 'bubble':
          p.ph += 0.03;
          p.x += Math.sin(p.ph) * 0.5;
          p.y += p.vy;
          this.bubble(g, p);
          break;
        case 'leaf':
          p.ph += 0.02;
          p.x += p.vx + Math.sin(p.ph) * 1.1;
          p.y += p.vy;
          p.r += p.vr;
          this.leaf(g, p);
          break;
        case 'snow':
          p.ph += 0.02;
          p.x += p.vx + Math.sin(p.ph) * 0.4;
          p.y += p.vy;
          g.fillStyle = p.c;
          g.beginPath();
          g.arc(p.x, p.y, p.s, 0, 7);
          g.fill();
          break;
        case 'spark': {
          g.globalCompositeOperation = 'lighter';
          g.strokeStyle = p.c;
          g.lineWidth = 2.2;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          let x = p.x,
            y = p.y;
          g.moveTo(x, y);
          for (let i = 0; i < 5; i++) {
            x += (Math.cos(p.a) * p.s) / 5 + (R() - 0.5) * 14;
            y += (Math.sin(p.a) * p.s) / 5 + (R() - 0.5) * 14;
            g.lineTo(x, y);
          }
          g.stroke();
          g.drawImage(glowImg(p.c), p.x - 14, p.y - 14, 28, 28);
          break;
        }
        case 'star':
        case 'glint': {
          const f = Math.sin((Math.PI * p.t) / p.life);
          g.globalCompositeOperation = 'lighter';
          g.fillStyle = p.c;
          starPath(g, p.x, p.y, p.s * (0.4 + f), 0.28, 4);
          if (p.k === 'star') g.drawImage(glowImg(p.c), p.x - p.s * 2, p.y - p.s * 2, p.s * 4, p.s * 4);
          break;
        }
        case 'orb':
          p.x += p.vx;
          p.y += p.vy;
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = al * 0.55;
          g.drawImage(glowImg(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
          break;
        case 'firefly':
          p.ph += 0.08;
          p.vx += (R() - 0.5) * 0.2;
          p.vy += (R() - 0.5) * 0.2;
          p.vx *= 0.97;
          p.vy *= 0.97;
          p.x += p.vx;
          p.y += p.vy;
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = al * (0.55 + Math.sin(p.ph) * 0.45);
          g.drawImage(glowImg(p.c), p.x - p.s * 1.5, p.y - p.s * 1.5, p.s * 3, p.s * 3);
          break;
        case 'wisp':
          p.x += p.vx;
          p.y += p.vy;
          g.globalAlpha = al * 0.3;
          g.drawImage(glowImg(p.c), p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
          break;
        case 'dust':
          p.x += p.vx;
          p.y += p.vy;
          g.globalAlpha = al * 0.7;
          g.fillStyle = p.c;
          g.beginPath();
          g.arc(p.x, p.y, p.s, 0, 7);
          g.fill();
          break;
        case 'streak': {
          p.x += p.vx;
          const gr = g.createLinearGradient(p.x, 0, p.x + p.s, 0);
          gr.addColorStop(0, p.c + '00');
          gr.addColorStop(1, p.c + 'cc');
          g.strokeStyle = gr;
          g.lineWidth = 2;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x + p.s, p.y);
          g.stroke();
          break;
        }
        case 'ring':
          p.s += p.vs;
          g.globalAlpha = al * 0.7;
          g.strokeStyle = p.c;
          g.lineWidth = 2.5;
          g.beginPath();
          g.arc(p.x, p.y, p.s, 0, 7);
          g.stroke();
          break;
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  bubble(g, p) {
    g.strokeStyle = p.c;
    g.lineWidth = 1.6;
    g.fillStyle = p.c + '22';
    g.beginPath();
    g.arc(p.x, p.y, p.s, 0, 7);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffffffcc';
    g.beginPath();
    g.arc(p.x - p.s * 0.35, p.y - p.s * 0.35, p.s * 0.22, 0, 7);
    g.fill();
  }
  leaf(g, p) {
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.r);
    g.fillStyle = p.c;
    g.beginPath();
    g.ellipse(0, 0, p.s, p.s * 0.45, 0, 0, 7);
    g.fill();
    g.strokeStyle = '#ffffff66';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-p.s, 0);
    g.lineTo(p.s, 0);
    g.stroke();
    g.restore();
  }
}
/* arranca y frena una escena según se vea o no */
const sceneIO = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      const s = e.target._scene;
      if (!s) return;
      if (e.isIntersecting && !detailId && e.target.closest('section.view.on')) s.start();
      else s.stop();
    }),
  { threshold: 0.01 },
);
function watchScene(cv, s) {
  cv._scene = s;
  sceneIO.observe(cv);
}

/* ---------- gritos ---------- */
const cryPacks = {};
const audio = new Audio();
function loadCries(g) {
  if (!cryPacks[g])
    cryPacks[g] = fetch('cry/g' + g + '.json')
      .then((r) => r.json())
      .then((o) => {
        cryPacks[g] = o;
        return o;
      })
      .catch(() => {
        delete cryPacks[g];
        return null;
      });
  return Promise.resolve(cryPacks[g]);
}
const blobUrls = {};
function cryUrl(p) {
  const pack = cryPacks[p.g];
  if (!pack || pack.then || !pack[p.id]) return null;
  if (!blobUrls[p.id]) {
    const bin = atob(pack[p.id]);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    blobUrls[p.id] = URL.createObjectURL(new Blob([u], { type: 'audio/mpeg' }));
  }
  return blobUrls[p.id];
}
let sound = store.get('sound', true),
  audioSerial = 0;
function stopSound() {
  audioSerial++;
  audio.pause();
}
function showSound() {
  $('#sound').setAttribute('aria-pressed', sound);
  $('#sound use').setAttribute('href', sound ? '#i-snd' : '#i-muted');
  $('#sound').title = sound ? 'Silenciar' : 'Activar sonido';
}
showSound();
$('#sound').onclick = () => {
  sound = !sound;
  store.set('sound', sound);
  showSound();
  if (!sound) stopSound();
  else cry(byId[companion]);
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSound();
});
function cry(p, explicit = false) {
  stopSound();
  if (!p || document.hidden) return;
  if (!sound && !explicit) return;
  const serial = audioSerial;
  const play = () => {
    if (audioSerial !== serial || document.hidden) return;
    const u = cryUrl(p);
    if (!u) {
      if (explicit) toast('No se pudo cargar el grito.');
      return;
    }
    audio.src = u;
    audio.volume = 0.53;
    audio.play().catch(() => {
      if (explicit && serial === audioSerial) toast('Tocá otra vez para escuchar.');
    });
  };
  if (cryUrl(p)) play();
  else loadCries(p.g).then(play);
}

/* ---------- Pokémon vivos ---------- */
function creHTML(id, sh, vt) {
  const p = byId[id];
  return `<div class="cre" data-cre="${id}"><div class="cglow"></div><div class="cshadow"></div><div class="clook"><div class="cjump"><div class="cbreathe"><div class="hd csp" style="${hd(id, sh)}${vt ? ';view-transition-name:pk' : ''}" role="img" aria-label="${esc(p ? p.n : '')}"></div></div></div></div></div>`;
}
const ACTS = {
  spin: [
    [
      { transform: 'translateY(0) rotateY(0) scale(1,1)' },
      { transform: 'translateY(5%) rotateY(0) scale(1.14,.84)', offset: 0.14 },
      { transform: 'translateY(-34%) rotateY(250deg) scale(.96,1.06)', offset: 0.5 },
      { transform: 'translateY(0) rotateY(360deg) scale(1.12,.88)', offset: 0.8 },
      { transform: 'translateY(0) rotateY(360deg) scale(1,1)' },
    ],
    1050,
  ],
  hop: [
    [
      { transform: 'translateY(0) scale(1,1)' },
      { transform: 'translateY(5%) scale(1.16,.82)', offset: 0.16 },
      { transform: 'translateY(-30%) scale(.92,1.1)', offset: 0.44 },
      { transform: 'translateY(0) scale(1.12,.88)', offset: 0.7 },
      { transform: 'translateY(-7%) scale(.98,1.02)', offset: 0.84 },
      { transform: 'translateY(0) scale(1,1)' },
    ],
    850,
  ],
  flip: [
    [
      { transform: 'translateY(0) rotate(0) scale(1,1)' },
      { transform: 'translateY(6%) rotate(0) scale(1.12,.86)', offset: 0.14 },
      { transform: 'translateY(-38%) rotate(-200deg) scale(.95,1.05)', offset: 0.52 },
      { transform: 'translateY(0) rotate(-360deg) scale(1.1,.9)', offset: 0.82 },
      { transform: 'translateY(0) rotate(-360deg) scale(1,1)' },
    ],
    1100,
  ],
  wiggle: [
    [
      { transform: 'rotate(0) scale(1)' },
      { transform: 'rotate(-12deg) scale(1.06)', offset: 0.2 },
      { transform: 'rotate(10deg) scale(1.06)', offset: 0.4 },
      { transform: 'rotate(-8deg) scale(1.04)', offset: 0.6 },
      { transform: 'rotate(5deg) scale(1.02)', offset: 0.8 },
      { transform: 'rotate(0) scale(1)' },
    ],
    800,
  ],
  dance: [
    [
      { transform: 'translateX(0) rotate(0)' },
      { transform: 'translateX(-10%) rotate(-10deg) translateY(-6%)', offset: 0.25 },
      { transform: 'translateX(0) rotate(0)', offset: 0.5 },
      { transform: 'translateX(10%) rotate(10deg) translateY(-6%)', offset: 0.75 },
      { transform: 'translateX(0) rotate(0)' },
    ],
    1000,
  ],
  peek: [
    [
      { transform: 'scale(1)' },
      { transform: 'scale(1.18)', offset: 0.3 },
      { transform: 'scale(.94)', offset: 0.6 },
      { transform: 'scale(1)' },
    ],
    600,
  ],
};
function act(cre, kind) {
  if (!cre || reduce || !cre.animate) return;
  const j = cre.querySelector('.cjump');
  const [kf, ms] = ACTS[kind] || ACTS.hop;
  j.getAnimations().forEach((a) => a.cancel());
  j.animate(kf, { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' });
  const s = cre.querySelector('.cshadow');
  if (s && (kind === 'spin' || kind === 'hop' || kind === 'flip'))
    s.animate([{ opacity: 0.6 }, { opacity: 0.2, offset: 0.45 }, { opacity: 0.6 }], { duration: ms });
}
function popIn(cre) {
  if (!cre || reduce || !cre.animate) return;
  cre
    .querySelector('.cjump')
    .animate(
      [
        { transform: 'scale(.3) translateY(20%)', opacity: 0 },
        { transform: 'scale(1.12) translateY(-4%)', opacity: 1, offset: 0.6 },
        { transform: 'scale(1)' },
      ],
      { duration: 650, easing: 'cubic-bezier(.3,.7,.3,1)' },
    );
}
let tapN = 0;
function tapAct(cre) {
  tapN++;
  act(cre, tapN % 4 === 1 ? 'spin' : ['hop', 'flip', 'wiggle', 'dance', 'spin'][rnd(5)]);
}
function centerOf(el, rel) {
  const a = el.getBoundingClientRect(),
    b = rel.getBoundingClientRect();
  return [a.left - b.left + a.width / 2, a.top - b.top + a.height * 0.5];
}
/* el Pokémon mira hacia el mouse */
function lookAt(zone) {
  zone.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = zone.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5,
      y = (e.clientY - r.top) / r.height - 0.5;
    zone.querySelectorAll('.clook').forEach((l) => {
      l.style.setProperty('--lky', x * 26 + 'deg');
      l.style.setProperty('--lkx', -y * 12 + 'deg');
    });
  });
  zone.addEventListener('pointerleave', () =>
    zone.querySelectorAll('.clook').forEach((l) => {
      l.style.setProperty('--lky', '0deg');
      l.style.setProperty('--lkx', '0deg');
    }),
  );
}
/* cada tanto hacen algo solos */
function idler(get, ok) {
  let t;
  const loop = () => {
    t = setTimeout(
      () => {
        if (ok()) act(get(), ['wiggle', 'peek', 'hop', 'dance'][rnd(4)]);
        loop();
      },
      4500 + rnd(4500),
    );
  };
  if (!reduce) loop();
  return () => clearTimeout(t);
}

/* ---------- tilt ---------- */
function tilt(el, opts = {}) {
  const max = opts.max || 16;
  const set = (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--ry', (x - 0.5) * max * 2 + 'deg');
    el.style.setProperty('--rx', (0.5 - y) * max * 2 + 'deg');
    el.style.setProperty('--mx', x * 100 + '%');
    el.style.setProperty('--my', y * 100 + '%');
    el.style.setProperty('--o', 1);
  };
  const reset = () => {
    el.classList.remove('move');
    ['--rx', '--ry'].forEach((k) => el.style.setProperty(k, '0deg'));
    el.style.setProperty('--o', opts.keep ? 0.12 : 0);
  };
  let down = false;
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' && !down) return;
    el.classList.add('move');
    set(e);
  });
  el.addEventListener('pointerdown', (e) => {
    down = true;
    el.setPointerCapture?.(e.pointerId);
    el.classList.add('move');
    set(e);
  });
  el.addEventListener('pointerup', () => {
    down = false;
    reset();
  });
  el.addEventListener('pointercancel', () => {
    down = false;
    reset();
  });
  el.addEventListener('pointerleave', () => {
    if (!down) reset();
  });
  reset();
}

/* ---------- carta holográfica ---------- */
function holoCard(p, sh) {
  return `<div class="holowrap"><div class="holo" style="${grad(p)}"><div class="flipper">
   <div class="face front"><div class="cname"><span>${esc(p.n)}${sh ? ' ✨' : ''}</span><small>PS ${p.s[0]}</small></div>
    <div class="cart"><div class="hd" style="${hd(p.id, sh)}" role="img" aria-label="${esc(p.n)}"></div></div>
    <div class="cinfo">${esc(p.gn)} · ${(p.h / 10).toLocaleString('es-AR')} m · ${(p.w / 10).toLocaleString('es-AR')} kg</div>
    <div class="cfoot"><div class="pills">${p.t.map((t) => `<span class="pill">${tname(t)}</span>`).join('')}</div><b>${pad(p.id)}</b></div></div>
   <div class="face back"><p>${esc(p.f)}</p></div>
  </div><div class="foil"></div><div class="shine"></div></div></div>`;
}

/* ---------- datos ---------- */
fetch('data.json')
  .then((r) => r.json())
  .then((raw) => {
    P = raw.map((r) => ({
      id: r[0],
      n: r[1],
      gn: r[2],
      g: r[3],
      t: r[4],
      h: r[5],
      w: r[6],
      s: r[7],
      from: r[8],
      ch: r[9],
      f: r[10],
      leg: r[11],
      key: r[1].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(),
    }));
    P.forEach((p) => {
      byId[p.id] = p;
      (chains[p.ch] = chains[p.ch] || []).push(p);
    });
    return boot();
  })
  .catch(() => {
    $('#loading').innerHTML = 'No pude abrir la Pokédex. <button class="btn" id="retry">Reintentar</button>';
    $('#retry').onclick = () => location.reload();
  });

/* ---------- navegación ---------- */
const views = ['inicio', 'pokedex', 'juegos', 'coleccion'];
let curView = '',
  inApp = false,
  booted = false;
function want() {
  const h = location.hash.slice(1);
  const m = h.match(/^pokemon-(\d+)$/);
  if (m && byId[+m[1]]) return { view: curView || 'pokedex', det: +m[1] };
  return { view: views.includes(h) ? h : h === 'hoy' ? 'inicio' : 'inicio', det: 0, anchor: h === 'hoy' };
}
function route() {
  if ($('#modal').classList.contains('on')) closeModal();
  const w = want();
  if (w.view === curView && w.det === detailId) {
    if (w.anchor) $('#hoy').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    return;
  }
  if (!canVT || !booted) return apply(w);
  // volver de la ficha a la grilla: el Pokémon vuela a su tarjeta
  if (detailId && !w.det) {
    const card = grid.querySelector(`[data-id="${detailId}"] .sp`),
      big = $('#sheetIn .csp');
    const vis =
      card &&
      curView === 'pokedex' &&
      w.view === 'pokedex' &&
      (() => {
        const r = card.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      })();
    if (vis && big && !filters.heart && !filters.own) {
      big.style.viewTransitionName = 'pk';
      const t = document.startViewTransition(() => {
        apply(w);
        card.style.viewTransitionName = 'pk';
      });
      t.finished.finally(() => {
        card.style.viewTransitionName = '';
      });
      return;
    }
  }
  document.startViewTransition(() => apply(w));
}
function apply(w) {
  if (w.det) {
    if (!curView) show(w.view);
    openDetail(w.det);
  } else {
    closeDetail(w.view);
    show(w.view);
    if (w.anchor) requestAnimationFrame(() => $('#hoy').scrollIntoView());
  }
}
function show(v) {
  if (curView === v) return;
  if (curView === 'juegos') arcade.quit(false);
  stopSound();
  stopModel();
  curView = v;
  views.forEach((x) => {
    const el = $('#v-' + x);
    el.classList.toggle('on', x === v);
    el.classList.toggle('anim', x === v && booted && !canVT);
  });
  document.querySelectorAll('nav.tabs a').forEach((a) => {
    if (a.dataset.v === v) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (v === 'inicio') {
    drawBuddy();
    if (sound) loadCries(1);
  }
  if (v === 'coleccion') renderCol();
  if (v === 'pokedex' && !grid.children.length) renderDex(true);
  scrollTo(0, 0);
  setTimeout(syncScenes, 30);
}
function syncScenes() {
  document.querySelectorAll('section .pfx').forEach((c) => {
    const s = c._scene;
    if (!s) return;
    if (!detailId && c.closest('section.view.on')) {
      const r = c.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) s.start();
    } else s.stop();
  });
}

/* ---------- inicio ---------- */
const FAVS = [
  25, 133, 6, 150, 448, 700, 778, 39, 1, 7, 4, 94, 143, 151, 197, 384, 658, 906, 909, 912, 54, 52, 175, 282,
];
// La lista liviana permite filtrar sin cargar el motor 3D ni las mallas.
const models = [25, 133, 1, 4, 7, 6, 39, 94, 151, 143, 54, 172, 194, 50, 81, 100, 101, 132];
const favorites = new Set([].concat(store.get('favorites', [])).filter(Number.isInteger));
let companion = store.get('buddy', 25);
if (!models.includes(companion)) companion = 25;
let controller = null,
  supported = true,
  heroScene;
function stopModel() {
  controller?.abort();
  controller = null;
}
function mountModel(stage, p, sh, home = false) {
  stopModel();
  controller = new AbortController();
  const signal = controller.signal;
  const full = models.includes(p.id);
  const label = full ? 'Girar a ' + p.n : 'Inclinar a ' + p.n;
  stage.innerHTML = `<div class="model-stage">
   <span class="floor-shadow"></span>
   <button type="button" class="model" aria-label="${esc(label)}. Tocá para animar o usá las flechas.">
     <span class="hd backup" style="${hd(p.id, sh)}"></span>
   </button>
   <button class="center-model" data-center aria-label="Volver al frente"><svg><use href="#i-refresh"/></svg></button>
  </div>`;
  const host = stage.querySelector('.model');
  const tap = () => {
    if (signal.aborted) return;
    cry(p);
    const [x, y] = centerOf(host, home ? $('#hero') : $('#scene'));
    const scene = home ? heroScene : detScene;
    scene?.burst(x, y, 41, TFX[p.t[0]][1], home ? 'star' : undefined);
  };
  function fallback() {
    if (signal.aborted) return;
    supported = false;
    stopModel();
    if (home) {
      stage.innerHTML = `<button class="fallback-buddy" aria-label="Animar a ${esc(p.n)}">${creHTML(p.id)}</button>`;
      stage.querySelector('button').onclick = () => {
        tapAct(stage.querySelector('.cre'));
        cry(p);
        const [x, y] = centerOf(stage, $('#hero'));
        heroScene.burst(x, y, 36);
      };
    } else {
      mode = 'poke';
      renderStage(p);
      $('#dModel').hidden = true;
      $('#swipehint').textContent = 'Vista 2D en este dispositivo. Tocá para animar.';
    }
  }
  if (!supported) return fallback();
  import('./viewer.js')
    .then((m) => m.mount({ host, id: p.id, shiny: sh, full, tap, signal, fallback }))
    .catch(fallback);
}
function drawBuddy() {
  if (curView !== 'inicio' || detailId) return;
  const p = byId[companion];
  mountModel($('#heroStar'), p, false, true);
  $('#buddy').innerHTML =
    `<svg style="color:${tcol(p.t[0])}"><use href="#${companion === 25 ? 'i-bolt' : 'i-paw'}"/></svg>${esc(p.n)}`;
  $('#buddy').setAttribute('aria-label', 'Abrir ficha de ' + p.n);
}
function homeSetup() {
  heroScene = new Scene($('#heroFx'), ['glint', ['#ffffff', '#fff2a0', '#ffffff']]);
  watchScene($('#heroFx'), heroScene);
  for (const b of document.querySelectorAll('[data-hero]')) {
    b.onclick = () => {
      const k = models.indexOf(companion);
      companion = models[(k + Number(b.dataset.hero) + models.length) % models.length];
      store.set('buddy', companion);
      drawBuddy();
      const [x, y] = centerOf($('#heroStar'), $('#hero'));
      heroScene.burst(x, y, 28, ['#fff9b5', '#ffffff', '#ffcf35'], 'star');
    };
  }
  $('#buddy').onclick = () => {
    location.hash = 'pokemon-' + companion;
  };
  [1, 94, 133].forEach((id, k) => $('#tile' + (k + 1)).setAttribute('style', hd(id)));
  dailySetup();
}
function updateCounts() {
  const count = store.get('stars', 0);
  $('#starCount').textContent = count;
  $('.stars').setAttribute('aria-label', count + ' estrellas de juego. Ver mis premios');
  $('#ownedCount').textContent = owned.size ? owned.size + ' de 1.025' : 'Fotos y medallas';
}
let arcade;
function setupGames() {
  arcade = createArcade({
    P,
    store,
    spDiv,
    esc,
    shuffle,
    cry,
    confetti,
    popAt,
    updateCounts,
    stopSound,
    reduce,
  });
}

/* Pokémon del día + sorpresa */
let dayId = 0,
  dScene = null;
function todayId() {
  const pool = [
    ...new Set([
      ...FAVS,
      ...Array.from({ length: 151 }, (_, i) => i + 1),
      172,
      175,
      196,
      197,
      245,
      249,
      250,
      255,
      258,
      393,
      387,
      390,
      427,
      428,
      470,
      471,
      495,
      498,
      501,
      570,
      571,
      650,
      653,
      656,
      722,
      725,
      728,
      810,
      813,
      816,
      835,
      859,
      870,
      906,
      909,
      912,
      921,
      925,
      959,
    ]),
  ];
  const d = new Date();
  const key = d.getFullYear() * 1000 + Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 864e5);
  let h = key;
  h = (h ^ 61 ^ (h >>> 16)) * 9;
  h = h ^ (h >>> 4);
  h = Math.imul(h, 0x27d4eb2d);
  h = h ^ (h >>> 15);
  return pool[Math.abs(h) % pool.length];
}
function saludo() {
  const h = new Date().getHours();
  return h < 6 ? 'Buenas noches' : h < 13 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
}
function setDaily(id, surprise) {
  const p = byId[id];
  dayId = id;
  const box = $('#daily');
  box.setAttribute('style', sceneBg(p));
  $('#dStage').innerHTML = creHTML(id);
  $('#dEyebrow').textContent = surprise ? 'Sorpresa' : 'Pokémon del día';
  $('#dGreet').textContent = surprise ? `¡Te salió ${p.n}!` : `¡${saludo()}, ${NOMBRE}!`;
  $('#dSub').innerHTML = surprise
    ? `Es un ${esc(p.gn)}. ¡Tocalo!`
    : `Hoy te acompaña <b>${esc(p.n)}</b>, un ${esc(p.gn)}.`;
  $('#dPills').innerHTML =
    p.t.map((t) => `<span class="pill">${tname(t)}</span>`).join('') +
    `<span class="pill">${pad(p.id)}</span>`;
  const creature = $('#dStage .cre');
  creature.role = 'button';
  creature.tabIndex = 0;
  creature.setAttribute('aria-label', 'Animar a ' + p.n);
  creature.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      creature.click();
    }
  };
  if (dScene) dScene.set(TFX[p.t[0]]);
  if (curView === 'inicio' && sound) loadCries(p.g);
}
function dailySetup() {
  setDaily(todayId());
  dScene = new Scene($('#dailyFx'), TFX[byId[dayId].t[0]]);
  watchScene($('#dailyFx'), dScene);
  const box = $('#daily');
  if (!reduce) lookAt(box);
  $('#dStage').addEventListener('click', () => {
    const c = $('#dStage .cre');
    if (!c) return;
    tapAct(c);
    cry(byId[dayId]);
    const [x, y] = centerOf(c, box);
    dScene.burst(x, y, 40);
  });
  $('#dSee').addEventListener('click', () => {
    location.hash = 'pokemon-' + dayId;
  });
  let busy = false;
  $('#surprise').addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    const st = $('#dStage');
    $('#dSee').disabled = true;
    st.innerHTML = `<svg class="pokeball" viewBox="0 0 40 40"><use href="#i-ball"/></svg>`;
    const ball = st.firstChild;
    if (!reduce && ball.animate)
      await ball
        .animate(
          [
            { transform: 'rotate(0)' },
            { transform: 'rotate(-22deg)', offset: 0.15 },
            { transform: 'rotate(18deg)', offset: 0.3 },
            { transform: 'rotate(-14deg)', offset: 0.45 },
            { transform: 'rotate(10deg)', offset: 0.6 },
            { transform: 'scale(1.15) rotate(0)', offset: 0.85 },
            { transform: 'scale(1.3)', opacity: 0 },
          ],
          { duration: 1100, easing: 'ease-in-out' },
        )
        .finished.catch(() => {});
    let id;
    do {
      id = 1 + rnd(P.length);
    } while (id === dayId);
    const fl = $('#dailyFlash');
    if (fl.animate && !reduce)
      fl.animate([{ opacity: 0 }, { opacity: 0.95, offset: 0.2 }, { opacity: 0 }], { duration: 700 });
    setDaily(id, true);
    const c = $('#dStage .cre');
    popIn(c);
    if (!detailId && curView === 'inicio') cry(byId[id]);
    setTimeout(() => {
      if (detailId || curView !== 'inicio') return;
      const [x, y] = centerOf(c, box);
      dScene.burst(x, y, 50);
      dScene.start();
    }, 120);
    busy = false;
    $('#dSee').disabled = false;
  });
  idler(
    () => $('#dStage .cre'),
    () => curView === 'inicio' && !detailId,
  );
}

/* ---------- pokédex ---------- */
const grid = $('#grid');
const filters = { model: false, heart: false, own: false };
let fGen = 0,
  fType = 0,
  fQ = '',
  list = [],
  shown = 0;
const PAGE = 48;
const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9♀♂]/g, '');
function filtered() {
  const q = norm(fQ);
  const num = /^\d+$/.test(q) ? Number(q) : null;
  return P.filter(
    (p) =>
      (!fGen || p.g === fGen) &&
      (!fType || p.t.includes(fType)) &&
      (!filters.model || models.includes(p.id)) &&
      (!filters.own || owned.has(p.id)) &&
      (!filters.heart || favorites.has(p.id)) &&
      (!q || (num !== null ? String(p.id).startsWith(String(num)) : norm(p.n).includes(q))),
  );
}
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
function marks(p) {
  return (
    (models.includes(p.id) ? '<span title="Figura 3D">' + icon('cube') + '</span>' : '') +
    (favorites.has(p.id) ? '<span title="Favorito">' + icon('heart') + '</span>' : '') +
    (owned.has(p.id) ? '<span title="¡Lo tengo!">' + icon('col') + '</span>' : '')
  );
}
function cardHTML(p, i) {
  return `<button class="pk" data-id="${p.id}" style="${grad(p)};--dl:${Math.min(i, 12) * 21}ms" aria-label="${esc(p.n)}${models.includes(p.id) ? ', figura 3D' : ''}"><div class="num">${pad(p.id)}<div class="marks">${marks(p)}</div></div><div class="art">${spDiv(p.id)}</div><div class="nm">${esc(p.n)}</div><div class="pills">${p.t.map((t) => `<span class="pill">${tname(t)}</span>`).join('')}</div></button>`;
}
function refreshMark(id) {
  const row = grid.querySelector('[data-id="' + id + '"] .marks');
  if (row) row.innerHTML = marks(byId[id]);
}
function resetFilters() {
  clearTimeout(qT);
  fQ = $('#q').value = '';
  fGen = fType = 0;
  Object.keys(filters).forEach((k) => (filters[k] = false));
  document.querySelectorAll('#filters button,#gens button,#types button').forEach((b) => {
    if (b.id !== 'clearFilters') b.setAttribute('aria-pressed', b.dataset.g === '0' || b.dataset.t === '0');
  });
  $('#gens').scrollLeft = $('#types').scrollLeft = 0;
  renderDex(true);
}
$('#resetEmpty').onclick = $('#clearFilters').onclick = resetFilters;
$('#filters').onclick = (e) => {
  const b = e.target.closest('[data-filter]');
  if (!b) return;
  const k = b.dataset.filter;
  filters[k] = !filters[k];
  b.setAttribute('aria-pressed', filters[k]);
  renderDex(true);
};

function renderDex(reset) {
  $('#clearFilters').hidden = !(fGen || fType || fQ || Object.values(filters).some(Boolean));
  if (reset) {
    list = filtered();
    shown = 0;
    grid.innerHTML = '';
  }
  const chunk = list.slice(shown, shown + PAGE);
  grid.insertAdjacentHTML('beforeend', chunk.map(cardHTML).join(''));
  shown += chunk.length;
  $('#more').hidden = shown >= list.length;
  $('#empty').hidden = list.length > 0;
  $('#count').textContent =
    list.length === P.length ? `Los ${P.length.toLocaleString('es-AR')} Pokémon` : `${list.length} Pokémon`;
}
grid.addEventListener('click', (e) => {
  const b = e.target.closest('.pk');
  if (!b) return;
  const id = +b.dataset.id;
  if (!canVT || mode !== 'poke') {
    location.hash = 'pokemon-' + id;
    return;
  }
  const el = b.querySelector('.sp');
  el.style.viewTransitionName = 'pk';
  const t = document.startViewTransition(() => {
    el.style.viewTransitionName = '';
    inApp = true;
    location.hash = 'pokemon-' + id;
    openDetail(id, true);
  });
  t.finished.finally(() => {
    const s = $('#sheetIn .csp');
    if (s) s.style.viewTransitionName = '';
  });
});
grid.addEventListener('pointermove', (e) => {
  if (reduce || e.pointerType !== 'mouse') return;
  const b = e.target.closest('.pk');
  if (!b) return;
  const r = b.getBoundingClientRect();
  b.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 16 + 'deg');
  b.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 16 + 'deg');
});
grid.addEventListener('pointerout', (e) => {
  const b = e.target.closest('.pk');
  if (b && !b.contains(e.relatedTarget)) {
    b.style.setProperty('--rx', '0deg');
    b.style.setProperty('--ry', '0deg');
  }
});
$('#more').addEventListener('click', () => renderDex(false));
const io = new IntersectionObserver(
  (es) => {
    if (es[0].isIntersecting && curView === 'pokedex' && shown < list.length) renderDex(false);
  },
  { rootMargin: '600px' },
);
io.observe($('#more').parentElement);
let qT;
$('#q').addEventListener('input', (e) => {
  clearTimeout(qT);
  qT = setTimeout(() => {
    fQ = e.target.value;
    renderDex(true);
  }, 150);
});
function chipsSetup() {
  $('#gens').innerHTML =
    `<button class="chip" data-g="0" aria-pressed="true">Todas las regiones</button>` +
    GENS.map((g, i) => `<button class="chip" data-g="${i + 1}" aria-pressed="false">${g}</button>`).join('');
  $('#types').innerHTML =
    `<button class="chip" data-t="0" aria-pressed="true">Todos los tipos</button>` +
    Object.keys(TYPES)
      .map(
        (t) =>
          `<button class="chip t" style="--tc:${tcol(+t)}" data-t="${t}" aria-pressed="false">${tname(+t)}</button>`,
      )
      .join('');
  $('#gens').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    fGen = +b.dataset.g;
    $('#gens')
      .querySelectorAll('[data-g]')
      .forEach((x) => x.setAttribute('aria-pressed', x === b));
    renderDex(true);
  });
  $('#types').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    fType = +b.dataset.t;
    $('#types')
      .querySelectorAll('button')
      .forEach((x) => x.setAttribute('aria-pressed', x === b));
    renderDex(true);
  });
}

/* ---------- ficha ---------- */
const sheet = $('#sheet');
let detailId = 0,
  mode = store.get('view3', store.get('mode2', 'poke') === 'card' ? 'card' : 'model'),
  shiny = false,
  detScene = null,
  stopIdle = null;
function evoHTML(p) {
  const fam = chains[p.ch] || [p];
  if (fam.length < 2)
    return '<p style="margin:0;color:var(--soft);font-weight:700">Este Pokémon no evoluciona.</p>';
  const stages = [];
  let cur = fam.filter((x) => !x.from || !fam.some((y) => y.id === x.from));
  while (cur.length) {
    stages.push(cur);
    const ids = cur.map((x) => x.id);
    cur = fam.filter((x) => ids.includes(x.from));
  }
  return (
    '<div class="evo">' +
    stages
      .map(
        (st) =>
          `<div class="evostage">${st.map((x) => `<button class="e" data-go="${x.id}" ${x.id === p.id ? 'aria-current="true"' : ''}>${spDiv(x.id)}${esc(x.n)}</button>`).join('')}</div>`,
      )
      .join('<span class="arrow" aria-hidden="true">➜</span>') +
    '</div>'
  );
}
function openDetail(id, vt) {
  const p = byId[id];
  if (!p) return;
  if (detailId === id && sheet.classList.contains('on')) return;
  const first = !sheet.classList.contains('on');
  stopSound();
  stopModel();
  detailId = id;
  if (sound) loadCries(p.g);
  if (!supported && mode === 'model') mode = 'poke';
  const group = curView === 'pokedex' && list.length > 1 && list.includes(p) ? list : P;
  const i = group.indexOf(p);
  const prev = group[(i + group.length - 1) % group.length],
    next = group[(i + 1) % group.length];
  const leg = p.leg === 2 ? ' · Singular' : p.leg === 1 ? ' · Legendario' : '';
  if (detScene) {
    detScene.destroy();
    detScene = null;
  }
  if (stopIdle) {
    stopIdle();
    stopIdle = null;
  }
  $('#sheetIn').innerHTML = `<div class="dwrap">
   <div class="scene" id="scene" style="${sceneBg(p)}">
    <canvas class="pfx" id="sceneFx"></canvas>
    <div class="flash" id="sceneFlash"></div>
    <div class="dbar"><button class="round" id="dClose" aria-label="Cerrar"><svg><use href="#i-x"/></svg></button>
     <div style="display:flex;gap:8px"><button id="dHeart" class="round" aria-label="Favorito" aria-pressed="${favorites.has(id)}">${icon('heart')}</button><button class="round" data-go="${prev.id}" aria-label="Anterior: ${esc(prev.n)}"><svg><use href="#i-l"/></svg></button><button class="round" data-go="${next.id}" aria-label="Siguiente: ${esc(next.n)}"><svg><use href="#i-r"/></svg></button></div></div>
    <div class="bigstage" id="bigstage"></div>
    <div class="dname">
     <div class="dnum">${pad(p.id)} · ${GENS[p.g - 1]}${leg}</div>
     <h2>${esc(p.n)}</h2>
     <div class="dgn">${esc(p.gn)}</div>
     <div class="pills">${p.t.map((t) => `<span class="pill">${tname(t)}</span>`).join('')}</div>
    </div>
    <div class="dctrl">
     <button class="gbtn" id="dModel" aria-pressed="${mode === 'model'}" ${supported ? '' : 'hidden'}>${icon('cube')}${models.includes(p.id) ? '3D' : 'Relieve'}</button>
     <button class="gbtn" id="dCry"><svg><use href="#i-snd"/></svg>Grito</button>
     <button class="gbtn" id="dShiny" aria-pressed="${shiny}"><svg><use href="#i-spark"/></svg>Shiny</button>
     <button class="gbtn" id="dMode" aria-pressed="${mode === 'card'}"><svg><use href="#i-card"/></svg>Carta</button>
    </div>
    <div class="swipehint" id="swipehint">Tocalo para que haga algo. Deslizá para ver otro.</div>
   </div>
   <div class="panel">
    <div class="dacts"><button class="btn ${owned.has(p.id) ? 'y' : 'w'}" id="dOwn">${owned.has(p.id) ? '★ ¡Lo tengo!' : '☆ Lo tengo'}</button>${models.includes(id) ? `<button class="btn w" id="makeBuddy">${icon('paw')}${companion === id ? 'Mi compañero' : 'Llevar al inicio'}</button>` : ''}</div>
    <p class="flavor">${esc(p.f)}</p>
    <div class="facts">
     <div class="fact"><b>${(p.h / 10).toLocaleString('es-AR')} m</b><span>Altura</span></div>
     <div class="fact"><b>${(p.w / 10).toLocaleString('es-AR')} kg</b><span>Peso</span></div>
     <div class="fact"><b>${p.s.reduce((a, b) => a + b, 0)}</b><span>Poder total</span></div>
    </div>
    <div><h3>Cómo es en batalla</h3>${p.s.map((v, k) => `<div class="stat"><span>${STATS[k]}</span><b>${v}</b><div class="bar"><i style="--bc:${tcol(p.t[0])}" data-w="${Math.min(100, (v / 200) * 100)}"></i></div></div>`).join('')}</div>
    <div><h3>Evoluciones</h3>${evoHTML(p)}</div>
   </div></div>`;
  sheet.classList.add('on');
  setOverlay();
  sheet.classList.toggle('pop', first && !vt && !canVT);
  syncScenes();
  document.body.style.overflow = 'hidden';
  sheet.scrollTop = 0;
  renderStage(p, vt);
  const cv = $('#sceneFx');
  detScene = new Scene(cv, TFX[p.t[0]]);
  cv._scene = detScene;
  requestAnimationFrame(() => {
    if (detScene?.cv === cv) {
      detScene.fit();
      detScene.start();
    }
  });
  stopIdle = idler(
    () => $('#bigstage .cre'),
    () => detailId === p.id && mode === 'poke',
  );
  requestAnimationFrame(() =>
    requestAnimationFrame(() =>
      $('#sheetIn')
        .querySelectorAll('.bar i')
        .forEach((b) => (b.style.width = b.dataset.w + '%')),
    ),
  );
  setupStage();
  $('#dClose').focus({ preventScroll: true });
}
function renderStage(p, vt) {
  stopModel();
  const s = $('#bigstage');
  $('#dModel').setAttribute('aria-pressed', mode === 'model');
  $('#dMode').setAttribute('aria-pressed', mode === 'card');
  if (mode === 'model') {
    $('#swipehint').textContent = models.includes(p.id)
      ? 'Girá la figura con el dedo o tocala para jugar.'
      : 'Arrastrá para inclinar el relieve. Tocá para animar.';
    mountModel(s, p, shiny);
  } else if (mode === 'card') {
    s.innerHTML = holoCard(p, shiny);
    const h = s.querySelector('.holo');
    h.role = 'button';
    h.tabIndex = 0;
    h.setAttribute('aria-label', 'Dar vuelta la carta de ' + p.n);
    h.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        h.classList.toggle('flip');
      }
    };
    if (!reduce) tilt(h, { max: 18, keep: true });
    let sx = 0,
      sy = 0;
    h.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      sy = e.clientY;
    });
    h.addEventListener('click', (e) => {
      if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 12) h.classList.toggle('flip');
    });
    $('#swipehint').textContent = 'Movela con el dedo. Tocala para darla vuelta.';
  } else {
    s.innerHTML = creHTML(p.id, shiny, vt);
    const creature = s.querySelector('.cre');
    creature.tabIndex = 0;
    creature.role = 'button';
    creature.setAttribute('aria-label', 'Animar a ' + p.n);
    creature.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        tapAct(creature);
        cry(p);
      }
    };
    if (!vt) popIn(s.querySelector('.cre'));
    $('#swipehint').textContent = 'Tocalo para que haga algo. Deslizá para ver otro.';
  }
}
function setupStage() {
  const st = $('#bigstage'),
    scene = $('#scene');
  if (!reduce) lookAt(scene);
  let sx = 0,
    sy = 0,
    down = false;
  st.addEventListener('pointerdown', (e) => {
    down = true;
    sx = e.clientX;
    sy = e.clientY;
  });
  st.addEventListener('pointerup', (e) => {
    if (!down) return;
    down = false;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (mode === 'poke' && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      navDetail(dx < 0 ? 1 : -1);
      return;
    }
    if (mode === 'poke' && Math.abs(dx) + Math.abs(dy) < 14) {
      const c = st.querySelector('.cre');
      if (!c || !e.target.closest('.cre')) return;
      tapAct(c);
      cry(byId[detailId]);
      const [x, y] = centerOf(c, scene);
      detScene && detScene.burst(x, y, 44);
    }
  });
  st.addEventListener('pointercancel', () => {
    down = false;
  });
}
function navDetail(dir) {
  const buttons = sheet.querySelectorAll('.dbar [data-go]');
  buttons[dir > 0 ? 1 : 0]?.click();
}
function closeDetail(view) {
  if (!sheet.classList.contains('on')) return;
  if (detScene) {
    detScene.destroy();
    detScene = null;
  }
  if (stopIdle) {
    stopIdle();
    stopIdle = null;
  }
  sheet.classList.remove('on', 'pop');
  document.body.style.overflow = '';
  $('#sheetIn').innerHTML = '';
  const id = detailId;
  detailId = 0;
  stopSound();
  stopModel();
  setOverlay();
  if (view === 'inicio' && curView === 'inicio') drawBuddy();
  if (filters.heart || filters.own) renderDex(true);
  setTimeout(syncScenes, 30);
  if (lastKey && view === 'pokedex') grid.querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true });
}
sheet.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  if (go) {
    location.replace('#pokemon-' + go.dataset.go);
    return;
  }
  if (e.target.closest('#dClose')) return goBack();
  if (e.target.closest('#makeBuddy')) {
    companion = detailId;
    store.set('buddy', companion);
    location.hash = 'inicio';
    return;
  }
  const heart = e.target.closest('#dHeart');
  if (heart) {
    if (favorites.has(detailId)) favorites.delete(detailId);
    else favorites.add(detailId);
    store.set('favorites', [...favorites]);
    heart.setAttribute('aria-pressed', favorites.has(detailId));
    refreshMark(detailId);
    if (favorites.has(detailId)) {
      const r = heart.getBoundingClientRect();
      popAt(r.x + 25, r.y + 25, 16, ['#ff9ead', '#fff', '#ff3645']);
    }
    return;
  }
  if (e.target.closest('#dCry')) {
    const c = $('#bigstage .cre');
    if (c) act(c, 'peek');
    return cry(byId[detailId], true);
  }
  if (e.target.closest('#dOwn')) {
    const btn = $('#dOwn');
    btn.disabled = true;
    return toggleOwn(detailId).finally(() => {
      btn.disabled = false;
    });
  }
  const sh = e.target.closest('#dShiny');
  if (sh) {
    shiny = !shiny;
    sh.setAttribute('aria-pressed', shiny);
    const p = byId[detailId];
    renderStage(p);
    const fl = $('#sceneFlash');
    if (fl.animate && !reduce)
      fl.animate([{ opacity: 0 }, { opacity: 0.9, offset: 0.15 }, { opacity: 0 }], { duration: 650 });
    const c = $('#bigstage .cre, #bigstage .holo, #bigstage .model');
    if (c && detScene) {
      const [x, y] = centerOf(c, $('#scene'));
      detScene.burst(x, y, 60, ['#fff6b0', '#ffffff', '#ffd84d'], 'star');
    }
    if (shiny) toast('¡' + p.n + ' shiny! Tiene otros colores.');
    return;
  }
  if (e.target.closest('#dMode,#dModel')) {
    const requested = e.target.closest('#dMode') ? 'card' : 'model';
    mode = mode === requested ? 'poke' : requested;
    store.set('view3', mode);
    renderStage(byId[detailId]);
  }
});
function goBack() {
  if (inApp && /^#pokemon-/.test(location.hash)) history.back();
  else location.hash = curView || 'pokedex';
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') {
    const layer = $('#modal.on') || $('#sheet.on');
    if (layer) {
      const nodes = [...layer.querySelectorAll('button:not(:disabled), input, [tabindex="0"]')].filter(
        (el) => el.getClientRects().length,
      );
      const first = nodes[0],
        last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }
  if (e.key === 'Escape') {
    if ($('#modal').classList.contains('on')) closeModal();
    else if (sheet.classList.contains('on')) goBack();
    else if (curView === 'juegos') arcade.quit();
  }
  if (
    sheet.classList.contains('on') &&
    (e.key === 'ArrowRight' || e.key === 'ArrowLeft') &&
    !e.target.closest('input')
  )
    navDetail(e.key === 'ArrowRight' ? 1 : -1);
});

/* ---------- colección (IndexedDB en este aparato) ---------- */
let owned = new Set(),
  items = [],
  dbp = null,
  dbOk = true;
function db() {
  if (!dbp)
    dbp = new Promise((res, rej) => {
      try {
        const r = indexedDB.open('pokedex-jacinta', 1);
        r.onupgradeneeded = () =>
          r.result.createObjectStore('items', { keyPath: 'key', autoIncrement: true });
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      } catch (e) {
        rej(e);
      }
    });
  return dbp;
}
async function dbAll() {
  const d = await db();
  return new Promise((res, rej) => {
    const q = d.transaction('items').objectStore('items').getAll();
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
async function dbPut(o) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('items', 'readwrite');
    const q = t.objectStore('items').put(o);
    t.oncomplete = () => res(q.result);
    t.onabort = t.onerror = () => rej(t.error);
  });
}
async function dbDel(k) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('items', 'readwrite');
    t.objectStore('items').delete(k);
    t.oncomplete = () => res();
    t.onabort = t.onerror = () => rej(t.error);
  });
}
async function loadCol() {
  try {
    items = await dbAll();
  } catch (e) {
    dbOk = false;
    items = [];
  }
  owned = new Set(items.map((x) => x.pid));
}
async function addItem(o) {
  const before = owned.size;
  const beforeBadges = earned();
  o.at = Date.now();
  try {
    o.key = await dbPut(o);
  } catch (e) {
    dbOk = false;
    o.key = 'm' + Date.now();
  }
  items.push(o);
  owned.add(o.pid);
  confetti(owned.size > before ? 140 : 70);
  const nb = earned();
  if (typeof o.key === 'string') toast('Solo se pudo guardar hasta que cierres la página.');
  else if (nb.length > beforeBadges.length)
    toast('¡Ganaste la medalla ' + nb.find((b) => !beforeBadges.includes(b)).n + '!');
  else
    toast(
      owned.size > before
        ? '¡' + byId[o.pid].n + ' entró a tu colección!'
        : '¡Otro ' + byId[o.pid].n + ' más!',
    );
  afterColChange();
}
async function toggleOwn(id) {
  const mine = items.filter((x) => x.pid === id);
  if (mine.length) {
    if (mine.some((x) => x.blob)) {
      location.hash = 'coleccion';
      toast('Para sacarlo, borrá sus fotos en Mi colección');
      return;
    }
    for (const x of mine) {
      try {
        if (typeof x.key === 'number') await dbDel(x.key);
      } catch {
        toast('No se pudo quitar. Probá de nuevo.');
        return;
      }
    }
    items = items.filter((x) => x.pid !== id);
    owned = new Set(items.map((x) => x.pid));
    afterColChange();
  } else {
    await addItem({ pid: id, kind: 'marca' });
    const c = $('#bigstage .cre');
    if (c) act(c, 'spin');
  }
  const b = $('#dOwn');
  if (b && detailId === id) {
    b.className = 'btn ' + (owned.has(id) ? 'y' : 'w');
    b.textContent = owned.has(id) ? '★ ¡Lo tengo!' : '☆ Lo tengo';
  }
}
function afterColChange() {
  updateCounts();
  if (curView === 'coleccion') renderCol();
  grid.querySelectorAll('.pk').forEach((b) => {
    b.querySelector('.marks').innerHTML = marks(byId[b.dataset.id]);
  });
  if (!detailId && filters.own) renderDex(true);
}
const BADGES = [
  { n: 'Estrella', d: 'Terminá una partida', c: '#ffad15', ok: () => store.get('stars', 0) > 0 },
  {
    n: 'Todo terreno',
    d: 'Jugá los 4 juegos',
    c: '#5863d6',
    ok: () => ['shadow', 'memory', 'meadow', 'duel'].every((k) => store.get('won-' + k, false)),
  },
  { n: 'Primer tesoro', d: '1 Pokémon', c: '#3d7dff', ok: () => owned.size >= 1 },
  { n: 'Entrenadora', d: '5 Pokémon', c: '#4fbf4a', ok: () => owned.size >= 5 },
  { n: 'Coleccionista', d: '10 Pokémon', c: '#ff7a2e', ok: () => owned.size >= 10 },
  { n: 'Súper coleccionista', d: '25 Pokémon', c: '#a347b0', ok: () => owned.size >= 25 },
  { n: 'Maestra', d: '50 Pokémon', c: '#ef3b24', ok: () => owned.size >= 50 },
  { n: 'Leyenda', d: '100 Pokémon', c: '#d49f00', ok: () => owned.size >= 100 },
  {
    n: 'Primera carta',
    d: 'Foto de una carta',
    c: '#f8527f',
    ok: () => items.some((x) => x.kind === 'carta'),
  },
  {
    n: 'Primer muñequito',
    d: 'Foto de un muñequito',
    c: '#2fb7b8',
    ok: () => items.some((x) => x.kind === 'muneco'),
  },
  {
    n: 'Arcoíris',
    d: '6 tipos distintos',
    c: '#6a3cf0',
    ok: () => new Set([...owned].flatMap((id) => byId[id]?.t || [])).size >= 6,
  },
  {
    n: 'Algo legendario',
    d: 'Un legendario',
    c: '#b8a038',
    ok: () => [...owned].some((id) => byId[id]?.leg),
  },
];
const earned = () => BADGES.filter((b) => b.ok());
function renderCol() {
  const stars = store.get('stars', 0);
  $('#starsTitle').textContent = stars === 1 ? '1 estrella de juego' : stars + ' estrellas de juego';
  $('#starsText').textContent = stars
    ? 'Sumá más estrellas en los cuatro juegos.'
    : 'Terminá tu primera partida para ganar estrellas.';
  $('#myMons').innerHTML = owned.size
    ? [...owned]
        .reverse()
        .map((id) => `<a href="#pokemon-${id}">${spDiv(id)}${esc(byId[id].n)}</a>`)
        .join('')
    : '<a href="#pokedex" class="btn w sm">Elegí tu primer Pokémon</a>';
  $('#colBig').textContent = owned.size;
  $('#colOf').textContent = (owned.size === 1 ? 'Pokémon distinto' : 'Pokémon distintos') + ' de ' + P.length;
  $('#colProg').style.width = Math.max(owned.size ? 1.5 : 0, (owned.size / P.length) * 100) + '%';
  $('#badges').innerHTML = BADGES.map(
    (b) =>
      `<div class="badge ${b.ok() ? '' : 'off'}" style="--bc:${b.c}"><div class="medal"><svg><use href="#i-medal"/></svg></div>${esc(b.n)}<br><span style="font-weight:600;color:var(--soft)">${esc(b.d)}</span></div>`,
  ).join('');
  const ph = items.filter((x) => x.blob).sort((a, b) => b.at - a.at);
  $('#noPhotos').hidden = ph.length > 0;
  document.querySelectorAll('#photos [data-url]').forEach((el) => URL.revokeObjectURL(el.dataset.url));
  $('#photos').innerHTML = ph
    .map((x) => {
      const u = URL.createObjectURL(x.blob);
      const p = byId[x.pid];
      return `<button class="ph" data-k="${esc(x.key)}" data-url="${u}"><div class="pic" style="background-image:url(${u})">${spDiv(p.id, 'mini')}</div><div class="cap">${esc(p.n)}<small>${x.kind === 'carta' ? 'Carta' : 'Muñequito'}</small></div></button>`;
    })
    .join('');
  $('#privacy').textContent = dbOk
    ? 'Tus fotos se guardan solamente en este celular o compu. No se suben a internet.'
    : 'Este navegador no deja guardar fotos: se van a borrar al cerrar la página.';
}
$('#photos').addEventListener('click', (e) => {
  const b = e.target.closest('.ph');
  if (!b) return;
  const x = items.find((i) => String(i.key) === b.dataset.k);
  if (!x) return;
  const p = byId[x.pid];
  openModal(
    `<h3>${esc(p.n)}</h3><img class="prev" src="${b.dataset.url}" alt="Foto de ${esc(p.n)}"><div class="mrow"><button class="btn w sm" id="mDel">Borrar foto</button><button class="btn w sm" id="mSee">Ver ficha</button><button class="btn sm" id="mOk">Listo</button></div>`,
  );
  $('#mOk').onclick = closeModal;
  $('#mSee').onclick = () => {
    closeModal();
    location.hash = 'pokemon-' + p.id;
  };
  $('#mDel').onclick = () => {
    $('#mDel').parentElement.innerHTML =
      '<span style="margin-right:auto;font-weight:800">¿Seguro que la borro?</span><button class="btn w sm" id="mNo">No</button><button class="btn sm" id="mYes">Sí, borrar</button>';
    $('#mNo').onclick = closeModal;
    $('#mYes').onclick = async () => {
      try {
        if (typeof x.key === 'number') await dbDel(x.key);
      } catch {
        toast('No se pudo borrar. Probá de nuevo.');
        return;
      }
      items = items.filter((i) => i !== x);
      owned = new Set(items.map((i) => i.pid));
      closeModal();
      afterColChange();
    };
  };
});
let modalFocus, previewUrl;
function setOverlay() {
  const modal = $('#modal').classList.contains('on');
  sheet.inert = modal;
  for (const node of document.querySelectorAll('header,main,footer')) node.inert = modal || !!detailId;
}
function openModal(h) {
  modalFocus = document.activeElement;
  $('#mbox').innerHTML = h;
  $('#mbox h3').id = 'modalTitle';
  $('#modal').classList.add('on');
  setOverlay();
  document.body.style.overflow = 'hidden';
  $('#modal').scrollTop = 0;
  $('#mbox button').focus({ preventScroll: true });
}
function closeModal() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }
  $('#modal').classList.remove('on');
  $('#mbox').innerHTML = '';
  setOverlay();
  if (!detailId) document.body.style.overflow = '';
  modalFocus?.focus({ preventScroll: true });
}
$('#modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal') closeModal();
});

async function shrink(file) {
  let bmp;
  try {
    bmp = await createImageBitmap(file);
  } catch (e) {
    bmp = await new Promise((res, rej) => {
      const i = new Image(),
        u = URL.createObjectURL(file);
      i.onload = () => {
        URL.revokeObjectURL(u);
        res(i);
      };
      i.onerror = (e) => {
        URL.revokeObjectURL(u);
        rej(e);
      };
      i.src = u;
    });
  }
  const m = 720,
    k = Math.min(1, m / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return new Promise((res) => c.toBlob((b) => res(b || file), 'image/jpeg', 0.82));
}
async function onPhoto(e) {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  let blob;
  try {
    blob = await shrink(f);
  } catch (er) {
    toast('No pude abrir esa foto. Probá con otra.');
    return;
  }
  const url = (previewUrl = URL.createObjectURL(blob));
  let pick = 0,
    kind = 'carta';
  openModal(`<h3>¿Qué Pokémon es?</h3><img class="prev" src="${url}" alt="Tu foto">
   <div class="kind" role="group" aria-label="Qué es"><button data-k="carta" aria-pressed="true">Es una carta</button><button data-k="muneco" aria-pressed="false">Es un muñequito</button></div>
   <label class="search" style="max-width:none"><span class="sr">Buscar Pokémon</span><svg><use href="#i-search"/></svg><input id="pq" type="search" placeholder="Escribí su nombre" autocomplete="off"></label>
   <div class="picks" id="picks"></div>
   <div class="mrow"><button class="btn w sm" id="pCancel">Cancelar</button><button class="btn sm" id="pSave" disabled style="opacity:.5">Guardar</button></div>`);
  const draw = () => {
    const q = $('#pq').value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    let r = q
      ? P.filter((p) => p.key.includes(q) || String(p.id) === q.replace('#', '')).slice(0, 30)
      : FAVS.map((i) => byId[i]);
    if (pick && !r.some((p) => p.id === pick)) r = [byId[pick], ...r];
    $('#picks').innerHTML =
      r
        .map(
          (p) =>
            `<button data-id="${p.id}" aria-pressed="${p.id === pick}">${spDiv(p.id)}${esc(p.n)}</button>`,
        )
        .join('') || '<div style="grid-column:1/-1;color:var(--soft)">No encontré ese nombre.</div>';
  };
  draw();
  $('#pq').addEventListener('input', draw);
  $('#picks').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    pick = +b.dataset.id;
    $('#picks')
      .querySelectorAll('button')
      .forEach((x) => x.setAttribute('aria-pressed', x === b));
    const s = $('#pSave');
    s.disabled = false;
    s.style.opacity = 1;
    s.textContent = 'Guardar a ' + byId[pick].n;
  });
  $('#mbox')
    .querySelector('.kind')
    .addEventListener('click', (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      kind = b.dataset.k;
      $('#mbox')
        .querySelectorAll('.kind button')
        .forEach((x) => x.setAttribute('aria-pressed', x === b));
    });
  $('#pCancel').onclick = () => {
    closeModal();
  };
  $('#pSave').onclick = async () => {
    if (!pick) return;
    closeModal();
    await addItem({ pid: pick, kind, blob });
  };
}
$('#camIn').addEventListener('change', onPhoto);
$('#fileIn').addEventListener('change', onPhoto);

/* ---------- arranque ---------- */
async function boot() {
  chipsSetup();
  homeSetup();
  setupGames();
  await loadCol();
  $('#loading').hidden = true;
  updateCounts();
  route();
  booted = true;
  addEventListener('hashchange', (e) => {
    if (/#pokemon-/.test(e.newURL) && !/#pokemon-/.test(e.oldURL)) inApp = true;
    else if (!/#pokemon-/.test(e.newURL)) inApp = false;
    route();
  });
  addEventListener('resize', () => {
    if (fxOn) fxSize();
  });
}
