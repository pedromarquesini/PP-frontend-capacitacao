import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { logoutMock } = vi.hoisted(() => ({ logoutMock: vi.fn() }));

vi.mock("@/actions/auth", () => ({ logoutAction: logoutMock }));
vi.mock("next/navigation", () => ({ usePathname: () => "/feed" }));

const { Sidebar } = await import("./sidebar");
const { SidebarUser } = await import("./sidebar-user");

describe("Sidebar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    render(<Sidebar user={<SidebarUser name="Ana Souza" avatarUrl="https://r2.example/ana.png" />} />);
  });

  it("mostra Perfil, Feed, Postar, Editar e Sair, nessa ordem", () => {
    const nav = screen.getByRole("navigation", { name: "Principal" });
    const items = [...nav.querySelectorAll("a, button")].map((item) => item.textContent);

    expect(items).toEqual(["Perfil", "Feed", "Postar", "Editar", "Sair"]);
  });

  it("destaca apenas o item da página atual", () => {
    const nav = within(screen.getByRole("navigation", { name: "Principal" }));

    expect(nav.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
    expect(nav.getByRole("link", { name: "Perfil" })).not.toHaveAttribute("aria-current");
  });

  it("mostra a foto e o nome do usuário depois do menu", () => {
    const nav = screen.getByRole("navigation", { name: "Principal" });
    const name = screen.getByText("Ana Souza");

    expect(nav.compareDocumentPosition(name) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByAltText("Foto de Ana Souza")).toHaveAttribute("src", "https://r2.example/ana.png");
  });

  it("encerra a sessão ao clicar em Sair", async () => {
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(logoutMock).toHaveBeenCalledOnce();
  });
});

describe("SidebarUser", () => {
  it("mostra o primeiro nome na barra estreita e o completo na gaveta", () => {
    render(<SidebarUser name="Ana Souza" avatarUrl={null} />);

    expect(screen.getByText("Ana")).toHaveClass("hidden", "lg:block");
    expect(screen.getByText("Ana Souza")).toHaveClass("lg:hidden");
  });

  it("usa o nome e o avatar padrão sem perfil", () => {
    const { container } = render(<SidebarUser name={null} avatarUrl={null} />);

    expect(screen.getAllByText("Membro da CT")).toHaveLength(2); // versão da gaveta e da barra estreita
    expect(container.querySelector("svg")).toBeInTheDocument();
  });
});
