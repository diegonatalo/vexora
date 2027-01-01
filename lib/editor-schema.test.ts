import { describe, expect, it } from "vitest";
import { editorSchema } from "@/lib/editor-schema";
import { profileSchema, type Profile } from "@/lib/schema";
import { completeProfile } from "@/tests/fixtures";

const withLinks = (links: Partial<Profile["links"]>): Profile => {
  const profile = completeProfile();
  return { ...profile, links: { ...profile.links, ...links } };
};
const wrongFields = (profile: Profile) =>
  editorSchema.safeParse(profile).error?.issues.map((issue) => issue.path.join(".")) ?? [];

describe("editorSchema", () => {
  it("aceita os links certos, os vazios e o usuário ainda sendo digitado", () => {
    expect(wrongFields(completeProfile())).toEqual([]);
    expect(wrongFields(withLinks({ linkedin: "", github: "", portfolio: "" }))).toEqual([]);
    expect(wrongFields(withLinks({ linkedin: "in/ana", github: "@ana", portfolio: "ana.dev" }))).toEqual([]);
  });

  it("cobra o domínio de cada link, que o servidor ainda guarda", () => {
    const profile = withLinks({ linkedin: "https://ana@gmail.com", github: "https://gitlab.com/ana" });
    expect(wrongFields(profile)).toEqual(["links.linkedin", "links.github"]);
    expect(profileSchema.safeParse(profile).success).toBe(true);
  });

  it("mantém as outras regras do servidor", () => {
    expect(wrongFields({ ...completeProfile(), email: "ana@" })).toEqual(["email"]);
  });
});
