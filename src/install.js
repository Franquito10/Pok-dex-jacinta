const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const ipad =
  /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const guide = document.querySelector('#installGuide');
if (!installed && (ipad || /iPhone|iPod/.test(navigator.userAgent))) {
  document.querySelector('#installTitle').textContent =
    'Cómo instalar la Pokédex en tu ' + (ipad ? 'iPad' : 'iPhone');
  guide.hidden = false;
}

const bar = document.querySelector('#offlineStatus');
const text = document.querySelector('#offlineText');
const progress = document.querySelector('#offlineProgress');
const retry = document.querySelector('#offlineRetry');
const ready = document.querySelector('#offlineReady');
let timer;
let saving = false;

function show(state, count, total) {
  clearTimeout(timer);
  const done = state === 'ready';
  ready.hidden = !done;
  retry.hidden = state !== 'partial';
  progress.hidden = state !== 'saving';
  bar.dataset.state = state;
  if (done && !saving && bar.hidden) return;
  bar.hidden = false;
  if (done) {
    saving = false;
    text.textContent = '✓ Lista para jugar sin conexión';
    timer = setTimeout(() => {
      bar.hidden = true;
    }, 6500);
  } else if (state === 'partial') {
    text.textContent = 'Descarga incompleta. Revisá la conexión y el espacio libre.';
  } else {
    saving = true;
    progress.max = total;
    progress.value = count;
    text.textContent = 'Guardando para jugar sin conexión · ' + Math.floor((100 * count) / total) + ' %';
    timer = setTimeout(() => show('partial'), 60000);
  }
}

async function connect() {
  if (!('serviceWorker' in navigator)) {
    if (installed) {
      bar.hidden = false;
      text.textContent = 'Este dispositivo necesita conexión para jugar.';
    }
    return;
  }
  const sw = navigator.serviceWorker;
  async function register() {
    try {
      // Una app que ya arrancó desde su copia local puede estar en modo avión.
      if (installed && sw.controller) {
        sw.controller.postMessage('prepare-catalog');
        return;
      }
      await sw.register('./sw.js', { updateViaCache: 'none' });
      if (!installed) return;
      const registration = await sw.ready;
      registration.active.postMessage('prepare-catalog');
    } catch {
      if (installed) show('partial');
    }
  }
  if (installed) {
    sw.addEventListener('message', ({ data }) => {
      if (data?.type === 'catalog') show(data.state, data.count, data.total);
    });
    retry.onclick = () => {
      retry.hidden = true;
      text.textContent = 'Reanudando la descarga…';
      timer = setTimeout(() => show('partial'), 60000);
      register();
    };
    addEventListener('online', () => {
      if (!retry.hidden) retry.click();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && (saving || !retry.hidden)) register();
    });
    timer = setTimeout(() => show('partial'), 60000);
  }
  await register();
}

addEventListener('load', connect, { once: true });
