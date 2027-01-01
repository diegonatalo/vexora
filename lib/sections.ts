import { isRecognizedLink, unrecognizedLinks } from "@/lib/mask";
import { buildCv } from "@/lib/pdf/cv-model";
import { isValidEmail, type Profile } from "@/lib/schema";

export const SECTIONS = [
  { id: "personal", title: "Dados pessoais" },
  { id: "summary", title: "Resumo" },
  { id: "experience", title: "Experiência" },
  { id: "education", title: "Formação" },
  { id: "certifications", title: "Certificações" },
  { id: "skills", title: "Habilidades" },
  { id: "links", title: "Links e portfólio" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export type SectionStatus = {
  completed: boolean;
};

const filled = (v: string) => v.trim() !== "";

export function sectionStatuses(p: Profile): Record<SectionId, SectionStatus> {
  const personalComplete =
    filled(p.fullName) &&
    filled(p.desiredJobTitle) &&
    filled(p.cityState) &&
    filled(p.phone) &&
    isValidEmail(p.email);

  // As listas contam pelo que vai para o PDF: item oculto ou em branco não conclui a seção.
  const cv = buildCv(p);

  return {
    personal: { completed: personalComplete },
    summary: { completed: filled(p.summary) },
    experience: {
      completed: cv.experiences.length > 0,
    },
    education: {
      completed: cv.educations.length > 0,
    },
    certifications: {
      completed: cv.certifications.length > 0,
    },
    skills: { completed: cv.skills.length > 0 },
    links: {
      completed: isRecognizedLink("linkedin", p.links.linkedin) && unrecognizedLinks(p.links).length === 0,
    },
  };
}
