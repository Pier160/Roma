import { CFG, NAV } from '../config.js';
import { $ } from '../state/store.js';
import { I } from './icons.js';
import { tgBtn } from './theme.js';

export function renderShell(activeTab, onLogout) {
  document.body.classList.add('in');
  $('#app').innerHTML = `<header>
      <a class="hd-brand" href="#dashboard"><i class="logo"></i>El espacio de Romina</a>
      <nav aria-label="Secciones">${NAV.map(([k, t]) => `<a href="#${k}" class="${k === activeTab ? 'on' : ''}">${t}</a>`).join('')}</nav>
      <div class="hd-actions">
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
