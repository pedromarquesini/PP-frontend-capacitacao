import { AxiosError, AxiosHeaders } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { initialFormState } from "@/lib/form-state";

// Exemplo de como testar uma Server Action isolando rede, cookies e navegação.
const { loginMock, registerMock, setTokenMock, redirectMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  registerMock: vi.fn(),
  setTokenMock: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/services/auth.service", () => ({ login: loginMock, register: registerMock }));
vi.mock("@/lib/session", () => ({ setToken: setTokenMock, clearToken: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: redirectMock, unstable_rethrow: vi.fn() }));

const { loginAction, registerAction } = await import("./auth");

function apiError(status: number, message: string) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("bad", "ERR", config, null, { status, data: { message }, statusText: "", headers: {}, config });
}

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

describe("loginAction", () => {
  beforeEach(() => vi.clearAllMocks());

  it("não chama a API quando o formulário é inválido", async () => {
    const state = await loginAction(initialFormState, form({ email: "invalido", senha: "1" }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(state.fieldErrors?.email).toBeDefined();
    expect(state.values).not.toHaveProperty("senha");
  });

  it("salva o token e redireciona para a entrada", async () => {
    loginMock.mockResolvedValue("jwt-token");

    await loginAction(initialFormState, form({ email: "a@ct.com", senha: "123456" }));

    expect(setTokenMock).toHaveBeenCalledWith("jwt-token");
    expect(redirectMock).toHaveBeenCalledWith("/entrada");
  });

  it("mostra erro de credenciais quando o backend responde 401", async () => {
    const config = { headers: new AxiosHeaders() };
    loginMock.mockRejectedValue(
      new AxiosError("bad", "ERR", config, null, { status: 401, data: { message: "Invalid email or password" }, statusText: "", headers: {}, config }),
    );

    const state = await loginAction(initialFormState, form({ email: "a@ct.com", senha: "123456" }));

    expect(state).toMatchObject({ status: "error", message: "E-mail ou senha inválidos." });
    expect(redirectMock).not.toHaveBeenCalled();
  });
});

describe("registerAction", () => {
  const valid = {
    username: "ana_ct",
    displayName: "Ana Silva",
    email: "ana@ct.com",
    senha: "senha#1",
    confirmarSenha: "senha#1",
  };

  beforeEach(() => vi.clearAllMocks());

  it("cadastra e redireciona para o login", async () => {
    registerMock.mockResolvedValue(undefined);

    await registerAction(initialFormState, form(valid));

    expect(registerMock).toHaveBeenCalledOnce();
    expect(redirectMock).toHaveBeenCalledWith("/login?cadastro=ok");
  });

  it("marca o campo e-mail quando o e-mail já está em uso (409)", async () => {
    registerMock.mockRejectedValue(apiError(409, "Email is already in use"));

    const state = await registerAction(initialFormState, form(valid));

    expect(state.status).toBe("error");
    expect(state.fieldErrors?.email).toEqual(["E-mail já cadastrado"]);
    expect(state.fieldErrors?.username).toBeUndefined();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("marca o campo username quando o nome de usuário já está em uso (409)", async () => {
    registerMock.mockRejectedValue(apiError(409, "Username is already in use"));

    const state = await registerAction(initialFormState, form(valid));

    expect(state.message).toBe("Este nome de usuário já está em uso.");
    expect(state.fieldErrors?.username).toEqual(["Nome de usuário já em uso"]);
    expect(state.fieldErrors?.email).toBeUndefined();
  });

  it("não chama a API quando o formulário é inválido", async () => {
    const state = await registerAction(initialFormState, form({ ...valid, username: "a", senha: "semsimbolo", confirmarSenha: "semsimbolo" }));

    expect(registerMock).not.toHaveBeenCalled();
    expect(state.fieldErrors?.username).toBeDefined();
    expect(state.fieldErrors?.senha).toBeDefined();
  });

  it("nunca devolve senhas em values", async () => {
    const invalid = await registerAction(initialFormState, form({ ...valid, username: "a" }));
    registerMock.mockRejectedValue(apiError(409, "Email is already in use"));
    const conflict = await registerAction(initialFormState, form(valid));

    for (const state of [invalid, conflict]) {
      expect(state.values).not.toHaveProperty("senha");
      expect(state.values).not.toHaveProperty("confirmarSenha");
    }
    expect(conflict.values).toEqual({ username: "ana_ct", displayName: "Ana Silva", email: "ana@ct.com" });
  });
});
