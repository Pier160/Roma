import { SUPPORT_CATEGORIES, SUPPORT_STATUSES } from '../config.js';
import { $, db, esc, getSpaceOwnerInfo, getUser, isSupportAdmin, resetSpaceOwner, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';
import { confirmDialog } from '../ui/modal.js';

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

export async function renderSoporteAdmin(el) {
  const user = getUser();
  if (!isSupportAdmin(user)) {
    location.hash = 'soporte';
    return;
  }

  let rows = [];
  let statusFilter = '';
  let catFilter = '';
  let q = '';
  let err = '';
  let notice = '';

  el.innerHTML = `<div class="sup-admin-banner card">
      <div class="row" style="margin:0">
        <div>
          <span class="sup-admin-kicker">${I('shield')} Consola de soporte</span>
          <h1 style="margin-top:.25rem">Reportes e ideas de Romina</h1>
          <p class="soft" style="margin:.25rem 0 0">Revisa los fallos o sugerencias que envió Romina, cambia su estado y respóndele directamente.</p>
        </div>
        <div class="sup-head-actions">
          <button type="button" class="btn2" id="sa-owner-btn" style="display:none">Liberar propietaria</button>
          <button type="button" class="btn" id="sa-refresh">Actualizar lista</button>
        </div>
      </div>
      <div class="sup-stats" id="sa-stats"></div>
      <p class="meta" id="sa-owner-meta" style="margin:.65rem 0 0"></p>
    </div>

    <div class="cal-toolbar" style="margin-top:1.15rem">
      <div class="seg-bar" id="sa-statuses">
        <button type="button" class="seg-btn on" data-st="">Todos</button>
        ${SUPPORT_STATUSES.map(
          (st) => `<button type="button" class="seg-btn" data-st="${esc(st)}">${esc(STATUS_LABELS[st] || st)}</button>`
        ).join('')}
      </div>
      <div class="seg-bar" id="sa-cats">
        <button type="button" class="seg-btn on" data-cat="">Todos los tipos</button>
        ${SUPPORT_CATEGORIES.map(
          (c) => `<button type="button" class="seg-btn" data-cat="${esc(c)}">${c === 'Error' ? 'Errores' : 'Ideas'}</button>`
        ).join('')}
      </div>
      <input class="inp" id="sa-q" type="search" placeholder="Buscar por asunto, mensaje o respuesta…" style="max-width:280px">
    </div>

    <p class="err" id="sa-err" role="alert"></p>
    <p class="sup-notice" id="sa-notice" role="status"></p>
    <div class="sup-list" id="sa-list"></div>`;

  const statsEl = $('#sa-stats', el);
  const listEl = $('#sa-list', el);
  const errEl = $('#sa-err', el);
  const noticeEl = $('#sa-notice', el);
  const stBar = $('#sa-statuses', el);
  const catBar = $('#sa-cats', el);
  const searchEl = $('#sa-q', el);

  const renderStats = () => {
    const openCount = rows.filter((r) => r.status === 'abierto').length;
    const reviewCount = rows.filter((r) => r.status === 'en revisión').length;
    const doneCount = rows.filter((r) => r.status === 'resuelto').length;
    statsEl.innerHTML = `<div class="sup-stat"><strong>${openCount}</strong><span>Abiertos</span></div>
      <div class="sup-stat"><strong>${reviewCount}</strong><span>En revisión</span></div>
      <div class="sup-stat"><strong>${doneCount}</strong><span>Resueltos</span></div>
      <div class="sup-stat"><strong>${rows.length}</strong><span>Total</span></div>`;
  };

  const renderList = () => {
    renderStats();
    errEl.textContent = err;
    noticeEl.textContent = notice;

    const query = q.trim().toLowerCase();
    const filtered = rows.filter(
      (r) =>
        (!statusFilter || r.status === statusFilter) &&
        (!catFilter || r.category === catFilter) &&
        (!query ||
          [r.title, r.message, r.category, r.adminReply, r.status, r.authorName]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query))
    );

    if (!filtered.length) {
      listEl.innerHTML = `<div class="card empty-card"><p class="soft" style="margin:0">No hay reportes o ideas que coincidan con este filtro.</p></div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((r) => {
        const statusSlug = String(r.status || 'abierto')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\s+/g, '-');
        return `<article class="card sup-card sup-admin-card" data-ticket="${esc(r.id)}">
          <div class="sup-card-hd">
            <div class="sup-badges">
              <span class="sup-badge sup-cat-${r.category === 'Idea' ? 'idea' : 'error'}">${
                r.category === 'Idea' ? 'Idea / Mejora' : 'Error'
              }</span>
              <span class="sup-badge sup-st-${esc(statusSlug)}">${esc(STATUS_LABELS[r.status] || r.status)}</span>
              <span class="meta">De: <strong>${esc(r.authorName || 'Romina')}</strong></span>
            </div>
            <span class="meta">${esc(fmtDateTime(r.created_at))}</span>
          </div>

          <h3 style="margin:.4rem 0 .25rem">${esc(r.title)}</h3>
          <p class="txt" style="margin:0 0 .85rem">${esc(r.message)}</p>

          <div class="sup-admin-controls">
            <div class="sup-admin-row">
              <label style="min-width:190px">
                <span class="meta">Estado</span>
                <select class="inp" data-status-sel="${esc(r.id)}">
                  ${SUPPORT_STATUSES.map(
                    (st) =>
                      `<option value="${esc(st)}" ${r.status === st ? 'selected' : ''}>${esc(
                        STATUS_LABELS[st] || st
                      )}</option>`
                  ).join('')}
                </select>
              </label>
              ${
                r.repliedAt
                  ? `<span class="meta">Última respuesta enviada: ${esc(fmtDateTime(r.repliedAt))}</span>`
                  : `<span class="meta">Aún sin respuesta publicada</span>`
              }
            </div>

            <label style="display:grid;gap:.25rem">
              <span class="meta">Tu respuesta para Romina</span>
              <textarea class="inp" rows="3" maxlength="4000" data-reply-txt="${esc(r.id)}" placeholder="Escribe aquí tu respuesta sobre el error o la idea…">${esc(
                r.adminReply || ''
              )}</textarea>
            </label>

            <div class="row" style="margin:0;justify-content:space-between">
              <div class="sup-head-actions">
                <button type="button" class="btn" data-a="reply" data-id="${esc(r.id)}">${I('send')} Guardar respuesta</button>
                <button type="button" class="btn2" data-a="status" data-id="${esc(r.id)}">${I('check')} Solo cambiar estado</button>
              </div>
              <button type="button" class="btn2" data-a="del" data-id="${esc(r.id)}">${I('trash')} Eliminar</button>
            </div>
          </div>
        </article>`;
      })
      .join('');
  };

  const ownerBtn = $('#sa-owner-btn', el);
  const ownerMeta = $('#sa-owner-meta', el);

  async function refreshOwnerInfo() {
    try {
      const info = await getSpaceOwnerInfo();
      if (info?.ownerUid) {
        ownerMeta.textContent = `Propietaria vinculada (UID: ${info.ownerUid.slice(0, 10)}…). Los demás usuarios que entren con Google verán solo Contenido público.`;
        ownerBtn.style.display = '';
      } else {
        ownerMeta.textContent = 'Aún no hay propietaria vinculada. La primera persona que entre por "Ingresar" quedará vinculada como Romina.';
        ownerBtn.style.display = 'none';
      }
    } catch {
      ownerMeta.textContent = '';
      ownerBtn.style.display = 'none';
    }
  }

  async function load() {
    try {
      [rows] = await Promise.all([db.list('support_tickets', 'created_at'), refreshOwnerInfo()]);
      err = '';
    } catch (e) {
      err = uiError(e, 'No se pudieron cargar los tickets de soporte.');
    }
    renderList();
  }

  stBar.onclick = (e) => {
    const b = e.target.closest('[data-st]');
    if (!b) return;
    statusFilter = b.dataset.st;
    stBar.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
    renderList();
  };

  catBar.onclick = (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    catFilter = b.dataset.cat;
    catBar.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
    renderList();
  };

  searchEl.oninput = () => {
    q = searchEl.value;
    renderList();
  };

  $('#sa-refresh', el).onclick = () => {
    notice = '';
    load();
  };

  ownerBtn.onclick = async () => {
    const ok = await confirmDialog({
      title: 'Restablecer vinculación de propietaria',
      message: '¿Quieres liberar la vinculación actual para que Romina vuelva a vincular su cuenta al pulsar "Ingresar"?',
      confirmText: 'Liberar',
    });
    if (!ok) return;
    err = '';
    notice = '';
    try {
      await resetSpaceOwner();
      notice = 'Vinculación restablecida. El próximo acceso por "Ingresar" registrará a la propietaria.';
      await refreshOwnerInfo();
      renderList();
    } catch (x) {
      err = uiError(x, 'No se pudo restablecer la vinculación.');
      renderList();
    }
  };

  listEl.onclick = async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const action = b.dataset.a;
    const id = b.dataset.id;
    const r = rows.find((x) => x.id === id);
    if (!r) return;

    const card = b.closest('[data-ticket]');
    const sel = card?.querySelector(`[data-status-sel="${id}"]`);
    const txt = card?.querySelector(`[data-reply-txt="${id}"]`);

    err = '';
    notice = '';

    try {
      if (action === 'reply') {
        const replyVal = (txt?.value || '').trim();
        if (!replyVal) {
          err = 'Escribe una respuesta antes de guardarla.';
          errEl.textContent = err;
          txt?.focus();
          return;
        }
        b.disabled = true;
        await db.save('support_tickets', {
          id,
          status: sel?.value || r.status,
          adminReply: replyVal,
        });
        notice = `Respuesta guardada en "${r.title}".`;
        await load();
      } else if (action === 'status') {
        b.disabled = true;
        await db.save('support_tickets', {
          id,
          status: sel?.value || r.status,
        });
        notice = `Estado actualizado en "${r.title}".`;
        await load();
      } else if (action === 'del') {
        const ok = await confirmDialog({
          title: 'Eliminar reporte',
          message: `¿Seguro que quieres eliminar "${r.title}"?`,
        });
        if (ok) {
          await db.del('support_tickets', id);
          notice = `Mensaje "${r.title}" eliminado.`;
          await load();
        }
      }
    } catch (x) {
      err = uiError(x, 'No se pudo guardar el cambio.');
      renderList();
    }
  };

  await load();
}
