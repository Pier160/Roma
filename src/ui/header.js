import { CFG, NAV } from '../config.js';
import { $, isSupportAdmin } from '../state/store.js';
import { I } from './icons.js';
import { tgBtn } from './theme.js';

export function renderShell(activeTab, onLogout) {
  document.body.classList.remove('sup-theme');
  document.body.classList.add('in');
  const adminBtn = isSupportAdmin()
    ? `<a class="btn2 admin-sup-btn ${activeTab === 'soporte-admin' ? 'on' : ''}" href="#soporte-admin" title="Ventana exclusiva de soporte" aria-label="Panel Soporte">${I('shield')}<span>Panel Soporte</span></a>`
    : '';

  $('#app').innerHTML = `<header>
      <a class="hd-brand" href="#dashboard"><i class="logo"></i>El espacio de Romina</a>
      <nav aria-label="Secciones">${NAV.map(([k, t]) => `<a href="#${k}" class="${k === activeTab ? 'on' : ''}">${t}</a>`).join('')}</nav>
      <div class="hd-actions">
        ${adminBtn}
        ${tgBtn()}
        <button class="btn2 icon-btn" id="lo" type="button" aria-label="Cerrar sesión" title="Cerrar sesión">${I('door')}</button>
      </div>
    </header>
    <main id="main"></main>`;

  $('#lo').onclick = onLogout;
  const mn = $('#main');
  mn.classList.add('fresh');
  setTimeout(() => mn.classList.remove('fresh'), 1200);
  return mn;
}

export function renderSupportShell(onLogout) {
  document.body.classList.add('in', 'sup-theme');
  $('#app').innerHTML = `<header class="sup-hd">
      <span class="hd-brand sup-admin-brand">
        <span class="sup-brand-mark">${I('shield')}</span>
        <span>Soporte · Anónimo</span>
      </span>
      <div class="hd-actions">
        <a class="btn2 sup-space-link" href="#dashboard">Ir al espacio</a>
        ${tgBtn()}
        <button class="btn2 icon-btn" id="lo" type="button" aria-label="Cerrar sesión" title="Cerrar sesión">${I('door')}</button>
      </div>
    </header>
    <main id="main"></main>`;

  $('#lo').onclick = onLogout;
  const mn = $('#main');
  mn.classList.add('fresh');
  setTimeout(() => mn.classList.remove('fresh'), 1200);
  return mn;
}

export function renderVisitorShell(onLogout, { canEnterWorkspace = false } = {}) {
  document.body.classList.remove('sup-theme');
  document.body.classList.add('in');
  const workspaceBtn = canEnterWorkspace
    ? `<a class="btn2" href="#dashboard" title="Volver al espacio privado">Mi espacio</a>`
    : '';

  $('#app').innerHTML = `<header class="vis-hd">
      <a class="hd-brand" href="#contenido"><i class="logo"></i>Contenido · Romina</a>
      <nav aria-label="Secciones compartidas" id="vis-nav">
        <button type="button" class="vis-nav-btn on" data-vsec="all">Todo</button>
        <button type="button" class="vis-nav-btn" data-vsec="galeria">Galería</button>
        <button type="button" class="vis-nav-btn" data-vsec="diario">Diario</button>
        <button type="button" class="vis-nav-btn" data-vsec="notas">Notas</button>
      </nav>
      <div class="hd-actions">
        ${workspaceBtn}
        ${tgBtn()}
        <button class="btn2 icon-btn" id="lo" type="button" aria-label="Cerrar sesión" title="Cerrar sesión">${I('door')}</button>
      </div>
    </header>
    <main id="main"></main>`;

  $('#lo').onclick = onLogout;
  const mn = $('#main');
  mn.classList.add('fresh');
  setTimeout(() => mn.classList.remove('fresh'), 1200);
  return mn;
}

export { CFG };
