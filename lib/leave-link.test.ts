import { describe, expect, it } from "vitest";
import { leavesScreen, type LinkClick } from "@/lib/leave-link";

const click = (overrides: Partial<LinkClick> = {}): LinkClick => ({
  href: "/",
  target: "",
  download: false,
  button: 0,
  modified: false,
  current: "https://vexora.test/app",
  ...overrides,
});

describe("leavesScreen", () => {
  it("link interno para outra tela sai da tela", () => {
    expect(leavesScreen(click())).toBe(true);
    expect(leavesScreen(click({ href: "/privacidade", target: "_self" }))).toBe(true);
    expect(leavesScreen(click({ href: "/app?x=1" }))).toBe(true);
  });

  it("âncora da mesma tela não sai", () => {
    expect(leavesScreen(click({ href: "#conteudo" }))).toBe(false);
    expect(leavesScreen(click({ href: "/app#conteudo" }))).toBe(false);
  });

  it("outra aba, download, botão do meio e teclas modificadoras não tiram desta tela", () => {
    expect(leavesScreen(click({ target: "_blank" }))).toBe(false);
    expect(leavesScreen(click({ download: true }))).toBe(false);
    expect(leavesScreen(click({ button: 1 }))).toBe(false);
    expect(leavesScreen(click({ modified: true }))).toBe(false);
  });

  it("outro site e link sem href ficam com o navegador", () => {
    expect(leavesScreen(click({ href: "https://exemplo.test/" }))).toBe(false);
    expect(leavesScreen(click({ href: null }))).toBe(false);
  });
});
