import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST_IMAGE_MAX_BYTES } from "@/schemas/post";

const { createPostMock } = vi.hoisted(() => ({ createPostMock: vi.fn() }));

vi.mock("@/actions/posts", () => ({ createPostAction: createPostMock }));

const { CreatePostForm } = await import("./create-post-form");

function image(name = "foto.png", type = "image/png", size = 10) {
  return new File([new Uint8Array(size)], name, { type });
}

describe("CreatePostForm", () => {
  beforeAll(() => {
    // jsdom não implementa URLs de blob.
    URL.createObjectURL = vi.fn(() => "blob:previa");
    URL.revokeObjectURL = vi.fn();
  });

  beforeEach(() => render(<CreatePostForm author={{ name: "Ana", avatarUrl: "https://r2.example/ana.png" }} />));

  it("mostra a prévia ao escolher uma foto", async () => {
    await userEvent.upload(screen.getByLabelText("Foto"), image());

    expect(screen.getByRole("img", { name: "Prévia da foto do post" })).toHaveAttribute("src", "blob:previa");
    expect(screen.getByText(/foto\.png/)).toBeInTheDocument();
  });

  it("mostra na prévia do feed o autor, a foto e a legenda enquanto a pessoa escreve", async () => {
    const preview = within(screen.getByRole("region", { name: "Como fica no feed" }));
    expect(preview.getByRole("img", { name: "Foto de Ana" })).toHaveAttribute("src", "https://r2.example/ana.png");
    expect(preview.getByText("Sua foto aparece aqui")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Legenda"), "Fim de tarde");
    await userEvent.upload(screen.getByLabelText("Foto"), image());

    expect(preview.getByText(/Fim de tarde/)).toHaveTextContent("Ana Fim de tarde");
    expect(preview.getByRole("img", { name: "Prévia da foto do post" })).toHaveAttribute("src", "blob:previa");
    expect(createPostMock).not.toHaveBeenCalled();
  });

  it("mantém a prévia após um erro e a limpa depois de publicar", async () => {
    createPostMock.mockResolvedValueOnce({ status: "error", message: "Falhou", values: { caption: "Oi, CT" } });
    createPostMock.mockResolvedValueOnce({ status: "success", message: "Post publicado!", resetKey: 1 });
    const preview = within(screen.getByRole("region", { name: "Como fica no feed" }));
    await userEvent.type(screen.getByLabelText("Legenda"), "Oi, CT");

    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByText("Falhou")).toBeInTheDocument();
    expect(screen.getByLabelText("Legenda")).toHaveValue("Oi, CT");
    expect(preview.getByText(/Oi, CT/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByText("Post publicado!")).toBeInTheDocument();
    expect(screen.queryByText(/Oi, CT/)).not.toBeInTheDocument();
  });

  it("aceita uma foto arrastada e solta", () => {
    const dropzone = screen.getByText("Arraste uma foto ou clique para escolher").closest("label")!;
    fireEvent.drop(dropzone, { dataTransfer: { files: [image("arrastada.webp", "image/webp")] } });

    expect(screen.getByText(/arrastada\.webp/)).toBeInTheDocument();
  });

  it("recusa tipos e tamanhos inválidos sem mostrar prévia", async () => {
    const input = screen.getByLabelText("Foto");

    await userEvent.upload(input, image("anim.gif", "image/gif"), { applyAccept: false });
    expect(screen.getByText("A foto deve ser PNG, JPEG ou WebP")).toBeInTheDocument();

    await userEvent.upload(input, image("grande.png", "image/png", POST_IMAGE_MAX_BYTES + 1));
    expect(screen.getByText("A foto deve ter no máximo 5 MB")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Prévia da foto do post" })).not.toBeInTheDocument();
  });

  it("volta para a área de envio ao remover a foto", async () => {
    await userEvent.upload(screen.getByLabelText("Foto"), image());
    await userEvent.click(screen.getByRole("button", { name: "Remover" }));

    expect(screen.getByText("Arraste uma foto ou clique para escolher")).toBeInTheDocument();
  });
});
