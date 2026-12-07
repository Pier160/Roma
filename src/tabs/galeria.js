import { ALBUMS } from '../config.js';
import { $, db, esc, savePortrait, shrinkImage, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';
import { confirmDialog, form } from '../ui/modal.js';

export async function renderGaleria(el, options = {}) {
  let rows = [];
  let albumFilter = '';
  let file = null;
  let previewUrl = null;
  let uploadOpen = !!options.upload;

  el.innerHTML = `<div class="row">
      <h1>Galería</h1>
      <button type="button" class="btn" id="gal-toggle">${I('plus')} Subir foto</button>
    </div>
    <div class="seg-bar" id="gal-albums" style="margin-bottom:1rem">
      <button type="button" class="seg-btn on" data-album="">Todas</button>
      ${ALBUMS.map((a) => `<button type="button" class="seg-btn" data-album="${esc(a)}">${esc(a)}</button>`).join('')}
    </div>
    <form class="card grid upload-panel" id="gf" style="display:${uploadOpen ? 'grid' : 'none'}">
      <label class="file" for="gi">${I('image')}<span id="gn">Elegir una foto</span></label>
      <input type="file" id="gi" accept="image/jpeg,image/png,image/webp" hidden>
      <img id="gp" alt="Vista previa" style="max-height:140px;border-radius:1rem;display:none">
      <input class="inp" name="title" placeholder="Título" required>
      <input class="inp" name="taken_on" type="date" aria-label="Fecha del recuerdo">
      <select class="inp" name="album">${ALBUMS.map((a) => `<option ${a === 'Día a día' ? 'selected' : ''}>${esc(a)}</option>`).join('')}</select>
      <input class="inp" name="caption" placeholder="Pie de foto">
      <label class="vis-check"><input type="checkbox" name="isPublic"><span>${I('globe')} Visible en Contenido (pública para visitantes)</span></label>
      <button class="btn" id="gb" type="submit">Guardar foto</button>
    </form>
    <p class="err" id="ge" role="alert"></p>
    <div class="masonry" id="gl"></div>`;

  const uploadForm = $('#gf', el);
  const toggleBtn = $('#gal-toggle', el);
  const albumsBar = $('#gal-albums', el);
  const gridEl = $('#gl', el);
  const errEl = $('#ge', el);

  const setErr = (t) => {
    errEl.textContent = t || '';
  };

  const filtered = () => (albumFilter ? rows.filter((r) => r.album === albumFilter) : rows);

  const renderGrid = () => {
    const list = filtered();
    gridEl.innerHTML = list.length
      ? list
          .map(
            (p) => `<figure data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="Ver ${esc(p.title)}">
              ${p.isPublic ? `<span class="pub-badge" title="Visible en Contenido">${I('globe')} Pública</span>` : ''}
              <img src="${esc(p.path)}" alt="${esc(p.title)}" loading="lazy">
              <figcaption>${esc(p.title)} · ${esc(p.album || '')}</figcaption>
            </figure>`
          )
          .join('')
      : `<p class="soft">Todavía no hay recuerdos aquí. Sube el primero ${I('spark')}</p>`;
  };

  async function load() {
    setErr('');
    try {
      rows = await db.list('photos', 'created_at');
    } catch (e) {
      setErr(uiError(e, 'No se pudieron cargar las fotos.'));
    }
    renderGrid();
  }

  function openLightbox(photoId) {
    const list = filtered();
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
        <p class="meta" style="color:#ddd">${esc([p.taken_on, p.album, p.isPublic ? 'Visible en Contenido' : 'Solo mío'].filter(Boolean).join(' · '))}</p>
        <p style="margin:0">${esc(p.caption || '')}</p>
        <p class="meta" id="lb-status" style="margin:0;color:#8ee4af;min-height:1.2em"></p>
        <div class="row" style="justify-content:flex-start;margin:0;flex-wrap:wrap">
          <button type="button" class="btn2" data-q="pub" style="color:#fff">${
            p.isPublic ? `${I('lock')} Hacer privada` : `${I('globe')} Compartir en Contenido`
          }</button>
          <button type="button" class="btn2" data-q="cover" style="color:#fff">Usar como portada</button>
          <button type="button" class="btn2" data-q="e" style="color:#fff">Editar</button>
          <button type="button" class="btn2" data-q="d" style="color:#fff">Eliminar</button>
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

    o.onclick = async (ev) => {
      const btn = ev.target.closest('[data-q]');
      const q = btn?.dataset.q;
      if (ev.target === o || q === 'c') return cleanup();
      const p = list[idx];
      if (!p) return;

      if (q === 'prev' && idx > 0) {
        idx -= 1;
        draw();
      } else if (q === 'next' && idx < list.length - 1) {
        idx += 1;
        draw();
      } else if (q === 'pub') {
        const nextVal = !p.isPublic;
        if (btn) btn.disabled = true;
        try {
          const updated = await db.save('photos', { id: p.id, isPublic: nextVal });
          p.isPublic = Boolean(updated?.isPublic ?? nextVal);
          const rowRef = rows.find((r) => r.id === p.id);
          if (rowRef) rowRef.isPublic = p.isPublic;
          renderGrid();
          draw();
          const st = o.querySelector('#lb-status');
          if (st) st.textContent = p.isPublic ? 'Ahora es visible en Contenido.' : 'Foto cambiada a solo privada.';
        } catch (x) {
          const st = o.querySelector('#lb-status');
          if (st) {
            st.style.color = '#ffb3b3';
            st.textContent = uiError(x, 'No se pudo cambiar la visibilidad.');
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      } else if (q === 'cover') {
        const st = o.querySelector('#lb-status');
        if (btn) btn.disabled = true;
        try {
          await savePortrait(p.path);
          if (st) st.textContent = 'Portada guardada en la base de datos.';
        } catch (x) {
          if (st) {
            st.style.color = '#ffb3b3';
            st.textContent = uiError(x, 'No se pudo actualizar la portada.');
          }
        } finally {
          if (btn) btn.disabled = false;
        }
      } else if (q === 'e') {
        cleanup();
        form(
          [
            ['title', 'Título', 'text', 0, 1],
            ['taken_on', 'Fecha del recuerdo', 'date'],
            ['album', 'Álbum', 'sel', ALBUMS],
            ['caption', 'Pie de foto', 'area'],
            ['isPublic', 'Visible en Contenido (pública para visitantes)', 'chk'],
          ],
          p,
          async (v) => {
            await db.save('photos', v);
            await load();
          },
          'Editar foto'
        );
      } else if (q === 'd') {
        const ok = await confirmDialog({
          title: 'Eliminar foto',
          message: `¿Seguro que quieres eliminar "${p.title}"?`,
        });
        if (ok) {
          try {
            await db.del('photos', p.id);
            cleanup();
            await load();
          } catch (x) {
            cleanup();
            setErr(uiError(x));
          }
        }
      }
    };

    draw();
    document.body.append(o);
  }

  toggleBtn.onclick = () => {
    uploadOpen = !uploadOpen;
    uploadForm.style.display = uploadOpen ? 'grid' : 'none';
  };

  albumsBar.onclick = (e) => {
    const b = e.target.closest('[data-album]');
    if (!b) return;
    albumFilter = b.dataset.album;
    albumsBar.querySelectorAll('.seg-btn').forEach((x) => x.classList.toggle('on', x === b));
    renderGrid();
  };

  $('#gi', el).onchange = (e) => {
    setErr();
    const f = e.target.files[0];
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) {
      e.target.value = '';
      return setErr('Formato no válido: usa JPG, PNG o WebP.');
    }
    if (f.size > 20 * 1024 * 1024) {
      e.target.value = '';
      return setErr('La imagen supera los 20 MB.');
    }
    file = f;
    $('#gn', el).textContent = f.name;
    $('.file', el).classList.add('has');
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(f);
    const p = $('#gp', el);
    p.src = previewUrl;
    p.style.display = 'block';
  };

  uploadForm.onsubmit = async (e) => {
    e.preventDefault();
    if (!file) return setErr('Elige una imagen primero.');
    const fd = new FormData(e.target);
    const btn = $('#gb', el);
    btn.disabled = true;
    btn.textContent = 'Subiendo…';
    setErr();
    try {
      const path = await shrinkImage(file);
      await db.save('photos', {
        title: fd.get('title'),
        taken_on: fd.get('taken_on') || null,
        album: fd.get('album'),
        caption: fd.get('caption') || null,
        isPublic: fd.has('isPublic'),
        path,
      });
      e.target.reset();
      file = null;
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        previewUrl = null;
      }
      $('#gn', el).textContent = 'Elegir una foto';
      $('.file', el).classList.remove('has');
      $('#gp', el).style.display = 'none';
      uploadOpen = false;
      uploadForm.style.display = 'none';
      await load();
    } catch (x) {
      setErr(uiError(x, 'No se pudo subir la foto.'));
    } finally {
      btn.disabled = false;
      btn.textContent = 'Guardar foto';
    }
  };

  gridEl.onclick = (e) => {
    const fig = e.target.closest('figure');
    if (fig) openLightbox(fig.dataset.id);
  };

  gridEl.onkeydown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const fig = e.target.closest('figure');
    if (fig) {
      e.preventDefault();
      openLightbox(fig.dataset.id);
    }
  };

  await load();
  if (options.photoId) {
    openLightbox(options.photoId);
  }
}
