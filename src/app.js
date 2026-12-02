import { NAV } from './config.js';
import { getUser, initAuth, logout } from './state/store.js';
import { initEffects, syncEffects } from './ui/effects.js';
import { renderShell } from './ui/header.js';
import { initSelectObserver } from './ui/modal.js';
import { initTheme } from './ui/theme.js';
import { renderCalendario } from './tabs/calendario.js';
import { renderDiario } from './tabs/diario.js';
import { renderGaleria } from './tabs/galeria.js';
import { renderInicio } from './tabs/inicio.js';
import { renderLanding } from './tabs/landing.js';
import { renderNotas } from './tabs/notas.js';

let pendingOptions = {};

const TABS = {
  dashboard: renderInicio,
  calendario: renderCalendario,
  diario: renderDiario,
  galeria: renderGaleria,
  notas: renderNotas,
};

export function navigate(tab, options = {}) {
  pendingOptions = options || {};
  if (location.hash.slice(1) === tab) {
    route();
  } else {
    location.hash = tab;
  }
}

function route() {
  const user = getUser();
  syncEffects(user);

  if (!user) {
    renderLanding();
    return;
  }

  const h = location.hash.slice(1);
  if (!NAV.some(([k]) => k === h)) {
    location.hash = 'dashboard';
    return;
  }

  const opts = pendingOptions;
  pendingOptions = {};

  const mainEl = renderShell(h, logout);
  const renderTab = TABS[h] || renderInicio;
  renderTab(mainEl, opts);
}

initTheme();
initSelectObserver();
initEffects();
addEventListener('hashchange', route);
initAuth(route);
