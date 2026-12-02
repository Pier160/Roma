import { db, hasSqlConfig } from './index.ts';
import { users } from './schema.ts';

interface MockUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  createdAt: Date;
}

const mockUsers = new Map<string, MockUser>();
let nextMockUserId = 1;

function getOrCreateMockUser(uid: string, email: string, displayName?: string | null): MockUser {
  const existing = mockUsers.get(uid);
  if (existing) {
    existing.email = email;
    if (displayName !== undefined) {
      existing.displayName = displayName ?? null;
    }
    return existing;
  }
  const created: MockUser = {
    id: nextMockUserId++,
    uid,
    email,
    displayName: displayName ?? null,
    createdAt: new Date(),
  };
  mockUsers.set(uid, created);
  return created;
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  if (!hasSqlConfig) {
    return getOrCreateMockUser(uid, email, displayName);
  }
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName !== undefined ? { displayName } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('No se pudo sincronizar el usuario en la base de datos.', { cause: error });
  }
}
