import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth";
import { sendEmailSchema } from "./email";
import { updatePhotoSchema } from "./profile";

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

describe("sendEmailSchema", () => {
  it("exige destinatário, título e conteúdo", () => {
    const result = sendEmailSchema.safeParse({ emailDeDestinatario: "", title: "", content: "" });
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(["emailDeDestinatario", "title", "content"]);
  });
});

describe("updatePhotoSchema", () => {
  it("aceita apenas links http(s)", () => {
    expect(updatePhotoSchema.safeParse({ linkPhoto: "https://img.com/a.png" }).success).toBe(true);
    expect(updatePhotoSchema.safeParse({ linkPhoto: "javascript:alert(1)" }).success).toBe(false);
  });
});
