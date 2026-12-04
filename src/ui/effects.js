import { CFG } from '../config.js';
import { $, db, esc, getUser, iso, ls } from '../state/store.js';
import { I, ICO } from './icons.js';
import { isDark } from './theme.js';

const FIC = [
  '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
  '<path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.2" r="3.4"/>',
  '<path d="M12 20s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>',
  '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  '<path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/>',
  '<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  '<rect x="3" y="5.5" width="18" height="13" rx="3"/><path d="M4 8l8 5.5L20 8"/>',
  '<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7.5h6"/>',
  '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5"/>',
  '<rect x="3.5" y="9" width="17" height="11" rx="2"/><path d="M12 9v11M3.5 13h17M12 9c-1-3-4.5-4.5-5-2.5S9 9 12 9zm0 0c1-3 4.5-4.5 5-2.5S15 9 12 9z"/>',
  '<path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 9.5 4.3 4.3 0 0 1 17 18z"/>',
  '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  ICO.star,
  ICO.moon,
  ICO.sun,
  ICO.spark,
];

const BR = [
  '<path d="M17.5 3.5H15a4 4 0 0 0-4 4V10H8v3.5h3V21h3.5v-7.5h2.8l.7-3.5h-3.5V7.5a.8.8 0 0 1 .8-.8h2.2z"/>',
  '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.2 6.8h.01"/>',
  '<path d="M3.5 20.5l1.4-4.3A8.5 8.5 0 1 1 8.2 19.1z"/><path d="M9.5 8.5c0 3 2.5 6 6 6l.8-1.5-1.9-1-.9.8c-.8-.4-1.7-1.2-2.1-2.1l.8-.9-1.1-1.8z"/>',
  '<path d="M21 3.5L2.8 10.6l5.4 2.2L10 19l3-3.6 4.8 3.6z"/><path d="M8.2 12.8L21 3.5"/>',
  '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.3 2.6 2 4.4 5 4.6"/>',
  '<rect x="2.5" y="6" width="19" height="12" rx="4"/><path d="M10 9.5v5l4.5-2.5z"/>',
  '<path d="M4.5 4h4l11 16h-4z"/><path d="M19.5 4L13 11M4.5 20L11 13"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M7 9.5c3.5-1 7-.8 10 1M7.5 12.5c2.8-.8 5.5-.6 8 .8M8 15.4c2.2-.6 4.2-.4 6 .6"/>',
  '<path d="M12 3.5c-4.7 0-8.5 3.4-8.5 7.7 0 2.4 1.2 4.5 3 5.9V20l2.8-1.6c.8.2 1.7.3 2.7.3 4.7 0 8.5-3.4 8.5-7.7S16.7 3.5 12 3.5z"/><path d="M7.5 13.5l3.2-3.5 2.4 2 3.4-2.5"/>',
  '<path d="M12 3.5c-3 0-4.7 2.2-4.7 5v1.6c-.8.3-1.8.5-2.8.6.8.9 1.7 1 2.6 1.2-.5 1-1.4 1.8-2.6 2.2 1.6.5 2.3.9 2.7 1.8.9-.2 1.6-.3 2.3 0 .7.4 1.4 1.1 2.5 1.1s1.8-.7 2.5-1.1c.7-.3 1.4-.2 2.3 0 .4-.9 1.1-1.3 2.7-1.8-1.2-.4-2.1-1.2-2.6-2.2.9-.2 1.8-.3 2.6-1.2-1-.1-2-.3-2.8-.6V8.5c0-2.8-1.7-5-4.7-5z"/>',
  '<circle cx="12" cy="12" r="9"/><path d="M10.5 17.5l1.7-7.2M9 11.5c-.6-2.4 1.2-4 3.2-3.8 2.6.3 3.2 3.3 1.9 5-1 1.3-2.7 1.2-3.2 0"/>',
  '<path d="M4 19V7.5L12 13.5l8-6V19M4 7.5l1.6-1.2L12 11l6.4-4.7L20 7.5"/>',
  '<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><path d="M8 10.5v6M8 7.5h.01M12 16.5v-6M12 13c0-1.5 1-2.5 2.5-2.5s2.5 1 2.5 2.5v3.5"/>',
];

const ALL_ICONS = BR.flatMap((b, i) => [b, FIC[i]]).concat(FIC.slice(BR.length));

function initParticles() {
  const c = $('#fx');
  if (!c) return;
  const x = c.getContext('2d');
  const mo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0;
  let H = 0;
  let D = [];
  let rc = '#FF0A36';
  let kc = '#FF6B81';
  let SA;
  let SB;
  let dk = false;
  let lastKey = '';

  function spr(col, core) {
    const s = document.createElement('canvas');
    s.width = s.height = 64;
    const g = s.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, core);
    r.addColorStop(0.14, core);
    r.addColorStop(0.3, col);
    r.addColorStop(0.62, `${col}44`);
    r.addColorStop(1, `${col}00`);
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return s;
  }

  const css = () => {
    const s = getComputedStyle(document.documentElement);
    rc = s.getPropertyValue('--accent').trim() || rc;
    dk = isDark();
    kc = dk ? '#FFFFFF' : '#FF6B81';
    const key = `${rc}${dk}`;
    if (key !== lastKey) {
      lastKey = key;
      SA = spr(rc, dk ? '#FFFFFF' : rc);
      SB = spr(kc, dk ? '#FFFFFF' : '#FF9AAB');
    }
  };

  const mk = (first) => ({
    x: Math.random() * W,
    y: first ? Math.random() * H : H + 10,
    r: 0.8 + Math.random() * 2.2,
    v: 0.3 + Math.random() * 0.8,
    p: Math.random() * 6.28,
    k: Math.random() < 0.25,
  });

  function size() {
    const r = devicePixelRatio || 1;
    W = innerWidth;
    H = innerHeight;
    c.width = W * r;
    c.height = H * r;
    x.setTransform(r, 0, 0, r, 0, 0);
    D = Array.from({ length: Math.min(90, Math.round((W * H) / 15000)) }, () => mk(true));
  }

  function tick(t) {
    x.clearRect(0, 0, W, H);
    x.globalCompositeOperation = dk ? 'lighter' : 'source-over';
    for (const d of D) {
      if (!mo) d.y -= d.v;
      if (d.y < -10) Object.assign(d, mk(false));
      const tw = 0.75 + 0.25 * Math.sin(t / 380 + d.p * 5);
      x.globalAlpha = (Math.max(0, Math.min(1, d.y / H)) * 0.7 + 0.2) * tw;
      const z = d.r * 10;
      x.drawImage(d.k ? SB : SA, d.x + Math.sin(t / 1200 + d.p) * 12 - z / 2, d.y - z / 2, z, z);
    }
    x.globalAlpha = 1;
    if (!mo) requestAnimationFrame(tick);
  }

  css();
  size();
  addEventListener('resize', size);
  setInterval(css, 500);
  requestAnimationFrame(tick);
}

let icBucket = 0;
function buildIcons() {
  const box = $('#ic');
  if (!box) return;
  const b = innerWidth < 600 ? 1 : innerWidth < 1000 ? 2 : 3;
  if (b === icBucket) return;
  icBucket = b;
  const n = [10, 15, 22][b - 1];
  box.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    const t = 17 + Math.random() * 18;
    d.className = `fi ${['a', 'b', 'c', 'b'][i % 4]}`;
    d.style.cssText = `left:${((((i * 7) % n) + 0.1 + Math.random() * 0.8) / n * 100).toFixed(1)}%;--o:${(0.32 + Math.random() * 0.28).toFixed(2)};--s:calc(clamp(34px,4.6vw,58px)*${(0.8 + Math.random() * 0.45).toFixed(2)});animation-duration:${t.toFixed(1)}s;animation-delay:-${(Math.random() * t).toFixed(1)}s`;
    d.innerHTML = `<i style="animation-duration:${(4 + Math.random() * 4).toFixed(1)}s;animation-delay:-${(Math.random() * 4).toFixed(1)}s"><svg viewBox="0 0 24 24">${ALL_ICONS[(i * 5) % ALL_ICONS.length]}</svg></i>`;
    box.append(d);
  }
}

let musicCtrl = null;
function initMusic() {
  const au = new Audio();
  const box = document.createElement('div');
  const pl = document.createElement('button');
  const ch = document.createElement('label');
  const inp = document.createElement('input');

  let has = !!CFG.music;
  let on = ls.get('musica', 1) !== 0;
  let wait = false;

  au.loop = true;
  au.volume = 0.6;
  if (has) au.src = CFG.music;

  box.id = 'mus';
  pl.type = 'button';
  pl.className = 'btn2';
  ch.className = 'btn2';
  ch.style.cursor = 'pointer';
  ch.innerHTML = `${I('music')} Elegir canción`;
  inp.type = 'file';
  inp.accept = 'audio/*';
  inp.hidden = true;
  ch.append(inp);
  box.append(pl, ch);
  document.body.append(box);

  const upd = () => {
    const p = !au.paused;
    pl.style.display = has ? '' : 'none';
    ch.style.display = CFG.music && has ? 'none' : '';
    pl.innerHTML = `${p ? I('pause') : I('play')} Música${p ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}`;
    pl.classList.toggle('live', p);
    pl.setAttribute('aria-label', p ? 'Pausar música' : 'Reproducir música');
  };

  const go = () => {
    if (!has || !on || !getUser()) return;
    au.play().catch(() => {
      if (wait) return;
      wait = true;
      const unlock = () => {
        wait = false;
        removeEventListener('pointerdown', unlock);
        removeEventListener('keydown', unlock);
        go();
      };
      addEventListener('pointerdown', unlock);
      addEventListener('keydown', unlock);
    });
  };

  au.onplay = au.onpause = upd;
  au.onerror = () => {
    if (CFG.music) {
      has = false;
      upd();
    }
  };

  pl.onclick = () => {
    if (au.paused) {
      on = true;
      ls.set('musica', 1);
      go();
    } else {
      on = false;
      ls.set('musica', 0);
      au.pause();
    }
  };

  inp.onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    au.src = URL.createObjectURL(f);
    has = true;
    on = true;
    ls.set('musica', 1);
    go();
    upd();
  };

  upd();
  return {
    sync(user) {
      box.style.display = user ? 'flex' : 'none';
      if (user) go();
      else au.pause();
    },
  };
}

function initYtm() {
  if (!CFG.ytm) return;
  const a = document.createElement('a');
  a.id = 'ytm';
  a.href = CFG.ytm;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = 'Abrir en YouTube Music';
  a.setAttribute('aria-label', 'Abrir en YouTube Music');
  a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z" fill="currentColor"/></svg>';
  document.body.append(a);
}

function initAssistantLogo() {
  const img = new Image();
  img.onload = () => {
    try {
      const size = 128;
      const src = document.createElement('canvas');
      src.width = img.naturalWidth;
      src.height = img.naturalHeight;
      const sctx = src.getContext('2d');
      sctx.drawImage(img, 0, 0);
      const imgData = sctx.getImageData(0, 0, src.width, src.height);
      const { data, width, height } = imgData;

      let minX = width;
      let maxX = 0;
      let minY = height;
      let maxY = 0;

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const p = (y * width + x) * 4;
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          const val = Math.min(255, Math.round(lum * (data[p + 3] / 255)));
          data[p] = 255;
          data[p + 1] = 255;
          data[p + 2] = 255;
          data[p + 3] = val < 28 ? 0 : Math.min(255, Math.round(((val - 28) / 227) * 255));
          if (data[p + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX <= minX || maxY <= minY) return;
      sctx.putImageData(imgData, 0, 0);

      const sw = maxX - minX + 1;
      const sh = maxY - minY + 1;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const octx = out.getContext('2d');
      const scale = Math.min((size - 8) / sw, (size - 8) / sh);
      const dw = Math.max(1, Math.round(sw * scale));
      const dh = Math.max(1, Math.round(sh * scale));
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(src, minX, minY, sw, sh, (size - dw) / 2, (size - dh) / 2, dw, dh);

      const url = out.toDataURL('image/png');
      document.documentElement.style.setProperty('--ast-logo-mask', `url("${url}")`);
    } catch {}
  };
  img.src = '/assets/aistudio/image_96f8ff46.png';
}

function initAssistant() {
  initAssistantLogo();

  const btn = document.createElement('button');
  btn.id = 'ast-btn';
  btn.type = 'button';
  btn.title = 'Venom';
  btn.setAttribute('aria-label', 'Abrir Venom');
  btn.innerHTML = '<span class="ast-logo" aria-hidden="true"></span>';

  const panel = document.createElement('section');
  panel.id = 'ast-panel';
  panel.setAttribute('aria-label', 'Venom');
  panel.innerHTML = `<div class="ast-hd">
      <h2><span class="ast-logo" aria-hidden="true"></span> Venom</h2>
      <div class="ast-acts">
        <button type="button" class="btn2 icon-btn" id="ast-clr" title="Nueva conversación" aria-label="Nueva conversación">${I('trash')}</button>
        <button type="button" class="btn2 icon-btn" id="ast-x" title="Cerrar" aria-label="Cerrar Venom">${I('close')}</button>
      </div>
    </div>
    <div class="ast-log" id="ast-log"></div>
    <p class="err" id="ast-err" role="alert" style="margin:0 .9rem .3rem"></p>
    <form class="ast-ft" id="ast-form">
      <textarea class="inp" id="ast-in" rows="1" placeholder="Escríbeme cuando quieras…"></textarea>
      <button class="btn" id="ast-go" aria-label="Enviar">${I('send')}</button>
    </form>`;

  document.body.append(btn, panel);

  const log = panel.querySelector('#ast-log');
  const errEl = panel.querySelector('#ast-err');
  const formEl = panel.querySelector('#ast-form');
  const inp = panel.querySelector('#ast-in');
  const goBtn = panel.querySelector('#ast-go');
  const SUGGESTIONS = [
    '¿Qué planes tengo pronto?',
    'Dame una idea para escribir en mi diario',
    'Ayúdame a organizar mi día',
  ];

  let msgs = (ls.get('r:ast', []) || []).filter((m) => m && typeof m.text === 'string' && m.text.trim());
  ls.set('r:ast', msgs);
  let busy = false;

  const render = () => {
    if (!msgs.length) {
      log.innerHTML = `<div class="ast-empty">
        <p style="margin:0;color:var(--ink)">Hola, Romina. Soy Venom, y estoy aquí cuando necesites ordenar ideas, planear tu día o inspirarte.</p>
        <div class="ast-sug">${SUGGESTIONS.map((s) => `<button type="button" class="btn2" data-sg="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      </div>`;
    } else {
      log.innerHTML =
        msgs.map((m) => `<div class="ast-m ${m.role === 'user' ? 'u' : 'a'}">${esc(m.text)}</div>`).join('') +
        (busy ? '<div class="ast-m a soft">Pensando…</div>' : '');
    }
    log.scrollTop = log.scrollHeight;
  };

  const toggle = (force) => {
    const open = typeof force === 'boolean' ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    btn.classList.toggle('on', open);
    if (open) {
      render();
      setTimeout(() => inp.focus(), 60);
    }
  };

  async function gatherContext() {
    const u = getUser();
    const ctx = { today: iso(new Date()), signedIn: !!u };
    if (!u) return ctx;
    try {
      const [ev, jr, nt] = await Promise.all([
        db.list('calendar_events', 'event_date').catch(() => []),
        db.list('journal_entries', 'entry_date').catch(() => []),
        db.list('personal_items', 'created_at').catch(() => []),
      ]);
      ctx.events = ev
        .filter((e) => e.status === 'pendiente')
        .slice(0, 8)
        .map(({ title, event_date, category, status }) => ({ title, event_date, category, status }));
      ctx.journal = jr.slice(0, 5).map(({ title, entry_date, mood }) => ({ title, entry_date, mood }));
      ctx.notes = nt
        .filter((n) => n.status === 'pendiente')
        .slice(0, 8)
        .map(({ title, category, status }) => ({ title, category, status }));
    } catch {}
    return ctx;
  }

  async function send(text) {
    const t = String(text || '').trim();
    if (!t || busy) return;
    errEl.textContent = '';
    msgs.push({ role: 'user', text: t });
    ls.set('r:ast', msgs.slice(-30));
    inp.value = '';
    inp.style.height = 'auto';
    busy = true;
    goBtn.disabled = true;
    render();
    try {
      const context = await gatherContext();
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: msgs.slice(-20), context }),
      });
      const raw = await res.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {}
      if (!res.ok) throw new Error(data.error || `Error del servidor (${res.status}).`);
      const reply = typeof data.reply === 'string' ? data.reply.trim() : '';
      if (!reply) throw new Error(data.error || 'No se recibió una respuesta válida de Venom.');
      msgs.push({ role: 'model', text: reply });
      ls.set('r:ast', msgs.slice(-30));
    } catch (e) {
      if (msgs.length && msgs[msgs.length - 1]?.role === 'user') {
        msgs.pop();
        ls.set('r:ast', msgs.slice(-30));
      }
      if (!inp.value) inp.value = t;
      errEl.textContent = e.message || 'Ocurrió un error al consultar a Venom.';
    } finally {
      busy = false;
      goBtn.disabled = false;
      render();
    }
  }

  btn.onclick = () => toggle();
  panel.querySelector('#ast-x').onclick = () => toggle(false);
  panel.querySelector('#ast-clr').onclick = () => {
    if (busy) return;
    msgs = [];
    ls.set('r:ast', []);
    errEl.textContent = '';
    render();
  };
  log.onclick = (e) => {
    const b = e.target.closest('[data-sg]');
    if (b) send(b.dataset.sg);
  };
  formEl.onsubmit = (e) => {
    e.preventDefault();
    send(inp.value);
  };
  inp.oninput = () => {
    inp.style.height = 'auto';
    inp.style.height = `${Math.min(100, inp.scrollHeight)}px`;
  };
  inp.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send(inp.value);
    }
  };
  render();
}

function initIronCursor() {
  const img = new Image();
  img.onload = () => {
    try {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (!w || !h) return;

      const src = document.createElement('canvas');
      src.width = w;
      src.height = h;
      const sctx = src.getContext('2d');
      sctx.drawImage(img, 0, 0);
      const { data } = sctx.getImageData(0, 0, w, h);

      const sliceSprite = (xStart, xEnd, size, findTip) => {
        let minX = xEnd;
        let maxX = xStart;
        let minY = h;
        let maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = xStart; x < xEnd; x++) {
            if (data[(y * w + x) * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX <= minX || maxY <= minY) return null;

        const sw = maxX - minX + 1;
        const sh = maxY - minY + 1;
        const scale = Math.min((size - 2) / sw, (size - 2) / sh);
        const dw = Math.max(1, Math.round(sw * scale));
        const dh = Math.max(1, Math.round(sh * scale));
        const dx = Math.floor((size - dw) / 2);
        const dy = Math.floor((size - dh) / 2);

        const out = document.createElement('canvas');
        out.width = size;
        out.height = size;
        const octx = out.getContext('2d');
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.drawImage(src, minX, minY, sw, sh, dx, dy, dw, dh);

        let hx = Math.floor(size / 2);
        let hy = Math.floor(size / 2);
        if (findTip) {
          const scaled = octx.getImageData(0, 0, size, size).data;
          let bestScore = Infinity;
          for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
              if (scaled[(y * size + x) * 4 + 3] > 50) {
                const score = x + y;
                if (score < bestScore) {
                  bestScore = score;
                  hx = x;
                  hy = y;
                }
              }
            }
          }
        }

        return { url: out.toDataURL('image/png'), hx, hy };
      };

      const mid = Math.floor(w / 2);
      const pointerSprite = sliceSprite(0, mid, 38, true);
      const defaultSprite = sliceSprite(mid, w, 34, false);

      const rootStyle = document.documentElement.style;
      if (defaultSprite) {
        rootStyle.setProperty(
          '--iron-cursor',
          `url("${defaultSprite.url}") ${defaultSprite.hx} ${defaultSprite.hy}, auto`
        );
      }
      if (pointerSprite) {
        rootStyle.setProperty(
          '--iron-pointer',
          `url("${pointerSprite.url}") ${pointerSprite.hx} ${pointerSprite.hy}, pointer`
        );
      }
    } catch {}
  };
  img.src = '/assets/aistudio/image_2414e91c.png';
}

function initIronChibi() {
  const wrap = document.createElement('button');
  wrap.id = 'im-chibi';
  wrap.type = 'button';
  wrap.title = 'Iron Man chibi';
  wrap.setAttribute('aria-label', 'Saludar a tu mascotita Iron Man chibi');

  const bubble = document.createElement('span');
  bubble.className = 'chibi-bubble';
  bubble.id = 'im-chibi-msg';
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-live', 'polite');

  const body = document.createElement('span');
  body.className = 'chibi-body';

  const legsLayer = document.createElement('span');
  legsLayer.className = 'chibi-part chibi-legs';
  const legsImg = document.createElement('img');
  legsImg.alt = '';
  const jet = document.createElement('span');
  jet.className = 'chibi-jet';
  jet.setAttribute('aria-hidden', 'true');
  legsLayer.append(legsImg, jet);

  const torsoLayer = document.createElement('span');
  torsoLayer.className = 'chibi-part chibi-torso';
  const torsoImg = document.createElement('img');
  torsoImg.alt = '';
  const reactor = document.createElement('span');
  reactor.className = 'chibi-reactor';
  reactor.setAttribute('aria-hidden', 'true');
  torsoLayer.append(torsoImg, reactor);

  const headLayer = document.createElement('span');
  headLayer.className = 'chibi-part chibi-head';
  const headImg = document.createElement('img');
  headImg.alt = 'Mascota Iron Man chibi';
  const eyeL = document.createElement('span');
  eyeL.className = 'chibi-eye l';
  eyeL.setAttribute('aria-hidden', 'true');
  const eyeR = document.createElement('span');
  eyeR.className = 'chibi-eye r';
  eyeR.setAttribute('aria-hidden', 'true');
  headLayer.append(headImg, eyeL, eyeR);

  body.append(legsLayer, torsoLayer, headLayer);
  wrap.append(bubble, body);
  document.body.append(wrap);

  const img = new Image();
  img.onload = () => {
    try {
      const targetW = 280;
      const targetH = Math.max(1, Math.round(img.naturalHeight * (targetW / img.naturalWidth)));
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const imgData = ctx.getImageData(0, 0, targetW, targetH);
      const d = imgData.data;
      const total = targetW * targetH;
      const visited = new Uint8Array(total);
      const removed = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const isBg = (idx) => {
        const p = idx * 4;
        const r = d[p];
        const g = d[p + 1];
        const b = d[p + 2];
        const min = Math.min(r, g, b);
        const max = Math.max(r, g, b);
        return min > 206 && max - min < 36;
      };

      const push = (idx) => {
        if (visited[idx] || !isBg(idx)) return;
        visited[idx] = 1;
        removed[idx] = 1;
        queue[tail++] = idx;
      };

      for (let x = 0; x < targetW; x++) {
        push(x);
        push((targetH - 1) * targetW + x);
      }
      for (let y = 1; y < targetH - 1; y++) {
        push(y * targetW);
        push(y * targetW + targetW - 1);
      }

      while (head < tail) {
        const cur = queue[head++];
        const x = cur % targetW;
        const y = (cur - x) / targetW;
        if (x > 0) push(cur - 1);
        if (x + 1 < targetW) push(cur + 1);
        if (y > 0) push(cur - targetW);
        if (y + 1 < targetH) push(cur + targetW);
      }

      let minX = targetW;
      let maxX = 0;
      let minY = targetH;
      let maxY = 0;

      for (let y = 0; y < targetH; y++) {
        for (let x = 0; x < targetW; x++) {
          const idx = y * targetW + x;
          const p = idx * 4;
          if (removed[idx]) {
            d[p + 3] = 0;
          } else {
            const nearRemoved =
              (x > 0 && removed[idx - 1]) ||
              (x + 1 < targetW && removed[idx + 1]) ||
              (y > 0 && removed[idx - targetW]) ||
              (y + 1 < targetH && removed[idx + targetW]);
            if (nearRemoved) {
              const lum = (d[p] + d[p + 1] + d[p + 2]) / 3;
              if (lum > 185) {
                d[p + 3] = Math.max(0, Math.round(255 * (1 - (lum - 185) / 70)));
              }
            }
            if (d[p + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
      }

      ctx.putImageData(imgData, 0, 0);

      const cw = maxX > minX ? maxX - minX + 1 : targetW;
      const ch = maxY > minY ? maxY - minY + 1 : targetH;
      const ox = maxX > minX ? minX : 0;
      const oy = maxY > minY ? minY : 0;

      const cropped = document.createElement('canvas');
      cropped.width = cw;
      cropped.height = ch;
      const cctx = cropped.getContext('2d');
      cctx.drawImage(c, ox, oy, cw, ch, 0, 0, cw, ch);
      const baseData = cctx.getImageData(0, 0, cw, ch);

      body.style.setProperty('--chibi-ratio', (cw / ch).toFixed(4));

      const toPct = (rx, ry) => ({
        x: (((rx * targetW - ox) / cw) * 100).toFixed(1),
        y: (((ry * targetH - oy) / ch) * 100).toFixed(1),
      });
      const pEyeL = toPct(0.195, 0.278);
      const pEyeR = toPct(0.465, 0.258);
      const pArc = toPct(0.397, 0.445);

      eyeL.style.left = `${pEyeL.x}%`;
      eyeL.style.top = `${pEyeL.y}%`;
      eyeL.style.transform = 'translate(-50%, -50%) rotate(8deg)';
      eyeR.style.left = `${pEyeR.x}%`;
      eyeR.style.top = `${pEyeR.y}%`;
      eyeR.style.transform = 'translate(-50%, -50%) rotate(-9deg)';
      reactor.style.left = `${pArc.x}%`;
      reactor.style.top = `${pArc.y}%`;

      const neckY = Math.round(ch * 0.365);
      const waistY = Math.round(ch * 0.565);
      const pad = 7;

      const makeSlice = (weightFn) => {
        const sc = document.createElement('canvas');
        sc.width = cw;
        sc.height = ch;
        const sctx = sc.getContext('2d');
        const out = sctx.createImageData(cw, ch);
        const src = baseData.data;
        const dst = out.data;
        for (let y = 0; y < ch; y++) {
          const w = weightFn(y);
          if (w <= 0) continue;
          const rowStart = y * cw * 4;
          for (let x = 0; x < cw; x++) {
            const p = rowStart + x * 4;
            dst[p] = src[p];
            dst[p + 1] = src[p + 1];
            dst[p + 2] = src[p + 2];
            dst[p + 3] = Math.round(src[p + 3] * w);
          }
        }
        sctx.putImageData(out, 0, 0);
        return sc.toDataURL('image/png');
      };

      const smooth = (t) => Math.max(0, Math.min(1, t));
      headImg.src = makeSlice((y) => (y <= neckY - pad ? 1 : y >= neckY + pad ? 0 : smooth(1 - (y - (neckY - pad)) / (pad * 2))));
      torsoImg.src = makeSlice((y) => {
        const topW = y >= neckY + pad ? 1 : y <= neckY - pad ? 0 : smooth((y - (neckY - pad)) / (pad * 2));
        const botW = y <= waistY - pad ? 1 : y >= waistY + pad ? 0 : smooth(1 - (y - (waistY - pad)) / (pad * 2));
        return Math.min(topW, botW);
      });
      legsImg.src = makeSlice((y) => (y >= waistY + pad ? 1 : y <= waistY - pad ? 0 : smooth((y - (waistY - pad)) / (pad * 2))));

      body.classList.add('ready');
    } catch {
      headImg.src = '/assets/aistudio/image_ab5e6d91.png';
      body.classList.add('ready');
    }
  };
  img.src = '/assets/aistudio/image_ab5e6d91.png';

  const PHRASES = [
    '¡Armadura lista para tu día, Romina!',
    'Reactor Arc al 100%. Hoy será un gran día.',
    'Modo vuelo activado. ¡A recorrer todo tu espacio!',
    'Recuerda tomar agüita y descansar un poquito.',
    'Tu espacio brilla más que el traje Mark 85.',
  ];
  let phraseIdx = 0;
  let hideTimer = null;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const getBounds = () => {
    const bw = Math.max(46, wrap.offsetWidth || 54);
    const bh = Math.max(76, wrap.offsetHeight || 110);
    const pad = 18;
    return {
      minX: pad,
      maxX: Math.max(pad, innerWidth - bw - pad),
      minY: pad,
      maxY: Math.max(pad, innerHeight - bh - pad),
      bw,
      bh,
    };
  };

  let { maxX, maxY } = getBounds();
  let x = Math.max(18, maxX - 54);
  let y = Math.max(18, maxY - 12);
  let vx = 0;
  let vy = 0;
  let tx = x;
  let ty = y;
  let facing = 1;
  let hovered = false;
  let pauseUntil = 0;
  let boostUntil = 0;
  let spinEnd = 0;
  let lastSpark = 0;
  let legPhase = 0;

  const pickTarget = (farFromCurrent = false) => {
    const b = getBounds();
    let nx = b.minX + Math.random() * (b.maxX - b.minX);
    let ny = b.minY + Math.random() * (b.maxY - b.minY);
    if (farFromCurrent && b.maxX - b.minX > 120) {
      for (let i = 0; i < 4; i++) {
        const candX = b.minX + Math.random() * (b.maxX - b.minX);
        const candY = b.minY + Math.random() * (b.maxY - b.minY);
        if (Math.hypot(candX - x, candY - y) > Math.min(innerWidth, innerHeight) * 0.35) {
          nx = candX;
          ny = candY;
          break;
        }
      }
    }
    tx = nx;
    ty = ny;
  };

  const spawnSpark = (sx, sy, spread = 1) => {
    if (reducedMotion || document.hidden) return;
    const s = document.createElement('span');
    s.className = 'chibi-spark';
    const dx = (Math.random() - 0.5) * 28 * spread;
    const dy = (14 + Math.random() * 20) * spread;
    s.style.left = `${sx.toFixed(1)}px`;
    s.style.top = `${sy.toFixed(1)}px`;
    s.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    s.style.setProperty('--dy', `${dy.toFixed(1)}px`);
    document.body.append(s);
    setTimeout(() => s.remove(), 560);
  };

  const spawnRing = (rx, ry) => {
    if (reducedMotion || document.hidden) return;
    const r = document.createElement('span');
    r.className = 'chibi-ring';
    r.style.left = `${rx.toFixed(1)}px`;
    r.style.top = `${ry.toFixed(1)}px`;
    document.body.append(r);
    setTimeout(() => r.remove(), 560);
  };

  const updateBubblePlacement = () => {
    const b = getBounds();
    bubble.classList.toggle('align-l', x < innerWidth * 0.45);
    bubble.classList.toggle('flip-y', y < 120 && y < b.maxY - 60);
  };

  wrap.onmouseenter = () => {
    hovered = true;
  };
  wrap.onmouseleave = () => {
    hovered = false;
  };

  wrap.onclick = () => {
    wrap.classList.remove('hop');
    void wrap.offsetWidth;
    wrap.classList.add('hop');
    updateBubblePlacement();
    bubble.textContent = PHRASES[phraseIdx % PHRASES.length];
    phraseIdx += 1;
    bubble.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => bubble.classList.remove('show'), 4200);

    if (!reducedMotion) {
      const b = getBounds();
      spawnRing(x + b.bw * 0.5, y + b.bh * 0.55);
      for (let i = 0; i < 7; i++) {
        spawnSpark(x + b.bw * 0.5, y + b.bh - 4, 1.7);
      }
      const now = performance.now();
      boostUntil = now + 1500;
      spinEnd = now + 520;
      pauseUntil = 0;
      pickTarget(true);
    }
  };

  if (!reducedMotion) {
    setTimeout(() => pickTarget(true), 450);

    addEventListener('resize', () => {
      const b = getBounds();
      x = Math.min(Math.max(x, b.minX), b.maxX);
      y = Math.min(Math.max(y, b.minY), b.maxY);
      tx = Math.min(Math.max(tx, b.minX), b.maxX);
      ty = Math.min(Math.max(ty, b.minY), b.maxY);
    });

    let prevT = performance.now();
    const tick = (t) => {
      const dt = Math.min(34, Math.max(8, t - prevT)) / 16.667;
      prevT = t;
      const b = getBounds();

      const dx = tx - x;
      const dy = ty - y;
      const dist = Math.hypot(dx, dy);

      if (hovered) {
        vx *= Math.pow(0.82, dt);
        vy *= Math.pow(0.82, dt);
      } else if (t < pauseUntil) {
        vx *= Math.pow(0.88, dt);
        vy *= Math.pow(0.88, dt);
      } else if (dist < 22) {
        pauseUntil = t + 900 + Math.random() * 1400;
        if (Math.random() < 0.25) spinEnd = t + 500;
        pickTarget(true);
      } else {
        const boosting = t < boostUntil;
        const maxSpeed = boosting ? 4.5 : 2.4;
        const desiredVx = (dx / dist) * maxSpeed;
        const desiredVy = (dy / dist) * maxSpeed;
        const steer = boosting ? 0.085 : 0.048;
        vx += (desiredVx - vx) * steer * dt;
        vy += (desiredVy - vy) * steer * dt;
      }

      x += vx * dt;
      y += vy * dt;

      if (x < b.minX) { x = b.minX; vx = Math.abs(vx) * 0.65; }
      if (x > b.maxX) { x = b.maxX; vx = -Math.abs(vx) * 0.65; }
      if (y < b.minY) { y = b.minY; vy = Math.abs(vy) * 0.65; }
      if (y > b.maxY) { y = b.maxY; vy = -Math.abs(vy) * 0.65; }

      const speed = Math.hypot(vx, vy);
      const isFlying = speed > 0.35;
      wrap.classList.toggle('flying', isFlying);

      if (Math.abs(vx) > 0.16) {
        facing = vx > 0 ? -1 : 1;
      }

      const hoverY = Math.sin(t * 0.005) * 6.5;
      const tilt = Math.max(-18, Math.min(18, vx * 5.2));
      const spinProgress = t < spinEnd ? 1 - (spinEnd - t) / 520 : 0;
      const spinDeg = spinProgress > 0 ? Math.sin(spinProgress * Math.PI * 0.5) * 360 * -facing : 0;

      legPhase += dt * (isFlying ? 0.22 : 0.08);
      const legKick = isFlying
        ? Math.min(18, speed * 5.2) + Math.sin(legPhase) * 4.5
        : Math.sin(legPhase) * 3.5;
      legsLayer.style.transform = `rotate(${legKick.toFixed(1)}deg)`;

      const stretchY = isFlying ? 1 + Math.min(0.05, speed * 0.012) : 1 + Math.sin(t * 0.005) * 0.018;
      const stretchX = 2 - stretchY;

      wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + hoverY).toFixed(1)}px, 0)`;
      body.style.transform = `rotate(${(tilt + spinDeg).toFixed(1)}deg) scaleX(${(facing * stretchX).toFixed(3)}) scaleY(${stretchY.toFixed(3)})`;
      updateBubblePlacement();

      if (isFlying && t - lastSpark > (t < boostUntil ? 50 : 105)) {
        lastSpark = t;
        spawnSpark(x + b.bw * 0.5, y + hoverY + b.bh - 6, t < boostUntil ? 1.35 : 0.95);
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }
}

export function initEffects() {
  initParticles();
  buildIcons();
  addEventListener('resize', buildIcons);
  musicCtrl = initMusic();
  initYtm();
  initAssistant();
  initIronCursor();
  initIronChibi();
}

export function syncEffects(user) {
  musicCtrl?.sync(user);
}
