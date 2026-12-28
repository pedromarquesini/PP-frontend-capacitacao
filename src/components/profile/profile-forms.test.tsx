import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
const { PhotoPreviewProvider, ProfileAvatar } = await import("./photo-preview");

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

    expect(await screen.findByText("Biografia atualizada!")).toHaveAttribute("role", "status");
    expect((updateBioMock.mock.calls[0][1] as FormData).get("bio")).toBe("Nova bio");
    expect(screen.getByLabelText("Biografia")).toHaveValue("Nova bio");
  });
});

describe("UpdatePhotoForm", () => {
  const photo = new File([new Uint8Array(10)], "eu.png", { type: "image/png" });

  function renderWithAvatar() {
    render(
      <PhotoPreviewProvider>
        <ProfileAvatar name="Ana" src="https://r2.example/atual.png" />
        <UpdatePhotoForm />
      </PhotoPreviewProvider>,
    );
  }
  const avatar = () => screen.getByRole("img", { name: "Foto de Ana" });

  it("mostra a prévia no avatar, envia o arquivo e limpa após salvar", async () => {
    updatePhotoMock.mockResolvedValue({ status: "success", message: "Foto atualizada!", resetKey: 1 });
    renderWithAvatar();
    expect(avatar()).toHaveAttribute("src", "https://r2.example/atual.png");

    await userEvent.upload(screen.getByLabelText("Foto de perfil"), photo);
    expect(avatar()).toHaveAttribute("src", "blob:previa");
    expect(screen.getByText("Prévia")).toBeInTheDocument();
    expect(updatePhotoMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Alterar foto" }));

    expect(await screen.findByText("Foto atualizada!")).toHaveAttribute("role", "status");
    expect((updatePhotoMock.mock.calls[0][1] as FormData).get("image")).toMatchObject({ name: "eu.png" });
    // A prévia é limpa por um efeito, logo depois de a confirmação aparecer.
    await waitFor(() => expect(screen.queryByText("Prévia")).not.toBeInTheDocument());
    expect(avatar()).toHaveAttribute("src", "https://r2.example/atual.png");
  });

  it("volta para a foto atual ao cancelar", async () => {
    renderWithAvatar();
    await userEvent.upload(screen.getByLabelText("Foto de perfil"), photo);

    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(avatar()).toHaveAttribute("src", "https://r2.example/atual.png");
    expect(screen.queryByText("Prévia")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:previa");
    expect(updatePhotoMock).not.toHaveBeenCalled();
  });

  it("mantém a prévia quando o envio falha", async () => {
    updatePhotoMock.mockResolvedValue({ status: "error", message: "Falhou" });
    renderWithAvatar();
    await userEvent.upload(screen.getByLabelText("Foto de perfil"), photo);

    await userEvent.click(screen.getByRole("button", { name: "Alterar foto" }));

    expect(await screen.findByText("Falhou")).toBeInTheDocument();
    expect(avatar()).toHaveAttribute("src", "blob:previa");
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
