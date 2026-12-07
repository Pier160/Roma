import { CFG } from '../config.js';
import { $, esc, fetchPortrait, login, ls, savePortrait, shrinkImage, uiError } from '../state/store.js';
import { I } from '../ui/icons.js';
import { tgBtn } from '../ui/theme.js';

function setupPortrait() {
  const pf = $('#pf');
  const pi = $('#pi');
  const chg = $('#chg');
  const pe = $('#pe');
  const placeholder = `<button class="ph" id="pa" type="button">${I('user')}<span>Toca para añadir su foto</span></button>`;

  const show = (src) => {
    if (src) {
      pf.innerHTML = `<img src="${esc(src)}" alt="Foto de Romina">`;
      pf.firstChild.onerror = () => show('');
    } else {
      pf.innerHTML = placeholder;
      $('#pa').onclick = () => pi.click();
    }
    chg.style.display = src && !CFG.photo ? '' : 'none';
  };

  pi.onchange = async (e) => {
    const f = e.target.files[0];
    pe.textContent = '';
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) {
      pe.textContent = 'Usa una imagen JPG, PNG o WebP.';
      return;
    }
    try {
      const dataUrl = await shrinkImage(f);
      show(dataUrl);
      const res = await savePortrait(dataUrl);
      if (!res.synced) {
        pe.style.color = 'var(--muted)';
        pe.textContent = 'Vista previa local lista. Haz clic en "Ingresar" para guardarla en la nube y verla en todos tus dispositivos.';
      }
    } catch {
      pe.style.color = '';
      pe.textContent = 'No se pudo guardar la imagen.';
    }
  };

  chg.onclick = () => pi.click();
  show(CFG.photo || ls.get('portada', ''));

  if (!CFG.photo) {
    fetchPortrait().then((remote) => {
      if (remote && !ls.get('portada_pending', false)) {
        show(remote);
      }
    });
  }
}

export function renderLanding(authNotice = '') {
  document.body.classList.remove('in', 'sup-theme');
  $('#app').innerHTML = `<div class="split land">
      <section class="hero">
        <div style="position:absolute;top:1rem;left:1rem">${tgBtn()}</div>
        <div class="land-top-actions">
          <button class="btn2" id="vis-go" type="button" title="Ver publicaciones compartidas">${I('globe')} Contenido</button>
          <button class="btn" id="go" type="button">Ingresar</button>
        </div>
        <p class="ey">Un rincón solo tuyo</p>
        <h1>El espacio<br>de <span>Romina</span></h1>
        <p class="soft" style="font-size:1.1rem;max-width:34rem">Aquí viven tus días, tus planes, tus palabras y tus recuerdos. Sin prisa, sin ruido, a tu manera.</p>
        <blockquote>“Cada día es una página nueva.”</blockquote>
        ${authNotice ? `<p class="err" role="alert" style="margin:0">${esc(authNotice)}</p>` : ''}
      </section>
      <div class="pic">
        <div class="frame"><div id="pf"></div></div>
        <button class="btn2" id="chg" type="button" style="display:none">${I('user')} Cambiar foto</button>
        <p class="err" id="pe" role="alert"></p>
        <input type="file" id="pi" accept="image/jpeg,image/png,image/webp" hidden>
      </div>
      <button class="btn2 sup-corner-btn" id="sup-go" type="button" title="Acceso exclusivo para soporte">${I('shield')} Soporte</button>
    </div>`;

  setupPortrait();

  const openLoginModal = ({ title, subtitle, label, entryMode }) => {
    const o = document.createElement('div');
    o.className = 'modal';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-label', label);
    o.innerHTML = `<div class="card box ${entryMode === 'support' ? 'sup-login-box' : ''}" style="max-width:420px">
      <h2>${esc(title)}</h2>
      <p class="soft" style="margin:0">${esc(subtitle)}</p>
      <p class="err" id="le" role="alert" style="margin:0"></p>
      <div class="row end" style="margin:0">
        <button type="button" class="btn2" data-x>Cancelar</button>
        <button type="button" class="btn" id="g-in">Continuar con Google</button>
      </div>
    </div>`;

    const cleanup = () => {
      removeEventListener('keydown', onKey);
      o.remove();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') cleanup();
    };
    addEventListener('keydown', onKey);

    o.onclick = (e) => {
      if (e.target === o || e.target.dataset.x !== undefined) cleanup();
    };

    const gBtn = o.querySelector('#g-in');
    const errEl = o.querySelector('#le');
    gBtn.onclick = async () => {
      errEl.textContent = '';
      gBtn.disabled = true;
      gBtn.textContent = 'Conectando…';
      sessionStorage.removeItem('r:support-entry');
      sessionStorage.removeItem('r:visitor-entry');
      sessionStorage.removeItem('r:owner-entry');
      if (entryMode === 'support') sessionStorage.setItem('r:support-entry', '1');
      else if (entryMode === 'visitor') sessionStorage.setItem('r:visitor-entry', '1');
      else if (entryMode === 'owner') sessionStorage.setItem('r:owner-entry', '1');

      try {
        await login();
        cleanup();
      } catch (err) {
        sessionStorage.removeItem('r:support-entry');
        sessionStorage.removeItem('r:visitor-entry');
        sessionStorage.removeItem('r:owner-entry');
        errEl.textContent = uiError(err, 'No se pudo iniciar sesión.');
        gBtn.disabled = false;
        gBtn.textContent = 'Continuar con Google';
      }
    };

    document.body.append(o);
    gBtn.focus();
  };

  $('#vis-go').onclick = () =>
    openLoginModal({
      title: 'Contenido compartido',
      subtitle: 'Inicia sesión con tu cuenta de Google para explorar las fotos, páginas del diario y notas que Romina decidió compartir.',
      label: 'Contenido compartido',
      entryMode: 'visitor',
    });

  $('#go').onclick = () =>
    openLoginModal({
      title: 'Ingresa a tu espacio',
      subtitle: 'Conecta tu cuenta de Google para acceder de forma segura a tu calendario, diario, galería y notas.',
      label: 'Ingresar a tu espacio',
      entryMode: 'owner',
    });

  $('#sup-go').onclick = () =>
    openLoginModal({
      title: 'Acceso Exclusivo de Soporte',
      subtitle: 'Solo tu cuenta autorizada de soporte puede entrar aquí; cualquier otro correo será rechazado automáticamente.',
      label: 'Acceso exclusivo de soporte',
      entryMode: 'support',
    });
}
