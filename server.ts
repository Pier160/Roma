import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import {
  listCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
  listJournalEntries,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  listPhotos,
  createPhoto,
  updatePhoto,
  deletePhoto,
  listPersonalItems,
  createPersonalItem,
  updatePersonalItem,
  deletePersonalItem,
  getSiteSetting,
  setSiteSetting,
  checkDatabaseConnection,
} from './src/db/repository.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '5mb' }));

app.use((_req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Block direct HTTP access to server/config source files
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (
    p === '/server.ts' ||
    p === '/package.json' ||
    p === '/tsconfig.json' ||
    p === '/drizzle.config.ts' ||
    p.startsWith('/.env') ||
    p.startsWith('/src/db/') ||
    p.startsWith('/src/middleware/') ||
    p === '/src/lib/firebase-admin.ts'
  ) {
    return res.status(404).end();
  }
  next();
});

/* ---------- Helpers de mapeo y validación ---------- */
const str = (v: unknown, max = 5000): string =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

const optStr = (v: unknown, max = 5000): string | null => {
  const s = str(v, max);
  return s ? s : null;
};

const validHttpUrl = (raw: unknown): string | null => {
  const s = str(raw, 1000);
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
};

const validImageData = (raw: unknown): string | null => {
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)) return null;
  if (s.length > 3_500_000) return null;
  return s;
};

const mapCalendar = (r: any) => ({
  id: String(r.id),
  title: r.title,
  event_date: r.eventDate,
  event_time: r.eventTime,
  category: r.category,
  description: r.description,
  status: r.status,
  created_at: r.createdAt,
});

const mapJournal = (r: any) => ({
  id: String(r.id),
  title: r.title,
  entry_date: r.entryDate,
  mood: r.mood,
  content: r.content,
  is_favorite: r.isFavorite,
  created_at: r.createdAt,
});

const mapPhoto = (r: any) => ({
  id: String(r.id),
  title: r.title,
  taken_on: r.takenOn,
  album: r.album,
  caption: r.caption,
  path: r.imageData,
  created_at: r.createdAt,
});

const mapNote = (r: any) => ({
  id: String(r.id),
  title: r.title,
  category: r.category,
  url: r.url,
  description: r.description,
  status: r.status,
  created_at: r.createdAt,
});

/* ---------- Salud y portada compartida ---------- */
app.get('/api/health', async (_req, res) => {
  try {
    const status = await checkDatabaseConnection();
    res.json({ ok: true, ...status });
  } catch {
    res.status(503).json({ ok: false, connected: false });
  }
});

app.get('/api/portrait', async (_req, res) => {
  try {
    const imageData = await getSiteSetting('landing_portrait');
    res.json({ imageData: imageData || null });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al cargar la portada.' });
  }
});

app.put('/api/portrait', requireAuth, async (req: AuthRequest, res) => {
  const imageData = validImageData(req.body?.imageData);
  if (!imageData) {
    return res.status(400).json({ error: 'Imagen válida (JPG, PNG o WebP) es obligatoria.' });
  }
  try {
    await setSiteSetting('landing_portrait', imageData);
    res.json({ imageData });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al guardar la portada.' });
  }
});

/* ---------- Sesión actual ---------- */
app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    id: req.dbUser!.id,
    uid: req.dbUser!.uid,
    email: req.dbUser!.email,
    displayName: req.dbUser!.displayName,
  });
});

/* ---------- Calendario (Cloud SQL) ---------- */
app.get('/api/calendar', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await listCalendarEvents(req.dbUser!.id);
    res.json(rows.map(mapCalendar));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al cargar el calendario.' });
  }
});

app.post('/api/calendar', requireAuth, async (req: AuthRequest, res) => {
  const title = str(req.body?.title, 200);
  const eventDate = str(req.body?.event_date, 20);
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return res.status(400).json({ error: 'Título y fecha válida (YYYY-MM-DD) son obligatorios.' });
  }
  try {
    const row = await createCalendarEvent(req.dbUser!.id, {
      title,
      eventDate,
      eventTime: optStr(req.body?.event_time, 20),
      category: str(req.body?.category, 60) || 'Lo que pasará',
      description: optStr(req.body?.description, 4000),
      status: str(req.body?.status, 30) || 'pendiente',
    });
    res.status(201).json(mapCalendar(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al guardar el evento.' });
  }
});

app.patch('/api/calendar/:id', requireAuth, async (req: AuthRequest, res) => {
  const patch: Record<string, any> = {};
  if (req.body?.title !== undefined) {
    const t = str(req.body.title, 200);
    if (!t) return res.status(400).json({ error: 'El título no puede estar vacío.' });
    patch.title = t;
  }
  if (req.body?.event_date !== undefined) {
    const d = str(req.body.event_date, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return res.status(400).json({ error: 'Fecha inválida.' });
    patch.eventDate = d;
  }
  if (req.body?.event_time !== undefined) patch.eventTime = optStr(req.body.event_time, 20);
  if (req.body?.category !== undefined) patch.category = str(req.body.category, 60) || 'Lo que pasará';
  if (req.body?.description !== undefined) patch.description = optStr(req.body.description, 4000);
  if (req.body?.status !== undefined) patch.status = str(req.body.status, 30) || 'pendiente';

  if (!Object.keys(patch).length) {
    return res.status(400).json({ error: 'Sin cambios para actualizar.' });
  }
  try {
    const row = await updateCalendarEvent(req.dbUser!.id, String(req.params.id), patch);
    if (!row) return res.status(404).json({ error: 'Evento no encontrado.' });
    res.json(mapCalendar(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al actualizar el evento.' });
  }
});

app.delete('/api/calendar/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ok = await deleteCalendarEvent(req.dbUser!.id, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Evento no encontrado.' });
    res.status(204).end();
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al eliminar el evento.' });
  }
});

/* ---------- Diario (Cloud SQL) ---------- */
app.get('/api/journal', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await listJournalEntries(req.dbUser!.id);
    res.json(rows.map(mapJournal));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al cargar el diario.' });
  }
});

app.post('/api/journal', requireAuth, async (req: AuthRequest, res) => {
  const title = str(req.body?.title, 200);
  const entryDate = str(req.body?.entry_date, 20);
  const content = str(req.body?.content, 40000);
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(entryDate) || !content) {
    return res.status(400).json({ error: 'Título, fecha válida y contenido son obligatorios.' });
  }
  try {
    const row = await createJournalEntry(req.dbUser!.id, {
      title,
      entryDate,
      mood: str(req.body?.mood, 40) || 'Tranquila',
      content,
      isFavorite: Boolean(req.body?.is_favorite),
    });
    res.status(201).json(mapJournal(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al guardar la página.' });
  }
});

app.patch('/api/journal/:id', requireAuth, async (req: AuthRequest, res) => {
  const patch: Record<string, any> = {};
  if (req.body?.title !== undefined) {
    const t = str(req.body.title, 200);
    if (!t) return res.status(400).json({ error: 'El título no puede estar vacío.' });
    patch.title = t;
  }
  if (req.body?.entry_date !== undefined) {
    const d = str(req.body.entry_date, 20);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return res.status(400).json({ error: 'Fecha inválida.' });
    patch.entryDate = d;
  }
  if (req.body?.mood !== undefined) patch.mood = str(req.body.mood, 40) || 'Tranquila';
  if (req.body?.content !== undefined) {
    const c = str(req.body.content, 40000);
    if (!c) return res.status(400).json({ error: 'El contenido no puede estar vacío.' });
    patch.content = c;
  }
  if (req.body?.is_favorite !== undefined) patch.isFavorite = Boolean(req.body.is_favorite);

  if (!Object.keys(patch).length) {
    return res.status(400).json({ error: 'Sin cambios para actualizar.' });
  }
  try {
    const row = await updateJournalEntry(req.dbUser!.id, String(req.params.id), patch);
    if (!row) return res.status(404).json({ error: 'Página no encontrada.' });
    res.json(mapJournal(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al actualizar la página.' });
  }
});

app.delete('/api/journal/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ok = await deleteJournalEntry(req.dbUser!.id, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Página no encontrada.' });
    res.status(204).end();
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al eliminar la página.' });
  }
});

/* ---------- Galería / Fotos (Cloud SQL) ---------- */
app.get('/api/photos', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await listPhotos(req.dbUser!.id);
    res.json(rows.map(mapPhoto));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al cargar las fotos.' });
  }
});

app.post('/api/photos', requireAuth, async (req: AuthRequest, res) => {
  const title = str(req.body?.title, 200);
  const imageData = validImageData(req.body?.path);
  if (!title || !imageData) {
    return res.status(400).json({ error: 'Título e imagen válida (JPG, PNG o WebP) son obligatorios.' });
  }
  try {
    const row = await createPhoto(req.dbUser!.id, {
      title,
      takenOn: optStr(req.body?.taken_on, 20),
      album: str(req.body?.album, 50) || 'Día a día',
      caption: optStr(req.body?.caption, 1000),
      imageData,
    });
    res.status(201).json(mapPhoto(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al guardar la foto.' });
  }
});

app.patch('/api/photos/:id', requireAuth, async (req: AuthRequest, res) => {
  const patch: Record<string, any> = {};
  if (req.body?.title !== undefined) {
    const t = str(req.body.title, 200);
    if (!t) return res.status(400).json({ error: 'El título no puede estar vacío.' });
    patch.title = t;
  }
  if (req.body?.taken_on !== undefined) patch.takenOn = optStr(req.body.taken_on, 20);
  if (req.body?.album !== undefined) patch.album = str(req.body.album, 50) || 'Día a día';
  if (req.body?.caption !== undefined) patch.caption = optStr(req.body.caption, 1000);

  if (!Object.keys(patch).length) {
    return res.status(400).json({ error: 'Sin cambios para actualizar.' });
  }
  try {
    const row = await updatePhoto(req.dbUser!.id, String(req.params.id), patch);
    if (!row) return res.status(404).json({ error: 'Foto no encontrada.' });
    res.json(mapPhoto(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al actualizar la foto.' });
  }
});

app.delete('/api/photos/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ok = await deletePhoto(req.dbUser!.id, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Foto no encontrada.' });
    res.status(204).end();
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al eliminar la foto.' });
  }
});

/* ---------- Otras cosas / Notas (Cloud SQL) ---------- */
app.get('/api/notes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await listPersonalItems(req.dbUser!.id);
    res.json(rows.map(mapNote));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al cargar las notas.' });
  }
});

app.post('/api/notes', requireAuth, async (req: AuthRequest, res) => {
  const title = str(req.body?.title, 200);
  if (!title) {
    return res.status(400).json({ error: 'El título es obligatorio.' });
  }
  if (req.body?.url && !validHttpUrl(req.body.url)) {
    return res.status(400).json({ error: 'El enlace debe comenzar con http:// o https://.' });
  }
  try {
    const row = await createPersonalItem(req.dbUser!.id, {
      title,
      category: str(req.body?.category, 60) || 'Nota rápida',
      url: validHttpUrl(req.body?.url),
      description: optStr(req.body?.description, 4000),
      status: str(req.body?.status, 30) || 'pendiente',
    });
    res.status(201).json(mapNote(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al guardar la nota.' });
  }
});

app.patch('/api/notes/:id', requireAuth, async (req: AuthRequest, res) => {
  const patch: Record<string, any> = {};
  if (req.body?.title !== undefined) {
    const t = str(req.body.title, 200);
    if (!t) return res.status(400).json({ error: 'El título no puede estar vacío.' });
    patch.title = t;
  }
  if (req.body?.category !== undefined) patch.category = str(req.body.category, 60) || 'Nota rápida';
  if (req.body?.url !== undefined) {
    if (req.body.url && !validHttpUrl(req.body.url)) {
      return res.status(400).json({ error: 'El enlace debe comenzar con http:// o https://.' });
    }
    patch.url = validHttpUrl(req.body.url);
  }
  if (req.body?.description !== undefined) patch.description = optStr(req.body.description, 4000);
  if (req.body?.status !== undefined) patch.status = str(req.body.status, 30) || 'pendiente';

  if (!Object.keys(patch).length) {
    return res.status(400).json({ error: 'Sin cambios para actualizar.' });
  }
  try {
    const row = await updatePersonalItem(req.dbUser!.id, String(req.params.id), patch);
    if (!row) return res.status(404).json({ error: 'Nota no encontrada.' });
    res.json(mapNote(row));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al actualizar la nota.' });
  }
});

app.delete('/api/notes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ok = await deletePersonalItem(req.dbUser!.id, String(req.params.id));
    if (!ok) return res.status(404).json({ error: 'Nota no encontrada.' });
    res.status(204).end();
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Error al eliminar la nota.' });
  }
});

/* ---------- Asistente virtual (Gemini) ---------- */
function getAI() {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY ||
    process.env.GOOGLE_API_KEY
  )?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithRetry(ai: GoogleGenAI, params: any, maxRetries = 2) {
  let attempt = 0;
  while (true) {
    try {
      return await ai.models.generateContent(params);
    } catch (err: any) {
      const status = Number(err?.status ?? err?.statusCode ?? err?.error?.code ?? 0);
      const retryable =
        status === 429 ||
        (status >= 500 && status < 600) ||
        (!status && /fetch|network|timeout|ECONNRESET|ETIMEDOUT/i.test(String(err?.message || '')));
      if (!retryable || attempt >= maxRetries) throw err;
      attempt += 1;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}

app.post('/api/assistant', async (req, res) => {
  const ai = getAI();
  if (!ai) {
    return res.status(503).json({
      error: 'La clave GEMINI_API_KEY no está configurada en el servidor. Revisa Settings > Secrets.',
    });
  }

  const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const filtered = rawMessages
    .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
    .slice(-20)
    .map((m: any) => ({
      role: m.role === 'model' ? 'model' : 'user',
      text: m.text.trim().slice(0, 6000),
    }));

  // Ensure alternating turns starting with 'user'
  const messages: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
  for (const item of filtered) {
    if (!messages.length && item.role === 'model') continue;
    const prev = messages[messages.length - 1];
    if (prev && prev.role === item.role) {
      prev.parts.push({ text: item.text });
    } else {
      messages.push({ role: item.role, parts: [{ text: item.text }] });
    }
  }

  if (!messages.length) {
    return res.status(400).json({ error: 'Escribe un mensaje para Venom.' });
  }

  const ctx = req.body?.context && typeof req.body.context === 'object' ? req.body.context : null;
  const contextLines: string[] = [];
  if (ctx?.today) contextLines.push(`Fecha de hoy: ${String(ctx.today)}`);
  if (ctx?.signedIn) {
    if (Array.isArray(ctx.events) && ctx.events.length) {
      contextLines.push(
        `Próximos eventos del calendario: ${ctx.events
          .slice(0, 8)
          .map((e: any) => `${e.event_date || ''} ${e.title || ''} (${e.category || ''}, ${e.status || ''})`)
          .join(' | ')}`
      );
    }
    if (Array.isArray(ctx.journal) && ctx.journal.length) {
      contextLines.push(
        `Entradas recientes del diario: ${ctx.journal
          .slice(0, 5)
          .map((j: any) => `${j.entry_date || ''} "${j.title || ''}" (${j.mood || ''})`)
          .join(' | ')}`
      );
    }
    if (Array.isArray(ctx.notes) && ctx.notes.length) {
      contextLines.push(
        `Notas y deseos pendientes: ${ctx.notes
          .slice(0, 8)
          .map((n: any) => `${n.title || ''} (${n.category || ''}, ${n.status || ''})`)
          .join(' | ')}`
      );
    }
  }

  const systemInstruction = [
    'Eres Venom, el asistente virtual personal de "El espacio de Romina".',
    'Responde siempre en español con un tono cálido, cercano, sereno, práctico y elegante.',
    'Ayudas a Romina a organizar su calendario, encontrar inspiración para su diario, ordenar ideas o notas, y resolver dudas del día a día.',
    'Sé clara y concisa (idealmente 1 a 3 párrafos breves o listas puntuales cuando convenga).',
    contextLines.length ? `Contexto actual de su espacio:\n${contextLines.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    let response;
    try {
      response = await generateWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: messages,
        config: { systemInstruction },
      });
    } catch (primaryErr: any) {
      const primaryStatus = Number(primaryErr?.status ?? primaryErr?.statusCode ?? primaryErr?.error?.code ?? 0);
      const canFallback = primaryStatus === 404 || primaryStatus === 503 || primaryStatus === 500 || primaryStatus === 504;
      if (!canFallback) throw primaryErr;
      response = await generateWithRetry(
        ai,
        {
          model: 'gemini-3.1-flash-lite',
          contents: messages,
          config: { systemInstruction },
        },
        1
      );
    }

    const reply = (response.text ?? '').trim();
    if (!reply) {
      return res.status(502).json({ error: 'No se recibió respuesta de Venom.' });
    }
    return res.json({ reply });
  } catch (err: any) {
    const rawStatus = Number(err?.status ?? err?.statusCode ?? err?.error?.code ?? 0);
    const msg = String(err?.message || 'Error al consultar a Venom.');
    if (rawStatus === 400 || rawStatus === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      return res.status(rawStatus === 403 ? 403 : 400).json({
        error: 'La clave de Gemini no es válida o no tiene permisos. Verifica Settings > Secrets.',
      });
    }
    if (rawStatus === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
      return res.status(429).json({
        error: 'Se alcanzó el límite temporal de consultas gratuitas. Inténtalo de nuevo en unos momentos.',
      });
    }
    if (rawStatus === 404 || /NOT_FOUND/i.test(msg)) {
      console.error('Gemini model not found error:', err);
      return res.status(404).json({
        error: 'El modelo de Gemini no estuvo disponible. Intenta actualizar o redesplegar la aplicación.',
      });
    }
    console.error('Gemini assistant error:', err);
    const outStatus = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502;
    return res.status(outStatus).json({
      error: 'No se pudo conectar con Venom en este momento. Inténtalo de nuevo en unos segundos.',
    });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada.' });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.path.startsWith('/api')) return next(err);
  const status = Number(err?.status ?? err?.statusCode ?? 500);
  if (err?.type === 'entity.parse.failed' || status === 400) {
    return res.status(400).json({ error: 'Solicitud JSON inválida.' });
  }
  if (err?.type === 'entity.too.large' || status === 413) {
    return res.status(413).json({ error: 'El mensaje enviado es demasiado grande.' });
  }
  console.error('API middleware error:', err);
  return res.status(status >= 400 && status < 600 ? status : 500).json({
    error: 'Error interno en el servidor.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
