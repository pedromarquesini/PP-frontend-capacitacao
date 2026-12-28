import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFound from "./not-found";

describe("NotFound", () => {
  it("volta para o feed", () => {
    render(<NotFound />);
    expect(screen.getByRole("link", { name: "Voltar para o início" })).toHaveAttribute("href", "/feed");
  });
});
