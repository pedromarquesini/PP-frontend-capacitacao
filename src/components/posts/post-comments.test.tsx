import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PostComment } from "@/types/comment";

const { createMock, loadMock, deleteMock } = vi.hoisted(() => ({ createMock: vi.fn(), loadMock: vi.fn(), deleteMock: vi.fn() }));

vi.mock("@/actions/comments", () => ({
  createCommentAction: createMock,
  loadCommentsAction: loadMock,
  deleteCommentAction: deleteMock,
}));

const { PostComments } = await import("./post-comments");

const post = {
  id: "10000000-0000-4000-8000-000000000003",
  authorName: "Membro da CT",
  imageUrl: "https://r2.example/post.png",
  imageAlt: "Foto do post: Pôr do sol",
  caption: "Pôr do sol",
};

/** Quanto maior o número, mais antigo. */
function comment(n: number, authorId = "outro") {
  return { id: `c${n}`, authorId, author: null as PostComment["author"], text: `Comentário ${n}`, createdAt: new Date(Date.UTC(2026, 0, 31 - n)).toISOString() };
}

function renderComments(recent: ReturnType<typeof comment>[] | null) {
  render(<PostComments post={post} recent={recent} currentUserId="eu" />);
}

describe("PostComments", () => {
  beforeAll(() => {
    // jsdom não implementa <dialog>.showModal()/close().
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    };
  });

  beforeEach(() => {
    vi.resetAllMocks();
    loadMock.mockResolvedValue({ ok: true, comments: [], hasMore: false });
  });

  it("mostra só os 2 comentários mais recentes e oferece ler mais", () => {
    renderComments([comment(1, "eu"), comment(2), comment(3)]);

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Você Comentário 1",
      "Membro da CT Comentário 2",
    ]);
    expect(screen.getByRole("button", { name: "Ver mais comentários" })).toBeInTheDocument();
  });

  it("mostra foto e nome do autor no card e na janela", async () => {
    const author = { name: "Ana", avatarUrl: "https://r2.example/ana.png" };
    renderComments([{ ...comment(1), author }, comment(2)]);

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Ana Comentário 1");
    expect(first.querySelector("img")).toHaveAttribute("src", author.avatarUrl);
    expect(second.querySelector("img")).toBeNull(); // sem perfil: avatar padrão
    expect(second.querySelector("svg")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    const [inDialog] = within(screen.getByRole("dialog")).getAllByRole("listitem");
    expect(inDialog).toHaveTextContent("Ana");
    expect(inDialog.querySelector("img")).toHaveAttribute("src", author.avatarUrl);
  });

  it("não oferece ler mais com até 2 comentários e avisa quando não há nenhum", () => {
    renderComments([]);

    expect(screen.getByText("Nenhum comentário ainda.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comentar" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Ver mais comentários" })).not.toBeInTheDocument();
  });

  it("avisa quando a prévia não carregou, sem impedir de comentar", () => {
    renderComments(null);

    expect(screen.getByText("Não foi possível carregar os comentários.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Comentar" })).toBeEnabled();
  });

  it("abre a janela com a foto e carrega os comentários mais antigos por páginas", async () => {
    loadMock
      .mockResolvedValueOnce({ ok: true, comments: [1, 2, 3, 4].map((n) => comment(n)), hasMore: true })
      .mockResolvedValueOnce({ ok: true, comments: [comment(4), comment(5)], hasMore: false });
    renderComments([comment(1), comment(2), comment(3)]);

    await userEvent.click(screen.getByRole("button", { name: "Ver mais comentários" }));
    const dialog = within(screen.getByRole("dialog", { name: "Comentários" }));
    expect(dialog.getByRole("img", { name: post.imageAlt })).toHaveAttribute("src", post.imageUrl);
    expect(await dialog.findByText("Comentário 4")).toBeInTheDocument();
    expect(loadMock).toHaveBeenCalledWith(post.id, 0);

    await userEvent.click(await dialog.findByRole("button", { name: "Carregar comentários mais antigos" }));
    expect(await dialog.findByText("Comentário 5")).toBeInTheDocument();
    expect(loadMock).toHaveBeenLastCalledWith(post.id, 4);
    expect(dialog.getAllByRole("listitem")).toHaveLength(5); // o repetido não duplica
    await waitFor(() =>
      expect(dialog.queryByRole("button", { name: "Carregar comentários mais antigos" })).not.toBeInTheDocument(),
    );
  });

  it("comenta com o cursor já no campo e mostra o comentário na janela e no card", async () => {
    createMock.mockResolvedValue({
      status: "success",
      message: "Comentário publicado!",
      comment: { ...comment(0, "eu"), text: "Que foto!" },
    });
    renderComments([comment(1), comment(2)]);

    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    const dialog = within(screen.getByRole("dialog"));
    const field = dialog.getByLabelText("Seu comentário");
    expect(field).toHaveFocus();
    await userEvent.type(field, "Que foto!");
    await userEvent.click(dialog.getByRole("button", { name: "Comentar" }));

    expect(await dialog.findByText("Que foto!")).toBeInTheDocument();
    expect(createMock.mock.calls[0][0]).toBe(post.id);
    expect((createMock.mock.calls[0][2] as FormData).get("text")).toBe("Que foto!");
    await waitFor(() => expect(field).toHaveValue(""));

    await userEvent.click(dialog.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("Você Que foto!");
  });

  it("mantém o texto quando a publicação falha e o rascunho ao fechar", async () => {
    createMock.mockResolvedValue({ status: "error", message: "Este post não existe mais.", values: { text: "Oi" } });
    renderComments([]);

    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    let dialog = within(screen.getByRole("dialog"));
    await userEvent.type(dialog.getByLabelText("Seu comentário"), "Oi");
    await userEvent.click(dialog.getByRole("button", { name: "Comentar" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("Este post não existe mais.");
    expect(dialog.getByLabelText("Seu comentário")).toHaveValue("Oi");

    await userEvent.type(dialog.getByLabelText("Seu comentário"), " de novo");
    await userEvent.click(dialog.getByRole("button", { name: "Fechar" }));
    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    dialog = within(screen.getByRole("dialog"));
    expect(dialog.getByLabelText("Seu comentário")).toHaveValue("Oi de novo");
  });

  it("apaga só os próprios comentários, depois de confirmar", async () => {
    deleteMock.mockResolvedValue({ ok: true });
    renderComments([comment(1, "eu"), comment(2)]);

    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Apagar comentário" })); // há só um: o meu
    expect(deleteMock).not.toHaveBeenCalled();
    expect(dialog.getByRole("button", { name: "Cancelar" })).toHaveFocus();

    await userEvent.click(dialog.getByRole("button", { name: "Apagar" }));
    expect(deleteMock).toHaveBeenCalledWith(post.id, "c1");
    await waitFor(() => expect(screen.queryByText(/Comentário 1/)).not.toBeInTheDocument()); // some da janela e do card
    expect(dialog.getByText("Comentário 2")).toBeInTheDocument();
  });

  it("não mostra a lixeira no card, só na janela", () => {
    renderComments([comment(1, "eu"), comment(2)]);

    expect(screen.queryByRole("button", { name: "Apagar comentário" })).not.toBeInTheDocument();
  });

  it("mantém o comentário ao cancelar ou quando a exclusão falha", async () => {
    deleteMock.mockResolvedValue({ ok: false, message: "Não foi possível apagar o comentário." });
    renderComments([comment(1, "eu")]);

    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.click(dialog.getByRole("button", { name: "Apagar comentário" }));
    await userEvent.click(dialog.getByRole("button", { name: "Cancelar" }));
    expect(deleteMock).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Apagar comentário" }));
    await userEvent.click(dialog.getByRole("button", { name: "Apagar" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("Não foi possível apagar o comentário.");
    expect(dialog.getByText("Comentário 1")).toBeInTheDocument();
  });

  it("permite tentar de novo quando a lista não carrega", async () => {
    loadMock
      .mockResolvedValueOnce({ ok: false, message: "Não foi possível carregar os comentários." })
      .mockResolvedValueOnce({ ok: true, comments: [comment(1)], hasMore: false });
    renderComments([]);

    await userEvent.click(screen.getByRole("button", { name: "Comentar" }));
    const dialog = within(screen.getByRole("dialog"));
    await userEvent.click(await dialog.findByRole("button", { name: "Tentar novamente" }));

    expect(await dialog.findByText("Comentário 1")).toBeInTheDocument();
    expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
  });
});
