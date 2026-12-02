import { I } from './icons.js';

export const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
};

export const tgLabel = (dark) => (dark ? `${I('sun')} Día` : `${I('moon')} Noche`);

export function setTheme(t) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem('theme', t);
  } catch {}
  document.querySelectorAll('.tg').forEach((b) => {
    b.innerHTML = tgLabel(t === 'dark');
  });
}

export const tgBtn = () =>
  `<button class="btn2 tg" type="button" data-a="theme" aria-label="Cambiar entre modo día y modo noche">${tgLabel(isDark())}</button>`;

export function initTheme() {
  try {
    const saved = localStorage.getItem('theme');
    if (saved) document.documentElement.dataset.theme = saved;
  } catch {}

  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-a="theme"]');
    if (btn) setTheme(isDark() ? 'light' : 'dark');
  });
}
