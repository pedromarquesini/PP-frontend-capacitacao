import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PostCard } from "./post-card";

const post = {
  author: { name: "Ana", avatarUrl: "https://img.com/ana.png" },
  imageUrl: "https://img.com/post.png",
  imageAlt: "Pôr do sol",
  caption: "Fim de tarde",
};

describe("PostCard", () => {
  it("mostra autor no cabeçalho, foto no corpo e nome com legenda no rodapé", () => {
    const { container } = render(<PostCard {...post} />);
    const header = within(container.querySelector("header")!);
    const footer = container.querySelector("footer");

    expect(header.getByRole("img", { name: "Foto de Ana" })).toHaveAttribute("src", post.author.avatarUrl);
    expect(header.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Pôr do sol" })).toHaveAttribute("src", post.imageUrl);
    expect(footer).toHaveTextContent("Ana Fim de tarde");
  });

  it("usa a inicial do nome e um espaço reservado quando não há fotos", () => {
    render(<PostCard {...post} author={{ name: "Ana", avatarUrl: null }} imageUrl={null} />);

    expect(screen.getByRole("img", { name: "Avatar de Ana" })).toHaveTextContent("A");
    expect(screen.getByText("Post sem foto")).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Pôr do sol" })).not.toBeInTheDocument();
  });
});
