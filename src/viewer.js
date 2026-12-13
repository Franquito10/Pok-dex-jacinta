import * as T from '../vendor/three.module.min.js';
import { portrait } from './figures.js?v=hd2';

// El relieve usa la silueta local. La cámara se limita al frente de la ilustración.
async function relief(id, shiny) {
  const img = new Image();
  const { url, col, row, cols, rows } = portrait(id, shiny);
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  const width = img.naturalWidth / cols;
  const height = img.naturalHeight / rows;
  c.width = width;
  c.height = height;
  c.getContext('2d').drawImage(img, col * width, row * height, width, height, 0, 0, width, height);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;

  // Las distancias al borde en ocho direcciones redondean las zonas anchas.
  const n = 128,
    grid = document.createElement('canvas');
  grid.width = grid.height = n;
  const g = grid.getContext('2d');
  g.drawImage(c, 0, 0, n, n);
  const data = g.getImageData(0, 0, n, n).data,
    d = new Float32Array(n * n);
  for (let y = 1; y < n - 1; y++)
    for (let x = 1; x < n - 1; x++) {
      const k = y * n + x;
      if (data[4 * k + 3] > 80)
        d[k] = Math.min(d[k - 1] + 1, d[k - n] + 1, d[k - n - 1] + 1.414, d[k - n + 1] + 1.414);
    }
  for (let k = n * (n - 1) - 1; k > n; k--)
    if (d[k]) d[k] = Math.min(d[k], d[k + 1] + 1, d[k + n] + 1, d[k + n + 1] + 1.414, d[k + n - 1] + 1.414);
  const geom = new T.PlaneGeometry(2, 2, n - 1, n - 1);
  for (let k = 0; k < d.length; k++) {
    const depth = (d[k] * 4 + (d[k - 1] || 0) + (d[k + 1] || 0) + (d[k - n] || 0) + (d[k + n] || 0)) / 8;
    geom.attributes.position.setZ(k, Math.sqrt(depth) * 0.074 - 0.16);
  }
  // La ilustración ya tiene su iluminación y sus colores. Conservarlos al inclinarla.
  const mat = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.025,
    side: T.DoubleSide,
  });
  return { root: new T.Mesh(geom, mat), textures: [texture], yaw: 0 };
}
function dispose(actor) {
  if (!actor) return;
  actor.root.traverse((o) => {
    if (!o.geometry) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) m.dispose();
  });
  for (const t of actor.textures) t.dispose();
}
const clamp = T.MathUtils.clamp;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Reutilizar el contexto cuando cambia el Pokémon o la variante shiny.
let renderer;
function getRenderer() {
  if (!renderer) {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const context = canvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
      powerPreference: 'low-power',
    });
    if (!context) throw Error('WebGL2');
    renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  }
  return renderer;
}

export async function mount({ host, id, shiny, tap, signal, fallback }) {
  if (signal.aborted) return;
  let actor;
  try {
    const engine = getRenderer();
    actor = await relief(id, shiny);
    if (signal.aborted) {
      dispose(actor);
      return;
    }
    const scene = new T.Scene(),
      canvas = engine.domElement;
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 32);
    camera.position.set(0, 0, 8);
    const pivot = new T.Group();
    scene.add(pivot);
    pivot.add(actor.root);
    const span = 2.24;
    const view = host.closest('.model-stage');
    let yaw = actor.yaw,
      pitch = 0,
      target = yaw,
      targetPitch = pitch,
      dragging = false,
      moved = false;
    let raf = 0,
      visible = true,
      last = 0,
      time = 0,
      launch = -10,
      actions = 0,
      active = false;
    const shadow = view.querySelector('.floor-shadow');
    function resize() {
      if (signal.aborted) return;
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(devicePixelRatio || 1, 2, 930 / Math.max(w, h));
      engine.setSize(Math.round(w * scale), Math.round(h * scale), false);
      const half = span / 2;
      camera.left = -half * Math.max(1, w / h);
      camera.right = -camera.left;
      camera.top = half * Math.max(1, h / w);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }
    function render(stamp, force = false) {
      if (signal.aborted || !visible || document.hidden) return;
      const step = last ? Math.min(0.06, (stamp - last) / 1000) : 0;
      if (!force && step < (dragging || active ? 1 / 65 : 1 / 32)) return;
      last = stamp;
      time += step;
      const motion = !reduced.matches,
        k = motion ? 1 - Math.exp(-step * (dragging ? 27 : 12)) : 1;
      yaw += (target - yaw) * k;
      pitch += (targetPitch - pitch) * k;
      const u = clamp((time - launch) / 0.93, 0, 1);
      const h = motion ? 4 * u * (1 - u) : 0;
      const air = motion ? Math.sin(u * Math.PI) : 0;
      const t = motion ? time : 0;
      active = h > 0 || Math.abs(target - yaw) > 0.001;
      const drift = dragging || moved ? 0 : Math.sin(t * 1.27) * 0.12;
      pivot.rotation.y = yaw + drift;
      pivot.rotation.x = pitch + Math.sin(t * 1.74) * 0.016;
      pivot.rotation.z = air * (actions % 2 === 0 ? 0.118 : -0.104);
      const breathing = Math.sin(t * 2.6) * 0.012;
      pivot.scale.set(1 - breathing * 0.3, 1 + breathing, 1);
      // Un poco de distancia adicional al saltar deja margen para las orejas.
      pivot.scale.multiplyScalar(1 - 0.075 * h);
      pivot.position.set(0, span * (h * 0.057 + breathing * 0.38), 0);
      if (shadow) shadow.style.transform = 'translateX(-50%) scale(' + (1 - h * 0.33 - breathing * 2) + ')';
      engine.render(scene, camera);
      if (!view.classList.contains('rendered')) view.classList.add('rendered');
    }
    function loop(stamp) {
      raf = 0;
      if (signal.aborted || !visible || document.hidden) return;
      render(stamp);
      if (!reduced.matches) raf = requestAnimationFrame(loop);
    }
    function resume() {
      if (!raf && visible && !document.hidden && !signal.aborted) {
        last = 0;
        render(performance.now(), true);
        if (!reduced.matches) raf = requestAnimationFrame(loop);
      }
    }
    function redraw() {
      if (reduced.matches) render(performance.now(), true);
    }
    function act() {
      actions++;
      launch = time;
      tap();
    }
    function listen(node, event, fn) {
      node.addEventListener(event, fn, { signal });
    }
    let startX, startY, base, basePitch, pointer;
    listen(host, 'pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      host.setPointerCapture(pointer);
      startX = e.clientX;
      startY = e.clientY;
      base = target;
      basePitch = targetPitch;
      dragging = true;
    });
    listen(host, 'pointermove', (e) => {
      if (!dragging || pointer !== e.pointerId) return;
      const dx = (e.clientX - startX) / host.clientWidth;
      const dy = (e.clientY - startY) / host.clientHeight;
      if (Math.abs(dx) + Math.abs(dy) > 0.015) {
        moved = true;
        view.classList.add('turned');
      }
      target = clamp(base + dx * 2, -0.62, 0.62);
      targetPitch = clamp(basePitch + dy * 1.7, -0.31, 0.45);
      redraw();
    });
    listen(host, 'pointercancel', () => {
      dragging = false;
    });
    listen(host, 'pointerup', (e) => {
      if (pointer !== e.pointerId || !dragging) return;
      dragging = false;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) < 9) act();
    });
    listen(host, 'click', (e) => {
      if (!e.detail) act();
    });
    listen(host, 'keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Home') reset();
      else {
        moved = true;
        view.classList.add('turned');
        target += (e.key === 'ArrowLeft' ? -1 : 1) * 0.39;
        target = clamp(target, -0.62, 0.62);
      }
      redraw();
    });
    function reset() {
      target = 0;
      targetPitch = 0;
      moved = false;
      view.classList.remove('turned');
      redraw();
    }
    listen(view.querySelector('[data-center]'), 'click', reset);
    listen(canvas, 'webglcontextlost', () => {
      fallback();
    });
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) resume();
    });
    const ro = new ResizeObserver(() => {
      resize();
      redraw();
    });
    observer.observe(host);
    ro.observe(host);
    listen(document, 'visibilitychange', resume);
    listen(reduced, 'change', resume);
    signal.addEventListener(
      'abort',
      () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        observer.disconnect();
        canvas.remove();
        view.classList.remove('rendered');
        dispose(actor);
        engine.renderLists.dispose();
      },
      { once: true },
    );
    host.append(canvas);
    resize();
    resume();
  } catch (error) {
    if (!signal.aborted) {
      if (actor && !host.querySelector('canvas')) dispose(actor);
      fallback();
    }
  }
}
