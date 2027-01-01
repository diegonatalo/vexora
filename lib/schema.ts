import { z } from "zod";

/**
 * Fonte da verdade dos tipos da Vexora.
 *
 * Campos de texto aceitam "" porque o perfil é salvo enquanto a pessoa ainda
 * está preenchendo; a completude (e-mail, telefone, datas) é cobrada pelas
 * checagens de ATS, não pelo schema. O que for preenchido precisa ser válido.
 */

/**
 * Na quantidade, só os tópicos têm limite (3 por experiência). Experiências,
 * formações, certificações e idiomas são livres: o ajuste para 1 página e o
 * "Exibir no CV" controlam o que entra no PDF.
 */
export const LIMITS = {
  bulletsPerExperience: 3,
  charactersPerBullet: 110,
  /** Maior perfil aceito pelo servidor (JSON), bem acima de um CV real. */
  profileBytes: 200_000,
} as const;

/**
 * Tamanho máximo de cada texto. O campo da tela usa o mesmo número
 * (`LimitedField`): o servidor corta o que passa, e a tela tem de mostrar
 * exatamente o que foi salvo.
 */
export const TEXT_LIMITS = {
  fullName: 100,
  desiredJobTitle: 100,
  cityState: 60,
  phone: 30,
  summary: 500,
  jobTitle: 80,
  company: 80,
  course: 100,
  certification: 100,
  institution: 100,
  skillGroup: 60,
  language: 40,
  languageLevel: 40,
} as const;

/** `undefined` conta como exibido (dados salvos antes deste campo existir). */
const visible = z.boolean().optional();

export const DATE_MM_YYYY = /^(0[1-9]|1[0-2])\/\d{4}$/;

/** Converte "MM/AAAA" em número comparável (meses desde o ano 0). */
export function monthsOf(data: string): number {
  const [month, year] = data.split("/").map(Number);
  return year * 12 + month;
}

const monthYearDate = z.string().refine((v) => v === "" || DATE_MM_YYYY.test(v), {
  message: "Use o formato MM/AAAA, por exemplo 03/2022.",
});

// só http(s): um `javascript:` ou `data:` salvo viraria XSS em qualquer tela que mostrasse o link cru
const optionalUrl = z.union([
  z.literal(""),
  z.url({ protocol: /^https?$/, message: "Informe uma URL válida." }),
]);

// um perfil do LinkedIn ou do GitHub não tem espaço: é o nome da pessoa no lugar do usuário
const profileUrl = optionalUrl.refine((v) => !/\s/.test(v), {
  message: "Informe uma URL válida.",
});

const emailText = z.email({ message: "Informe um e-mail válido." });

/** A regra de e-mail do servidor, para as checagens dizerem o mesmo que ele. */
export const isValidEmail = (text: string) => emailText.safeParse(text).success;

type Period = { start: string; end: string; current: boolean };

/**
 * Fim antes do início (`current` ignora o fim). Só compara duas datas completas: uma fora do
 * padrão já tem o próprio erro, e a outra não pode ser descartada por causa dela.
 */
export const endsBeforeStart = (v: Period) =>
  !v.current &&
  DATE_MM_YYYY.test(v.start) &&
  DATE_MM_YYYY.test(v.end) &&
  monthsOf(v.start) > monthsOf(v.end);

function validatePeriod(v: Period, ctx: z.RefinementCtx) {
  if (endsBeforeStart(v)) {
    ctx.addIssue({
      code: "custom",
      path: ["end"],
      message: "A data de fim não pode ser anterior à de início.",
    });
  }
}

export const experienceSchema = z
  .object({
    id: z.string().min(1),
    jobTitle: z.string().trim().max(TEXT_LIMITS.jobTitle),
    company: z.string().trim().max(TEXT_LIMITS.company),
    cityState: z.string().trim().max(TEXT_LIMITS.cityState).optional(),
    start: monthYearDate,
    end: monthYearDate,
    current: z.boolean(),
    visible,
    bullets: z
      .array(
        z.string().max(LIMITS.charactersPerBullet, {
          message: `Use no máximo ${LIMITS.charactersPerBullet} caracteres.`,
        }),
      )
      .max(LIMITS.bulletsPerExperience),
  })
  .superRefine(validatePeriod);

export const educationSchema = z
  .object({
    id: z.string().min(1),
    course: z.string().trim().max(TEXT_LIMITS.course),
    institution: z.string().trim().max(TEXT_LIMITS.institution),
    start: monthYearDate,
    end: monthYearDate,
    /** "Cursando": o fim é exibido como "Atual". */
    current: z.boolean(),
    visible,
  })
  .superRefine(validatePeriod);

export const certificationSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().max(TEXT_LIMITS.certification),
  institution: z.string().trim().max(TEXT_LIMITS.institution),
  year: z.union([
    z.literal(""),
    z.string().regex(/^\d{4}$/, { message: "Use um ano com 4 dígitos." }),
  ]),
  visible,
});

export const languageSchema = z.object({
  language: z.string().trim().max(TEXT_LIMITS.language),
  level: z.string().trim().max(TEXT_LIMITS.languageLevel),
  visible,
});

/**
 * Habilidades são grupos livres: a pessoa dá o nome ("Técnicas", "Ferramentas",
 * "Atendimento"…) e lista os itens. Serve para qualquer profissão.
 */
export const skillGroupSchema = z.object({
  title: z.string().trim().max(TEXT_LIMITS.skillGroup),
  items: z.array(z.string().trim().min(1)),
  visible,
});

export const profileSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().trim().max(TEXT_LIMITS.fullName),
  desiredJobTitle: z.string().trim().max(TEXT_LIMITS.desiredJobTitle),
  cityState: z.string().trim().max(TEXT_LIMITS.cityState),
  phone: z.string().trim().max(TEXT_LIMITS.phone),
  email: z.union([
    z.literal(""),
    emailText,
  ]),
  links: z.object({
    linkedin: profileUrl,
    github: profileUrl,
    portfolio: optionalUrl,
  }),
  summary: z.string().max(TEXT_LIMITS.summary),
  experiences: z.array(experienceSchema),
  educations: z.array(educationSchema),
  certifications: z.array(certificationSchema),
  skills: z.array(skillGroupSchema),
  languages: z.array(languageSchema),
});

export type Profile = z.infer<typeof profileSchema>;

/**
 * A regra de link do servidor (endereço http ou https completo). O editor cobra mais
 * (`isRecognizedLink`), mas aqui não: um link salvo antes disso sumiria na gravação seguinte.
 */
export const isValidLink = (kind: keyof Profile["links"], text: string) =>
  text !== "" && profileSchema.shape.links.shape[kind].safeParse(text).success;

/** O que o editor edita e salva. */
export type AppData = { profile: Profile };
export type Experience = z.infer<typeof experienceSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Certification = z.infer<typeof certificationSchema>;
export type Language = z.infer<typeof languageSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;

export function newId(): string {
  return crypto.randomUUID();
}

export function createEmptyExperience(): Experience {
  return {
    id: newId(),
    jobTitle: "",
    company: "",
    start: "",
    end: "",
    current: false,
    visible: true,
    bullets: ["", "", ""],
  };
}

export function createEmptyProfile(): Profile {
  return {
    id: newId(),
    fullName: "",
    desiredJobTitle: "",
    cityState: "",
    phone: "",
    email: "",
    links: { linkedin: "", github: "", portfolio: "" },
    summary: "",
    experiences: [],
    educations: [],
    certifications: [],
    skills: [],
    languages: [],
  };
}
