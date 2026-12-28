import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, postMock, deleteMock, directoryMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  postMock: vi.fn(),
  deleteMock: vi.fn(),
  directoryMock: vi.fn(),
}));

vi.mock("./user.service", () => ({ getProfileDirectory: directoryMock }));

vi.mock("./http", () => ({
  authedRequest: (request: (api: Record<string, unknown>) => unknown) => request({ get: getMock, post: postMock, delete: deleteMock }),
}));

const { createComment, deleteComment, getComments, COMMENT_PAGE_SIZE } = await import("./comment.service");

const dto = (id: string) => ({ id, postId: "p1", userId: "u1", text: "Oi", createdAt: "2026-12-23T19:32:21.972Z" });

describe("comment.service", () => {
  const ana = { userId: "u1", username: "ana_ct", displayName: "Ana", bio: null, avatarUrl: "https://r2.example/a.png" };

  beforeEach(() => {
    vi.resetAllMocks();
    directoryMock.mockResolvedValue(new Map([["u1", ana]]));
  });

  it("lista com GET /post/:id/comments sempre paginado", async () => {
    getMock.mockResolvedValue({ data: [dto("c1")] });

    const page = await getComments("p1", { offset: 20 });

    expect(getMock).toHaveBeenCalledWith("/post/p1/comments", { params: { limit: COMMENT_PAGE_SIZE, offset: 20 } });
    expect(page).toEqual({
      comments: [
        {
          id: "c1",
          authorId: "u1",
          author: { name: "Ana", avatarUrl: "https://r2.example/a.png" },
          text: "Oi",
          createdAt: "2026-12-23T19:32:21.972Z",
        },
      ],
      hasMore: false,
    });
  });

  it("mostra os comentários mesmo quando os perfis falham", async () => {
    getMock.mockResolvedValue({ data: [dto("c1")] });
    directoryMock.mockRejectedValue(new Error("503"));

    expect((await getComments("p1")).comments).toMatchObject([{ id: "c1", author: null }]);
  });

  it("não busca perfis quando não há comentários", async () => {
    getMock.mockResolvedValue({ data: [] });

    expect((await getComments("p1")).comments).toEqual([]);
    expect(directoryMock).not.toHaveBeenCalled();
  });

  it("indica que há mais quando a página vem cheia", async () => {
    getMock.mockResolvedValue({ data: [dto("c1"), dto("c2")] });

    expect((await getComments("p1", { limit: 2 })).hasMore).toBe(true);
  });

  it("apaga com DELETE /post/:id/comments/:commentId", async () => {
    await deleteComment("p1", "c1");

    expect(deleteMock).toHaveBeenCalledWith("/post/p1/comments/c1");
  });

  it("comenta com POST /post/:id/comments e devolve o comentário criado", async () => {
    postMock.mockResolvedValue({ data: dto("c9") });

    expect(await createComment("p1", { text: "Oi" })).toMatchObject({ id: "c9", authorId: "u1" });
    expect(postMock).toHaveBeenCalledWith("/post/p1/comments", { text: "Oi" });
  });
});
