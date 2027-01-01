import { z } from "zod";
import { isRecognizedLink, normalizeLink, type LinkKind } from "@/lib/mask";
import { profileSchema } from "@/lib/schema";

/** O link como ficaria ao sair do campo: o usuário ainda sendo digitado não é um erro. */
const link = (kind: LinkKind, message: string) =>
  z.string().refine((text) => text.trim() === "" || isRecognizedLink(kind, normalizeLink(kind, text)), { message });

/** O que o formulário cobra: as regras do servidor e, nos links, que cada um seja do lugar certo. */
export const editorSchema = profileSchema.extend({
  links: z.object({
    linkedin: link("linkedin", "Isso não parece um perfil do LinkedIn. Use o usuário ou o endereço, como linkedin.com/in/usuario."),
    github: link("github", "Isso não parece um perfil do GitHub. Use o usuário ou o endereço, como github.com/usuario."),
    portfolio: link("portfolio", "Isso não parece o endereço de um site. Use algo como seusite.dev."),
  }),
});
