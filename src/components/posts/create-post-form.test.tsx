import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST_IMAGE_MAX_BYTES } from "@/schemas/post";

vi.mock("@/actions/posts", () => ({ createPostAction: vi.fn() }));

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

  beforeEach(() => render(<CreatePostForm />));

  it("mostra a prévia ao escolher uma foto", async () => {
    await userEvent.upload(screen.getByLabelText("Foto"), image());

    expect(screen.getByRole("img", { name: "Prévia da foto do post" })).toHaveAttribute("src", "blob:previa");
    expect(screen.getByText(/foto\.png/)).toBeInTheDocument();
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
