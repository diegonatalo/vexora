import { COMPATIBLE_FONTS, USED_FONTS } from "@/lib/pdf/fonts";
import { SECTION_TITLES, type CvModel } from "@/lib/pdf/cv-model";
import type { Measurement } from "@/types/pdf";
import { fieldLabel } from "@/lib/field-labels";
import { unrecognizedLinks } from "@/lib/mask";
import { unsupportedCharacters } from "@/lib/pdf/text";
import { DATE_MM_YYYY, endsBeforeStart, isValidEmail, type Profile } from "@/lib/schema";
import { suggestTrim } from "@/lib/ats/trim";
import { isVisible } from "@/lib/visibility";

export type Check = {
  id: string;
  ok: boolean;
  /** Descrição do que é verificado (mostrada quando está ok). */
  title: string;
  /** Quando falha: o problema em poucas palavras. */
  problem?: string;
  /** Quando falha: como corrigir. */
  fix?: string;
  /** "warning" = recomendação que não impede nada; "error" = precisa corrigir. */
  severity?: "error" | "warning";
};

export type AtsContext = {
  /** O perfil completo, com os itens ocultos: a posição é o número que o editor mostra. */
  profile: Profile;
  /** O que foi escrito no PDF. */
  cv: CvModel;
  /** O que a medição do PDF gerado encontrou. */
  pdf: Measurement;
  /** Fontes do documento (padrão: as que o CvDocument usa). */
  fonts?: readonly string[];
};

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/\s+/g, " ")
    .trim();

/** Seções que realmente aparecem no PDF, na ordem do layout. */
function presentSections(cv: CvModel): string[] {
  const sections: [string, boolean][] = [
    [SECTION_TITLES.summary, Boolean(cv.summary)],
    [SECTION_TITLES.experience, cv.experiences.length > 0],
    [SECTION_TITLES.education, cv.educations.length > 0],
    [SECTION_TITLES.certifications, cv.certifications.length > 0],
    [SECTION_TITLES.skills, cv.skills.length > 0],
    [SECTION_TITLES.languages, cv.languages.length > 0],
  ];
  return sections.filter(([, present]) => present).map(([title]) => title);
}

export function checkSelectableText({ cv, pdf }: AtsContext): Check {
  const title = "Texto real e selecionável no PDF";
  const text = normalize(pdf.text);
  // Um caractere que a fonte não tem é assunto de `checkCharacters`: aqui conta o resto do nome.
  const name = unsupportedCharacters(cv.name).reduce(
    (parts, character) => parts.flatMap((part) => part.split(character)),
    [cv.name],
  );
  const ok =
    text.length > 0 && name.every((part) => text.includes(normalize(part)));
  return ok
    ? { id: "selectable-text", ok, title }
    : {
        id: "selectable-text",
        ok,
        title,
        severity: "error",
        problem: "O PDF não tem texto legível.",
        fix: "Gere o PDF de novo; se persistir, recarregue a página.",
      };
}

export function checkSingleColumn({ cv, pdf }: AtsContext): Check {
  const title = "Coluna única, ordem de leitura correta";
  // Os títulos saem sozinhos na linha e em maiúsculas; a mesma palavra no meio
  // de um texto da pessoa ("habilidades em SQL") não é um título.
  const lines = pdf.text.split("\n").map((line) => line.trim());
  const titles = presentSections(cv)
    .map((t) => t.toUpperCase())
    .filter((t) => lines.includes(t));
  let last = -1;
  const sorted = titles.every((t) => {
    last = lines.indexOf(t, last + 1);
    return last >= 0;
  });
  const name = normalize(cv.name);
  const beforeSections = titles.length
    ? lines.slice(0, lines.indexOf(titles[0]))
    : lines;
  const firstName =
    normalize(beforeSections.join(" ")).includes(name) ||
    !normalize(pdf.text).includes(name);
  const ok = sorted && firstName;
  return ok
    ? { id: "single-column", ok, title }
    : {
        id: "single-column",
        ok,
        title,
        severity: "error",
        problem: "A ordem de leitura do PDF está fora do layout.",
        fix: "Gere o PDF de novo com o layout padrão da Vexora.",
      };
}

export function checkStandardTitles({ cv, pdf }: AtsContext): Check {
  const title = "Títulos de seção padrão";
  const text = normalize(pdf.text);
  const missingCount = presentSections(cv).filter(
    (t) => !text.includes(normalize(t)),
  );
  return missingCount.length === 0
    ? { id: "standard-titles", ok: true, title }
    : {
        id: "standard-titles",
        ok: false,
        title,
        severity: "error",
        problem: `Título não encontrado: ${missingCount.join(", ")}.`,
        fix: "Use apenas os títulos padrão da Vexora.",
      };
}

export function checkFont({ fonts = USED_FONTS }: AtsContext): Check {
  const title = "Fonte compatível (Arial)";
  const incompatible = fonts.filter((f) => !COMPATIBLE_FONTS.includes(f));
  return incompatible.length === 0
    ? { id: "font", ok: true, title }
    : {
        id: "font",
        ok: false,
        title,
        severity: "error",
        problem: `Fonte incomum: ${incompatible.join(", ")}.`,
        fix: "Use Helvetica ou Arial.",
      };
}

const MAX_PLACES = 4;
const MAX_CHARACTERS = 5;

/** Os textos que vão para o PDF, com o nome do campo e o número do item no editor. */
function printedTexts(p: Profile): [string, string | undefined][] {
  return [
    ["Nome completo", p.fullName],
    ["Cargo desejado", p.desiredJobTitle],
    ["Cidade e UF", p.cityState],
    ["Telefone", p.phone],
    ["E-mail", p.email],
    ["LinkedIn", p.links.linkedin],
    ["GitHub", p.links.github],
    ["Portfólio", p.links.portfolio],
    ["Resumo", p.summary],
    ...p.experiences.flatMap((e, i): [string, string | undefined][] =>
      isVisible(e)
        ? [
            [`Experiência ${i + 1}`, [e.jobTitle, e.company, e.cityState].join("\n")],
            ...e.bullets.map((b, j): [string, string] => [
              `Experiência ${i + 1}, tópico ${j + 1}`,
              b,
            ]),
          ]
        : [],
    ),
    ...p.educations.flatMap((e, i): [string, string][] =>
      isVisible(e) ? [[`Formação ${i + 1}`, `${e.course}\n${e.institution}`]] : [],
    ),
    ...p.certifications.flatMap((c, i): [string, string][] =>
      isVisible(c) ? [[`Certificação ${i + 1}`, [c.name, c.institution, c.year].join("\n")]] : [],
    ),
    ...p.skills.flatMap((g, i): [string, string][] =>
      isVisible(g) && g.items.length > 0
        ? [[`Habilidades, grupo ${i + 1}`, [g.title, ...g.items].join("\n")]]
        : [],
    ),
    ...p.languages.flatMap((l, i): [string, string][] =>
      isVisible(l) ? [[`Idioma ${i + 1}`, `${l.language}\n${l.level}`]] : [],
    ),
  ];
}

export function checkCharacters({ profile }: AtsContext): Check {
  const title = "Letras e símbolos que a fonte do PDF tem";
  const places = printedTexts(profile)
    .map(([place, text]) => ({ place, found: unsupportedCharacters(text ?? "") }))
    .filter(({ found }) => found.length > 0);
  if (places.length === 0) return { id: "characters", ok: true, title };

  const listed = places.slice(0, MAX_PLACES).map(({ place, found }) => {
    const more = found.length > MAX_CHARACTERS ? " e outros" : "";
    return `${place} (${found.slice(0, MAX_CHARACTERS).join(" ")}${more})`;
  });
  const hidden = places.length - listed.length;
  if (hidden > 0) listed.push(`e em mais ${hidden} ${hidden === 1 ? "campo" : "campos"}`);
  return {
    id: "characters",
    ok: false,
    title,
    severity: "error",
    problem: `Caracteres que saem trocados no PDF: ${listed.join("; ")}.`,
    fix: "Troque por uma letra ou palavra comum (Ł por L, por exemplo) ou apague.",
  };
}

export function checkNoImages({ pdf }: AtsContext): Check {
  const title = "Sem tabelas, ícones nem imagens";
  return pdf.images === 0
    ? { id: "no-images", ok: true, title }
    : {
        id: "no-images",
        ok: false,
        title,
        severity: "error",
        problem: `O PDF tem ${pdf.images} imagem(ns).`,
        fix: "Remova imagens e ícones: o ATS não lê o que está nelas.",
      };
}

export function checkFitsOnOnePage({ profile, pdf }: AtsContext): Check {
  const title = "Cabe em 1 página";
  if (pdf.pages <= 1) {
    const [text] = pdf.pastMargin;
    if (!text) return { id: "one-page", ok: true, title };
    return {
      id: "one-page",
      ok: false,
      title,
      severity: "error",
      problem: `Um texto passa da margem da folha: “${text.length > 40 ? `${text.slice(0, 40)}…` : text}”.`,
      fix: "Encurte o texto ou separe as palavras com espaços.",
    };
  }
  const [first] = suggestTrim(profile);
  return {
    id: "one-page",
    ok: false,
    title,
    severity: "error",
    problem: `O CV passa de 1 página (${pdf.pages}).`,
    fix: first ?? "Enxugue o conteúdo para caber em 1 página.",
  };
}

export function checkStandardDates({ profile }: AtsContext): Check {
  const title = "Datas no padrão MM/AAAA";
  const invalid = (d: string) => !DATE_MM_YYYY.test(d);

  // Itens ocultos ou em branco (recém-adicionados) não entram no PDF, então não contam.
  const experiences = profile.experiences.filter(
    (e) =>
      isVisible(e) &&
      (e.jobTitle.trim() || e.company.trim() || e.bullets.some((t) => t.trim())),
  );
  const educations = profile.educations.filter(
    (f) => isVisible(f) && (f.course.trim() || f.institution.trim()),
  );
  const badFormat = (v: { start: string; end: string; current: boolean }) =>
    invalid(v.start) || (!v.current && invalid(v.end));
  /** Os itens com o problema, com o número que o editor mostra. */
  const listItems = (failing: (v: { start: string; end: string; current: boolean }) => boolean) => [
    ...experiences.filter(failing).map((e) => `Experiência ${profile.experiences.indexOf(e) + 1}`),
    ...educations.filter(failing).map((f) => `Formação ${profile.educations.indexOf(f) + 1}`),
  ];
  const invalidItems = listItems(badFormat);
  if (invalidItems.length === 0) {
    const reversed = listItems(endsBeforeStart);
    if (reversed.length === 0) return { id: "dates", ok: true, title };
    return {
      id: "dates",
      ok: false,
      title,
      severity: "error",
      problem: "Data de fim anterior à de início.",
      fix: `Corrija o período em ${reversed.join(", ")}.`,
    };
  }
  return {
    id: "dates",
    ok: false,
    title,
    severity: "error",
    problem: "Datas fora do padrão.",
    fix: `Use MM/AAAA em ${invalidItems.join(", ")}.`,
  };
}

export function checkContact({ profile }: AtsContext): Check {
  const title = "Contato completo";
  const missing = [
    isValidEmail(profile.email) ? null : "e-mail",
    profile.phone.trim() ? null : "telefone",
  ].filter((x): x is string => x !== null);

  if (missing.length > 0) {
    return {
      id: "contact",
      ok: false,
      title,
      severity: "error",
      problem: `Falta ${missing.join(" e ")}.`,
      fix: "Preencha em Dados pessoais: o ATS e o recrutador precisam.",
    };
  }
  const wrongLinks = unrecognizedLinks(profile.links).map((kind) => fieldLabel(["links", kind]));
  if (wrongLinks.length > 0) {
    return {
      id: "contact",
      ok: false,
      title,
      severity: "warning",
      problem: `Endereço que não parece certo: ${wrongLinks.join(", ")}.`,
      fix: "Corrija em Links e portfólio.",
    };
  }
  if (!profile.links.linkedin.trim()) {
    return {
      id: "contact",
      ok: false,
      title,
      severity: "warning",
      problem: "Sem link do LinkedIn.",
      fix: "Adicione em Links e portfólio.",
    };
  }
  return { id: "contact", ok: true, title };
}

/** As 9 checagens, na ordem de exibição. */
export function runChecks(ctx: AtsContext): Check[] {
  return [
    checkSelectableText(ctx),
    checkSingleColumn(ctx),
    checkStandardTitles(ctx),
    checkFont(ctx),
    checkCharacters(ctx),
    checkNoImages(ctx),
    checkFitsOnOnePage(ctx),
    checkStandardDates(ctx),
    checkContact(ctx),
  ];
}
