import { describe, expect, it } from "vitest";
import { toEmailDetail, toPost, toReceivedEmail, toSentEmail } from "./mappers";

describe("mappers", () => {
  it("converte e-mails recebidos e enviados para o mesmo formato", () => {
    expect(toReceivedEmail({ email_id: "e1", titulo: "Oi", enviado_por: "Ana", jaVisto: false })).toEqual({
      id: "e1",
      title: "Oi",
      counterpart: "Ana",
      seen: false,
    });
    expect(toSentEmail({ email_id: "e2", titulo: "Olá", enviado_para: "Bia", jaVisto: true })).toEqual({
      id: "e2",
      title: "Olá",
      counterpart: "Bia",
      seen: true,
    });
  });

  it("converte o detalhe do e-mail", () => {
    expect(toEmailDetail("e1", { titulo: "T", content: "C", enviado_por: "a@ct.com" })).toEqual({
      id: "e1",
      title: "T",
      content: "C",
      from: "a@ct.com",
    });
  });

  it("converte o post da API e trata descrição nula", () => {
    const dto = {
      id: "p1",
      userId: "u1",
      description: null,
      imageUrl: "https://r2.example/p1.png",
      createdAt: "2026-12-23T19:32:21.972Z",
    };

    expect(toPost(dto)).toEqual({
      id: "p1",
      authorId: "u1",
      caption: "",
      imageUrl: "https://r2.example/p1.png",
      createdAt: "2026-12-23T19:32:21.972Z",
    });
    expect(toPost({ ...dto, description: "Oi" }).caption).toBe("Oi");
  });
});
