import { redirect } from "next/navigation";
import { EditorScreen } from "@/components/editor-screen";
import { loadProfile } from "@/lib/data/queries";
import { paths } from "@/lib/paths";
import { getCurrentUser } from "@/lib/session";

/**
 * Confere a sessão e carrega o currículo da conta antes de abrir o editor.
 * Fica dentro de um <Suspense>, porque lê os cookies da requisição.
 */
export const SignedInEditor = async () => {
  const user = await getCurrentUser();
  // cookie velho ou sessão expirada: o proxy deixou passar, aqui não
  if (!user) redirect(paths.signIn);
  const initial = await loadProfile(user.id);
  return <EditorScreen account={user} initial={initial} />;
};
