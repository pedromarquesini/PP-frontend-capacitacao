import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialFormState } from "@/lib/form-state";

const { updateNameMock, updateBioMock, updatePhotoMock, revalidateMock } = vi.hoisted(() => ({
  updateNameMock: vi.fn(),
  updateBioMock: vi.fn(),
  updatePhotoMock: vi.fn(),
  revalidateMock: vi.fn(),
}));

vi.mock("@/services/user.service", () => ({
  updateName: updateNameMock,
  updateBio: updateBioMock,
  updatePhoto: updatePhotoMock,
}));
vi.mock("next/cache", () => ({ revalidatePath: revalidateMock }));
vi.mock("next/navigation", () => ({ unstable_rethrow: vi.fn() }));

const { updateBioAction, updateNameAction, updatePhotoAction } = await import("./profile");

function form(values: Record<string, string | File>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

function httpError(status: number) {
  const config = { headers: new AxiosHeaders() };
  const data = { statusCode: status, message: "English message" };
  return new AxiosError("falhou", "ERR", config, null, { status, statusText: "", headers: {}, config, data });
}

const photo = new File([new Uint8Array(10)], "foto.png", { type: "image/png" });

beforeEach(() => vi.resetAllMocks());

describe("updateNameAction", () => {
  it("salva o nome e atualiza o perfil", async () => {
    const state = await updateNameAction(initialFormState, form({ displayName: "  Ana Silva " }));

    expect(updateNameMock).toHaveBeenCalledWith({ displayName: "Ana Silva" });
    expect(revalidateMock).toHaveBeenCalledWith("/", "layout");
    expect(state).toMatchObject({ status: "success", values: { displayName: "Ana Silva" } });
  });

  it("recusa nome vazio ou longo sem chamar a API", async () => {
    for (const displayName of ["  ", "x".repeat(81)]) {
      const state = await updateNameAction(initialFormState, form({ displayName }));
      expect(state.fieldErrors?.displayName).toBeDefined();
    }
    expect(updateNameMock).not.toHaveBeenCalled();
  });

  it.each([400, 404])("traduz o erro %i e mantém o que foi digitado", async (status) => {
    updateNameMock.mockRejectedValue(httpError(status));

    const state = await updateNameAction(initialFormState, form({ displayName: "Ana" }));

    expect(state.status).toBe("error");
    expect(state.message).not.toMatch(/English/);
    expect(state.values?.displayName).toBe("Ana");
    expect(revalidateMock).not.toHaveBeenCalled();
  });
});

describe("updateBioAction", () => {
  it("salva a biografia e atualiza o perfil", async () => {
    const state = await updateBioAction(initialFormState, form({ bio: " Dev na CT " }));

    expect(updateBioMock).toHaveBeenCalledWith({ bio: "Dev na CT" });
    expect(revalidateMock).toHaveBeenCalledWith("/perfil");
    expect(state).toMatchObject({ status: "success", values: { bio: "Dev na CT" } });
  });

  it("envia null para limpar a biografia", async () => {
    await updateBioAction(initialFormState, form({ bio: "  " }));

    expect(updateBioMock).toHaveBeenCalledWith({ bio: null });
  });

  it("recusa mais de 160 caracteres sem chamar a API", async () => {
    const state = await updateBioAction(initialFormState, form({ bio: "x".repeat(161) }));

    expect(state.fieldErrors?.bio).toEqual(["A biografia deve ter no máximo 160 caracteres"]);
    expect(updateBioMock).not.toHaveBeenCalled();
  });

  it("traduz o erro do backend", async () => {
    updateBioMock.mockRejectedValue(httpError(404));

    expect(await updateBioAction(initialFormState, form({ bio: "Oi" }))).toMatchObject({
      status: "error",
      message: "Perfil não encontrado.",
      values: { bio: "Oi" },
    });
  });
});

describe("updatePhotoAction", () => {
  it("envia a foto e atualiza o perfil", async () => {
    const state = await updatePhotoAction(initialFormState, form({ image: photo }));

    expect(updatePhotoMock).toHaveBeenCalledWith({ image: expect.any(File) });
    expect(revalidateMock).toHaveBeenCalledWith("/", "layout");
    expect(state).toMatchObject({ status: "success", resetKey: expect.any(Number) });
  });

  it("não chama a API sem foto", async () => {
    const state = await updatePhotoAction(initialFormState, form({}));

    expect(state.fieldErrors?.image).toEqual(["Escolha uma foto de perfil"]);
    expect(updatePhotoMock).not.toHaveBeenCalled();
  });

  it.each([400, 404, 413, 503])("traduz o erro %i", async (status) => {
    updatePhotoMock.mockRejectedValue(httpError(status));

    const state = await updatePhotoAction(initialFormState, form({ image: photo }));

    expect(state.status).toBe("error");
    expect(state.message).not.toMatch(/English/);
    expect(revalidateMock).not.toHaveBeenCalled();
  });
});
