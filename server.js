import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(__dirname));

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

async function generateWithRetry(ai, params, maxRetries = 2) {
  let attempt = 0;
  while (true) {
    try {
      return await ai.models.generateContent(params);
    } catch (err) {
      const status = err?.status ?? err?.statusCode;
      const retryable = status === 429 || (status >= 500 && status < 600);
      if (!retryable || attempt >= maxRetries) throw err;
      attempt += 1;
      await new Promise((r) => setTimeout(r, 400 * attempt));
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
  const messages = rawMessages
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .slice(-20)
    .map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text.trim() }],
    }));

  if (!messages.length) {
    return res.status(400).json({ error: 'Escribe un mensaje para la asistente.' });
  }

  const ctx = req.body?.context && typeof req.body.context === 'object' ? req.body.context : null;
  const contextLines = [];
  if (ctx?.today) contextLines.push(`Fecha de hoy: ${String(ctx.today)}`);
  if (ctx?.signedIn) {
    if (Array.isArray(ctx.events) && ctx.events.length) {
      contextLines.push(
        `Próximos eventos del calendario: ${ctx.events
          .slice(0, 8)
          .map((e) => `${e.event_date || ''} ${e.title || ''} (${e.category || ''}, ${e.status || ''})`)
          .join(' | ')}`
      );
    }
    if (Array.isArray(ctx.journal) && ctx.journal.length) {
      contextLines.push(
        `Entradas recientes del diario: ${ctx.journal
          .slice(0, 5)
          .map((j) => `${j.entry_date || ''} "${j.title || ''}" (${j.mood || ''})`)
          .join(' | ')}`
      );
    }
    if (Array.isArray(ctx.notes) && ctx.notes.length) {
      contextLines.push(
        `Notas y deseos pendientes: ${ctx.notes
          .slice(0, 8)
          .map((n) => `${n.title || ''} (${n.category || ''}, ${n.status || ''})`)
          .join(' | ')}`
      );
    }
  }

  const systemInstruction = [
    'Eres la asistente virtual personal de "El espacio de Romina".',
    'Responde siempre en español con un tono cálido, cercano, sereno, práctico y elegante.',
    'Ayudas a Romina a organizar su calendario, encontrar inspiración para su diario, ordenar ideas o notas, y resolver dudas del día a día.',
    'Sé clara y concisa (idealmente 1 a 3 párrafos breves o listas puntuales cuando convenga).',
    contextLines.length ? `Contexto actual de su espacio:\n${contextLines.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const response = await generateWithRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents: messages,
      config: {
        systemInstruction,
      },
    });
    const reply = (response.text ?? '').trim();
    if (!reply) {
      return res.status(502).json({ error: 'No se recibió respuesta de la asistente.' });
    }
    return res.json({ reply });
  } catch (err) {
    const status = err?.status ?? err?.statusCode ?? 500;
    const msg = String(err?.message || 'Error al consultar la asistente.');
    if (status === 400 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      return res.status(status === 403 ? 403 : 400).json({
        error: 'La clave de Gemini no es válida o no tiene permisos. Verifica Settings > Secrets.',
      });
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(msg)) {
      return res.status(429).json({
        error: 'Se alcanzó el límite temporal de consultas gratuitas. Inténtalo de nuevo en unos momentos.',
      });
    }
    console.error('Gemini assistant error:', err);
    return res.status(500).json({ error: 'No se pudo conectar con la asistente en este momento.' });
  }
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Ruta de API no encontrada.' });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running at http://0.0.0.0:${PORT}`);
});
