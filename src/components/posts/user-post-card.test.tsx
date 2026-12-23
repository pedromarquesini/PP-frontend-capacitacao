import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { updatePostMock, deletePostMock } = vi.hoisted(() => ({ updatePostMock: vi.fn(), deletePostMock: vi.fn() }));

vi.mock("@/actions/posts", () => ({ updatePostAction: updatePostMock, deletePostAction: deletePostMock }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const { UserPostCard } = await import("./user-post-card");

const post = {
  id: "10000000-0000-4000-8000-000000000003",
  authorId: "00000000-0000-4000-8000-000000000001",
  caption: "Legenda antiga",
  imageUrl: "https://r2.example/post.png",
  createdAt: "2026-12-23T19:32:21.972Z",
};

function renderCard(overrides = {}) {
  render(
    <ul>
      <UserPostCard post={{ ...post, ...overrides }} />
    </ul>,
  );
}

describe("UserPostCard", () => {
  beforeAll(() => {
    // jsdom não implementa <dialog>.showModal()/close().
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
  });

  beforeEach(() => {
    updatePostMock.mockReset();
    deletePostMock.mockReset();
  });

  it("mostra a foto, a legenda e o botão de editar", () => {
    renderCard();

    expect(screen.getByRole("img", { name: "Foto do post: Legenda antiga" })).toHaveAttribute("src", post.imageUrl);

    expect(screen.getByText("Legenda antiga", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abre a janela com a legenda atual para editar", async () => {
    renderCard();
    await userEvent.click(screen.getByRole("button", { name: "Editar" }));

    expect(screen.getByRole("dialog", { name: "Editar post" })).toBeVisible();
    expect(screen.getByLabelText("Descrição")).toHaveValue("Legenda antiga");
  });

  it("salva a nova legenda e fecha a janela", async () => {
    updatePostMock.mockResolvedValue({ status: "success", message: "Legenda atualizada!", resetKey: 1 });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    const field = screen.getByLabelText("Descrição");
    await userEvent.clear(field);
    await userEvent.type(field, "Legenda nova");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));

    expect(updatePostMock).toHaveBeenCalledOnce();
    const [postId, , formData] = updatePostMock.mock.calls[0];
    expect(postId).toBe(post.id);
    expect((formData as FormData).get("caption")).toBe("Legenda nova");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("descarta a edição ao cancelar", async () => {
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    await userEvent.type(screen.getByLabelText("Descrição"), " rascunho");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(updatePostMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByLabelText("Descrição")).toHaveValue("Legenda antiga");
  });

  it("pede confirmação antes de apagar o post", async () => {
    deletePostMock.mockResolvedValue({ ok: true });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Apagar o post/ }));
    expect(deletePostMock).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Apagar" }));
    expect(deletePostMock).toHaveBeenCalledWith(post.id);
  });

  it("mostra o erro quando não consegue apagar", async () => {
    deletePostMock.mockResolvedValue({ ok: false, message: "Você só pode alterar os seus próprios posts." });
    renderCard();

    await userEvent.click(screen.getByRole("button", { name: /Apagar o post/ }));
    await userEvent.click(screen.getByRole("button", { name: "Apagar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Você só pode alterar os seus próprios posts.");
  });
});
