export const CFG = {
  photo: '',
  music: '',
  ytm: 'https://music.youtube.com/@cris_emejota',
};

export const NAV = [
  ['dashboard', 'Inicio'],
  ['calendario', 'Calendario'],
  ['diario', 'Diario'],
  ['galeria', 'Galería'],
  ['notas', 'Otras cosas'],
  ['soporte', 'Soporte'],
];

export const CALENDAR_CATEGORIES = [
  'Lo que pasará',
  'Lo que haré',
  'Deseo / Por hacer',
];

export const CALENDAR_COLORS = {
  'Lo que pasará': 'var(--accent)',
  'Lo que haré': 'var(--accent2)',
  'Deseo / Por hacer': '#8A8A8A',
};

export const col = (v) => CALENDAR_COLORS[v] || 'var(--accent2)';

export const DIARY_MOODS = [
  'Feliz',
  'Tranquila',
  'Pensativa',
  'Motivada',
  'Cansada',
];

export const DIARY_FONTS = [
  ['cursive', 'Cursiva'],
  ['editorial', 'Editorial'],
  ['clear', 'Clara'],
];

export const ALBUMS = [
  'Viajes',
  'Día a día',
  'Favoritas',
  'Especiales',
];

export const NOTE_CATEGORIES = [
  'Wishlist',
  'Lugares',
  'Música/Libros',
  'Nota rápida',
];

export const SUPPORT_CATEGORIES = [
  'Error',
  'Idea',
];

export const SUPPORT_STATUSES = [
  'abierto',
  'en revisión',
  'resuelto',
];

