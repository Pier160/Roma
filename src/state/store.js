import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';

export const $ = (s, root = document) => root.querySelector(s);

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));

export const ls = {
  get(k, d) {
    try {
      const raw = localStorage.getItem(k);
      return raw === null ? d : JSON.parse(raw);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};

export const iso = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function formatLongDate(isoStr) {
  if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return isoStr || '';
  const [y, m, d] = isoStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const shrinkImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        reject(new Error('No se pudo procesar la imagen.'));
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen.'));
    };
    img.src = url;
  });

/* ---------- Autenticación (Firebase Google Sign-In) ---------- */
let currentUser = null;

export const getUser = () => currentUser;

export async function fetchPortrait() {
  try {
    const res = await fetch('/api/portrait');
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.imageData) {
      ls.set('portada', data.imageData);
      ls.set('portada_pending', false);
      return data.imageData;
    }
    return null;
  } catch {
    return null;
  }
}

export async function savePortrait(imageData) {
  ls.set('portada', imageData);
  if (!auth.currentUser) {
    ls.set('portada_pending', true);
    return { synced: false };
  }
  await apiFetch('/api/portrait', {
    method: 'PUT',
    body: JSON.stringify({ imageData }),
  });
  ls.set('portada_pending', false);
  return { synced: true };
}

async function syncPendingPortrait() {
  if (!auth.currentUser || !ls.get('portada_pending', false)) return;
  const pending = ls.get('portada', '');
  if (!pending) {
    ls.set('portada_pending', false);
    return;
  }
  try {
    await apiFetch('/api/portrait', {
      method: 'PUT',
      body: JSON.stringify({ imageData: pending }),
    });
    ls.set('portada_pending', false);
  } catch {
    // Keep pending flag if sync fails temporarily
  }
}

export function initAuth(onChange) {
  return new Promise((resolve) => {
    let settled = false;
    onAuthStateChanged(auth, (fbUser) => {
      const next = fbUser
        ? {
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'Romina',
          }
        : null;
      const changed = (next?.uid || null) !== (currentUser?.uid || null);
      currentUser = next;
      if (fbUser) syncPendingPortrait();
      if (!settled) {
        settled = true;
        resolve(currentUser);
        onChange(currentUser);
      } else if (changed) {
        onChange(currentUser);
      }
    });
  });
}

export async function login() {
  try {
    await signInWithPopup(auth, googleAuthProvider);
    await apiFetch('/api/me');
    await syncPendingPortrait();
  } catch (err) {
    if (err?.code === 'auth/popup-closed-by-user') {
      throw new Error('Inicio de sesión cancelado.');
    }
    if (err?.code === 'auth/popup-blocked') {
      throw new Error('Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.');
    }
    if (err?.code === 'auth/unauthorized-domain') {
      throw new Error('Este dominio no está autorizado en la configuración de Firebase Auth.');
    }
    throw new Error(err?.message || 'No se pudo iniciar sesión con Google.');
  }
}

export async function logout() {
  await signOut(auth);
  location.hash = '';
}

/* ---------- Llamadas autenticadas al backend (Cloud SQL) ---------- */
export async function apiFetch(path, opts = {}) {
  const fbUser = auth.currentUser;
  if (!fbUser) {
    throw new Error('Debes iniciar sesión para continuar.');
  }
  const token = await fbUser.getIdToken();
  const headers = {
    ...(opts.headers || {}),
    Authorization: `Bearer ${token}`,
  };
  if (opts.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(path, { ...opts, headers });
  if (res.status === 204) return null;
  const raw = await res.text();
  let data = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `Error del servidor (${res.status}).`);
  }
  return data;
}

const ROUTES = {
  calendar_events: '/api/calendar',
  journal_entries: '/api/journal',
  photos: '/api/photos',
  personal_items: '/api/notes',
};

export const db = {
  async list(table, order) {
    const endpoint = ROUTES[table];
    if (!endpoint) throw new Error(`Tabla no soportada: ${table}`);
    const rows = (await apiFetch(endpoint)) || [];
    if (!order) return rows;
    return [...rows].sort((a, b) => String(b[order] || '').localeCompare(String(a[order] || '')));
  },
  async save(table, row) {
    const endpoint = ROUTES[table];
    if (!endpoint) throw new Error(`Tabla no soportada: ${table}`);
    const { id, ...payload } = row;
    if (id) {
      return apiFetch(`${endpoint}/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    }
    return apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async del(table, id) {
    const endpoint = ROUTES[table];
    if (!endpoint) throw new Error(`Tabla no soportada: ${table}`);
    return apiFetch(`${endpoint}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
