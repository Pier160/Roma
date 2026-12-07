import { NAV } from './config.js';
import { ensureSpaceOwnerAccess, getUser, initAuth, isSupportAdmin, logout } from './state/store.js';
import { initEffects, syncEffects } from './ui/effects.js';
import { renderShell, renderSupportShell, renderVisitorShell } from './ui/header.js';
import { initSelectObserver } from './ui/modal.js';
import { initTheme } from './ui/theme.js';
import { renderCalendario } from './tabs/calendario.js';
import { renderContenido } from './tabs/contenido.js';
import { renderDiario } from './tabs/diario.js';
import { renderGaleria } from './tabs/galeria.js';
import { renderInicio } from './tabs/inicio.js';
import { renderLanding } from './tabs/landing.js';
import { renderNotas } from './tabs/notas.js';
import { renderSoporte } from './tabs/soporte.js';
import { renderSoporteAdmin } from './tabs/soporteAdmin.js';

let pendingOptions = {};
let landingNotice = '';
let routeSeq = 0;

const TABS = {
  dashboard: renderInicio,
  calendario: renderCalendario,
  diario: renderDiario,
  galeria: renderGaleria,
  notas: renderNotas,
  soporte: renderSoporte,
  'soporte-admin': renderSoporteAdmin,
  contenido: renderContenido,
};

export function navigate(tab, options = {}) {
  pendingOptions = options || {};
  if (location.hash.slice(1) === tab) {
    route();
  } else {
    location.hash = tab;
  }
}

async function route() {
  const seq = ++routeSeq;
  const user = getUser();

  if (!user) {
    syncEffects(null, '');
    const msg = landingNotice;
    landingNotice = '';
    renderLanding(msg);
    return;
  }

  if (sessionStorage.getItem('r:support-entry') === '1') {
    sessionStorage.removeItem('r:support-entry');
    if (isSupportAdmin(user)) {
      if (location.hash.slice(1) !== 'soporte-admin') {
        location.hash = 'soporte-admin';
        return;
      }
    } else {
      landingNotice = 'Acceso exclusivo para soporte. Usa "Ingresar" para entrar al espacio.';
      logout();
      return;
    }
  }

  if (sessionStorage.getItem('r:visitor-entry') === '1') {
    sessionStorage.removeItem('r:visitor-entry');
    if (location.hash.slice(1) !== 'contenido') {
      location.hash = 'contenido';
      return;
    }
  }

  const fromOwnerEntry = sessionStorage.getItem('r:owner-entry') === '1';
  if (fromOwnerEntry) {
    sessionStorage.removeItem('r:owner-entry');
  }

  const h = location.hash.slice(1);
  const canAccessWorkspace = await ensureSpaceOwnerAccess(fromOwnerEntry);
  if (seq !== routeSeq) return;

  if (h === 'contenido') {
    syncEffects(user, 'contenido');
    pendingOptions = {};
    const mainEl = renderVisitorShell(logout, { canEnterWorkspace: canAccessWorkspace });
    renderContenido(mainEl);
    return;
  }

  if (!canAccessWorkspace) {
    if (location.hash.slice(1) !== 'contenido') {
      location.hash = 'contenido';
      return;
    }
  }

  if (h === 'soporte-admin') {
    if (!isSupportAdmin(user)) {
      location.hash = 'soporte';
      return;
    }
  } else if (!NAV.some(([k]) => k === h)) {
    location.hash = 'dashboard';
    return;
  }

  syncEffects(user, h);

  const opts = pendingOptions;
  pendingOptions = {};

  const mainEl = h === 'soporte-admin' ? renderSupportShell(logout) : renderShell(h, logout);
  const renderTab = TABS[h] || renderInicio;
  renderTab(mainEl, opts);
}

initTheme();
initSelectObserver();
initEffects();
addEventListener('hashchange', route);
initAuth(route);
