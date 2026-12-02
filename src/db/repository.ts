import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { calendarEvents, journalEntries, personalItems, photos } from './schema.ts';

function sanitizeId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/* ---------- Calendar Events ---------- */
export async function listCalendarEvents(userId: number) {
  try {
    return await db
      .select()
      .from(calendarEvents)
      .where(eq(calendarEvents.userId, userId))
      .orderBy(desc(calendarEvents.eventDate), desc(calendarEvents.id));
  } catch (error) {
    console.error('Database query failed in listCalendarEvents:', error);
    throw new Error('No se pudieron cargar los eventos del calendario.', { cause: error });
  }
}

export async function createCalendarEvent(
  userId: number,
  data: {
    title: string;
    eventDate: string;
    eventTime?: string | null;
    category: string;
    description?: string | null;
    status: string;
  }
) {
  try {
    const [row] = await db
      .insert(calendarEvents)
      .values({
        userId,
        title: data.title,
        eventDate: data.eventDate,
        eventTime: data.eventTime ?? null,
        category: data.category,
        description: data.description ?? null,
        status: data.status,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database query failed in createCalendarEvent:', error);
    throw new Error('No se pudo guardar el evento.', { cause: error });
  }
}

export async function updateCalendarEvent(
  userId: number,
  rawId: string,
  patch: Partial<{
    title: string;
    eventDate: string;
    eventTime: string | null;
    category: string;
    description: string | null;
    status: string;
  }>
) {
  const id = sanitizeId(rawId);
  if (!id) return null;
  try {
    const [row] = await db
      .update(calendarEvents)
      .set(patch)
      .where(and(eq(calendarEvents.id, id), eq(calendarEvents.userId, userId)))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database query failed in updateCalendarEvent:', error);
    throw new Error('No se pudo actualizar el evento.', { cause: error });
  }
}

export async function deleteCalendarEvent(userId: number, rawId: string) {
  const id = sanitizeId(rawId);
  if (!id) return false;
  try {
    const deleted = await db
      .delete(calendarEvents)
      .where(and(eq(calendarEvents.id, id), eq(calendarEvents.userId, userId)))
      .returning({ id: calendarEvents.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deleteCalendarEvent:', error);
    throw new Error('No se pudo eliminar el evento.', { cause: error });
  }
}

/* ---------- Journal Entries ---------- */
export async function listJournalEntries(userId: number) {
  try {
    return await db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.userId, userId))
      .orderBy(desc(journalEntries.entryDate), desc(journalEntries.id));
  } catch (error) {
    console.error('Database query failed in listJournalEntries:', error);
    throw new Error('No se pudieron cargar las páginas del diario.', { cause: error });
  }
}

export async function createJournalEntry(
  userId: number,
  data: {
    title: string;
    entryDate: string;
    mood: string;
    content: string;
    isFavorite: boolean;
  }
) {
  try {
    const [row] = await db
      .insert(journalEntries)
      .values({
        userId,
        title: data.title,
        entryDate: data.entryDate,
        mood: data.mood,
        content: data.content,
        isFavorite: data.isFavorite,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database query failed in createJournalEntry:', error);
    throw new Error('No se pudo guardar la página del diario.', { cause: error });
  }
}

export async function updateJournalEntry(
  userId: number,
  rawId: string,
  patch: Partial<{
    title: string;
    entryDate: string;
    mood: string;
    content: string;
    isFavorite: boolean;
  }>
) {
  const id = sanitizeId(rawId);
  if (!id) return null;
  try {
    const [row] = await db
      .update(journalEntries)
      .set(patch)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId)))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database query failed in updateJournalEntry:', error);
    throw new Error('No se pudo actualizar la página del diario.', { cause: error });
  }
}

export async function deleteJournalEntry(userId: number, rawId: string) {
  const id = sanitizeId(rawId);
  if (!id) return false;
  try {
    const deleted = await db
      .delete(journalEntries)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.userId, userId)))
      .returning({ id: journalEntries.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deleteJournalEntry:', error);
    throw new Error('No se pudo eliminar la página del diario.', { cause: error });
  }
}

/* ---------- Photos ---------- */
export async function listPhotos(userId: number) {
  try {
    return await db
      .select()
      .from(photos)
      .where(eq(photos.userId, userId))
      .orderBy(desc(photos.createdAt), desc(photos.id));
  } catch (error) {
    console.error('Database query failed in listPhotos:', error);
    throw new Error('No se pudieron cargar las fotos.', { cause: error });
  }
}

export async function createPhoto(
  userId: number,
  data: {
    title: string;
    takenOn?: string | null;
    album: string;
    caption?: string | null;
    imageData: string;
  }
) {
  try {
    const [row] = await db
      .insert(photos)
      .values({
        userId,
        title: data.title,
        takenOn: data.takenOn ?? null,
        album: data.album,
        caption: data.caption ?? null,
        imageData: data.imageData,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database query failed in createPhoto:', error);
    throw new Error('No se pudo guardar la foto.', { cause: error });
  }
}

export async function updatePhoto(
  userId: number,
  rawId: string,
  patch: Partial<{
    title: string;
    takenOn: string | null;
    album: string;
    caption: string | null;
  }>
) {
  const id = sanitizeId(rawId);
  if (!id) return null;
  try {
    const [row] = await db
      .update(photos)
      .set(patch)
      .where(and(eq(photos.id, id), eq(photos.userId, userId)))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database query failed in updatePhoto:', error);
    throw new Error('No se pudo actualizar la foto.', { cause: error });
  }
}

export async function deletePhoto(userId: number, rawId: string) {
  const id = sanitizeId(rawId);
  if (!id) return false;
  try {
    const deleted = await db
      .delete(photos)
      .where(and(eq(photos.id, id), eq(photos.userId, userId)))
      .returning({ id: photos.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deletePhoto:', error);
    throw new Error('No se pudo eliminar la foto.', { cause: error });
  }
}

/* ---------- Personal Items ---------- */
export async function listPersonalItems(userId: number) {
  try {
    return await db
      .select()
      .from(personalItems)
      .where(eq(personalItems.userId, userId))
      .orderBy(desc(personalItems.createdAt), desc(personalItems.id));
  } catch (error) {
    console.error('Database query failed in listPersonalItems:', error);
    throw new Error('No se pudieron cargar las notas.', { cause: error });
  }
}

export async function createPersonalItem(
  userId: number,
  data: {
    title: string;
    category: string;
    url?: string | null;
    description?: string | null;
    status: string;
  }
) {
  try {
    const [row] = await db
      .insert(personalItems)
      .values({
        userId,
        title: data.title,
        category: data.category,
        url: data.url ?? null,
        description: data.description ?? null,
        status: data.status,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database query failed in createPersonalItem:', error);
    throw new Error('No se pudo guardar la nota.', { cause: error });
  }
}

export async function updatePersonalItem(
  userId: number,
  rawId: string,
  patch: Partial<{
    title: string;
    category: string;
    url: string | null;
    description: string | null;
    status: string;
  }>
) {
  const id = sanitizeId(rawId);
  if (!id) return null;
  try {
    const [row] = await db
      .update(personalItems)
      .set(patch)
      .where(and(eq(personalItems.id, id), eq(personalItems.userId, userId)))
      .returning();
    return row ?? null;
  } catch (error) {
    console.error('Database query failed in updatePersonalItem:', error);
    throw new Error('No se pudo actualizar la nota.', { cause: error });
  }
}

export async function deletePersonalItem(userId: number, rawId: string) {
  const id = sanitizeId(rawId);
  if (!id) return false;
  try {
    const deleted = await db
      .delete(personalItems)
      .where(and(eq(personalItems.id, id), eq(personalItems.userId, userId)))
      .returning({ id: personalItems.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database query failed in deletePersonalItem:', error);
    throw new Error('No se pudo eliminar la nota.', { cause: error });
  }
}
