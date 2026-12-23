import { beforeEach, describe, expect, it, vi } from "vitest";

const { postMock, getMock, patchMock, deleteMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
  getMock: vi.fn(),
  patchMock: vi.fn(),
  deleteMock: vi.fn(),
}));

// authedRequest real exige cookies/redirect; aqui ele só entrega uma API falsa.
vi.mock("./http", () => ({
  authedRequest: (request: (api: Record<string, unknown>) => unknown) =>
    request({ post: postMock, get: getMock, patch: patchMock, delete: deleteMock }),
}));

const { createPost, deletePost, getFeed, getMyPosts, updatePostCaption, FEED_PAGE_SIZE } = await import("./post.service");

const photo = new File([new Uint8Array(10)], "foto.png", { type: "image/png" });

describe("createPost", () => {
  beforeEach(() => vi.clearAllMocks());

  it("envia POST /post em multipart com image e description", async () => {
    postMock.mockResolvedValue({ status: 201, data: {} });

    await createPost({ caption: "Minha legenda", image: photo });

    const [url, body] = postMock.mock.calls[0];
    expect(url).toBe("/post");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("image")).toBeInstanceOf(File);
    expect((body as FormData).get("description")).toBe("Minha legenda");
    // O backend recusa qualquer campo de texto além de `description`.
    expect([...(body as FormData).keys()].sort()).toEqual(["description", "image"]);
  });

  it("não envia description vazia", async () => {
    postMock.mockResolvedValue({ status: 201, data: {} });

    await createPost({ caption: "", image: photo });

    expect([...(postMock.mock.calls[0][1] as FormData).keys()]).toEqual(["image"]);
  });
});

describe("getFeed", () => {
  beforeEach(() => vi.clearAllMocks());

  const dto = (id: string) => ({
    id,
    userId: "u1",
    description: `Legenda ${id}`,
    imageUrl: `https://r2.example/${id}.png`,
    createdAt: "2026-12-23T19:32:21.972Z",
  });

  it("pede GET /posts sempre paginado e converte os posts", async () => {
    getMock.mockResolvedValue({ data: [dto("p1")] });

    const feed = await getFeed(2);

    expect(getMock).toHaveBeenCalledWith("/posts", { params: { limit: FEED_PAGE_SIZE, offset: 2 * FEED_PAGE_SIZE } });
    expect(feed).toEqual({
      posts: [{ id: "p1", authorId: "u1", caption: "Legenda p1", imageUrl: "https://r2.example/p1.png", createdAt: "2026-12-23T19:32:21.972Z" }],
      hasNextPage: false,
    });
  });

  it("indica que há próxima página quando a página veio cheia", async () => {
    getMock.mockResolvedValue({ data: Array.from({ length: FEED_PAGE_SIZE }, (_, i) => dto(`p${i}`)) });

    expect((await getFeed()).hasNextPage).toBe(true);
    expect(getMock).toHaveBeenCalledWith("/posts", { params: { limit: FEED_PAGE_SIZE, offset: 0 } });
  });
});

describe("getMyPosts", () => {
  beforeEach(() => vi.clearAllMocks());

  it("pede GET /my-posts paginado", async () => {
    getMock.mockResolvedValue({ data: [] });

    expect(await getMyPosts(1)).toEqual({ posts: [], hasNextPage: false });
    expect(getMock).toHaveBeenCalledWith("/my-posts", { params: { limit: FEED_PAGE_SIZE, offset: FEED_PAGE_SIZE } });
  });
});

describe("edição e exclusão", () => {
  beforeEach(() => vi.clearAllMocks());
  const id = "10000000-0000-4000-8000-000000000003";

  it("edita com PATCH /post/:id enviando description", async () => {
    patchMock.mockResolvedValue({ status: 204 });

    await updatePostCaption(id, { caption: "Nova" });

    expect(patchMock).toHaveBeenCalledWith(`/post/${id}`, { description: "Nova" });
  });

  it("apaga com DELETE /post/:id", async () => {
    deleteMock.mockResolvedValue({ status: 200 });

    await deletePost(id);

    expect(deleteMock).toHaveBeenCalledWith(`/post/${id}`);
  });
});
