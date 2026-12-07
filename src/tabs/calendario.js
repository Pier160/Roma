import { CALENDAR_CATEGORIES, col } from '../config.js';
import { $, db, esc, formatLongDate, iso, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';
import { confirmDialog, form } from '../ui/modal.js';

const FIELDS = [
  ['title', 'Título', 'text', 0, 1],
  ['event_date', 'Fecha', 'date', 0, 1],
  ['event_time', 'Hora (opcional)', 'time'],
  ['category', 'Categoría', 'sel', CALENDAR_CATEGORIES],
  ['description', 'Notas', 'area'],
  ['status', 'Estado', 'sel', ['pendiente', 'completado']],
];

export async function renderCalendario(el, options = {}) {
  const today = iso(new Date());
  let selectedDate = options.createOn || today;
  let monthCursor = new Date(`${selectedDate}T12:00:00`);
  monthCursor.setDate(1);
  let rows = [];
  let categoryFilter = '';
  let q = '';
  let err = '';

  el.innerHTML = `<div class="row">
      <h1>Calendario</h1>
      <button type="button" class="btn" id="cal-new">${I('plus')} Nuevo plan</button>
    </div>
    <div class="cal-toolbar">
      <div class="seg-bar" id="cal-cats">
        <button type="button" class="seg-btn on" data-cat="">Todas</button>
        ${CALENDAR_CATEGORIES.map(
          (c) =>
            `<button type="button" class="seg-btn" data-cat="${esc(c)}"><i class="cat-dot" style="background:${col(c)}"></i>${esc(c)}</button>`
        ).join('')}
      </div>
      <input class="inp" id="cal-q" type="search" placeholder="Buscar planes…" style="max-width:260px">
    </div>
    <p class="err" id="cal-err" role="alert"></p>
    <div id="cal-body"></div>`;

  const bodyEl = $('#cal-body', el);
  const errEl = $('#cal-err', el);
  const searchEl = $('#cal-q', el);
  const catsBar = $('#cal-cats', el);

  const openModal = (row = {}) =>
    form(
      FIELDS,
      { event_date: selectedDate, category: CALENDAR_CATEGORIES[0], status: 'pendiente', ...row },
      async (v) => {
        const saved = await db.save('calendar_events', v);
        if (saved?.event_date) {
          selectedDate = saved.event_date;
          const d = new Date(`${selectedDate}T12:00:00`);
          monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
        }
        await load();
      },
      row.id ? 'Editar plan' : 'Nuevo plan'
    );

  const filteredRows = () => {
    const query = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!categoryFilter || r.category === categoryFilter) &&
        (!query ||
          [r.title, r.category, r.description, r.event_date, r.status]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query))
    );
  };

  function renderBoardAndAgenda() {
    errEl.textContent = err;
    const list = filteredRows();
    const y = monthCursor.getFullYear();
    const mo = monthCursor.getMonth();
    const offset = (new Date(y, mo, 1).getDay() + 6) % 7;
    const totalDays = new Date(y, mo + 1, 0).getDate();

    let cells = '<i></i>'.repeat(offset);
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = iso(new Date(y, mo, d));
      const dayEvents = list
        .filter((r) => r.event_date === dateStr)
        .sort((a, b) => String(a.event_time || '99:99').localeCompare(String(b.event_time || '99:99')));
      const previews = dayEvents
        .slice(0, 3)
        .map(
          (ev) =>
            `<div class="day-pill${ev.status === 'completado' ? ' done' : ''}" style="border-left-color:${col(ev.category)}">${esc(
              ev.event_time ? `${ev.event_time} ${ev.title}` : ev.title
            )}</div>`
        )
        .join('');
      const more = dayEvents.length > 3 ? `<div class="day-more">+${dayEvents.length - 3} más</div>` : '';
      const dots = dayEvents
        .slice(0, 4)
        .map((ev) => `<b style="background:${col(ev.category)}"></b>`)
        .join('');
      const cls = ['day', dateStr === today ? 'today' : '', dateStr === selectedDate ? 'sel' : '']
        .filter(Boolean)
        .join(' ');

      cells += `<button type="button" class="${cls}" data-a="sel-day" data-d="${dateStr}" title="Clic para ver agenda · Doble clic para crear">
        <span class="day-num"><span>${d}</span></span>
        <div class="day-previews">${previews}${more}</div>
        <div class="day-dots">${dots}</div>
      </button>`;
    }

    const dayAgenda = list
      .filter((r) => r.event_date === selectedDate)
      .sort((a, b) => String(a.event_time || '99:99').localeCompare(String(b.event_time || '99:99')));

    const searchSection = q.trim()
      ? `<section class="card cal-results">
          <div class="row" style="margin-bottom:.75rem">
            <h3>Resultados para “${esc(q.trim())}”</h3>
            <span class="meta">${list.length} coincidencia(s)</span>
          </div>
          <div class="agenda-list">${
            list.length
              ? list
                  .map(
                    (r) => `<article class="agenda-item${r.status === 'completado' ? ' done' : ''}" style="border-left-color:${col(r.category)}">
                      <div class="agenda-item-top">
                        <div>
                          <strong>${esc(r.title)}</strong>
                          <p class="meta">${esc([r.event_date, r.event_time, r.category, r.status].filter(Boolean).join(' · '))}</p>
                        </div>
                        <button type="button" class="btn2" data-a="jump" data-d="${esc(r.event_date)}">Ver día</button>
                      </div>
                      ${r.description ? `<p class="txt" style="margin:0">${esc(r.description)}</p>` : ''}
                    </article>`
                  )
                  .join('')
              : '<p class="soft" style="margin:0">No hay planes que coincidan con tu búsqueda.</p>'
          }</div>
        </section>`
      : '';

    bodyEl.innerHTML = `<div class="cal-layout">
        <section class="card cal-board">
          <div class="cal-head">
            <div class="cal-nav">
              <button type="button" class="btn2 icon-btn" data-a="pm" aria-label="Mes anterior">${I('prev')}</button>
              <strong class="cap">${esc(monthCursor.toLocaleDateString('es', { month: 'long', year: 'numeric' }))}</strong>
              <button type="button" class="btn2 icon-btn" data-a="nm" aria-label="Mes siguiente">${I('next')}</button>
            </div>
            <button type="button" class="btn2" data-a="today">Hoy</button>
          </div>
          <div class="cal-legend">
            ${CALENDAR_CATEGORIES.map(
              (c) => `<span><i class="cat-dot" style="background:${col(c)}"></i>${esc(c)}</span>`
            ).join('')}
          </div>
          <div class="dows">${'LMXJVSD'.split('').map((l) => `<em>${l}</em>`).join('')}</div>
          <div class="days">${cells}</div>
        </section>

        <aside class="card cal-agenda">
          <div class="cal-agenda-hd">
            <div>
              <span class="meta">Agenda del día</span>
              <h2 class="cal-agenda-date">${esc(formatLongDate(selectedDate))}</h2>
            </div>
            <button type="button" class="btn2" data-a="add-day">${I('plus')} Añadir</button>
          </div>
          <div class="agenda-list">${
            dayAgenda.length
              ? dayAgenda
                  .map(
                    (r) => `<article class="agenda-item${r.status === 'completado' ? ' done' : ''}" style="border-left-color:${col(r.category)}">
                      <div class="agenda-item-top">
                        <div>
                          <strong>${esc(r.title)}</strong>
                          <p class="meta">${esc([r.event_time, r.category, r.status].filter(Boolean).join(' · '))}</p>
                        </div>
                      </div>
                      ${r.description ? `<p class="txt" style="margin:0">${esc(r.description)}</p>` : ''}
                      <div class="row" style="margin:.25rem 0 0;justify-content:flex-start">
                        <button type="button" class="btn2" data-a="st" data-id="${esc(r.id)}">${
                          r.status === 'pendiente' ? `${I('check')} Completar` : `${I('undo')} Reabrir`
                        }</button>
                        <button type="button" class="btn2" data-a="ed" data-id="${esc(r.id)}">Editar</button>
                        <button type="button" class="btn2" data-a="del" data-id="${esc(r.id)}">Eliminar</button>
                      </div>
                    </article>`
                  )
                  .join('')
              : '<p class="soft" style="margin:0">No hay planes para esta fecha. Haz clic en “Añadir” o doble clic en cualquier día.</p>'
          }</div>
        </aside>
      </div>
      ${searchSection}`;
  }

  async function load() {
    try {
      rows = await db.list('calendar_events', 'event_date');
      err = '';
    } catch (e) {
      err = uiError(e, 'No se pudo cargar el calendario.');
    }
    renderBoardAndAgenda();
  }

  $('#cal-new', el).onclick = () => openModal();

  catsBar.onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    categoryFilter = b.dataset.cat;
    catsBar.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
    renderBoardAndAgenda();
  };

  searchEl.oninput = () => {
    q = searchEl.value;
    renderBoardAndAgenda();
  };

  bodyEl.ondblclick = (e) => {
    const dayBtn = e.target.closest('[data-a="sel-day"]');
    if (!dayBtn) return;
    selectedDate = dayBtn.dataset.d;
    openModal({ event_date: selectedDate });
  };

  bodyEl.onclick = async (e) => {
    const btn = e.target.closest('[data-a]');
    if (!btn) return;
    const action = btn.dataset.a;
    const row = rows.find((r) => r.id === btn.dataset.id);

    try {
      if (action === 'sel-day' || action === 'jump') {
        selectedDate = btn.dataset.d;
        const d = new Date(`${selectedDate}T12:00:00`);
        monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
        renderBoardAndAgenda();
      } else if (action === 'pm') {
        monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1);
        renderBoardAndAgenda();
      } else if (action === 'nm') {
        monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1);
        renderBoardAndAgenda();
      } else if (action === 'today') {
        selectedDate = today;
        const d = new Date(`${today}T12:00:00`);
        monthCursor = new Date(d.getFullYear(), d.getMonth(), 1);
        renderBoardAndAgenda();
      } else if (action === 'add-day') {
        openModal({ event_date: selectedDate });
      } else if (action === 'ed' && row) {
        openModal(row);
      } else if (action === 'st' && row) {
        await db.save('calendar_events', {
          id: row.id,
          status: row.status === 'pendiente' ? 'completado' : 'pendiente',
        });
        await load();
      } else if (action === 'del' && row) {
        const ok = await confirmDialog({
          title: 'Eliminar plan',
          message: `¿Seguro que quieres eliminar "${row.title}"? No se puede deshacer.`,
        });
        if (ok) {
          await db.del('calendar_events', row.id);
          await load();
        }
      }
    } catch (x) {
      err = uiError(x, 'Ocurrió un error.');
      renderBoardAndAgenda();
    }
  };

  await load();
  if (options.createOn) {
    openModal({ event_date: options.createOn });
  }
}
