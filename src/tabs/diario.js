import { DIARY_FONTS, DIARY_MOODS } from '../config.js';
import { $, db, esc, formatLongDate, iso, ls, uiError } from '../state/store.js';
import { BOTANICAL_ORNAMENT, I } from '../ui/icons.js';
import { confirmDialog } from '../ui/modal.js';

export async function renderDiario(el, options = {}) {
  let rows = [];
  let q = '';
  let moodFilter = '';
  let onlyFavorites = false;
  let fontMode = ls.get('r:diary-font', 'cursive') || 'cursive';
  let mobilePane = options.newEntry || options.entryId ? 'sheet' : 'index';
  let activeId = options.entryId || null;
  let isNewDraft = !!options.newEntry;
  let draft = {
    title: '',
    entry_date: iso(new Date()),
    mood: DIARY_MOODS[1],
    content: '',
    is_favorite: false,
    isPublic: false,
  };

  el.innerHTML = `<div class="diary-top">
      <h1>Diario</h1>
      <button type="button" class="btn" id="d-new">${I('plus')} Nueva página</button>
    </div>
    <div class="diary-mobile-switch">
      <button type="button" class="btn2 on" data-pane-btn="index">Índice</button>
      <button type="button" class="btn2" data-pane-btn="sheet">Hoja abierta</button>
    </div>
    <div class="book-wrap">
      <div class="book font-${esc(fontMode)}" id="book" data-pane="${mobilePane}">
        <div class="book-ribbon" aria-hidden="true"></div>
        <section class="book-page left" aria-label="Índice del diario">
          <div class="book-ornament">
            <strong>Índice de páginas</strong>
            ${BOTANICAL_ORNAMENT}
          </div>
          <div class="book-filters">
            <input class="inp" id="dq" type="search" placeholder="Buscar en tu diario…">
            <div class="book-filter-row">
              <select class="inp" id="dm" aria-label="Filtrar por estado de ánimo">
                <option value="">Todos los ánimos</option>
                ${DIARY_MOODS.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
              </select>
              <button type="button" class="btn2" id="dfav" aria-pressed="false">${I('star')} Favoritas</button>
            </div>
          </div>
          <div class="book-index" id="d-index"></div>
        </section>

        <section class="book-page right" aria-label="Hoja de escritura">
          <form id="d-form" style="display:flex;flex-direction:column;gap:.8rem;flex:1">
            <div class="sheet-head">
              <div class="font-pills" id="d-fonts" role="group" aria-label="Tipografía del diario">
                ${DIARY_FONTS.map(
                  ([k, label]) =>
                    `<button type="button" data-font="${k}" class="${k === fontMode ? 'on' : ''}">${esc(label)}</button>`
                ).join('')}
              </div>
              <div style="display:flex;align-items:center;gap:.55rem;flex-wrap:wrap">
                <button type="button" class="btn2 vis-toggle" id="d-pub-btn" title="Elige si esta página es visible en Contenido">${I('lock')} Privada</button>
                <button type="button" class="btn2 fav-toggle" id="d-fav-btn">${I('star')} Favorita</button>
                <span class="meta" id="d-words">0 palabras</span>
              </div>
            </div>

            <div class="sheet-meta">
              <input class="sheet-title" id="d-title" placeholder="Título de esta página…" required>
              <input class="inp" id="d-date" type="date" style="width:auto" required aria-label="Fecha">
              <select class="inp" id="d-mood" style="width:auto;min-width:130px" aria-label="Estado de ánimo">
                ${DIARY_MOODS.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join('')}
              </select>
            </div>

            <div class="book-ruled">
              <textarea class="sheet-textarea" id="d-content" placeholder="Escribe sin prisa sobre estas líneas…" required></textarea>
            </div>

            <p class="err" id="d-err" role="alert" style="margin:0"></p>

            <div class="sheet-foot">
              <div class="sheet-pager">
                <button type="button" class="btn2" id="d-prev" aria-label="Página anterior">${I('prev')} Anterior</button>
                <span class="meta" id="d-page-num">Nueva</span>
                <button type="button" class="btn2" id="d-next" aria-label="Página siguiente">Siguiente ${I('next')}</button>
              </div>
              <div style="display:flex;gap:.45rem;align-items:center">
                <button type="button" class="btn2" id="d-del" style="display:none">Eliminar</button>
                <button type="submit" class="btn" id="d-save">Guardar</button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </div>`;

  const bookEl = $('#book', el);
  const indexEl = $('#d-index', el);
  const formEl = $('#d-form', el);
  const titleEl = $('#d-title', el);
  const dateEl = $('#d-date', el);
  const moodEl = $('#d-mood', el);
  const contentEl = $('#d-content', el);
  const favBtn = $('#d-fav-btn', el);
  const pubBtn = $('#d-pub-btn', el);
  const wordsEl = $('#d-words', el);
  const pageNumEl = $('#d-page-num', el);
  const prevBtn = $('#d-prev', el);
  const nextBtn = $('#d-next', el);
  const delBtn = $('#d-del', el);
  const saveBtn = $('#d-save', el);
  const errEl = $('#d-err', el);

  const visibleEntries = () => {
    const query = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!moodFilter || r.mood === moodFilter) &&
        (!onlyFavorites || r.is_favorite) &&
        (!query ||
          [r.title, r.content, r.mood, r.entry_date].filter(Boolean).join(' ').toLowerCase().includes(query))
    );
  };

  const updateWordCount = () => {
    const text = contentEl.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    wordsEl.textContent = `${count} ${count === 1 ? 'palabra' : 'palabras'}`;
  };

  const setMobilePane = (pane) => {
    mobilePane = pane;
    bookEl.dataset.pane = pane;
    el.querySelectorAll('[data-pane-btn]').forEach((b) => b.classList.toggle('on', b.dataset.paneBtn === pane));
  };

  const syncSelectDisplay = (sel, val) => {
    sel.value = val;
    const cs = sel.nextElementSibling;
    if (cs?.classList.contains('cs')) {
      const span = cs.querySelector('.cs-b span');
      if (span) span.textContent = val;
    }
  };

  let flipTimer = null;
  let pendingCommit = null;
  let saveFlashTimer = null;

  const commitFlip = () => {
    if (flipTimer) {
      clearTimeout(flipTimer);
      flipTimer = null;
    }
    bookEl.querySelectorAll('.book-flip-layer').forEach((n) => n.remove());
    if (pendingCommit) {
      const fn = pendingCommit;
      pendingCommit = null;
      fn();
    }
  };

  const getCurrentSnapshot = () => ({
    title: titleEl.value.trim() || 'Sin título',
    dateLabel: dateEl.value ? formatLongDate(dateEl.value) : '',
    mood: moodEl.value || '',
    content: contentEl.value || '',
    wordsLabel: wordsEl.textContent || '0 palabras',
    pageLabel: pageNumEl.textContent || '',
  });

  const getEntrySnapshot = (entry) => {
    const content = entry?.content || '';
    const wc = content.trim() ? content.trim().split(/\s+/).length : 0;
    return entry
      ? {
          title: entry.title || 'Sin título',
          dateLabel: entry.entry_date ? formatLongDate(entry.entry_date) : '',
          mood: entry.mood || '',
          content,
          wordsLabel: `${wc} ${wc === 1 ? 'palabra' : 'palabras'}`,
          pageLabel: 'Página del diario',
        }
      : {
          title: 'Hoja nueva',
          dateLabel: formatLongDate(iso(new Date())),
          mood: DIARY_MOODS[1],
          content: '',
          wordsLabel: '0 palabras',
          pageLabel: 'Hoja nueva',
        };
  };

  const turnPage = (dir, applyChange, targetSnapshot = null) => {
    commitFlip();
    const outSnap = getCurrentSnapshot();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobileIndex = matchMedia('(max-width: 900px)').matches && bookEl.dataset.pane === 'index';

    if (reduced || isMobileIndex) {
      applyChange();
      return;
    }

    const leafSnap = dir === 'next' ? outSnap : targetSnapshot || outSnap;
    const frontHtml = `<div class="book-flip-head-bar">
        <span>Diario de Romina</span>
        <span>${esc(leafSnap.wordsLabel || '')}</span>
      </div>
      <div class="book-flip-title">${esc(leafSnap.title)}</div>
      <div class="book-flip-meta">
        <span>${esc(leafSnap.dateLabel)}</span>
        ${leafSnap.mood ? `<span>·</span><span>${esc(leafSnap.mood)}</span>` : ''}
      </div>
      <div class="book-flip-body">${esc(leafSnap.content)}</div>
      <div class="book-flip-foot-bar">
        <span>${esc(leafSnap.pageLabel || '')}</span>
      </div>`;

    const makeFront = () =>
      `<div class="curl-face front"><div class="curl-sheet-clone">${frontHtml}</div></div>`;
    const makeBack = () =>
      `<div class="curl-face back"><div class="curl-back-clone"><div class="book-flip-back-lines"></div></div></div>`;

    const layer = document.createElement('div');
    layer.className = `book-flip-layer dir-${dir}`;
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = `<div class="book-flip-under-shadow"></div>
      <div class="book-flip-drop-shadow"></div>
      <div class="book-flip-sheet">
        <div class="curl-seg curl-seg-1">
          ${makeFront()}${makeBack()}
          <div class="curl-seg curl-seg-2">
            ${makeFront()}${makeBack()}
            <div class="curl-seg curl-seg-3">
              ${makeFront()}${makeBack()}
              <div class="curl-seg curl-seg-4">
                ${makeFront()}${makeBack()}
              </div>
            </div>
          </div>
        </div>
      </div>`;

    if (dir === 'next') {
      applyChange();
      bookEl.append(layer);
      flipTimer = setTimeout(commitFlip, 930);
    } else {
      pendingCommit = applyChange;
      bookEl.append(layer);
      flipTimer = setTimeout(commitFlip, 930);
    }
  };

  const renderSheet = () => {
    const current = isNewDraft ? null : rows.find((r) => r.id === activeId) || rows[0] || null;
    if (!isNewDraft && current) {
      activeId = current.id;
      draft = {
        id: current.id,
        title: current.title || '',
        entry_date: current.entry_date || iso(new Date()),
        mood: current.mood || DIARY_MOODS[1],
        content: current.content || '',
        is_favorite: !!current.is_favorite,
        isPublic: !!current.isPublic,
      };
    } else {
      isNewDraft = true;
      activeId = null;
    }

    titleEl.value = draft.title;
    dateEl.value = draft.entry_date;
    syncSelectDisplay(moodEl, draft.mood);
    contentEl.value = draft.content;
    favBtn.classList.toggle('on', !!draft.is_favorite);
    favBtn.innerHTML = `${I('star', !!draft.is_favorite)} Favorita`;
    pubBtn.classList.toggle('on', !!draft.isPublic);
    pubBtn.innerHTML = draft.isPublic ? `${I('globe')} Pública` : `${I('lock')} Privada`;
    delBtn.style.display = draft.id ? '' : 'none';
    updateWordCount();

    const list = visibleEntries();
    const idx = draft.id ? list.findIndex((r) => r.id === draft.id) : -1;
    if (draft.id && idx >= 0) {
      pageNumEl.textContent = `Página ${idx + 1} de ${list.length}`;
      prevBtn.disabled = idx <= 0;
      nextBtn.disabled = false;
      nextBtn.title = idx < list.length - 1 ? 'Ir a la siguiente página' : 'Pasar a una hoja nueva';
    } else if (draft.id) {
      pageNumEl.textContent = 'Página archivada';
      prevBtn.disabled = !list.length;
      nextBtn.disabled = false;
      nextBtn.title = 'Pasar a una hoja nueva';
    } else {
      pageNumEl.textContent = 'Hoja nueva';
      prevBtn.disabled = !list.length;
      nextBtn.disabled = true;
      nextBtn.title = 'Guarda esta página o navega con el índice';
    }
  };

  const renderIndex = () => {
    const list = visibleEntries();
    indexEl.innerHTML = list.length
      ? list
          .map(
            (r) => `<button type="button" class="book-entry-row${!isNewDraft && r.id === activeId ? ' on' : ''}" data-eid="${esc(r.id)}">
              <div class="book-entry-top">
                <span>${esc(r.title)}</span>
                <span style="display:inline-flex;align-items:center;gap:.35rem">
                  ${r.isPublic ? `<span class="pub-inline" title="Visible en Contenido">${I('globe')}</span>` : ''}
                  ${r.is_favorite ? `<span style="color:var(--accent)">${I('star', true)}</span>` : ''}
                </span>
              </div>
              <div class="book-entry-meta">
                <span>${esc(formatLongDate(r.entry_date))}</span>
                <span>·</span>
                <span>${esc(r.mood || '')}</span>
              </div>
            </button>`
          )
          .join('')
      : '<p class="soft" style="margin:.5rem 0">No hay páginas que coincidan aún. ¡Escribe la primera!</p>';
  };

  const openBlankDraft = (focusTitle = true) => {
    isNewDraft = true;
    activeId = null;
    draft = {
      title: '',
      entry_date: iso(new Date()),
      mood: DIARY_MOODS[1],
      content: '',
      is_favorite: false,
      isPublic: false,
    };
    renderIndex();
    renderSheet();
    setMobilePane('sheet');
    if (focusTitle) titleEl.focus();
  };

  async function load(preserveSelection = false) {
    errEl.textContent = '';
    try {
      rows = await db.list('journal_entries', 'entry_date');
      if (!preserveSelection && !options.newEntry && !activeId && rows.length) {
        activeId = rows[0].id;
        isNewDraft = false;
      }
      if (activeId && !rows.some((r) => r.id === activeId)) {
        activeId = rows[0]?.id || null;
        isNewDraft = !activeId;
      }
    } catch (e) {
      errEl.textContent = uiError(e, 'No se pudo cargar tu diario.');
    }
    renderIndex();
    renderSheet();
  }

  async function saveCurrent(e) {
    if (e) e.preventDefault();
    commitFlip();
    errEl.textContent = '';
    const payload = {
      ...(draft.id ? { id: draft.id } : {}),
      title: titleEl.value.trim(),
      entry_date: dateEl.value,
      mood: moodEl.value,
      content: contentEl.value.trim(),
      is_favorite: !!draft.is_favorite,
      isPublic: !!draft.isPublic,
    };
    if (!payload.title || !payload.entry_date || !payload.content) {
      errEl.textContent = 'Completa título, fecha y contenido antes de guardar.';
      return;
    }
    clearTimeout(saveFlashTimer);
    saveBtn.disabled = true;
    saveBtn.textContent = 'Guardando…';
    let didSave = false;
    try {
      const saved = await db.save('journal_entries', payload);
      isNewDraft = false;
      activeId = saved?.id || payload.id || null;
      await load(true);
      didSave = true;
    } catch (x) {
      errEl.textContent = uiError(x, 'No se pudo guardar la página.');
    } finally {
      saveBtn.disabled = false;
      if (didSave) {
        saveBtn.textContent = 'Guardado ✓';
        saveFlashTimer = setTimeout(() => {
          if (document.body.contains(saveBtn)) saveBtn.textContent = 'Guardar';
        }, 1400);
      } else {
        saveBtn.textContent = 'Guardar';
      }
    }
  }

  $('#d-new', el).onclick = () => {
    if (isNewDraft && !titleEl.value.trim() && !contentEl.value.trim()) {
      setMobilePane('sheet');
      titleEl.focus();
      return;
    }
    setMobilePane('sheet');
    turnPage('next', () => openBlankDraft(true), getEntrySnapshot(null));
  };

  el.querySelectorAll('[data-pane-btn]').forEach((btn) => {
    btn.onclick = () => {
      commitFlip();
      setMobilePane(btn.dataset.paneBtn);
    };
  });

  $('#dq', el).oninput = (e) => {
    commitFlip();
    q = e.target.value;
    renderIndex();
    renderSheet();
  };

  $('#dm', el).onchange = (e) => {
    commitFlip();
    moodFilter = e.target.value;
    renderIndex();
    renderSheet();
  };

  $('#dfav', el).onclick = (e) => {
    commitFlip();
    const b = e.currentTarget;
    onlyFavorites = !onlyFavorites;
    b.classList.toggle('on', onlyFavorites);
    b.setAttribute('aria-pressed', String(onlyFavorites));
    renderIndex();
    renderSheet();
  };

  indexEl.onclick = (e) => {
    const rowBtn = e.target.closest('[data-eid]');
    if (!rowBtn) return;
    const targetId = rowBtn.dataset.eid;
    if (!isNewDraft && targetId === activeId) {
      setMobilePane('sheet');
      return;
    }
    const list = visibleEntries();
    const curIdx = isNewDraft ? list.length : list.findIndex((r) => r.id === activeId);
    const nextIdx = list.findIndex((r) => r.id === targetId);
    const targetEntry = list[nextIdx] || rows.find((r) => r.id === targetId);
    const dir = curIdx >= 0 && nextIdx >= 0 && nextIdx < curIdx ? 'prev' : 'next';
    setMobilePane('sheet');
    turnPage(
      dir,
      () => {
        isNewDraft = false;
        activeId = targetId;
        renderIndex();
        renderSheet();
      },
      getEntrySnapshot(targetEntry)
    );
  };

  $('#d-fonts', el).onclick = (e) => {
    const btn = e.target.closest('[data-font]');
    if (!btn) return;
    fontMode = btn.dataset.font;
    ls.set('r:diary-font', fontMode);
    bookEl.className = `book font-${fontMode}`;
    $('#d-fonts', el)
      .querySelectorAll('button')
      .forEach((b) => b.classList.toggle('on', b === btn));
  };

  favBtn.onclick = () => {
    draft.is_favorite = !draft.is_favorite;
    favBtn.classList.toggle('on', draft.is_favorite);
    favBtn.innerHTML = `${I('star', draft.is_favorite)} Favorita`;
  };

  pubBtn.onclick = async () => {
    errEl.textContent = '';
    const nextVal = !draft.isPublic;
    draft.isPublic = nextVal;
    pubBtn.classList.toggle('on', nextVal);
    pubBtn.innerHTML = nextVal ? `${I('globe')} Pública` : `${I('lock')} Privada`;
    if (!draft.id) return;
    pubBtn.disabled = true;
    try {
      const updated = await db.save('journal_entries', { id: draft.id, isPublic: nextVal });
      const finalVal = Boolean(updated?.isPublic ?? nextVal);
      draft.isPublic = finalVal;
      const rowRef = rows.find((r) => r.id === draft.id);
      if (rowRef) rowRef.isPublic = finalVal;
      pubBtn.classList.toggle('on', finalVal);
      pubBtn.innerHTML = finalVal ? `${I('globe')} Pública` : `${I('lock')} Privada`;
      renderIndex();
    } catch (x) {
      draft.isPublic = !nextVal;
      pubBtn.classList.toggle('on', !nextVal);
      pubBtn.innerHTML = !nextVal ? `${I('globe')} Pública` : `${I('lock')} Privada`;
      errEl.textContent = uiError(x, 'No se pudo actualizar la visibilidad.');
    } finally {
      pubBtn.disabled = false;
    }
  };

  contentEl.oninput = updateWordCount;
  formEl.onsubmit = saveCurrent;

  prevBtn.onclick = () => {
    const list = visibleEntries();
    if (!list.length) return;
    let targetEntry = null;
    if (isNewDraft) {
      targetEntry = list[list.length - 1];
    } else {
      const idx = list.findIndex((r) => r.id === activeId);
      if (idx > 0) targetEntry = list[idx - 1];
      else if (idx === -1) targetEntry = list[0];
    }
    if (!targetEntry) return;
    turnPage(
      'prev',
      () => {
        isNewDraft = false;
        activeId = targetEntry.id;
        renderIndex();
        renderSheet();
      },
      getEntrySnapshot(targetEntry)
    );
  };

  nextBtn.onclick = () => {
    const list = visibleEntries();
    if (isNewDraft) return;
    const idx = list.findIndex((r) => r.id === activeId);
    if (idx >= 0 && idx < list.length - 1) {
      const targetEntry = list[idx + 1];
      turnPage(
        'next',
        () => {
          isNewDraft = false;
          activeId = targetEntry.id;
          renderIndex();
          renderSheet();
        },
        getEntrySnapshot(targetEntry)
      );
    } else {
      turnPage('next', () => openBlankDraft(true), getEntrySnapshot(null));
    }
  };

  delBtn.onclick = async () => {
    commitFlip();
    if (!draft.id) return;
    const ok = await confirmDialog({
      title: 'Eliminar página del diario',
      message: `¿Quieres eliminar "${draft.title || 'esta página'}"? No se puede deshacer.`,
    });
    if (!ok) return;
    try {
      await db.del('journal_entries', draft.id);
      activeId = null;
      isNewDraft = false;
      await load();
    } catch (x) {
      errEl.textContent = uiError(x, 'No se pudo eliminar.');
    }
  };

  const onShortcut = (e) => {
    if (!document.body.contains(el)) {
      removeEventListener('keydown', onShortcut);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveCurrent();
    }
  };
  addEventListener('keydown', onShortcut);

  await load(!!options.newEntry || !!options.entryId);
  if (options.newEntry) {
    titleEl.focus();
  }
}
