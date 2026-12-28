import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateNameMock, updateBioMock, updatePhotoMock } = vi.hoisted(() => ({
  updateNameMock: vi.fn(),
  updateBioMock: vi.fn(),
  updatePhotoMock: vi.fn(),
}));

vi.mock("@/actions/profile", () => ({
  updateNameAction: updateNameMock,
  updateBioAction: updateBioMock,
  updatePhotoAction: updatePhotoMock,
}));

const { UpdateBioForm, UpdateNameForm } = await import("./profile-forms");
const { UpdatePhotoForm } = await import("./update-photo-form");

beforeEach(() => {
  vi.resetAllMocks();
  // jsdom não implementa URLs de blob.
  URL.createObjectURL = vi.fn(() => "blob:previa");
  URL.revokeObjectURL = vi.fn();
});

describe("UpdateNameForm e UpdateBioForm", () => {
  it("mostram placeholder quando não há valor", () => {
    render(<><UpdateNameForm displayName={null} /><UpdateBioForm bio={null} /></>);

    expect(screen.getByLabelText("Nome")).toHaveAttribute("placeholder", "Como você quer ser chamado");
    expect(screen.getByLabelText("Biografia")).toHaveAttribute("placeholder", expect.stringContaining("Conte um pouco"));
  });

  it("vêm preenchidos com os dados atuais", () => {
    render(<><UpdateNameForm displayName="Ana" /><UpdateBioForm bio="Dev na CT" /></>);

    expect(screen.getByLabelText("Nome")).toHaveValue("Ana");
    expect(screen.getByLabelText("Biografia")).toHaveValue("Dev na CT");
  });

  it("envia a biografia e mostra a confirmação", async () => {
    updateBioMock.mockResolvedValue({ status: "success", message: "Biografia atualizada!", values: { bio: "Nova bio" } });
    render(<UpdateBioForm bio={null} />);

    await userEvent.type(screen.getByLabelText("Biografia"), "Nova bio");
    await userEvent.click(screen.getByRole("button", { name: "Alterar biografia" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Biografia atualizada!");
    expect((updateBioMock.mock.calls[0][1] as FormData).get("bio")).toBe("Nova bio");
    expect(screen.getByLabelText("Biografia")).toHaveValue("Nova bio");
  });
});

describe("UpdatePhotoForm", () => {
  const photo = new File([new Uint8Array(10)], "eu.png", { type: "image/png" });

  it("mostra a prévia, envia o arquivo e limpa após salvar", async () => {
    updatePhotoMock.mockResolvedValue({ status: "success", message: "Foto atualizada!", resetKey: 1 });
    render(<UpdatePhotoForm />);

    await userEvent.upload(screen.getByLabelText("Foto de perfil"), photo);
    expect(screen.getByRole("img", { name: "Prévia da foto de perfil" })).toHaveAttribute("src", "blob:previa");
    await userEvent.click(screen.getByRole("button", { name: "Alterar foto" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Foto atualizada!");
    expect((updatePhotoMock.mock.calls[0][1] as FormData).get("image")).toMatchObject({ name: "eu.png" });
    expect(screen.queryByRole("img", { name: "Prévia da foto de perfil" })).not.toBeInTheDocument();
  });

  it("aceita uma foto arrastada e recusa tipo inválido", () => {
    render(<UpdatePhotoForm />);
    const dropzone = screen.getByText("Arraste uma foto ou clique para escolher").closest("label")!;

    fireEvent.drop(dropzone, { dataTransfer: { files: [new File(["x"], "a.gif", { type: "image/gif" })] } });
    expect(screen.getByText("A foto deve ser PNG, JPEG ou WebP")).toBeInTheDocument();

    fireEvent.drop(dropzone, { dataTransfer: { files: [photo] } });
    expect(screen.getByText("eu.png")).toBeInTheDocument();
    expect(screen.queryByText("A foto deve ser PNG, JPEG ou WebP")).not.toBeInTheDocument();
  });
});
