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

  let refreshCss = null;

  const css = () => {
    const isSup = Boolean(document.body?.classList.contains('sup-theme'));
    const targetEl = isSup && document.body ? document.body : document.documentElement;
    const s = getComputedStyle(targetEl);
    rc = s.getPropertyValue('--accent').trim() || (isSup ? '#FF6B00' : rc);
    dk = isDark();
    kc = isSup ? (dk ? '#FFFFFF' : '#141418') : (dk ? '#FFFFFF' : '#FF6B81');
    const key = `${rc}|${dk}|${isSup}`;
    if (key !== lastKey) {
      lastKey = key;
      SA = spr(rc, dk ? '#FFFFFF' : rc);
      SB = spr(kc, dk ? '#FFFFFF' : isSup ? '#141418' : '#FF9AAB');
    }
  };
  refreshCss = css;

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
  new MutationObserver(css).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(css).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  setInterval(css, 500);
  requestAnimationFrame(tick);
  return refreshCss;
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

function initSupportWatermark() {
  const img = new Image();
  img.onload = () => {
    try {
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
          const peak = Math.max(data[p], data[p + 1], data[p + 2]);
          const lum = (data[p] + data[p + 1] + data[p + 2]) / 3;
          const val = Math.min(255, Math.round((peak * 0.65 + lum * 0.35) * (data[p + 3] / 255)));
          const alpha = val <= 16 ? 0 : Math.min(255, Math.round(Math.pow((val - 16) / 239, 0.82) * 255));
          data[p] = 255;
          data[p + 1] = 255;
          data[p + 2] = 255;
          data[p + 3] = alpha;
          if (alpha > 18) {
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
      const targetW = Math.min(960, sw);
      const targetH = Math.max(1, Math.round((sh / sw) * targetW));
      const out = document.createElement('canvas');
      out.width = targetW;
      out.height = targetH;
      const octx = out.getContext('2d');
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'high';
      octx.drawImage(src, minX, minY, sw, sh, 0, 0, targetW, targetH);

      const url = out.toDataURL('image/png');
      document.documentElement.style.setProperty('--sup-wm-mask', `url("${url}")`);
      document.documentElement.style.setProperty('--sup-wm-ratio', (sw / sh).toFixed(4));
    } catch {}
  };
  img.src = '/assets/aistudio/image_558f4c4f.png';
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

function sliceCursorSheet(srcUrl, cursorVar, pointerVar) {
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
          cursorVar,
          `url("${defaultSprite.url}") ${defaultSprite.hx} ${defaultSprite.hy}, auto`
        );
      }
      if (pointerSprite) {
        rootStyle.setProperty(
          pointerVar,
          `url("${pointerSprite.url}") ${pointerSprite.hx} ${pointerSprite.hy}, pointer`
        );
      }
    } catch {}
  };
  img.src = srcUrl;
}

function initIronCursor() {
  sliceCursorSheet('/assets/aistudio/image_2414e91c.png', '--iron-cursor', '--iron-pointer');
}

function initSupportCursor() {
  sliceCursorSheet('/assets/aistudio/image_85408915.png', '--sup-cursor', '--sup-pointer');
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
      if (document.body.classList.contains('sup-theme')) {
        prevT = t;
        requestAnimationFrame(tick);
        return;
      }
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

function buildVenomSvg() {
  return `<svg class="sup-chibi-svg" viewBox="0 0 220 220" aria-hidden="true">
    <defs>
      <linearGradient id="vn-skin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#222836"/>
        <stop offset="55%" stop-color="#13161f"/>
        <stop offset="100%" stop-color="#090b10"/>
      </linearGradient>
      <linearGradient id="vn-tongue" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ff8394"/>
        <stop offset="55%" stop-color="#df4d63"/>
        <stop offset="100%" stop-color="#8c1f33"/>
      </linearGradient>
    </defs>

    <g class="sym-tendrils" stroke="#050608" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M74 114 C50 96 38 78 44 64 C52 78 64 90 80 100 Z" fill="#10131b"/>
      <path d="M148 112 C172 96 184 78 178 62 C170 76 158 88 142 98 Z" fill="#10131b"/>
      <path d="M68 156 C46 168 38 184 50 194 C54 180 62 170 76 164 Z" fill="#10131b"/>
      <path d="M154 156 C176 168 184 184 172 194 C168 180 160 170 146 164 Z" fill="#10131b"/>
    </g>

    <g class="sym-legs" stroke="#050608" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M76 144 C64 156 64 176 76 188 C86 196 98 188 98 172 C98 160 94 148 86 144 Z" fill="url(#vn-skin)"/>
      <path d="M71 162 C70 174 75 183 84 186" fill="none" stroke="#5ad2f4" stroke-width="2.6"/>
      <path d="M78 188 L72 198 M86 190 L84 201 M93 186 L96 197" fill="none" stroke="#5ad2f4" stroke-width="2.4"/>

      <path d="M144 144 C156 156 156 176 144 188 C134 196 122 188 122 172 C122 160 126 148 134 144 Z" fill="url(#vn-skin)"/>
      <path d="M149 162 C150 174 145 183 136 186" fill="none" stroke="#5ad2f4" stroke-width="2.6"/>
      <path d="M142 188 L148 198 M134 190 L136 201 M127 186 L124 197" fill="none" stroke="#5ad2f4" stroke-width="2.4"/>
    </g>

    <g class="sym-torso">
      <path d="M74 114 C64 128 68 156 84 166 C98 174 122 174 136 166 C152 156 156 128 146 114 Z" fill="url(#vn-skin)" stroke="#050608" stroke-width="4.2" stroke-linejoin="round"/>
      <path d="M110 125 L103 133 L103 145 L110 156 L117 145 L117 133 Z" fill="#f8fafc"/>
      <path d="M104 132 L80 120 M103 137 L77 132 M103 143 L79 147 M104 148 L86 160 M116 132 L140 120 M117 137 L143 132 M117 143 L141 147 M116 148 L134 160" fill="none" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round"/>
    </g>

    <g class="sym-arm sym-arm-l" stroke="#050608" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M78 122 C58 118 42 126 32 142 C24 156 36 170 52 166 C66 162 74 148 76 136 Z" fill="url(#vn-skin)"/>
      <path d="M36 142 C42 132 52 127 64 127" fill="none" stroke="#5ad2f4" stroke-width="2.4"/>
      <path d="M32 146 L16 136 L26 152 Z" fill="#181d29"/>
      <path d="M31 156 L14 156 L26 164 Z" fill="#181d29"/>
      <path d="M38 165 L25 176 L42 170 Z" fill="#181d29"/>
      <path d="M52 166 L48 180 L60 168 Z" fill="#181d29"/>
      <path d="M19 140 L26 148 M17 156 L25 160" fill="none" stroke="#5ad2f4" stroke-width="2"/>
    </g>

    <g class="sym-arm sym-arm-r" stroke="#050608" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M142 122 C162 118 178 126 188 142 C196 156 184 170 168 166 C154 162 146 148 144 136 Z" fill="url(#vn-skin)"/>
      <path d="M184 142 C178 132 168 127 156 127" fill="none" stroke="#5ad2f4" stroke-width="2.4"/>
      <path d="M188 146 L204 136 L194 152 Z" fill="#181d29"/>
      <path d="M189 156 L206 156 L194 164 Z" fill="#181d29"/>
      <path d="M182 165 L195 176 L178 170 Z" fill="#181d29"/>
      <path d="M168 166 L172 180 L160 168 Z" fill="#181d29"/>
      <path d="M201 140 L194 148 M203 156 L195 160" fill="none" stroke="#5ad2f4" stroke-width="2"/>
    </g>

    <g class="sym-head">
      <path d="M64 68 C64 32 90 16 116 16 C144 16 168 34 168 68 C168 96 144 118 114 118 C84 118 64 96 64 68 Z" fill="url(#vn-skin)" stroke="#050608" stroke-width="4.4"/>
      <path d="M122 22 C146 25 162 42 162 66" fill="none" stroke="#67e8f9" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M108 38 L108 46 M115 36 L115 47 M122 38 L122 46" fill="none" stroke="#050608" stroke-width="2.4" stroke-linecap="round"/>

      <path d="M74 80 C90 92 136 92 154 78 C154 102 136 116 114 116 C92 116 74 102 74 80 Z" fill="#090407" stroke="#050608" stroke-width="3"/>
      <path d="M80 83 L86 96 L92 85 L99 98 L106 87 L114 99 L122 87 L129 98 L136 85 L142 95 L148 82" fill="#f8fafc" stroke="#050608" stroke-width="1.8" stroke-linejoin="round"/>

      <g class="sym-jaw">
        <path d="M76 92 C92 118 136 118 152 90 C144 114 128 122 114 122 C98 122 84 112 76 92 Z" fill="#13161f" stroke="#050608" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M84 104 L90 92 L97 107 L105 94 L113 108 L122 94 L129 107 L137 92 L143 103" fill="#f8fafc" stroke="#050608" stroke-width="1.8" stroke-linejoin="round"/>
        <g class="sym-tongue">
          <path d="M104 98 C86 102 64 92 48 74 C40 64 34 54 44 48 C48 56 54 62 62 66 C74 72 88 84 108 88 Z" fill="url(#vn-tongue)" stroke="#050608" stroke-width="3.4" stroke-linejoin="round"/>
          <path d="M92 90 C76 86 60 76 48 58" fill="none" stroke="#ffb3be" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="52" cy="56" r="2.2" fill="#93c5fd"/>
          <circle cx="66" cy="70" r="1.8" fill="#93c5fd"/>
        </g>
      </g>

      <g class="sym-eyes" stroke="#050608" stroke-width="3.4" stroke-linejoin="round">
        <path d="M74 66 C72 44 82 28 96 24 C92 34 94 42 102 48 C108 54 108 66 104 76 C92 75 80 72 74 66 Z" fill="#f8fafc"/>
        <path d="M158 66 C160 44 150 28 136 24 C140 34 138 42 130 48 C124 54 124 66 128 76 C140 75 152 72 158 66 Z" fill="#f8fafc"/>
      </g>
    </g>
  </svg>`;
}

function buildCarnageSvg() {
  return `<svg class="sup-chibi-svg" viewBox="0 0 220 220" aria-hidden="true">
    <defs>
      <linearGradient id="cr-skin" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ff4d3b"/>
        <stop offset="48%" stop-color="#df1b2c"/>
        <stop offset="100%" stop-color="#870a18"/>
      </linearGradient>
    </defs>

    <g class="sym-tendrils" stroke="#070406" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M68 106 C38 86 24 62 34 38 C42 54 54 68 74 84 Z" fill="#140709"/>
      <path d="M56 126 C26 118 14 96 22 76 C30 92 44 104 64 114 Z" fill="#b91322"/>
      <path d="M150 104 C178 84 192 60 184 36 C174 52 162 68 144 84 Z" fill="#140709"/>
      <path d="M162 128 C190 120 202 100 194 82 C186 96 174 106 156 116 Z" fill="#b91322"/>
      <path d="M36 44 C40 58 48 68 62 78" fill="none" stroke="#ff6b00" stroke-width="2"/>
      <path d="M182 42 C176 56 168 66 154 78" fill="none" stroke="#ff6b00" stroke-width="2"/>
    </g>

    <g class="sym-legs" stroke="#070406" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">
      <path d="M84 148 C70 162 70 182 82 192 C94 198 104 186 102 170 L98 148 Z" fill="url(#cr-skin)"/>
      <path d="M78 168 L90 174 M84 180 L95 184" fill="none" stroke="#070406" stroke-width="2.4"/>
      <path d="M134 148 C148 162 150 182 138 192 C126 198 116 186 118 170 L122 148 Z" fill="url(#cr-skin)"/>
      <path d="M140 168 L128 174 M134 180 L123 184" fill="none" stroke="#070406" stroke-width="2.4"/>
    </g>

    <g class="sym-torso">
      <path d="M76 112 C66 130 70 156 88 164 C102 170 120 170 134 164 C150 154 152 128 142 112 Z" fill="url(#cr-skin)" stroke="#070406" stroke-width="4.2" stroke-linejoin="round"/>
      <path d="M88 118 C96 132 90 144 82 154 M112 116 C108 134 116 146 110 162 M132 120 C124 134 132 146 138 156" fill="none" stroke="#070406" stroke-width="3.4" stroke-linecap="round"/>
    </g>

    <g class="sym-arm sym-arm-l" stroke="#070406" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">
      <path d="M80 122 C60 118 46 128 42 146 C38 160 54 168 68 160 C78 154 82 140 82 130 Z" fill="url(#cr-skin)"/>
      <path d="M52 134 L62 146 M48 148 L60 154" fill="none" stroke="#070406" stroke-width="2.6"/>
      <path d="M44 150 L30 152 L42 158 Z" fill="#140709"/>
      <path d="M48 160 L36 168 L52 165 Z" fill="#140709"/>
    </g>

    <g class="sym-arm sym-arm-r" stroke="#070406" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">
      <path d="M140 120 C158 110 174 106 186 116 C196 126 188 144 172 146 C158 148 146 138 142 128 Z" fill="url(#cr-skin)"/>
      <path d="M156 120 L172 128 M160 132 L174 138" fill="none" stroke="#070406" stroke-width="2.6"/>
      <path d="M184 112 L202 100 L190 118 Z" fill="#140709"/>
      <path d="M190 124 L208 118 L192 132 Z" fill="#140709"/>
      <path d="M188 136 L204 140 L184 144 Z" fill="#140709"/>
      <path d="M176 144 L186 156 L170 148 Z" fill="#140709"/>
    </g>

    <g class="sym-head">
      <path d="M62 66 C62 30 86 16 112 16 C140 16 162 32 162 68 C162 98 138 118 112 118 C84 118 62 96 62 66 Z" fill="url(#cr-skin)" stroke="#070406" stroke-width="4.4"/>
      <path d="M104 20 C106 32 100 42 106 54 M120 22 C118 34 124 44 118 56 M80 28 C84 38 78 44 74 52 M144 30 C140 40 146 46 150 54" fill="none" stroke="#070406" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M122 22 C142 26 155 40 156 60" fill="none" stroke="#ff784f" stroke-width="3" stroke-linecap="round"/>

      <g class="sym-jaw">
        <path d="M74 74 C92 84 132 84 150 72 C148 102 132 114 112 114 C92 114 76 102 74 74 Z" fill="#080305" stroke="#070406" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M78 76 L84 94 L90 79 L97 96 L104 80 L112 97 L120 80 L127 96 L134 79 L140 94 L146 75" fill="#ffffff" stroke="#070406" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M82 102 L88 88 L95 106 L103 90 L112 108 L121 90 L129 106 L136 88 L142 102" fill="#ffffff" stroke="#070406" stroke-width="1.8" stroke-linejoin="round"/>
      </g>

      <g class="sym-eyes" stroke="#070406" stroke-width="3.2" stroke-linejoin="round">
        <path d="M68 62 C66 40 78 26 94 24 C90 34 94 42 102 48 C106 54 104 66 98 72 C86 72 74 68 68 62 Z" fill="#ffffff"/>
        <path d="M156 62 C158 40 146 26 130 24 C134 34 130 42 122 48 C118 54 120 66 126 72 C138 72 150 68 156 62 Z" fill="#ffffff"/>
        <path d="M70 46 L80 48 M154 46 L144 48" fill="none" stroke="#070406" stroke-width="2.6" stroke-linecap="round"/>
      </g>
    </g>
  </svg>`;
}

function createSupportMascot({
  id,
  role,
  title,
  ariaLabel,
  svgMarkup,
  naturalFacingLeft,
  phrases,
  seekQuips,
  fightQuips,
  winQuips,
  loseQuips,
  startPos,
  partnerRef,
  brawl,
  onFrameCheck,
}) {
  const wrap = document.createElement('button');
  wrap.id = id;
  wrap.className = 'sup-chibi';
  wrap.type = 'button';
  wrap.title = title;
  wrap.setAttribute('aria-label', ariaLabel);
  wrap.style.display = 'none';

  const bubble = document.createElement('span');
  bubble.className = 'chibi-bubble sup-chibi-bubble';
  bubble.setAttribute('role', 'status');
  bubble.setAttribute('aria-live', 'polite');

  const body = document.createElement('span');
  body.className = 'sup-chibi-body';

  const aura = document.createElement('span');
  aura.className = 'sup-chibi-aura';
  aura.setAttribute('aria-hidden', 'true');

  const crown = document.createElement('span');
  crown.className = 'sup-win-crown';
  crown.setAttribute('aria-hidden', 'true');
  crown.innerHTML = `<svg viewBox="0 0 36 26" width="100%" height="100%">
    <path d="M4 21 L2 8 L11 14 L18 3 L25 14 L34 8 L32 21 Z" fill="#ffb703" stroke="#09090b" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="18" cy="3.5" r="2.2" fill="#fff3b0" stroke="#09090b" stroke-width="1.2"/>
    <circle cx="3" cy="7.5" r="1.8" fill="#ff6b00" stroke="#09090b" stroke-width="1.1"/>
    <circle cx="33" cy="7.5" r="1.8" fill="#ff6b00" stroke="#09090b" stroke-width="1.1"/>
  </svg>`;

  const koStars = document.createElement('span');
  koStars.className = 'sup-ko-stars';
  koStars.setAttribute('aria-hidden', 'true');
  koStars.innerHTML = `<svg viewBox="0 0 56 22" width="100%" height="100%">
    <path d="M10 11 L12 6 L14 11 L19 13 L14 15 L12 20 L10 15 L5 13 Z" fill="#ff9f1c" stroke="#09090b" stroke-width="1"/>
    <path d="M28 5 L29.5 1.5 L31 5 L34.5 6.5 L31 8 L29.5 11.5 L28 8 L24.5 6.5 Z" fill="#ffffff" stroke="#09090b" stroke-width="0.9"/>
    <path d="M44 12 L45.6 8 L47.2 12 L51 13.6 L47.2 15.2 L45.6 19 L44 15.2 L40.2 13.6 Z" fill="#ff6b00" stroke="#09090b" stroke-width="1"/>
  </svg>`;

  body.append(aura, crown, koStars);
  body.insertAdjacentHTML('beforeend', svgMarkup);
  wrap.append(bubble, body);
  document.body.append(wrap);

  const legsEl = body.querySelector('.sym-legs');
  let phraseIdx = 0;
  let quipIdx = 0;
  let winIdx = 0;
  let loseIdx = 0;
  let hideTimer = null;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const getBounds = () => {
    const bw = Math.max(64, wrap.offsetWidth || 92);
    const bh = Math.max(64, wrap.offsetHeight || 92);
    const pad = 18;
    return {
      minX: pad,
      maxX: Math.max(pad, innerWidth - bw - pad),
      minY: 72,
      maxY: Math.max(72, innerHeight - bh - pad),
      bw,
      bh,
    };
  };

  const b0 = getBounds();
  let x = Math.min(b0.maxX, Math.max(b0.minX, startPos.x(b0)));
  let y = Math.min(b0.maxY, Math.max(b0.minY, startPos.y(b0)));
  let vx = 0;
  let vy = 0;
  let tx = x;
  let ty = y;
  let facing = startPos.facing || 1;
  let hovered = false;
  let pauseUntil = 0;
  let boostUntil = 0;
  let spinEnd = 0;
  let spinDir = 1;
  let lastSpark = 0;
  let legPhase = 0;

  const faceToward = (dx) => (naturalFacingLeft ? (dx >= 0 ? -1 : 1) : (dx >= 0 ? 1 : -1));

  const pickTarget = (farFromCurrent = false, pushSide = 0) => {
    const b = getBounds();
    let nx = b.minX + Math.random() * (b.maxX - b.minX);
    let ny = b.minY + Math.random() * (b.maxY - b.minY);
    if (pushSide !== 0 && b.maxX - b.minX > 160) {
      const halfSpan = (b.maxX - b.minX) * 0.42;
      nx = pushSide < 0 ? b.minX + Math.random() * halfSpan : b.maxX - Math.random() * halfSpan;
      ny = b.minY + Math.random() * (b.maxY - b.minY);
    } else if (farFromCurrent && b.maxX - b.minX > 140) {
      for (let i = 0; i < 5; i++) {
        const candX = b.minX + Math.random() * (b.maxX - b.minX);
        const candY = b.minY + Math.random() * (b.maxY - b.minY);
        if (Math.hypot(candX - x, candY - y) > Math.min(innerWidth, innerHeight) * 0.28) {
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
    if (reducedMotion || document.hidden || !document.body.classList.contains('sup-theme')) return;
    const s = document.createElement('span');
    s.className = 'sup-chibi-spark';
    const dx = (Math.random() - 0.5) * 34 * spread;
    const dy = (10 + Math.random() * 22) * spread;
    s.style.left = `${sx.toFixed(1)}px`;
    s.style.top = `${sy.toFixed(1)}px`;
    s.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    s.style.setProperty('--dy', `${dy.toFixed(1)}px`);
    document.body.append(s);
    setTimeout(() => s.remove(), 560);
  };

  const spawnRing = (rx, ry) => {
    if (reducedMotion || document.hidden || !document.body.classList.contains('sup-theme')) return;
    const r = document.createElement('span');
    r.className = 'sup-chibi-ring';
    r.style.left = `${rx.toFixed(1)}px`;
    r.style.top = `${ry.toFixed(1)}px`;
    document.body.append(r);
    setTimeout(() => r.remove(), 560);
  };

  const updateBubblePlacement = () => {
    const b = getBounds();
    bubble.classList.toggle('align-l', x < innerWidth * 0.45);
    bubble.classList.toggle('flip-y', y < 140 && y < b.maxY - 60);
  };

  const showBubbleText = (text, duration = 4200) => {
    updateBubblePlacement();
    bubble.textContent = text;
    bubble.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => bubble.classList.remove('show'), duration);
  };

  const triggerHitShake = () => {
    wrap.classList.remove('clash-hit');
    void wrap.offsetWidth;
    wrap.classList.add('clash-hit');
  };

  const triggerSpin = (now, dir = 1) => {
    spinDir = dir;
    spinEnd = now + 480;
  };

  const clearCombatClasses = () => {
    wrap.classList.remove('seeking', 'fighting', 'clash-hit', 'winner', 'loser');
  };

  const state = {
    getCenter: () => {
      const b = getBounds();
      return { x: x + b.bw * 0.5, y: y + b.bh * 0.5, bw: b.bw, bh: b.bh };
    },
    startSeek: () => {
      pauseUntil = 0;
      clearCombatClasses();
      wrap.classList.add('seeking');
      if (seekQuips?.length) {
        showBubbleText(seekQuips[quipIdx % seekQuips.length], 2000);
      }
    },
    startFight: () => {
      pauseUntil = 0;
      clearCombatClasses();
      wrap.classList.add('fighting');
      if (fightQuips?.length) {
        showBubbleText(fightQuips[quipIdx % fightQuips.length], 2100);
        quipIdx += 1;
      }
    },
    hitShake: () => {
      triggerHitShake();
    },
    spinAttack: (now, dir = 1) => {
      triggerSpin(now, dir);
    },
    showResult: (won, now) => {
      wrap.classList.remove('seeking', 'fighting', 'clash-hit');
      if (won) {
        wrap.classList.add('winner');
        triggerSpin(now, 1);
        if (winQuips?.length) {
          showBubbleText(winQuips[winIdx % winQuips.length], 2300);
          winIdx += 1;
        }
      } else {
        wrap.classList.add('loser');
        triggerHitShake();
        if (loseQuips?.length) {
          showBubbleText(loseQuips[loseIdx % loseQuips.length], 2300);
          loseIdx += 1;
        }
      }
    },
    endFight: (awaySide, now) => {
      clearCombatClasses();
      vx = awaySide * 4.8;
      vy = (Math.random() - 0.5) * 3.4;
      boostUntil = now + 1150;
      triggerSpin(now, awaySide >= 0 ? 1 : -1);
      pauseUntil = 0;
      pickTarget(true, awaySide);
    },
    clearFight: () => {
      clearCombatClasses();
    },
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
    showBubbleText(phrases[phraseIdx % phrases.length], 4200);
    phraseIdx += 1;

    if (!reducedMotion) {
      const b = getBounds();
      spawnRing(x + b.bw * 0.5, y + b.bh * 0.5);
      for (let i = 0; i < 8; i++) {
        spawnSpark(x + b.bw * 0.5, y + b.bh * 0.72, 1.8);
      }
      const now = performance.now();
      boostUntil = now + 1500;
      triggerSpin(now, vx >= 0 ? 1 : -1);
      pauseUntil = 0;
      if (brawl?.phase === 'roam') pickTarget(true);
    }
  };

  if (!reducedMotion) {
    setTimeout(() => pickTarget(true), 500);

    addEventListener('resize', () => {
      const b = getBounds();
      x = Math.min(Math.max(x, b.minX), b.maxX);
      y = Math.min(Math.max(y, b.minY), b.maxY);
      tx = Math.min(Math.max(tx, b.minX), b.maxX);
      ty = Math.min(Math.max(ty, b.minY), b.maxY);
    });

    let prevT = performance.now();
    const tick = (t) => {
      if (!document.body.classList.contains('sup-theme')) {
        if (brawl) {
          brawl.phase = 'roam';
          brawl.nextSeekAt = 0;
        }
        clearCombatClasses();
        prevT = t;
        requestAnimationFrame(tick);
        return;
      }

      if (onFrameCheck) onFrameCheck(t);

      const dt = Math.min(34, Math.max(8, t - prevT)) / 16.667;
      prevT = t;
      const b = getBounds();

      let speed = 0;
      let isFlying = false;
      let tilt = 0;
      let hoverY = 0;

      if (brawl?.phase === 'fight') {
        wrap.classList.add('fighting');
        wrap.classList.add('flying');
        const elapsed = Math.max(0, t - brawl.startTime);
        const progress = Math.min(1, elapsed / brawl.duration);
        const mySide = role === 'venom' ? brawl.venomSide : -brawl.venomSide;
        const isWinner = brawl.winner === role;
        const phaseOffset = role === 'venom' ? 0 : Math.PI;

        let targetCX;
        let targetCY;
        if (progress < 0.24) {
          // Fase 1: Choque inicial
          const gap = 28 - Math.sin((progress / 0.24) * Math.PI) * 10;
          targetCX = brawl.cx + mySide * gap;
          targetCY = brawl.cy + Math.sin(elapsed * 0.03 + phaseOffset) * 6;
          hoverY = Math.sin(elapsed * 0.045 + phaseOffset) * 4;
        } else if (progress < 0.58) {
          // Fase 2: Intercambio ágil + salto acrobático intercambiando lados
          const sub = (progress - 0.24) / 0.34;
          const leap = Math.sin(sub * Math.PI);
          const gap = 34 - Math.sin(elapsed * 0.025) * 14;
          const lunge = Math.sin(elapsed * 0.032 + phaseOffset) * 13;
          targetCX = brawl.cx + mySide * gap + lunge;
          targetCY = brawl.cy + Math.cos(elapsed * 0.036 + phaseOffset) * 12;
          hoverY = (role === 'venom' ? -1 : 1) * leap * 24 + Math.sin(elapsed * 0.045) * 4;
        } else if (progress < 0.78) {
          // Fase 3: Golpe decisivo del ganador aleatorio
          const fin = (progress - 0.58) / 0.2;
          if (isWinner) {
            const strike = Math.sin(fin * Math.PI);
            targetCX = brawl.cx + mySide * (32 - strike * 26);
            targetCY = brawl.cy - strike * 10;
            hoverY = -strike * 14;
          } else {
            const knock = Math.min(1, fin * 1.45);
            targetCX = brawl.cx + mySide * (30 + knock * 62);
            targetCY = brawl.cy + knock * 14;
            hoverY = -Math.sin(knock * Math.PI) * 16;
          }
        } else {
          // Fase 4: Separación hacia postura final
          const settle = (progress - 0.78) / 0.22;
          targetCX = brawl.cx + mySide * (isWinner ? 48 : 88 + settle * 12);
          targetCY = brawl.cy + (isWinner ? -6 : 12);
          hoverY = isWinner ? -Math.sin(settle * Math.PI) * 8 : 0;
        }

        const desiredX = Math.min(b.maxX, Math.max(b.minX, targetCX - b.bw * 0.5));
        const desiredY = Math.min(b.maxY, Math.max(b.minY, targetCY - b.bh * 0.5));
        vx = (desiredX - x) * 0.3;
        vy = (desiredY - y) * 0.3;
        x += vx * dt;
        y += vy * dt;

        facing = faceToward(-mySide);
        speed = Math.hypot(vx, vy) + 2.8;
        isFlying = true;
        tilt =
          progress >= 0.58 && !isWinner
            ? mySide * 22
            : -mySide * (12 + Math.sin(elapsed * 0.034 + phaseOffset) * 9);
      } else if (brawl?.phase === 'result') {
        const mySide = role === 'venom' ? brawl.venomSide : -brawl.venomSide;
        const isWinner = brawl.winner === role;
        const targetCX = brawl.cx + mySide * (isWinner ? 46 : 96);
        const targetCY = brawl.cy + (isWinner ? -8 : 14);
        const desiredX = Math.min(b.maxX, Math.max(b.minX, targetCX - b.bw * 0.5));
        const desiredY = Math.min(b.maxY, Math.max(b.minY, targetCY - b.bh * 0.5));
        vx = (desiredX - x) * 0.14;
        vy = (desiredY - y) * 0.14;
        x += vx * dt;
        y += vy * dt;
        facing = faceToward(-mySide);
        isFlying = isWinner;
        hoverY = isWinner ? Math.sin(t * 0.012) * 6 : Math.sin(t * 0.008) * 2;
        tilt = isWinner ? Math.sin(t * 0.01) * 6 : mySide * 10;
      } else if (brawl?.phase === 'seek') {
        wrap.classList.add('seeking');
        wrap.classList.add('flying');
        const other = partnerRef?.();
        const oc = other ? other.getCenter() : { x: innerWidth * 0.5, y: innerHeight * 0.5 };
        const desiredX = Math.min(b.maxX, Math.max(b.minX, oc.x - b.bw * 0.5));
        const desiredY = Math.min(b.maxY, Math.max(b.minY, oc.y - b.bh * 0.5));
        const dx = desiredX - x;
        const dy = desiredY - y;
        const dist = Math.hypot(dx, dy) || 1;
        const seekSpeed = 4.65;
        vx += ((dx / dist) * seekSpeed - vx) * 0.14 * dt;
        vy += ((dy / dist) * seekSpeed - vy) * 0.14 * dt;
        x += vx * dt;
        y += vy * dt;

        speed = Math.hypot(vx, vy);
        isFlying = true;
        if (Math.abs(vx) > 0.15) facing = faceToward(vx);
        hoverY = Math.sin(t * 0.011 + (role === 'carnage' ? 1.5 : 0)) * 5;
        tilt = Math.max(-20, Math.min(20, vx * 5));
      } else {
        clearCombatClasses();
        const dx = tx - x;
        const dy = ty - y;
        const dist = Math.hypot(dx, dy);

        if (hovered) {
          vx *= Math.pow(0.82, dt);
          vy *= Math.pow(0.82, dt);
        } else if (t < pauseUntil) {
          vx *= Math.pow(0.88, dt);
          vy *= Math.pow(0.88, dt);
        } else if (dist < 24) {
          pauseUntil = t + 750 + Math.random() * 1200;
          if (Math.random() < 0.28) triggerSpin(t, vx >= 0 ? 1 : -1);
          pickTarget(true);
        } else {
          const boosting = t < boostUntil;
          const maxSpeed = boosting ? 4.6 : 2.55;
          const desiredVx = (dx / dist) * maxSpeed;
          const desiredVy = (dy / dist) * maxSpeed;
          const steer = boosting ? 0.088 : 0.052;
          vx += (desiredVx - vx) * steer * dt;
          vy += (desiredVy - vy) * steer * dt;
        }

        x += vx * dt;
        y += vy * dt;

        if (x < b.minX) { x = b.minX; vx = Math.abs(vx) * 0.65; }
        if (x > b.maxX) { x = b.maxX; vx = -Math.abs(vx) * 0.65; }
        if (y < b.minY) { y = b.minY; vy = Math.abs(vy) * 0.65; }
        if (y > b.maxY) { y = b.maxY; vy = -Math.abs(vy) * 0.65; }

        speed = Math.hypot(vx, vy);
        isFlying = speed > 0.35;
        wrap.classList.toggle('flying', isFlying);

        if (Math.abs(vx) > 0.16) {
          facing = faceToward(vx);
        }

        hoverY = Math.sin(t * 0.0052 + (id === 'sup-carnage' ? 1.8 : 0)) * 7;
        tilt = Math.max(-18, Math.min(18, vx * 5));
      }

      const spinProgress = t < spinEnd ? 1 - (spinEnd - t) / 480 : 0;
      const spinDeg = spinProgress > 0 ? Math.sin(spinProgress * Math.PI * 0.5) * 360 * spinDir : 0;

      legPhase += dt * (brawl?.phase === 'fight' ? 0.4 : isFlying ? 0.24 : 0.09);
      const legKick = isFlying
        ? Math.min(16, speed * 4.2) + Math.sin(legPhase) * (brawl?.phase === 'fight' ? 10 : 5)
        : Math.sin(legPhase) * 3.5;
      if (legsEl) legsEl.style.transform = `rotate(${legKick.toFixed(1)}deg)`;

      const stretchY = isFlying ? 1 + Math.min(0.07, speed * 0.015) : 1 + Math.sin(t * 0.005) * 0.022;
      const stretchX = 2 - stretchY;

      wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + hoverY).toFixed(1)}px, 0)`;
      body.style.transform = `rotate(${(tilt + spinDeg).toFixed(1)}deg) scaleX(${(facing * stretchX).toFixed(3)}) scaleY(${stretchY.toFixed(3)})`;
      updateBubblePlacement();

      if (brawl?.phase !== 'fight' && isFlying && t - lastSpark > (t < boostUntil || brawl?.phase === 'seek' ? 55 : 115)) {
        lastSpark = t;
        spawnSpark(x + b.bw * 0.5, y + hoverY + b.bh * 0.78, t < boostUntil ? 1.35 : 0.9);
      }

      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  return state;
}

function spawnClashBurst(cx, cy, strong = false, withWave = false) {
  if (document.hidden || !document.body.classList.contains('sup-theme')) return;
  const burst = document.createElement('span');
  burst.className = 'sup-clash-burst';
  burst.style.left = `${cx.toFixed(1)}px`;
  burst.style.top = `${cy.toFixed(1)}px`;
  document.body.append(burst);
  setTimeout(() => burst.remove(), 460);

  if (withWave) {
    const wave = document.createElement('span');
    wave.className = 'sup-clash-wave';
    wave.style.left = `${cx.toFixed(1)}px`;
    wave.style.top = `${cy.toFixed(1)}px`;
    document.body.append(wave);
    setTimeout(() => wave.remove(), 580);
  }

  const count = strong ? 10 : 5;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('span');
    s.className = 'sup-chibi-spark';
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const rad = (strong ? 48 : 28) + Math.random() * 26;
    s.style.left = `${cx.toFixed(1)}px`;
    s.style.top = `${cy.toFixed(1)}px`;
    s.style.setProperty('--dx', `${(Math.cos(ang) * rad).toFixed(1)}px`);
    s.style.setProperty('--dy', `${(Math.sin(ang) * rad).toFixed(1)}px`);
    document.body.append(s);
    setTimeout(() => s.remove(), 560);
  }
}

let resetSupportBrawl = null;

function initSupportMascots() {
  let venomRef = null;
  let carnageRef = null;
  const SEEK_INTERVAL = 60000;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const brawl = {
    phase: 'roam',
    nextSeekAt: 0,
    seekStartTime: 0,
    startTime: 0,
    endTime: 0,
    resultEndTime: 0,
    duration: 3200,
    resultDuration: 2200,
    cooldownUntil: 0,
    cx: 0,
    cy: 0,
    venomSide: -1,
    winner: 'venom',
    swapped: false,
    finisherDone: false,
    lastImpact: 0,
  };

  resetSupportBrawl = (now = performance.now(), startTimer = false) => {
    brawl.phase = 'roam';
    brawl.nextSeekAt = startTimer ? now + SEEK_INTERVAL : 0;
    brawl.cooldownUntil = startTimer ? now + 3500 : 0;
    venomRef?.clearFight();
    carnageRef?.clearFight();
  };

  const beginFight = (t, vc, cc) => {
    brawl.phase = 'fight';
    brawl.startTime = t;
    brawl.endTime = t + brawl.duration;
    brawl.resultEndTime = brawl.endTime + brawl.resultDuration;
    brawl.cx = Math.min(innerWidth - 110, Math.max(110, (vc.x + cc.x) * 0.5));
    brawl.cy = Math.min(innerHeight - 105, Math.max(125, (vc.y + cc.y) * 0.5));
    brawl.venomSide = vc.x <= cc.x ? -1 : 1;
    brawl.winner = Math.random() < 0.5 ? 'venom' : 'carnage';
    brawl.swapped = false;
    brawl.finisherDone = false;
    brawl.lastImpact = t;
    venomRef.startFight();
    carnageRef.startFight();
    venomRef.hitShake();
    carnageRef.hitShake();
    spawnClashBurst(brawl.cx, brawl.cy, true, true);
  };

  const checkBrawl = (t) => {
    if (reducedMotion || !venomRef || !carnageRef || document.hidden) return;
    if (!brawl.nextSeekAt) brawl.nextSeekAt = t + SEEK_INTERVAL;

    const vc = venomRef.getCenter();
    const cc = carnageRef.getCenter();
    const dist = Math.hypot(vc.x - cc.x, vc.y - cc.y);

    if (brawl.phase === 'roam') {
      if (t >= brawl.nextSeekAt) {
        brawl.phase = 'seek';
        brawl.seekStartTime = t;
        venomRef.startSeek();
        carnageRef.startSeek();
        return;
      }
      if (t > brawl.cooldownUntil && dist < 88) {
        beginFight(t, vc, cc);
      }
      return;
    }

    if (brawl.phase === 'seek') {
      if (dist < 94 || t - brawl.seekStartTime > 5200) {
        beginFight(t, vc, cc);
      }
      return;
    }

    if (brawl.phase === 'fight') {
      const progress = (t - brawl.startTime) / brawl.duration;

      if (progress < 0.56 && t - brawl.lastImpact > 280) {
        brawl.lastImpact = t;
        spawnClashBurst(
          brawl.cx + (Math.random() - 0.5) * 20,
          brawl.cy + (Math.random() - 0.5) * 18,
          false,
          false
        );
        if (Math.random() < 0.5) venomRef.hitShake();
        else carnageRef.hitShake();
      }

      if (!brawl.swapped && progress >= 0.4) {
        brawl.swapped = true;
        brawl.venomSide *= -1;
        venomRef.spinAttack(t, brawl.venomSide);
        carnageRef.spinAttack(t, -brawl.venomSide);
        spawnClashBurst(brawl.cx, brawl.cy - 10, true, false);
      }

      if (!brawl.finisherDone && progress >= 0.58) {
        brawl.finisherDone = true;
        const winRef = brawl.winner === 'venom' ? venomRef : carnageRef;
        const loseRef = brawl.winner === 'venom' ? carnageRef : venomRef;
        const winSide = brawl.winner === 'venom' ? brawl.venomSide : -brawl.venomSide;
        winRef.spinAttack(t, -winSide);
        loseRef.hitShake();
        spawnClashBurst(brawl.cx, brawl.cy, true, true);
      }

      if (t >= brawl.endTime) {
        brawl.phase = 'result';
        venomRef.showResult(brawl.winner === 'venom', t);
        carnageRef.showResult(brawl.winner === 'carnage', t);
      }
      return;
    }

    if (brawl.phase === 'result' && t >= brawl.resultEndTime) {
      brawl.phase = 'roam';
      brawl.cooldownUntil = t + 10000;
      brawl.nextSeekAt = t + SEEK_INTERVAL;
      venomRef.endFight(brawl.venomSide, t);
      carnageRef.endFight(-brawl.venomSide, t);
    }
  };

  venomRef = createSupportMascot({
    id: 'sup-venom',
    role: 'venom',
    title: 'Venom Soporte',
    ariaLabel: 'Saludar a tu mascota Venom',
    svgMarkup: buildVenomSvg(),
    naturalFacingLeft: true,
    phrases: [
      '¡Simbionte listo para cazar bugs!',
      'Modo soporte activado. Ningún fallo se escapa.',
      '¿Un reporte nuevo? Lo resolvemos al instante.',
      'Venom y Carnage vigilando la consola.',
      'Consola al 100%. ¡A mejorar la app!',
    ],
    seekQuips: [
      '¡Ahí estás, rojo! ¡Ven acá!',
      '¡Hora de ajustar cuentas, Carnage!',
    ],
    fightQuips: [
      '¡Eh! ¡Ese bug era mío!',
      '¡Quita, rojo! ¡Yo lo vi primero!',
      '¡Grrr! ¡Toma esto!',
    ],
    winQuips: [
      '¡Victoria para Venom!',
      '¡Nadie vence al simbionte original!',
      '¡Gané! Ahora a seguir cazando bugs.',
    ],
    loseQuips: [
      '¡Auch... la próxima es mía!',
      '¡Me agarraste desprevenido!',
      '¡Grrr... quiero la revancha!',
    ],
    startPos: {
      x: (b) => b.maxX - 36,
      y: (b) => b.maxY - 24,
      facing: 1,
    },
    partnerRef: () => carnageRef,
    brawl,
    onFrameCheck: checkBrawl,
  });

  carnageRef = createSupportMascot({
    id: 'sup-carnage',
    role: 'carnage',
    title: 'Carnage Soporte',
    ariaLabel: 'Saludar a tu mascota Carnage',
    svgMarkup: buildCarnageSvg(),
    naturalFacingLeft: false,
    phrases: [
      '¡Modo Carnage! Aplastemos esos errores.',
      'Cero fallos sobrevivirán hoy.',
      'Ideas nuevas de Romina detectadas. ¡Dale!',
      'Simbionte rojo al máximo poder.',
      '¡Dúo letal en la consola de soporte!',
    ],
    seekQuips: [
      '¡Te encontré, Venom! ¡Prepárate!',
      '¡No te escapes ahora!',
    ],
    fightQuips: [
      '¡Ni lo sueñes, Venom!',
      '¡Yo me encargo primero!',
      '¡Zas! ¡Fuera de mi camino!',
    ],
    winQuips: [
      '¡Carnage invicto!',
      '¡El rojo manda en la consola!',
      '¡Ja! ¡Esta ronda fue mía!',
    ],
    loseQuips: [
      '¡Uf... buen golpe, Venom!',
      '¡En un minuto te gano!',
      '¡Esto no se queda así!',
    ],
    startPos: {
      x: (b) => b.minX + 28,
      y: (b) => b.maxY - 40,
      facing: 1,
    },
    partnerRef: () => venomRef,
    brawl,
  });
}

let refreshParticles = null;

export function initEffects() {
  refreshParticles = initParticles();
  buildIcons();
  addEventListener('resize', buildIcons);
  musicCtrl = initMusic();
  initYtm();
  initAssistant();
  initSupportWatermark();
  initIronCursor();
  initSupportCursor();
  initIronChibi();
  initSupportMascots();
}

export function syncEffects(user, activeTab = '') {
  const isAdminConsole = activeTab === 'soporte-admin';
  const isVisitorView = activeTab === 'contenido';
  const hideWorkspaceExtras = isAdminConsole || isVisitorView;
  document.documentElement.classList.toggle('sup-mode', isAdminConsole);
  musicCtrl?.sync(hideWorkspaceExtras ? null : user);
  const chibi = $('#im-chibi');
  if (chibi) chibi.style.display = hideWorkspaceExtras ? 'none' : '';
  const supVenom = $('#sup-venom');
  if (supVenom) supVenom.style.display = isAdminConsole ? '' : 'none';
  const supCarnage = $('#sup-carnage');
  if (supCarnage) supCarnage.style.display = isAdminConsole ? '' : 'none';
  resetSupportBrawl?.(performance.now(), isAdminConsole);
  const astBtn = $('#ast-btn');
  if (astBtn) astBtn.style.display = hideWorkspaceExtras ? 'none' : '';
  const astPanel = $('#ast-panel');
  if (astPanel && hideWorkspaceExtras) astPanel.classList.remove('open');
  const ytm = $('#ytm');
  if (ytm) ytm.style.display = hideWorkspaceExtras ? 'none' : '';
  refreshParticles?.();
}
