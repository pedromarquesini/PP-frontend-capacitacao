import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth";
import { updateBioSchema, updatePhotoSchema } from "./profile";

describe("loginSchema", () => {
  it("aceita credenciais válidas", () => {
    expect(loginSchema.safeParse({ email: "a@ct.com", senha: "123456" }).success).toBe(true);
  });

  it("recusa senha vazia", () => {
    const result = loginSchema.safeParse({ email: "a@ct.com", senha: "" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ["senha"], message: "Informe sua senha" });
  });

  it("recusa senha com mais de 120 caracteres", () => {
    expect(loginSchema.safeParse({ email: "a@ct.com", senha: "x".repeat(121) }).success).toBe(false);
  });
});

describe("registerSchema", () => {
  const valid = { username: "ana_ct", email: "f@ct.com", senha: "abc12!", confirmarSenha: "abc12!" };

  it("aceita um cadastro válido", () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it("transforma displayName vazio em undefined", () => {
    const result = registerSchema.safeParse({ ...valid, displayName: "  " });
    expect(result.success && result.data.displayName).toBeUndefined();
  });

  it("recusa username inválido", () => {
    for (const username of ["ab", "com espaço", "acentuação", "x".repeat(31)]) {
      const result = registerSchema.safeParse({ ...valid, username });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0].path).toEqual(["username"]);
    }
  });

  it("recusa senha sem símbolo", () => {
    const result = registerSchema.safeParse({ ...valid, senha: "abc123", confirmarSenha: "abc123" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["senha"]);
  });

  it("acusa erro em confirmarSenha quando as senhas diferem", () => {
    const result = registerSchema.safeParse({ ...valid, confirmarSenha: "outra-senha!" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ["confirmarSenha"], message: "As senhas não coincidem" });
  });
});

describe("updatePhotoSchema", () => {
  it("aceita só imagens PNG, JPEG ou WebP", () => {
    const file = (type: string) => new File([new Uint8Array(10)], "foto", { type });
    expect(updatePhotoSchema.safeParse({ image: file("image/webp") }).success).toBe(true);
    expect(updatePhotoSchema.safeParse({ image: file("image/gif") }).success).toBe(false);
    expect(updatePhotoSchema.safeParse({ image: null }).success).toBe(false);
  });
});

describe("updateBioSchema", () => {
  it("conta quebras de linha do navegador uma vez só", () => {
    const bio = `${"a".repeat(80)}\r\n${"b".repeat(79)}`; // 160 com \n
    expect(updateBioSchema.parse({ bio }).bio).toHaveLength(160);
  });
});
