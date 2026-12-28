import { describe, expect, it } from "vitest";
import { createCommentSchema } from "./comment";

describe("createCommentSchema", () => {
  it("remove espaços das pontas antes de validar", () => {
    expect(createCommentSchema.parse({ text: "  Boa!  " })).toEqual({ text: "Boa!" });
    expect(createCommentSchema.safeParse({ text: "   " }).error?.issues[0].message).toBe("Escreva um comentário");
  });

  it("aceita até 500 caracteres, contando quebras de linha uma vez só", () => {
    expect(createCommentSchema.safeParse({ text: `${"a".repeat(250)}\r\n${"b".repeat(249)}` }).success).toBe(true);
    expect(createCommentSchema.safeParse({ text: "a".repeat(501) }).success).toBe(false);
  });
});
