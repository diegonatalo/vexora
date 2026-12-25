import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { parseStoredProfile, type SavedProfile } from "@/lib/profile-input";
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

/**
 * O perfil salvo, só se a versão dele for maior que `version`. Quando a tela está em
 * dia (o caso comum), a consulta não devolve linha nenhuma e nada do currículo trafega.
 */
export async function loadNewerProfile(userId: string, version: number): Promise<SavedProfile | null> {
  const [found] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.userId, userId), gt(profiles.version, version)))
    .limit(1);
  return found ? toSaved(found) : null;
}

/**
 * Um dado que deixou de bater com o schema volta consertado (`parseStoredProfile`). Se não
 * tem conserto, lança erro: a tela de erro aparece no lugar do editor, e o que está salvo
 * nunca é trocado por um currículo vazio.
 * Sempre passa pelo schema: o `jsonb` não guarda a ordem das chaves, e a tela compara
 * o que volta com o que mandou (resposta perdida, `sameProfile`).
 */
export function toSaved(row: typeof profiles.$inferSelect): SavedProfile {
  const profile = parseStoredProfile(row.data);
  // sem nada do currículo nem da conta no registro
  if (!profile) throw new Error("O currículo salvo não pôde ser lido.");
  return { profile: { ...profile, id: row.id }, version: row.version };
}
