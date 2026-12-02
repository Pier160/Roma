import { DIARY_FONTS, DIARY_MOODS } from '../config.js';
import { $, db, esc, formatLongDate, iso, ls } from '../state/store.js';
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
              <div style="display:flex;align-items:center;gap:.75rem">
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
    delBtn.style.display = draft.id ? '' : 'none';
    updateWordCount();

    const list = visibleEntries();
    const idx = draft.id ? list.findIndex((r) => r.id === draft.id) : -1;
    if (draft.id && idx >= 0) {
      pageNumEl.textContent = `Página ${idx + 1} de ${list.length}`;
      prevBtn.disabled = idx <= 0;
      nextBtn.disabled = idx >= list.length - 1;
    } else {
      pageNumEl.textContent = draft.id ? 'Página archivada' : 'Hoja nueva';
      prevBtn.disabled = !list.length;
      nextBtn.disabled = true;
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
                ${r.is_favorite ? `<span style="color:var(--accent)">${I('star', true)}</span>` : ''}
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
      errEl.textContent = e.message || 'No se pudo cargar tu diario.';
    }
    renderIndex();
    renderSheet();
  }

  async function saveCurrent(e) {
    if (e) e.preventDefault();
    errEl.textContent = '';
    const payload = {
      ...(draft.id ? { id: draft.id } : {}),
      title: titleEl.value.trim(),
      entry_date: dateEl.value,
      mood: moodEl.value,
      content: contentEl.value.trim(),
      is_favorite: !!draft.is_favorite,
    };
    if (!payload.title || !payload.entry_date || !payload.content) {
      errEl.textContent = 'Completa título, fecha y contenido antes de guardar.';
      return;
    }
    saveBtn.disabled = true;
    saveBtn.textContent = 'Guardando…';
    try {
      const saved = await db.save('journal_entries', payload);
      isNewDraft = false;
      activeId = saved?.id || payload.id || null;
      await load(true);
    } catch (x) {
      errEl.textContent = x.message || 'No se pudo guardar la página.';
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Guardar';
    }
  }

  $('#d-new', el).onclick = () => {
    isNewDraft = true;
    activeId = null;
    draft = {
      title: '',
      entry_date: iso(new Date()),
      mood: DIARY_MOODS[1],
      content: '',
      is_favorite: false,
    };
    renderIndex();
    renderSheet();
    setMobilePane('sheet');
    titleEl.focus();
  };

  el.querySelectorAll('[data-pane-btn]').forEach((btn) => {
    btn.onclick = () => setMobilePane(btn.dataset.paneBtn);
  });

  $('#dq', el).oninput = (e) => {
    q = e.target.value;
    renderIndex();
    renderSheet();
  };

  $('#dm', el).onchange = (e) => {
    moodFilter = e.target.value;
    renderIndex();
    renderSheet();
  };

  $('#dfav', el).onclick = (e) => {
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
    isNewDraft = false;
    activeId = rowBtn.dataset.eid;
    renderIndex();
    renderSheet();
    setMobilePane('sheet');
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

  contentEl.oninput = updateWordCount;
  formEl.onsubmit = saveCurrent;

  prevBtn.onclick = () => {
    const list = visibleEntries();
    if (!list.length) return;
    if (isNewDraft) {
      isNewDraft = false;
      activeId = list[0].id;
    } else {
      const idx = list.findIndex((r) => r.id === activeId);
      if (idx > 0) activeId = list[idx - 1].id;
    }
    renderIndex();
    renderSheet();
  };

  nextBtn.onclick = () => {
    const list = visibleEntries();
    const idx = list.findIndex((r) => r.id === activeId);
    if (idx >= 0 && idx < list.length - 1) {
      isNewDraft = false;
      activeId = list[idx + 1].id;
      renderIndex();
      renderSheet();
    }
  };

  delBtn.onclick = async () => {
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
      errEl.textContent = x.message || 'No se pudo eliminar.';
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
