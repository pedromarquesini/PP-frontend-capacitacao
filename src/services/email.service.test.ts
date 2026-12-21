import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock("./http", () => ({
  authedRequest: (request: (api: { get: typeof getMock }) => unknown) => request({ get: getMock }),
}));

const { getFeedPosts, getUserPosts } = await import("./email.service");

const responses: Record<string, unknown> = {
  "/my-emails": {
    emails: [
      { email_id: "e2", titulo: "Segundo", enviado_por: "Bia", jaVisto: false },
      { email_id: "e1", titulo: "Primeiro", enviado_por: "Ana", jaVisto: true },
    ],
  },
  "/sent-emails": {
    emails: [{ email_id: "e3", titulo: "Meu post", enviado_para: "Ana", jaVisto: true }],
  },
  "/email/e3": { titulo: "Meu post", content: "Minha legenda", enviado_por: "eu@ct.com" },
  "/email/e1": { titulo: "Primeiro", content: "Legenda 1", enviado_por: "ana@ct.com" },
  "/email/e2": { titulo: "Segundo", content: "Legenda 2", enviado_por: "bia@ct.com" },
};

describe("getFeedPosts", () => {
  beforeEach(() => {
    getMock.mockReset();
    getMock.mockImplementation(async (url: string) => ({ data: responses[url] }));
  });

  it("monta os posts completos na ordem da API", async () => {
    expect(await getFeedPosts()).toEqual([
      { id: "e2", title: "Segundo", authorName: "Bia", caption: "Legenda 2" },
      { id: "e1", title: "Primeiro", authorName: "Ana", caption: "Legenda 1" },
    ]);
  });

  it("devolve uma lista vazia quando não há posts", async () => {
    getMock.mockResolvedValue({ data: { emails: [] } });

    expect(await getFeedPosts()).toEqual([]);
    expect(getMock).toHaveBeenCalledOnce();
  });
});

describe("getUserPosts", () => {
  beforeEach(() => {
    getMock.mockReset();
    getMock.mockImplementation(async (url: string) => ({ data: responses[url] }));
  });

  it("monta os posts do usuário com a legenda completa", async () => {
    expect(await getUserPosts()).toEqual([{ id: "e3", title: "Meu post", caption: "Minha legenda", seen: true }]);
  });
});
