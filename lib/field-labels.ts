/** Os campos do perfil como a tela os chama, para dizer qual não foi guardado. */
const FIELDS: Record<string, string> = {
  fullName: "Nome completo",
  desiredJobTitle: "Cargo desejado",
  phone: "Telefone",
  email: "E-mail",
  linkedin: "LinkedIn",
  github: "GitHub",
  portfolio: "Portfólio",
  summary: "Resumo",
  cityState: "Cidade e UF",
  jobTitle: "Cargo",
  company: "Empresa",
  start: "Início",
  end: "Fim",
  bullets: "Tópico",
  course: "Curso",
  institution: "Instituição",
  name: "Nome",
  year: "Ano",
  title: "Nome do grupo",
  items: "Habilidades",
  language: "Idioma",
  level: "Nível",
};

const LISTS: Record<string, string> = {
  experiences: "Experiência",
  educations: "Formação",
  certifications: "Certificação",
  skills: "Habilidades, grupo",
  languages: "Idioma",
};

/**
 * O nome de um campo do perfil a partir do caminho no schema:
 * `["email"]` -> "E-mail", `["experiences", 1, "end"]` -> "Experiência 2 (Fim)".
 */
export function fieldLabel(path: PropertyKey[]): string {
  const [root, index, field, position] = path;
  const list = LISTS[String(root)];
  if (list && typeof index === "number") {
    const item = `${list} ${index + 1}`;
    const name = FIELDS[String(field)];
    if (!name) return item;
    return field === "bullets" && typeof position === "number"
      ? `${item} (${name} ${position + 1})`
      : `${item} (${name})`;
  }
  return FIELDS[String(root === "links" ? index : root)] ?? String(root);
}
