import { NOTE_CATEGORIES } from '../config.js';
import { $, db, esc, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';
import { confirmDialog, form } from '../ui/modal.js';

const FIELDS = [
  ['title', 'Título', 'text', 0, 1],
  ['category', 'Categoría', 'sel', NOTE_CATEGORIES],
  ['url', 'Enlace (opcional)', 'url'],
  ['description', 'Descripción', 'area'],
  ['status', 'Estado', 'sel', ['pendiente', 'cumplido']],
  ['isPublic', 'Visible en Contenido (pública para visitantes)', 'chk'],
];

export async function renderNotas(el) {
  let rows = [];
  let q = '';
  let categoryFilter = '';
  let err = '';

  el.innerHTML = `<div class="row">
      <h1>Otras cosas</h1>
      <button type="button" class="btn" id="n-new">${I('plus')} Nueva</button>
    </div>
    <div class="cal-toolbar">
      <div class="seg-bar" id="n-cats">
        <button type="button" class="seg-btn on" data-cat="">Todas</button>
        ${NOTE_CATEGORIES.map((c) => `<button type="button" class="seg-btn" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <input class="inp" id="nq" type="search" placeholder="Buscar notas, deseos o enlaces…" style="max-width:280px">
    </div>
    <p class="err" id="n-err" role="alert"></p>
    <div class="grid" id="n-grid"></div>`;

  const gridEl = $('#n-grid', el);
  const errEl = $('#n-err', el);
  const catsBar = $('#n-cats', el);
  const searchEl = $('#nq', el);

  const openModal = (row = {}) =>
    form(
      FIELDS,
      { category: NOTE_CATEGORIES[0], status: 'pendiente', isPublic: false, ...row },
      async (v) => {
        await db.save('personal_items', v);
        await load();
      },
      row.id ? 'Editar nota' : 'Nueva nota'
    );

  const renderGrid = () => {
    errEl.textContent = err;
    const query = q.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (!categoryFilter || r.category === categoryFilter) &&
        (!query ||
          [r.title, r.category, r.description, r.url, r.status]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query))
    );

    gridEl.innerHTML = list.length
      ? list
          .map(
            (r) => `<article class="card">
              <div class="row" style="margin:0 0 .3rem">
                <h3>${esc(r.title)}</h3>
                <span class="tag" style="color:var(--accent)">${esc(r.category || '')}</span>
              </div>
              <p class="meta" style="display:flex;align-items:center;gap:.55rem;flex-wrap:wrap">
                <span>${esc(r.status || 'pendiente')}</span>
                <span class="vis-tag ${r.isPublic ? 'pub' : 'priv'}">${
                  r.isPublic ? `${I('globe')} Visible en Contenido` : `${I('lock')} Privada`
                }</span>
              </p>
              ${r.description ? `<p class="txt">${esc(r.description)}</p>` : ''}
              ${
                /^https?:\/\//i.test(r.url || '')
                  ? `<p style="margin:.35rem 0 .7rem"><a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" style="color:var(--accent);font-weight:500">Abrir enlace</a></p>`
                  : ''
              }
              <div class="row" style="margin:0;justify-content:flex-start">
                <button type="button" class="btn2 ${r.isPublic ? 'on' : ''}" data-a="pub" data-id="${esc(r.id)}">${
                  r.isPublic ? `${I('lock')} Privatizar` : `${I('globe')} Compartir`
                }</button>
                <button type="button" class="btn2" data-a="st" data-id="${esc(r.id)}">${
                  r.status === 'pendiente' ? `${I('check')} Cumplido` : `${I('undo')} Pendiente`
                }</button>
                <button type="button" class="btn2" data-a="ed" data-id="${esc(r.id)}">Editar</button>
                <button type="button" class="btn2" data-a="del" data-id="${esc(r.id)}">Eliminar</button>
              </div>
            </article>`
          )
          .join('')
      : '<p class="soft">Aún no hay nada por aquí.</p>';
  };

  async function load() {
    try {
      rows = await db.list('personal_items', 'created_at');
      err = '';
    } catch (e) {
      err = uiError(e, 'No se pudieron cargar las notas.');
    }
    renderGrid();
  }

  $('#n-new', el).onclick = () => openModal();

  catsBar.onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    categoryFilter = b.dataset.cat;
    catsBar.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
    renderGrid();
  };

  searchEl.oninput = () => {
    q = searchEl.value;
    renderGrid();
  };

  gridEl.onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    const r = rows.find((x) => x.id === b.dataset.id);
    if (!r) return;

    try {
      if (a === 'ed') {
        openModal(r);
      } else if (a === 'pub') {
        await db.save('personal_items', {
          id: r.id,
          isPublic: !r.isPublic,
        });
        await load();
      } else if (a === 'st') {
        await db.save('personal_items', {
          id: r.id,
          status: r.status === 'pendiente' ? 'cumplido' : 'pendiente',
        });
        await load();
      } else if (a === 'del') {
        const ok = await confirmDialog({
          title: 'Eliminar nota',
          message: `¿Seguro que quieres eliminar "${r.title}"?`,
        });
        if (ok) {
          await db.del('personal_items', r.id);
          await load();
        }
      }
    } catch (x) {
      err = uiError(x, 'Ocurrió un error.');
      renderGrid();
    }
  };

  await load();
}
