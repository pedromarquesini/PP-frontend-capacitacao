import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialFormState } from "@/lib/form-state";

const { createPostMock, revalidateMock } = vi.hoisted(() => ({
  createPostMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("@/services/post.service", () => ({ createPost: createPostMock, updatePostCaption: createPostMock }));
vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));

const { createPostAction, updatePostAction } = await import("./posts");

function form(caption: string, image?: File) {
  const data = new FormData();
  data.set("caption", caption);
  if (image) data.set("image", image);
  return data;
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
    createPostMock.mockResolvedValue(undefined);

    const state = await updatePostAction(postId, initialFormState, form("  Nova legenda "));

    expect(createPostMock).toHaveBeenCalledWith(postId, { caption: "Nova legenda" });
    expect(revalidateMock).toHaveBeenCalledWith("/enviados");
    expect(revalidateMock).toHaveBeenCalledWith("/entrada");
    expect(state).toMatchObject({ status: "success" });
  });

  it("recusa legenda vazia e id inválido sem chamar a API", async () => {
    expect((await updatePostAction(postId, initialFormState, form("   "))).fieldErrors?.caption).toBeDefined();
    expect(await updatePostAction("nao-e-uuid", initialFormState, form("Oi"))).toMatchObject({ status: "error" });
    expect(createPostMock).not.toHaveBeenCalled();
  });
});
