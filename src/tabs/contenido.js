import { ALBUMS, DIARY_FONTS, NOTE_CATEGORIES } from '../config.js';
import { $, db, esc, formatLongDate, getUser, ls, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';

export async function renderContenido(el) {
  const user = getUser();
  let photos = [];
  let journal = [];
  let notes = [];
  let section = 'all';
  let albumFilter = '';
  let noteCatFilter = '';
  let q = '';
  let fontMode = ls.get('r:visitor-font', 'editorial') || 'editorial';
  let err = '';

  el.innerHTML = `<section class="vis-hero card">
      <div>
        <span class="vis-kicker">${I('globe')} Ventana compartida · Solo lectura</span>
        <h1 style="margin-top:.3rem">Contenido de Romina</h1>
        <p class="soft" style="margin:.35rem 0 0">Aquí solo aparecen las fotos, páginas del diario y notas que Romina decidió compartir contigo.</p>
      </div>
      <div class="vis-hero-right">
        <div class="vis-counts" id="vis-counts">Cargando…</div>
        <span class="meta">${esc(user?.email || '')}</span>
      </div>
    </section>

    <div class="cal-toolbar" style="margin-top:1rem">
      <div class="seg-bar" id="vis-tabs">
        <button type="button" class="seg-btn on" data-vtab="all">Todo</button>
        <button type="button" class="seg-btn" data-vtab="galeria">Galería</button>
        <button type="button" class="seg-btn" data-vtab="diario">Diario</button>
        <button type="button" class="seg-btn" data-vtab="notas">Notas</button>
      </div>
      <input class="inp" id="vis-q" type="search" placeholder="Buscar en el contenido compartido…" style="max-width:300px">
    </div>

    <p class="err" id="vis-err" role="alert"></p>
    <div id="vis-body" class="vis-body"></div>`;

  const countsEl = $('#vis-counts', el);
  const tabsEl = $('#vis-tabs', el);
  const searchEl = $('#vis-q', el);
  const errEl = $('#vis-err', el);
  const bodyEl = $('#vis-body', el);
  const headerNav = document.querySelector('#vis-nav');

  const syncSectionButtons = () => {
    tabsEl.querySelectorAll('[data-vtab]').forEach((b) => b.classList.toggle('on', b.dataset.vtab === section));
    headerNav?.querySelectorAll('[data-vsec]').forEach((b) => b.classList.toggle('on', b.dataset.vsec === section));
  };

  if (headerNav) {
    headerNav.onclick = (e) => {
      const b = e.target.closest('[data-vsec]');
      if (!b) return;
      section = b.dataset.vsec;
      syncSectionButtons();
      renderContent();
    };
  }

  const filterQuery = () => q.trim().toLowerCase();

  const filteredPhotos = () => {
    const query = filterQuery();
    return photos.filter(
      (p) =>
        (!albumFilter || p.album === albumFilter) &&
        (!query || [p.title, p.album, p.caption, p.taken_on].filter(Boolean).join(' ').toLowerCase().includes(query))
    );
  };

  const filteredJournal = () => {
    const query = filterQuery();
    return journal.filter(
      (j) =>
        !query ||
        [j.title, j.content, j.mood, j.entry_date].filter(Boolean).join(' ').toLowerCase().includes(query)
    );
  };

  const filteredNotes = () => {
    const query = filterQuery();
    return notes.filter(
      (n) =>
        (!noteCatFilter || n.category === noteCatFilter) &&
        (!query ||
          [n.title, n.category, n.description, n.status, n.url]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query))
    );
  };

  function openPhotoModal(photoId) {
    const list = filteredPhotos();
    let idx = list.findIndex((p) => p.id === photoId);
    if (idx < 0) return;

    const o = document.createElement('div');
    o.className = 'modal lb';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');

    const draw = () => {
      const p = list[idx];
      if (!p) return cleanup();
      o.innerHTML = `<div class="box">
        <div class="lb-nav">
          <button type="button" class="btn2 icon-btn" data-q="prev" ${idx <= 0 ? 'disabled' : ''} aria-label="Foto anterior">${I('prev')}</button>
          <span class="meta" style="color:#ddd">${idx + 1} de ${list.length}</span>
          <button type="button" class="btn2 icon-btn" data-q="next" ${idx >= list.length - 1 ? 'disabled' : ''} aria-label="Siguiente foto">${I('next')}</button>
        </div>
        <img src="${esc(p.path)}" alt="${esc(p.title)}">
        <h2>${esc(p.title)}</h2>
        <p class="meta" style="color:#ddd">${esc([p.taken_on, p.album].filter(Boolean).join(' · '))}</p>
        ${p.caption ? `<p style="margin:0">${esc(p.caption)}</p>` : ''}
        <div class="row" style="justify-content:flex-start;margin:0">
          <button type="button" class="btn2" data-q="c" style="color:#fff">Cerrar</button>
        </div>
      </div>`;
    };

    const cleanup = () => {
      removeEventListener('keydown', onKey);
      o.remove();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') cleanup();
      else if (e.key === 'ArrowLeft' && idx > 0) {
        idx -= 1;
        draw();
      } else if (e.key === 'ArrowRight' && idx < list.length - 1) {
        idx += 1;
        draw();
      }
    };
    addEventListener('keydown', onKey);

    o.onclick = (ev) => {
      const qAct = ev.target.closest('[data-q]')?.dataset.q;
      if (ev.target === o || qAct === 'c') return cleanup();
      if (qAct === 'prev' && idx > 0) {
        idx -= 1;
        draw();
      } else if (qAct === 'next' && idx < list.length - 1) {
        idx += 1;
        draw();
      }
    };

    draw();
    document.body.append(o);
  }

  function openDiaryReader(entryId) {
    const list = filteredJournal();
    let idx = list.findIndex((j) => j.id === entryId);
    if (idx < 0) return;

    const o = document.createElement('div');
    o.className = 'modal';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');

    const draw = () => {
      const j = list[idx];
      if (!j) return cleanup();
      o.innerHTML = `<article class="card box vis-diary-modal font-${esc(fontMode)}">
        <div class="row" style="margin:0;align-items:center">
          <span class="meta">${esc(formatLongDate(j.entry_date))}${j.mood ? ` · ${esc(j.mood)}` : ''}</span>
          <button type="button" class="btn2 icon-btn" data-d="c" aria-label="Cerrar">${I('close')}</button>
        </div>
        <h2 style="font-size:1.55rem">${j.is_favorite ? `<span style="color:var(--accent)">${I('star', true)}</span> ` : ''}${esc(j.title)}</h2>
        <div class="vis-diary-paper">${esc(j.content)}</div>
        <div class="row" style="margin:0;justify-content:space-between">
          <div style="display:flex;gap:.45rem;align-items:center">
            <button type="button" class="btn2" data-d="prev" ${idx <= 0 ? 'disabled' : ''}>${I('prev')} Anterior</button>
            <span class="meta">${idx + 1} de ${list.length}</span>
            <button type="button" class="btn2" data-d="next" ${idx >= list.length - 1 ? 'disabled' : ''}>Siguiente ${I('next')}</button>
          </div>
          <button type="button" class="btn2" data-d="c">Cerrar</button>
        </div>
      </article>`;
    };

    const cleanup = () => {
      removeEventListener('keydown', onKey);
      o.remove();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') cleanup();
      else if (e.key === 'ArrowLeft' && idx > 0) {
        idx -= 1;
        draw();
      } else if (e.key === 'ArrowRight' && idx < list.length - 1) {
        idx += 1;
        draw();
      }
    };
    addEventListener('keydown', onKey);

    o.onclick = (ev) => {
      const act = ev.target.closest('[data-d]')?.dataset.d;
      if (ev.target === o || act === 'c') return cleanup();
      if (act === 'prev' && idx > 0) {
        idx -= 1;
        draw();
      } else if (act === 'next' && idx < list.length - 1) {
        idx += 1;
        draw();
      }
    };

    draw();
    document.body.append(o);
  }

  function renderGalleryBlock(showFilterBar) {
    const list = filteredPhotos();
    const filterBar = showFilterBar
      ? `<div class="seg-bar" id="vis-albums" style="margin-bottom:.9rem">
          <button type="button" class="seg-btn ${albumFilter === '' ? 'on' : ''}" data-va="">Todas</button>
          ${ALBUMS.map((a) => `<button type="button" class="seg-btn ${albumFilter === a ? 'on' : ''}" data-va="${esc(a)}">${esc(a)}</button>`).join('')}
        </div>`
      : '';
    return `<section class="vis-section">
      <div class="row" style="margin-bottom:.75rem">
        <h2>Galería compartida</h2>
        <span class="meta">${list.length} ${list.length === 1 ? 'recuerdo' : 'recuerdos'}</span>
      </div>
      ${filterBar}
      ${
        list.length
          ? `<div class="masonry">${list
              .map(
                (p) => `<figure data-vphoto="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver ${esc(p.title)}">
                  <img src="${esc(p.path)}" alt="${esc(p.title)}" loading="lazy">
                  <figcaption>${esc(p.title)} · ${esc(p.album || '')}</figcaption>
                </figure>`
              )
              .join('')}</div>`
          : '<div class="card empty-card"><p class="soft" style="margin:0">No hay fotos compartidas con este filtro.</p></div>'
      }
    </section>`;
  }

  function renderDiaryBlock(showFontBar) {
    const list = filteredJournal();
    const fontBar = showFontBar
      ? `<div class="font-pills" id="vis-fonts" role="group" aria-label="Tipografía de lectura">
          ${DIARY_FONTS.map(
            ([k, label]) => `<button type="button" data-vfont="${k}" class="${k === fontMode ? 'on' : ''}">${esc(label)}</button>`
          ).join('')}
        </div>`
      : '';
    return `<section class="vis-section">
      <div class="row" style="margin-bottom:.75rem">
        <h2>Diario compartido</h2>
        <div style="display:flex;align-items:center;gap:.75rem;flex-wrap:wrap">
          ${fontBar}
          <span class="meta">${list.length} ${list.length === 1 ? 'página' : 'páginas'}</span>
        </div>
      </div>
      ${
        list.length
          ? `<div class="grid vis-diary-grid">${list
              .map(
                (j) => `<article class="card vis-diary-card font-${esc(fontMode)}" data-vdiary="${esc(j.id)}" tabindex="0" role="button">
                  <div class="row" style="margin:0 0 .35rem">
                    <span class="meta">${esc(formatLongDate(j.entry_date))}</span>
                    <span class="tag" style="color:var(--accent)">${esc(j.mood || '')}</span>
                  </div>
                  <h3>${j.is_favorite ? `<span style="color:var(--accent)">${I('star', true)}</span> ` : ''}${esc(j.title)}</h3>
                  <p class="vis-diary-excerpt">${esc((j.content || '').slice(0, 220))}${(j.content || '').length > 220 ? '…' : ''}</p>
                  <span class="vis-read-link">Leer página completa</span>
                </article>`
              )
              .join('')}</div>`
          : '<div class="card empty-card"><p class="soft" style="margin:0">No hay páginas del diario compartidas por ahora.</p></div>'
      }
    </section>`;
  }

  function renderNotesBlock(showFilterBar) {
    const list = filteredNotes();
    const filterBar = showFilterBar
      ? `<div class="seg-bar" id="vis-ncats" style="margin-bottom:.9rem">
          <button type="button" class="seg-btn ${noteCatFilter === '' ? 'on' : ''}" data-vc="">Todas</button>
          ${NOTE_CATEGORIES.map((c) => `<button type="button" class="seg-btn ${noteCatFilter === c ? 'on' : ''}" data-vc="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>`
      : '';
    return `<section class="vis-section">
      <div class="row" style="margin-bottom:.75rem">
        <h2>Notas y cosas compartidas</h2>
        <span class="meta">${list.length} ${list.length === 1 ? 'nota' : 'notas'}</span>
      </div>
      ${filterBar}
      ${
        list.length
          ? `<div class="grid">${list
              .map(
                (n) => `<article class="card">
                  <div class="row" style="margin:0 0 .3rem">
                    <h3>${esc(n.title)}</h3>
                    <span class="tag" style="color:var(--accent)">${esc(n.category || '')}</span>
                  </div>
                  <p class="meta">${esc(n.status || 'pendiente')}</p>
                  ${n.description ? `<p class="txt">${esc(n.description)}</p>` : ''}
                  ${
                    /^https?:\/\//i.test(n.url || '')
                      ? `<p style="margin:.35rem 0 0"><a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-weight:500">Abrir enlace</a></p>`
                      : ''
                  }
                </article>`
              )
              .join('')}</div>`
          : '<div class="card empty-card"><p class="soft" style="margin:0">No hay notas compartidas por ahora.</p></div>'
      }
    </section>`;
  }

  function renderContent() {
    errEl.textContent = err;
    countsEl.textContent = `${photos.length} fotos · ${journal.length} páginas · ${notes.length} notas`;

    if (!photos.length && !journal.length && !notes.length && !err) {
      bodyEl.innerHTML = `<div class="card empty-card">
        <h3 style="margin-bottom:.35rem">Aún no hay publicaciones compartidas</h3>
        <p class="soft" style="margin:0">Cuando Romina marque alguna foto, página de su diario o nota como pública, aparecerá aquí automáticamente.</p>
      </div>`;
      return;
    }

    if (section === 'galeria') {
      bodyEl.innerHTML = renderGalleryBlock(true);
    } else if (section === 'diario') {
      bodyEl.innerHTML = renderDiaryBlock(true);
    } else if (section === 'notas') {
      bodyEl.innerHTML = renderNotesBlock(true);
    } else {
      bodyEl.innerHTML = [
        renderGalleryBlock(false),
        renderDiaryBlock(true),
        renderNotesBlock(false),
      ].join('');
    }
  }

  async function load() {
    err = '';
    try {
      [photos, journal, notes] = await Promise.all([
        db.listPublic('photos', 'created_at'),
        db.listPublic('journal_entries', 'entry_date'),
        db.listPublic('personal_items', 'created_at'),
      ]);
    } catch (e) {
      err = uiError(e, 'No se pudo cargar el contenido compartido.');
    }
    renderContent();
  }

  tabsEl.onclick = (e) => {
    const b = e.target.closest('[data-vtab]');
    if (!b) return;
    section = b.dataset.vtab;
    syncSectionButtons();
    renderContent();
  };

  searchEl.oninput = () => {
    q = searchEl.value;
    renderContent();
  };

  bodyEl.onclick = (e) => {
    const alb = e.target.closest('[data-va]');
    if (alb) {
      albumFilter = alb.dataset.va;
      renderContent();
      return;
    }
    const cat = e.target.closest('[data-vc]');
    if (cat) {
      noteCatFilter = cat.dataset.vc;
      renderContent();
      return;
    }
    const fBtn = e.target.closest('[data-vfont]');
    if (fBtn) {
      fontMode = fBtn.dataset.vfont;
      ls.set('r:visitor-font', fontMode);
      renderContent();
      return;
    }
    const fig = e.target.closest('[data-vphoto]');
    if (fig) {
      openPhotoModal(fig.dataset.vphoto);
      return;
    }
    const card = e.target.closest('[data-vdiary]');
    if (card) {
      openDiaryReader(card.dataset.vdiary);
    }
  };

  bodyEl.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const fig = e.target.closest('[data-vphoto]');
    if (fig) {
      e.preventDefault();
      openPhotoModal(fig.dataset.vphoto);
      return;
    }
    const card = e.target.closest('[data-vdiary]');
    if (card) {
      e.preventDefault();
      openDiaryReader(card.dataset.vdiary);
    }
  };

  syncSectionButtons();
  await load();
}
