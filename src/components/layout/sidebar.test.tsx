import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { logoutMock } = vi.hoisted(() => ({ logoutMock: vi.fn() }));

vi.mock("@/actions/auth", () => ({ logoutAction: logoutMock }));
vi.mock("next/navigation", () => ({ usePathname: () => "/entrada" }));

const { Sidebar } = await import("./sidebar");

describe("Sidebar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    render(<Sidebar user={{ id: "1", name: "Ana", email: "ana@ct.com", avatarUrl: null }} />);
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

  it("encerra a sessão ao clicar em Sair", async () => {
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(logoutMock).toHaveBeenCalledOnce();
  });
});
