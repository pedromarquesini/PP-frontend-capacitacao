import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialFormState } from "@/lib/form-state";

const { createPostMock, updateCaptionMock, deletePostMock, revalidateMock } = vi.hoisted(() => ({
  createPostMock: vi.fn(),
  updateCaptionMock: vi.fn(),
  deletePostMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("@/services/post.service", () => ({
  createPost: createPostMock,
  updatePostCaption: updateCaptionMock,
  deletePost: deletePostMock,
}));
vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));

const { createPostAction, deletePostAction, updatePostAction } = await import("./posts");

function form(caption: string, image?: File) {
  const data = new FormData();
  data.set("caption", caption);
  if (image) data.set("image", image);
  return data;
}

function httpError(status: number, message = "x") {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("falhou", "ERR", config, null, {
    status,
    statusText: "",
    headers: {},
    config,
    data: { statusCode: status, message },
  });
}

const photo = new File([new Uint8Array(10)], "foto.png", { type: "image/png" });

describe("createPostAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("não chama a API sem foto e mantém a legenda digitada", async () => {
    const state = await createPostAction(initialFormState, form("Minha legenda"));

    expect(createPostMock).not.toHaveBeenCalled();
    expect(state.fieldErrors?.image).toEqual(["Escolha uma foto para o post"]);
    expect(state.values).toEqual({ caption: "Minha legenda" });
  });

  it("publica e atualiza o feed", async () => {
    createPostMock.mockResolvedValue(undefined);

    const state = await createPostAction(initialFormState, form("  Minha legenda ", photo));

    expect(createPostMock).toHaveBeenCalledWith({ caption: "Minha legenda", image: expect.any(File) });
    expect(revalidateMock).toHaveBeenCalledWith("/entrada");
    expect(state).toMatchObject({ status: "success", message: "Post publicado!" });
  });

  it("aponta a foto quando o backend recusa o conteúdo da imagem (400)", async () => {
    createPostMock.mockRejectedValue(httpError(400, "Send a PNG, JPEG or WebP image up to 5 MB"));

    const state = await createPostAction(initialFormState, form("Minha legenda", photo));

    expect(state.status).toBe("error");
    expect(state.fieldErrors?.image?.[0]).toMatch(/PNG, JPEG ou WebP/);
    expect(state.values).toEqual({ caption: "Minha legenda" });
    expect(revalidateMock).not.toHaveBeenCalled();
  });

  it("avisa sobre o limite de 5 MB quando o backend responde 413", async () => {
    createPostMock.mockRejectedValue(httpError(413, "File too large"));

    const state = await createPostAction(initialFormState, form("Minha legenda", photo));

    expect(state.fieldErrors?.image).toEqual(["A foto deve ter no máximo 5 MB"]);
  });

  it("não expõe a mensagem em inglês quando o armazenamento está fora do ar (503)", async () => {
    createPostMock.mockRejectedValue(httpError(503, "Image storage is unavailable"));

    const state = await createPostAction(initialFormState, form("Minha legenda", photo));

    expect(state.message).toBe("Não foi possível salvar a foto agora. Tente novamente em instantes.");
    expect(state.message).not.toMatch(/unavailable/);
  });

  it("mostra erro quando a API falha", async () => {
    createPostMock.mockRejectedValue(new Error("falhou"));

    const state = await createPostAction(initialFormState, form("Minha legenda", photo));

    expect(state).toMatchObject({ status: "error", message: "Não foi possível publicar o post." });
  });
});

describe("updatePostAction", () => {
  const postId = "10000000-0000-4000-8000-000000000003";
  beforeEach(() => vi.clearAllMocks());

  it("salva a legenda e atualiza as telas de posts", async () => {
    updateCaptionMock.mockResolvedValue(undefined);

    const state = await updatePostAction(postId, initialFormState, form("  Nova legenda "));

    expect(updateCaptionMock).toHaveBeenCalledWith(postId, { caption: "Nova legenda" });
    expect(revalidateMock).toHaveBeenCalledWith("/enviados");
    expect(revalidateMock).toHaveBeenCalledWith("/entrada");
    expect(state).toMatchObject({ status: "success" });
  });

  it("recusa legenda vazia e id inválido sem chamar a API", async () => {
    expect((await updatePostAction(postId, initialFormState, form("   "))).fieldErrors?.caption).toBeDefined();
    expect(await updatePostAction("nao-e-uuid", initialFormState, form("Oi"))).toMatchObject({ status: "error" });
    expect(updateCaptionMock).not.toHaveBeenCalled();
  });

  it("explica em pt-BR quando o post não é do usuário (403)", async () => {
    updateCaptionMock.mockRejectedValue(httpError(403, "Forbidden"));

    const state = await updatePostAction(postId, initialFormState, form("Nova legenda"));

    expect(state).toMatchObject({ status: "error", message: "Você só pode alterar os seus próprios posts." });
    expect(state.values).toEqual({ caption: "Nova legenda" });
  });

  it("atualiza a lista quando o post não existe mais (404)", async () => {
    updateCaptionMock.mockRejectedValue(httpError(404, "Post not found"));

    const state = await updatePostAction(postId, initialFormState, form("Nova legenda"));

    expect(state.message).toBe("Este post não existe mais.");
    expect(revalidateMock).toHaveBeenCalledWith("/enviados");
  });
});

describe("deletePostAction", () => {
  const postId = "10000000-0000-4000-8000-000000000003";
  beforeEach(() => vi.clearAllMocks());

  it("apaga e atualiza as telas de posts", async () => {
    deletePostMock.mockResolvedValue(undefined);

    expect(await deletePostAction(postId)).toEqual({ ok: true });
    expect(deletePostMock).toHaveBeenCalledWith(postId);
    expect(revalidateMock).toHaveBeenCalledWith("/enviados");
    expect(revalidateMock).toHaveBeenCalledWith("/entrada");
  });

  it("recusa id inválido sem chamar a API", async () => {
    expect(await deletePostAction("nao-e-uuid")).toEqual({ ok: false, message: "Post inválido." });
    expect(deletePostMock).not.toHaveBeenCalled();
  });

  it("traduz 403 e 404 do backend", async () => {
    deletePostMock.mockRejectedValueOnce(httpError(403, "Forbidden"));
    expect(await deletePostAction(postId)).toEqual({ ok: false, message: "Você só pode alterar os seus próprios posts." });

    deletePostMock.mockRejectedValueOnce(httpError(404, "Post not found"));
    expect(await deletePostAction(postId)).toEqual({ ok: false, message: "Este post não existe mais." });
  });
});
