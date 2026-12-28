import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialFormState } from "@/lib/form-state";

const { createMock, getMock, deleteMock, revalidateMock } = vi.hoisted(() => ({
  createMock: vi.fn(),
  getMock: vi.fn(),
  deleteMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("@/services/comment.service", () => ({ createComment: createMock, getComments: getMock, deleteComment: deleteMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));

const { createCommentAction, deleteCommentAction, loadCommentsAction } = await import("./comments");

const postId = "10000000-0000-4000-8000-000000000003";
const comment = { id: "c1", authorId: "u1", author: null, text: "Boa!", createdAt: "2026-12-23T19:32:21.972Z" };

function form(text: string) {
  const data = new FormData();
  data.set("text", text);
  return data;
}

function httpError(status: number) {
  const config = { headers: new AxiosHeaders() };
  const data = { statusCode: status, message: "English message" };
  return new AxiosError("falhou", "ERR", config, null, { status, statusText: "", headers: {}, config, data });
}

beforeEach(() => vi.resetAllMocks());

describe("createCommentAction", () => {
  it("publica, devolve o comentário criado e atualiza o feed", async () => {
    createMock.mockResolvedValue(comment);

    const state = await createCommentAction(postId, initialFormState, form("  Boa! "));

    expect(createMock).toHaveBeenCalledWith(postId, { text: "Boa!" });
    expect(revalidateMock).toHaveBeenCalledWith("/feed");
    expect(state).toMatchObject({ status: "success", comment });
  });

  it("recusa texto vazio, longo ou post inválido sem chamar a API", async () => {
    expect((await createCommentAction(postId, initialFormState, form("  "))).fieldErrors?.text).toBeDefined();
    expect((await createCommentAction(postId, initialFormState, form("x".repeat(501)))).fieldErrors?.text).toBeDefined();
    expect(await createCommentAction("nao-e-uuid", initialFormState, form("Oi"))).toMatchObject({ status: "error" });
    expect(createMock).not.toHaveBeenCalled();
  });

  it.each([400, 404])("traduz o erro %i e mantém o texto digitado", async (status) => {
    createMock.mockRejectedValue(httpError(status));

    const state = await createCommentAction(postId, initialFormState, form("Oi"));

    expect(state).toMatchObject({ status: "error", values: { text: "Oi" } });
    expect(state.message).not.toMatch(/English/);
  });
});

describe("loadCommentsAction", () => {
  it("devolve a página pedida", async () => {
    getMock.mockResolvedValue({ comments: [comment], hasMore: true });

    expect(await loadCommentsAction(postId, 20)).toEqual({ ok: true, comments: [comment], hasMore: true });
    expect(getMock).toHaveBeenCalledWith(postId, { offset: 20 });
  });

  it("recusa parâmetros inválidos sem chamar a API", async () => {
    expect((await loadCommentsAction("nao-e-uuid", 0)).ok).toBe(false);
    expect((await loadCommentsAction(postId, -1)).ok).toBe(false);
    expect(getMock).not.toHaveBeenCalled();
  });

  it("avisa quando o post não existe mais (404)", async () => {
    getMock.mockRejectedValue(httpError(404));

    expect(await loadCommentsAction(postId, 0)).toEqual({ ok: false, message: "Este post não existe mais." });
  });
});

describe("deleteCommentAction", () => {
  const commentId = "20000000-0000-4000-8000-000000000001";

  it("apaga e atualiza o feed", async () => {
    expect(await deleteCommentAction(postId, commentId)).toEqual({ ok: true });
    expect(deleteMock).toHaveBeenCalledWith(postId, commentId);
    expect(revalidateMock).toHaveBeenCalledWith("/feed");
  });

  it("recusa ids inválidos sem chamar a API", async () => {
    expect((await deleteCommentAction("x", commentId)).ok).toBe(false);
    expect((await deleteCommentAction(postId, "x")).ok).toBe(false);
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("explica quando o comentário é de outra pessoa (403)", async () => {
    deleteMock.mockRejectedValue(httpError(403));

    expect(await deleteCommentAction(postId, commentId)).toEqual({
      ok: false,
      message: "Você só pode apagar os seus próprios comentários.",
    });
    expect(revalidateMock).not.toHaveBeenCalled();
  });

  it("trata como apagado o comentário que já não existe (404)", async () => {
    deleteMock.mockRejectedValue(httpError(404));

    expect(await deleteCommentAction(postId, commentId)).toEqual({ ok: true });
    expect(revalidateMock).toHaveBeenCalledWith("/feed");
  });
});
