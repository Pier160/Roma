import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, firestore, googleAuthProvider } from '../lib/firebase.ts';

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
        let maxSide = 850;
        let quality = 0.8;
        let dataUrl = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= 700000) break;
          quality = Math.max(0.5, quality - 0.1);
          maxSide = Math.round(maxSide * 0.82);
        }
        if (dataUrl.length > 820000) {
          throw new Error('La imagen es demasiado pesada incluso comprimida.');
        }
        resolve(dataUrl);
      } catch (err) {
        reject(err instanceof Error ? err : new Error('No se pudo procesar la imagen.'));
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

/* ---------- Manejo estructurado de errores Firestore ---------- */
const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/* ---------- Autenticación (Firebase Google Sign-In) ---------- */
let currentUser = null;

export const SUPPORT_ADMIN_EMAIL = 'newkevingc78@gmail.com';

export const getUser = () => currentUser;

export const isSupportAdmin = (u = currentUser) =>
  Boolean(u?.email && String(u.email).toLowerCase() === SUPPORT_ADMIN_EMAIL);

export function uiError(err, fallback = 'Ocurrió un error.') {
  const raw = typeof err === 'string' ? err : err?.message || '';
  if (!raw) return fallback;
  if (
    raw.includes('Missing or insufficient permissions') ||
    raw.includes('permission-denied') ||
    raw === 'Cuenta no Autorizada'
  ) {
    return 'Cuenta no Autorizada';
  }
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      const msg = String(parsed?.error || '');
      if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
        return 'Cuenta no Autorizada';
      }
      if (msg) return msg;
    } catch {
      // Ignore malformed JSON
    }
  }
  return raw;
}

async function syncUserProfile(fbUser) {
  if (!fbUser || auth.currentUser?.uid !== fbUser.uid) return;
  const path = `user_profiles/${fbUser.uid}`;
  try {
    const ref = doc(firestore, 'user_profiles', fbUser.uid);
    const snap = await getDoc(ref);
    if (auth.currentUser?.uid !== fbUser.uid) return;
    const email = String(fbUser.email || '').slice(0, 320);
    const displayName = String(fbUser.displayName || '').trim().slice(0, 120);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: fbUser.uid,
        email,
        ...(displayName ? { displayName } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email,
        ...(displayName ? { displayName } : { displayName: deleteField() }),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (auth.currentUser?.uid !== fbUser.uid) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPortrait() {
  const path = 'site_settings/landing_portrait';
  try {
    const snap = await getDoc(doc(firestore, 'site_settings', 'landing_portrait'));
    const imageData = snap.exists() ? snap.data()?.imageData : null;
    if (imageData) {
      ls.set('portada', imageData);
      ls.set('portada_pending', false);
      return imageData;
    }
    return null;
  } catch (error) {
    console.warn('No se pudo obtener la portada remota:', error);
    return null;
  }
}

export async function savePortrait(imageData) {
  ls.set('portada', imageData);
  const fbUser = auth.currentUser;
  if (!fbUser) {
    ls.set('portada_pending', true);
    return { synced: false };
  }
  const path = 'site_settings/landing_portrait';
  try {
    await setDoc(doc(firestore, 'site_settings', 'landing_portrait'), {
      imageData,
      updatedBy: fbUser.uid,
      updatedAt: serverTimestamp(),
    });
    ls.set('portada_pending', false);
    return { synced: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function syncPendingPortrait() {
  if (!auth.currentUser || !ls.get('portada_pending', false)) return;
  const pending = ls.get('portada', '');
  if (!pending) {
    ls.set('portada_pending', false);
    return;
  }
  try {
    await savePortrait(pending);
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
      if (fbUser) {
        const blockedSupport = sessionStorage.getItem('r:support-entry') === '1' && !isSupportAdmin(fbUser);
        if (!blockedSupport) {
          syncUserProfile(fbUser).catch(() => {});
          if (sessionStorage.getItem('r:visitor-entry') !== '1') {
            syncPendingPortrait();
          }
        }
      }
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
    const cred = await signInWithPopup(auth, googleAuthProvider);
    if (sessionStorage.getItem('r:support-entry') === '1' && !isSupportAdmin(cred.user)) {
      sessionStorage.removeItem('r:support-entry');
      await signOut(auth);
      throw new Error('Cuenta no Autorizada');
    }
    if (auth.currentUser?.uid === cred.user.uid) {
      await syncUserProfile(cred.user).catch(() => {});
      if (sessionStorage.getItem('r:visitor-entry') !== '1') {
        await syncPendingPortrait();
      }
    }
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
    throw new Error(uiError(err, 'No se pudo iniciar sesión con Google.'));
  }
}

export async function ensureSpaceOwnerAccess(claimIfMissing = false) {
  const fbUser = auth.currentUser;
  if (!fbUser) return false;
  if (isSupportAdmin(fbUser)) return true;

  const ref = doc(firestore, 'site_settings', 'space_owner');
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data()?.ownerUid === fbUser.uid;
    }
    if (!claimIfMissing) return false;
    await setDoc(ref, {
      ownerUid: fbUser.uid,
      updatedBy: fbUser.uid,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    const code = err?.code || '';
    if (code === 'permission-denied' || String(err?.message || '').includes('Missing or insufficient permissions')) {
      return false;
    }
    throw err;
  }
}

export async function getSpaceOwnerInfo() {
  const fbUser = auth.currentUser;
  if (!fbUser || !isSupportAdmin(fbUser)) return null;
  const path = 'site_settings/space_owner';
  try {
    const snap = await getDoc(doc(firestore, 'site_settings', 'space_owner'));
    return snap.exists() ? { ...snap.data(), updatedAt: toIsoVal(snap.data()?.updatedAt) } : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function resetSpaceOwner() {
  const fbUser = auth.currentUser;
  if (!fbUser || !isSupportAdmin(fbUser)) {
    throw new Error('Solo soporte puede restablecer la vinculación del espacio.');
  }
  const path = 'site_settings/space_owner';
  try {
    await deleteDoc(doc(firestore, 'site_settings', 'space_owner'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function logout() {
  sessionStorage.removeItem('r:support-entry');
  sessionStorage.removeItem('r:visitor-entry');
  await signOut(auth);
  location.hash = '';
}

/* ---------- Persistencia en Firebase Firestore ---------- */
const VALID_TABLES = new Set([
  'calendar_events',
  'journal_entries',
  'photos',
  'personal_items',
  'support_tickets',
]);
const PUBLIC_TABLES = new Set([
  'journal_entries',
  'photos',
  'personal_items',
]);
const SHARED_SPACE_ID = 'romina';

const cleanStr = (v, max = 5000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const toIsoVal = (v) => {
  if (!v) return '';
  if (typeof v?.toDate === 'function') return v.toDate().toISOString();
  return String(v);
};

function mapDocSnapshot(snap) {
  const data = snap.data() || {};
  return {
    ...data,
    id: snap.id,
    isPublic: Boolean(data.isPublic),
    created_at: toIsoVal(data.created_at),
    updated_at: toIsoVal(data.updated_at),
    ...(data.repliedAt ? { repliedAt: toIsoVal(data.repliedAt) } : {}),
  };
}

function buildCreatePayload(table, row, uid) {
  if (table === 'calendar_events') {
    const title = cleanStr(row.title, 200);
    const eventDate = cleanStr(row.event_date, 10);
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      throw new Error('Título y fecha válida (YYYY-MM-DD) son obligatorios.');
    }
    const eventTime = cleanStr(row.event_time, 20);
    const description = cleanStr(row.description, 4000);
    return {
      ownerId: uid,
      spaceId: SHARED_SPACE_ID,
      title,
      event_date: eventDate,
      ...(eventTime ? { event_time: eventTime } : {}),
      category: cleanStr(row.category, 40) || 'Lo que pasará',
      ...(description ? { description } : {}),
      status: cleanStr(row.status, 20) || 'pendiente',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
  }

  if (table === 'journal_entries') {
    const title = cleanStr(row.title, 200);
    const entryDate = cleanStr(row.entry_date, 10);
    const content = cleanStr(row.content, 40000);
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || !content) {
      throw new Error('Título, fecha válida y contenido son obligatorios.');
    }
    return {
      ownerId: uid,
      spaceId: SHARED_SPACE_ID,
      title,
      entry_date: entryDate,
      mood: cleanStr(row.mood, 30) || 'Tranquila',
      content,
      is_favorite: Boolean(row.is_favorite),
      isPublic: Boolean(row.isPublic),
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
  }

  if (table === 'photos') {
    const title = cleanStr(row.title, 200);
    const path = cleanStr(row.path, 850000);
    if (!title || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(path)) {
      throw new Error('Título e imagen válida (JPG, PNG o WebP) son obligatorios.');
    }
    const takenOn = cleanStr(row.taken_on, 10);
    const caption = cleanStr(row.caption, 1000);
    return {
      ownerId: uid,
      spaceId: SHARED_SPACE_ID,
      title,
      ...(takenOn && /^\d{4}-\d{2}-\d{2}$/.test(takenOn) ? { taken_on: takenOn } : {}),
      album: cleanStr(row.album, 40) || 'Día a día',
      ...(caption ? { caption } : {}),
      path,
      isPublic: Boolean(row.isPublic),
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
  }

  if (table === 'personal_items') {
    const title = cleanStr(row.title, 200);
    if (!title) throw new Error('El título es obligatorio.');
    const url = cleanStr(row.url, 1000);
    if (url && !/^https?:\/\/.+/i.test(url)) {
      throw new Error('El enlace debe comenzar con http:// o https://.');
    }
    const description = cleanStr(row.description, 4000);
    return {
      ownerId: uid,
      spaceId: SHARED_SPACE_ID,
      title,
      category: cleanStr(row.category, 40) || 'Nota rápida',
      ...(url ? { url } : {}),
      ...(description ? { description } : {}),
      status: cleanStr(row.status, 20) || 'pendiente',
      isPublic: Boolean(row.isPublic),
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
  }

  if (table === 'support_tickets') {
    const title = cleanStr(row.title, 200);
    const message = cleanStr(row.message, 4000);
    const category = cleanStr(row.category, 20) || 'Error';
    if (!title || !message) {
      throw new Error('Título y descripción del reporte o idea son obligatorios.');
    }
    if (!['Error', 'Idea'].includes(category)) {
      throw new Error('Categoría inválida.');
    }
    const authorName = cleanStr(row.authorName || currentUser?.displayName || 'Romina', 120) || 'Romina';
    return {
      ownerId: uid,
      spaceId: SHARED_SPACE_ID,
      authorName,
      category,
      title,
      message,
      status: 'abierto',
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
  }

  throw new Error(`Tabla no soportada: ${table}`);
}

function buildUpdatePayload(table, row, fbUser) {
  if (table === 'support_tickets') {
    const patch = { updated_at: serverTimestamp() };
    const adminAction =
      row.status !== undefined || row.adminReply !== undefined;

    if (adminAction) {
      if (!isSupportAdmin(fbUser)) {
        throw new Error('Solo soporte puede actualizar el estado o responder.');
      }
      if (row.status !== undefined) {
        const st = cleanStr(row.status, 20);
        if (!['abierto', 'en revisión', 'resuelto'].includes(st)) {
          throw new Error('Estado de soporte inválido.');
        }
        patch.status = st;
      }
      if (row.adminReply !== undefined) {
        const reply = cleanStr(row.adminReply, 4000);
        if (!reply) throw new Error('Escribe una respuesta antes de enviar.');
        patch.adminReply = reply;
        patch.repliedBy = fbUser.uid;
        patch.repliedAt = serverTimestamp();
      }
      return patch;
    }

    if (row.title !== undefined) {
      const t = cleanStr(row.title, 200);
      if (!t) throw new Error('El título no puede estar vacío.');
      patch.title = t;
    }
    if (row.category !== undefined) {
      const c = cleanStr(row.category, 20);
      if (!['Error', 'Idea'].includes(c)) throw new Error('Categoría inválida.');
      patch.category = c;
    }
    if (row.message !== undefined) {
      const m = cleanStr(row.message, 4000);
      if (!m) throw new Error('El mensaje no puede estar vacío.');
      patch.message = m;
    }
    return patch;
  }

  const patch = { spaceId: SHARED_SPACE_ID, updated_at: serverTimestamp() };

  if (table === 'calendar_events') {
    if (row.title !== undefined) {
      const t = cleanStr(row.title, 200);
      if (!t) throw new Error('El título no puede estar vacío.');
      patch.title = t;
    }
    if (row.event_date !== undefined) {
      const d = cleanStr(row.event_date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error('Fecha inválida.');
      patch.event_date = d;
    }
    if (row.event_time !== undefined) {
      const v = cleanStr(row.event_time, 20);
      patch.event_time = v || deleteField();
    }
    if (row.category !== undefined) patch.category = cleanStr(row.category, 40) || 'Lo que pasará';
    if (row.description !== undefined) {
      const v = cleanStr(row.description, 4000);
      patch.description = v || deleteField();
    }
    if (row.status !== undefined) patch.status = cleanStr(row.status, 20) || 'pendiente';
    return patch;
  }

  if (table === 'journal_entries') {
    if (row.title !== undefined) {
      const t = cleanStr(row.title, 200);
      if (!t) throw new Error('El título no puede estar vacío.');
      patch.title = t;
    }
    if (row.entry_date !== undefined) {
      const d = cleanStr(row.entry_date, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error('Fecha inválida.');
      patch.entry_date = d;
    }
    if (row.mood !== undefined) patch.mood = cleanStr(row.mood, 30) || 'Tranquila';
    if (row.content !== undefined) {
      const c = cleanStr(row.content, 40000);
      if (!c) throw new Error('El contenido no puede estar vacío.');
      patch.content = c;
    }
    if (row.is_favorite !== undefined) patch.is_favorite = Boolean(row.is_favorite);
    if (row.isPublic !== undefined) patch.isPublic = Boolean(row.isPublic);
    return patch;
  }

  if (table === 'photos') {
    if (row.title !== undefined) {
      const t = cleanStr(row.title, 200);
      if (!t) throw new Error('El título no puede estar vacío.');
      patch.title = t;
    }
    if (row.taken_on !== undefined) {
      const d = cleanStr(row.taken_on, 10);
      patch.taken_on = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : deleteField();
    }
    if (row.album !== undefined) patch.album = cleanStr(row.album, 40) || 'Día a día';
    if (row.caption !== undefined) {
      const c = cleanStr(row.caption, 1000);
      patch.caption = c || deleteField();
    }
    if (row.isPublic !== undefined) patch.isPublic = Boolean(row.isPublic);
    return patch;
  }

  if (table === 'personal_items') {
    if (row.title !== undefined) {
      const t = cleanStr(row.title, 200);
      if (!t) throw new Error('El título no puede estar vacío.');
      patch.title = t;
    }
    if (row.category !== undefined) patch.category = cleanStr(row.category, 40) || 'Nota rápida';
    if (row.url !== undefined) {
      const u = cleanStr(row.url, 1000);
      if (u && !/^https?:\/\/.+/i.test(u)) {
        throw new Error('El enlace debe comenzar con http:// o https://.');
      }
      patch.url = u || deleteField();
    }
    if (row.description !== undefined) {
      const d = cleanStr(row.description, 4000);
      patch.description = d || deleteField();
    }
    if (row.status !== undefined) patch.status = cleanStr(row.status, 20) || 'pendiente';
    if (row.isPublic !== undefined) patch.isPublic = Boolean(row.isPublic);
    return patch;
  }

  throw new Error(`Tabla no soportada: ${table}`);
}

export const db = {
  async list(table, order) {
    if (!VALID_TABLES.has(table)) throw new Error(`Tabla no soportada: ${table}`);
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Debes iniciar sesión para continuar.');
    try {
      const colRef = collection(firestore, table);
      const sharedSnap = await getDocs(query(colRef, where('spaceId', '==', SHARED_SPACE_ID)));
      const byId = new Map();
      for (const s of sharedSnap.docs) byId.set(s.id, mapDocSnapshot(s));

      if (table !== 'support_tickets' && fbUser.email === SUPPORT_ADMIN_EMAIL) {
        const ownSnap = await getDocs(query(colRef, where('ownerId', '==', fbUser.uid))).catch(() => null);
        if (ownSnap) {
          for (const s of ownSnap.docs) {
            if (!byId.has(s.id)) byId.set(s.id, mapDocSnapshot(s));
            if (s.data()?.spaceId !== SHARED_SPACE_ID) {
              updateDoc(doc(firestore, table, s.id), {
                spaceId: SHARED_SPACE_ID,
                updated_at: serverTimestamp(),
              }).catch(() => {});
            }
          }
        }
      }

      const rows = Array.from(byId.values());
      if (!order) return rows;
      return [...rows].sort((a, b) => String(b[order] || '').localeCompare(String(a[order] || '')));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, table);
    }
  },

  async listPublic(table, order) {
    if (!PUBLIC_TABLES.has(table)) throw new Error(`Sección pública no disponible: ${table}`);
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Debes iniciar sesión con Google para ver el contenido compartido.');
    try {
      const colRef = collection(firestore, table);
      const pubSnap = await getDocs(query(colRef, where('isPublic', '==', true)));
      const rows = pubSnap.docs.map(mapDocSnapshot);
      if (!order) return rows;
      return [...rows].sort((a, b) => String(b[order] || '').localeCompare(String(a[order] || '')));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, table);
    }
  },

  async save(table, row) {
    if (!VALID_TABLES.has(table)) throw new Error(`Tabla no soportada: ${table}`);
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Debes iniciar sesión para continuar.');
    const { id, ...rest } = row || {};
    if (id) {
      const path = `${table}/${id}`;
      const patch = buildUpdatePayload(table, rest, fbUser);
      try {
        const ref = doc(firestore, table, String(id));
        await updateDoc(ref, patch);
        const snap = await getDoc(ref);
        return snap.exists() ? mapDocSnapshot(snap) : { id: String(id), ...rest };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    const payload = buildCreatePayload(table, rest, fbUser.uid);
    try {
      const ref = await addDoc(collection(firestore, table), payload);
      const snap = await getDoc(ref);
      return snap.exists() ? mapDocSnapshot(snap) : { id: ref.id, ...rest };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, table);
    }
  },

  async del(table, id) {
    if (!VALID_TABLES.has(table)) throw new Error(`Tabla no soportada: ${table}`);
    const fbUser = auth.currentUser;
    if (!fbUser) throw new Error('Debes iniciar sesión para continuar.');
    const path = `${table}/${id}`;
    try {
      await deleteDoc(doc(firestore, table, String(id)));
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
