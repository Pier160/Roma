import { SUPPORT_CATEGORIES, SUPPORT_STATUSES } from '../config.js';
import { $, db, esc, getUser, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';
import { confirmDialog, form } from '../ui/modal.js';

const EDIT_FIELDS = [
  ['category', 'Tipo', 'sel', SUPPORT_CATEGORIES],
  ['title', 'Asunto', 'text', 0, 1],
  ['message', 'Detalles', 'area', 0, 1],
];

const STATUS_LABELS = {
  abierto: 'Abierto',
  'en revisión': 'En revisión',
  resuelto: 'Resuelto',
};

function fmtDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export async function renderSoporte(el) {
  const user = getUser();
  let rows = [];
  let selectedCat = SUPPORT_CATEGORIES[0];
  let statusFilter = '';
  let q = '';
  let err = '';

  el.innerHTML = `<div class="row">
      <div>
        <h1>Soporte y mejoras</h1>
        <p class="soft" style="margin:.25rem 0 0">Reporta cualquier fallo que encuentres o cuéntame ideas nuevas para tu espacio.</p>
      </div>
      <div class="sup-head-actions">
        <button type="button" class="btn2" id="sup-refresh">Actualizar</button>
      </div>
    </div>

    <section class="card sup-compose" aria-label="Enviar reporte o idea">
      <div class="sup-compose-top">
        <h2>Nuevo mensaje para soporte</h2>
        <div class="seg-bar" id="sup-cat-pick">
          ${SUPPORT_CATEGORIES.map(
            (c) =>
              `<button type="button" class="seg-btn ${c === selectedCat ? 'on' : ''}" data-cat="${esc(c)}">${
                c === 'Error' ? 'Error / Problema' : 'Idea / Mejora'
              }</button>`
          ).join('')}
        </div>
      </div>
      <form id="sup-form" class="sup-form">
        <label>
          <span class="meta">Asunto</span>
          <input class="inp" id="sup-title" maxlength="200" required placeholder="Ej. No carga una foto o quiero agregar una nueva sección…">
        </label>
        <label>
          <span class="meta">Cuéntame qué pasó o qué te gustaría mejorar</span>
          <textarea class="inp" id="sup-msg" rows="3" maxlength="4000" required placeholder="Describe los detalles para poder ayudarte rápido…"></textarea>
        </label>
        <p class="err" id="sup-form-err" role="alert"></p>
        <div class="row end" style="margin:0">
          <button type="submit" class="btn" id="sup-send">${I('send')} Enviar a soporte</button>
        </div>
      </form>
    </section>

    <div class="cal-toolbar" style="margin-top:1.25rem">
      <div class="seg-bar" id="sup-statuses">
        <button type="button" class="seg-btn on" data-st="">Todos</button>
        ${SUPPORT_STATUSES.map(
          (st) => `<button type="button" class="seg-btn" data-st="${esc(st)}">${esc(STATUS_LABELS[st] || st)}</button>`
        ).join('')}
      </div>
      <input class="inp" id="sup-q" type="search" placeholder="Buscar mensajes o respuestas…" style="max-width:280px">
    </div>

    <p class="err" id="sup-err" role="alert"></p>
    <div class="sup-list" id="sup-list"></div>`;

  const listEl = $('#sup-list', el);
  const errEl = $('#sup-err', el);
  const formEl = $('#sup-form', el);
  const formErrEl = $('#sup-form-err', el);
  const titleEl = $('#sup-title', el);
  const msgEl = $('#sup-msg', el);
  const sendBtn = $('#sup-send', el);
  const catPick = $('#sup-cat-pick', el);
  const stBar = $('#sup-statuses', el);
  const searchEl = $('#sup-q', el);

  const renderList = () => {
    errEl.textContent = err;
    const query = q.trim().toLowerCase();
    const filtered = rows.filter(
      (r) =>
        (!statusFilter || r.status === statusFilter) &&
        (!query ||
          [r.title, r.message, r.category, r.adminReply, r.status]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query))
    );

    if (!filtered.length) {
      listEl.innerHTML = `<div class="card empty-card"><p class="soft" style="margin:0">Aún no hay mensajes en esta vista. Cuando envíes un reporte o idea aparecerá aquí junto con la respuesta de soporte.</p></div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((r) => {
        const isOwner = user && r.ownerId === user.uid;
        const canEdit = isOwner && r.status !== 'resuelto';
        const canDel = isOwner && r.status === 'abierto';
        const statusSlug = String(r.status || 'abierto')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, '-');
        return `<article class="card sup-card">
          <div class="sup-card-hd">
            <div class="sup-badges">
              <span class="sup-badge sup-cat-${r.category === 'Idea' ? 'idea' : 'error'}">${
                r.category === 'Idea' ? 'Idea / Mejora' : 'Error'
              }</span>
              <span class="sup-badge sup-st-${esc(statusSlug)}">${esc(STATUS_LABELS[r.status] || r.status)}</span>
            </div>
            <span class="meta">${esc(fmtDateTime(r.created_at))}</span>
          </div>

          <h3 style="margin:.35rem 0 .25rem">${esc(r.title)}</h3>
          <p class="txt" style="margin:0 0 .5rem">${esc(r.message)}</p>

          ${
            r.adminReply
              ? `<div class="sup-reply">
                  <div class="sup-reply-hd">
                    <strong>${I('reply')} Respuesta de Soporte (Anónimo)</strong>
                    ${r.repliedAt ? `<span class="meta">${esc(fmtDateTime(r.repliedAt))}</span>` : ''}
                  </div>
                  <p class="txt" style="margin:.3rem 0 0">${esc(r.adminReply)}</p>
                </div>`
              : `<p class="meta" style="margin:.35rem 0 0">Pendiente de respuesta de soporte.</p>`
          }

          ${
            canEdit || canDel
              ? `<div class="row" style="margin:.8rem 0 0;justify-content:flex-start">
                  ${canEdit ? `<button type="button" class="btn2" data-a="ed" data-id="${esc(r.id)}">Editar</button>` : ''}
                  ${canDel ? `<button type="button" class="btn2" data-a="del" data-id="${esc(r.id)}">${I('trash')} Eliminar</button>` : ''}
                </div>`
              : ''
          }
        </article>`;
      })
      .join('');
  };

  async function load() {
    try {
      rows = await db.list('support_tickets', 'created_at');
      err = '';
    } catch (e) {
      err = uiError(e, 'No se pudieron cargar los mensajes de soporte.');
    }
    renderList();
  }

  catPick.onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    selectedCat = b.dataset.cat;
    catPick.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
  };

  stBar.onclick = (e) => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    statusFilter = b.dataset.st;
    stBar.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
    renderList();
  };

  searchEl.oninput = () => {
    q = searchEl.value;
    renderList();
  };

  $('#sup-refresh', el).onclick = () => load();

  formEl.onsubmit = async (e) => {
    e.preventDefault();
    formErrEl.textContent = '';
    const title = titleEl.value.trim();
    const message = msgEl.value.trim();
    if (!title || !message) {
      formErrEl.textContent = 'Completa el asunto y la descripción antes de enviar.';
      return;
    }
    sendBtn.disabled = true;
    sendBtn.textContent = 'Enviando…';
    try {
      await db.save('support_tickets', {
        category: selectedCat,
        title,
        message,
        authorName: user?.displayName || 'Romina',
      });
      titleEl.value = '';
      msgEl.value = '';
      await load();
    } catch (x) {
      formErrEl.textContent = uiError(x, 'No se pudo enviar el mensaje.');
    } finally {
      sendBtn.disabled = false;
      sendBtn.innerHTML = `${I('send')} Enviar a soporte`;
    }
  };

  listEl.onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const action = b.dataset.a;
    const r = rows.find((x) => x.id === b.dataset.id);
    if (!r) return;

    try {
      if (action === 'ed') {
        form(
          EDIT_FIELDS,
          r,
          async (v) => {
            await db.save('support_tickets', v);
            await load();
          },
          'Editar mensaje de soporte'
        );
      } else if (action === 'del') {
        const ok = await confirmDialog({
          title: 'Eliminar mensaje',
          message: `¿Seguro que quieres eliminar "${r.title}"?`,
        });
        if (ok) {
          await db.del('support_tickets', r.id);
          await load();
        }
      }
    } catch (x) {
      err = uiError(x, 'No se pudo completar la acción.');
      renderList();
    }
  };

  await load();
}
