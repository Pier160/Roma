import { navigate } from '../app.js';
import { col } from '../config.js';
import { $, db, esc, formatLongDate, iso, ls, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';

export async function renderInicio(el) {
  const h = new Date().getHours();
  const hi = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const today = iso(new Date());
  const diaryFont = ls.get('r:diary-font', 'cursive') || 'cursive';

  el.innerHTML = `<section class="dash-hero">
      <div>
        <h1>${hi}, Romina</h1>
        <p class="dash-date">${esc(formatLongDate(today))}</p>
      </div>
      <div class="quick-actions">
        <button type="button" class="btn" data-go="diario-new">${I('book')} Escribir en el diario</button>
        <button type="button" class="btn2" data-go="cal-new">${I('plus')} Nuevo plan</button>
        <button type="button" class="btn2" data-go="gal-new">${I('image')} Subir foto</button>
      </div>
    </section>
    <p class="err" id="dash-err" role="alert"></p>
    <div class="dash-grid">
      <article class="card dash-card">
        <div class="dash-card-hd">
          <h3>Próximos planes</h3>
          <button type="button" class="btn2" data-go="calendario">Ver todo</button>
        </div>
        <div id="d1" class="soft">Cargando…</div>
      </article>
      <article class="card dash-card">
        <div class="dash-card-hd">
          <h3>Última entrada del diario</h3>
          <button type="button" class="btn2" data-go="diario">Abrir libro</button>
        </div>
        <div id="d2" class="soft">Cargando…</div>
      </article>
      <article class="card dash-card">
        <div class="dash-card-hd">
          <h3>Cosas pendientes</h3>
          <button type="button" class="btn2" data-go="notas">Ver todo</button>
        </div>
        <div id="d3" class="soft">Cargando…</div>
      </article>
      <article class="card dash-card">
        <div class="dash-card-hd">
          <h3>Recuerdos destacados</h3>
          <button type="button" class="btn2" data-go="galeria">Ir a galería</button>
        </div>
        <div id="d4" class="soft">Cargando…</div>
      </article>
    </div>`;

  let events = [];
  let journal = [];
  let notes = [];
  let photos = [];

  async function loadDashboard() {
    const errEl = $('#dash-err', el);
    errEl.textContent = '';
    try {
      [events, journal, notes, photos] = await Promise.all([
        db.list('calendar_events', 'event_date'),
        db.list('journal_entries', 'entry_date'),
        db.list('personal_items', 'created_at'),
        db.list('photos', 'created_at'),
      ]);

      const upcoming = events
        .filter((e) => e.status === 'pendiente' && e.event_date >= today)
        .sort((a, b) => String(a.event_date).localeCompare(String(b.event_date)) || String(a.event_time || '').localeCompare(String(b.event_time || '')))
        .slice(0, 5);

      $('#d1', el).innerHTML = upcoming.length
        ? `<div class="dash-list">${upcoming
            .map(
              (e) => `<div class="dash-item" style="border-left:3.5px solid ${col(e.category)}">
                <div class="dash-item-info">
                  <strong>${esc(e.title)}</strong>
                  <span class="meta">${esc([e.event_date, e.event_time, e.category].filter(Boolean).join(' · '))}</span>
                </div>
                <button type="button" class="btn2 icon-btn" data-toggle-ev="${esc(e.id)}" title="Marcar completado" aria-label="Marcar completado">${I('check')}</button>
              </div>`
            )
            .join('')}</div>`
        : '<p class="soft" style="margin:0">Nada pendiente por ahora.</p>';

      const latest = journal[0];
      $('#d2', el).innerHTML = latest
        ? `<div class="dash-diary-preview font-${esc(diaryFont)}" data-open-entry="${esc(latest.id)}" role="button" tabindex="0">
            <div class="row" style="margin:0 0 .35rem">
              <strong style="font-family:'Lora',serif;font-size:1.02rem">${latest.is_favorite ? `<span style="color:var(--accent)">${I('star', true)}</span> ` : ''}${esc(latest.title)}</strong>
              <span class="meta">${esc(latest.entry_date)} · ${esc(latest.mood || '')}</span>
            </div>
            <p class="soft" style="margin:0;white-space:pre-line">${esc((latest.content || '').slice(0, 200))}${(latest.content || '').length > 200 ? '…' : ''}</p>
          </div>`
        : '<p class="soft" style="margin:0">Aún no has escrito ninguna página.</p>';

      const pendingNotes = notes.filter((n) => n.status === 'pendiente').slice(0, 5);
      $('#d3', el).innerHTML = pendingNotes.length
        ? `<div class="dash-list">${pendingNotes
            .map(
              (n) => `<div class="dash-item">
                <div class="dash-item-info">
                  <strong>${esc(n.title)}</strong>
                  <span class="meta">${esc(n.category || '')}</span>
                </div>
                <button type="button" class="btn2 icon-btn" data-toggle-note="${esc(n.id)}" title="Marcar cumplido" aria-label="Marcar cumplido">${I('check')}</button>
              </div>`
            )
            .join('')}</div>`
        : '<p class="soft" style="margin:0">Todo al día por aquí.</p>';

      const favPhotos = photos.filter((p) => p.album === 'Favoritas');
      const pick = (favPhotos.length ? favPhotos : photos).slice(0, 3);
      $('#d4', el).innerHTML = pick.length
        ? `<div class="thumbs">${pick
            .map(
              (p) =>
                `<img src="${esc(p.path)}" alt="${esc(p.title)}" data-open-photo="${esc(p.id)}" tabindex="0" role="button">`
            )
            .join('')}</div>`
        : '<p class="soft" style="margin:0">Sube fotos en la galería para verlas aquí.</p>';
    } catch (err) {
      errEl.textContent = uiError(err, 'No se pudo cargar el resumen.');
    }
  }

  el.onclick = async (e) => {
    const goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      const target = goBtn.dataset.go;
      if (target === 'diario-new') return navigate('diario', { newEntry: true });
      if (target === 'cal-new') return navigate('calendario', { createOn: today });
      if (target === 'gal-new') return navigate('galeria', { upload: true });
      return navigate(target);
    }

    const evBtn = e.target.closest('[data-toggle-ev]');
    if (evBtn) {
      try {
        await db.save('calendar_events', { id: evBtn.dataset.toggleEv, status: 'completado' });
        await loadDashboard();
      } catch (err) {
        $('#dash-err', el).textContent = uiError(err);
      }
      return;
    }

    const noteBtn = e.target.closest('[data-toggle-note]');
    if (noteBtn) {
      try {
        await db.save('personal_items', { id: noteBtn.dataset.toggleNote, status: 'cumplido' });
        await loadDashboard();
      } catch (err) {
        $('#dash-err', el).textContent = uiError(err);
      }
      return;
    }

    const entryCard = e.target.closest('[data-open-entry]');
    if (entryCard) {
      return navigate('diario', { entryId: entryCard.dataset.openEntry });
    }

    const photoImg = e.target.closest('[data-open-photo]');
    if (photoImg) {
      return navigate('galeria', { photoId: photoImg.dataset.openPhoto });
    }
  };

  el.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const entryCard = e.target.closest('[data-open-entry]');
    if (entryCard) {
      e.preventDefault();
      navigate('diario', { entryId: entryCard.dataset.openEntry });
      return;
    }
    const photoImg = e.target.closest('[data-open-photo]');
    if (photoImg) {
      e.preventDefault();
      navigate('galeria', { photoId: photoImg.dataset.openPhoto });
    }
  };

  await loadDashboard();
}
