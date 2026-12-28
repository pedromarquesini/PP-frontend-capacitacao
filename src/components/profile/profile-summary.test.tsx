import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfileSummary } from "./profile-summary";

const profile = { userId: "u1", username: "ana_ct", displayName: "Ana Silva", bio: null, avatarUrl: "https://r2.example/ana.png" };

describe("ProfileSummary", () => {
  it("mostra a foto e o nome do usuário", () => {
    render(<ProfileSummary profile={profile} />);

    expect(screen.getByRole("heading", { name: "Ana Silva" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Foto de Ana Silva" })).toHaveAttribute("src", profile.avatarUrl);
  });

  it("usa o avatar padrão quando não há foto", () => {
    render(<ProfileSummary profile={{ ...profile, avatarUrl: null }} />);

    const avatar = screen.getByRole("img", { name: "Avatar de Ana Silva" });
    expect(avatar.querySelector("svg")).toBeInTheDocument();
    expect(avatar).toHaveTextContent("");
  });

  it("usa o nome padrão quando o nome é nulo", () => {
    render(<ProfileSummary profile={{ ...profile, displayName: null }} />);

    expect(screen.getByRole("heading", { name: "Membro da CT" })).toBeInTheDocument();
  });

  it("usa foto e nome padrão quando o perfil não foi encontrado", () => {
    render(<ProfileSummary profile={null} />);

    expect(screen.getByRole("heading", { name: "Membro da CT" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Avatar de Membro da CT" })).toBeInTheDocument();
  });
});
