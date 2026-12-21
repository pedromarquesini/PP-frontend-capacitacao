import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const { updatePostMock } = vi.hoisted(() => ({ updatePostMock: vi.fn() }));

vi.mock("@/actions/posts", () => ({ updatePostAction: updatePostMock }));
vi.mock("@/actions/emails", () => ({ deleteEmailAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const { UserPostCard } = await import("./user-post-card");

const post = { id: "10000000-0000-4000-8000-000000000003", title: "Relatório", caption: "Legenda antiga", seen: false };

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

  beforeEach(() => updatePostMock.mockReset());

  it("mostra a legenda e o botão de editar", () => {
    renderCard();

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

  it("só oferece apagar posts que ninguém viu", () => {
    renderCard({ seen: true });

    expect(screen.queryByRole("button", { name: /Apagar/ })).not.toBeInTheDocument();
  });
});
