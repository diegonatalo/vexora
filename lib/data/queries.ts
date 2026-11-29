import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { parseProfileInput, type SavedProfile } from "@/lib/profile-input";
import { createEmptyProfile } from "@/lib/schema";

/**
 * O perfil da pessoa logada. Na primeira visita cria um vazio; se duas abas
 * chegam juntas, o `onConflictDoNothing` deixa só um, e as duas leem o mesmo.
 */
export async function loadProfile(userId: string): Promise<SavedProfile> {
  const [found] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (found) return toSaved(found);

  const empty = createEmptyProfile();
  await db.insert(profiles).values({ userId, id: empty.id, data: empty }).onConflictDoNothing();
  const [created] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return toSaved(created);
}

/** Um dado que deixou de bater com o schema volta consertado, ou vazio com o mesmo id. */
function toSaved(row: typeof profiles.$inferSelect): SavedProfile {
  const profile = parseProfileInput(row.data) ?? { ...createEmptyProfile(), id: row.id };
  return { profile: { ...profile, id: row.id }, version: row.version };
}
