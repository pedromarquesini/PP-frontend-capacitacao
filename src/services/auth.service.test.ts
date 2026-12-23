import { beforeEach, describe, expect, it, vi } from "vitest";

const { postMock } = vi.hoisted(() => ({ postMock: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/api", () => ({ createApi: () => ({ post: postMock }) }));

const { login, register } = await import("./auth.service");

describe("auth.service", () => {
  beforeEach(() => vi.clearAllMocks());

  it("login envia password e devolve o accessToken", async () => {
    postMock.mockResolvedValue({ data: { accessToken: "jwt" } });

    const token = await login({ email: "a@ct.com", senha: "abc12!" });

    expect(postMock).toHaveBeenCalledWith("/login", { email: "a@ct.com", password: "abc12!" });
    expect(token).toBe("jwt");
  });

  it("register envia o corpo do backend", async () => {
    postMock.mockResolvedValue({ data: {} });

    await register({ email: "a@ct.com", senha: "abc12!", confirmarSenha: "abc12!", username: "ana_ct", displayName: "Ana" });

    expect(postMock).toHaveBeenCalledWith("/user", {
      email: "a@ct.com",
      password: "abc12!",
      username: "ana_ct",
      displayName: "Ana",
    });
  });

  it("register omite displayName vazio", async () => {
    postMock.mockResolvedValue({ data: {} });

    await register({ email: "a@ct.com", senha: "abc12!", confirmarSenha: "abc12!", username: "ana_ct", displayName: undefined });

    expect(postMock.mock.calls[0][1]).not.toHaveProperty("displayName");
    expect(postMock.mock.calls[0][1]).not.toHaveProperty("confirmarSenha");
  });
});
