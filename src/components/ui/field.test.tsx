import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Avatar } from "./avatar";
import { Field } from "./field";

describe("Field", () => {
  it("associa label, input e mensagem de erro", () => {
    render(<Field label="E-mail" name="email" errors={["Informe um e-mail válido"]} />);

    const input = screen.getByLabelText("E-mail");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Informe um e-mail válido");
  });

  it("renderiza textarea quando multiline", () => {
    render(<Field multiline label="Conteúdo" name="content" />);
    expect(screen.getByLabelText("Conteúdo").tagName).toBe("TEXTAREA");
  });
});

describe("Avatar", () => {
  it("usa a inicial do nome quando não há foto", () => {
    render(<Avatar name="joão" src={null} />);
    expect(screen.getByRole("img", { name: "Avatar de joão" })).toHaveTextContent("J");
  });

  it("usa a foto quando existe", () => {
    render(<Avatar name="Ana" src="https://img.com/ana.png" />);
    expect(screen.getByRole("img", { name: "Foto de Ana" })).toHaveAttribute("src", "https://img.com/ana.png");
  });
});

describe("Field de senha", () => {
  it("mostra e volta a ocultar a senha sem perder o que foi digitado nem enviar o formulário", async () => {
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <Field label="Senha" name="senha" type="password" />
      </form>,
    );
    const input = screen.getByLabelText("Senha");
    await userEvent.type(input, "segredo!");
    expect(input).toHaveAttribute("type", "password");

    await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("segredo!");

    await userEvent.click(screen.getByRole("button", { name: "Ocultar senha" }));
    expect(input).toHaveAttribute("type", "password");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("volta a ocultar a senha quando o formulário é enviado", async () => {
    render(
      <form onSubmit={(event) => event.preventDefault()}>
        <Field label="Senha" name="senha" type="password" />
        <button type="submit">Entrar</button>
      </form>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Mostrar senha" }));
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(screen.getByLabelText("Senha")).toHaveAttribute("type", "password");
  });

  it("aceita um nome próprio para o botão, para diferenciar dois campos de senha", () => {
    render(<Field label="Confirmar senha" name="confirmarSenha" type="password" revealName="confirmação de senha" />);

    expect(screen.getByRole("button", { name: "Mostrar confirmação de senha" })).toBeInTheDocument();
  });

  it("liga a instrução ao campo e a mantém junto com o erro", () => {
    const field = (errors?: string[]) => (
      <Field label="Senha" name="senha" type="password" hint="Use um símbolo." errors={errors} />
    );
    const { rerender } = render(field());
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription("Use um símbolo.");

    rerender(field(["Senha curta"]));
    expect(screen.getByLabelText("Senha")).toHaveAccessibleDescription("Use um símbolo. Senha curta");
  });

  it("não mostra o botão nos outros campos", () => {
    render(<Field label="E-mail" name="email" type="email" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
