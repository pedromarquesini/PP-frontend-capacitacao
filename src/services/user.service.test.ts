import { AxiosError, type AxiosResponse } from "axios";
import { redirect } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMock, patchMock, getSessionUserIdMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  patchMock: vi.fn(),
  getSessionUserIdMock: vi.fn(),
}));

vi.mock("./http", () => ({
  authedRequest: (request: (api: Record<string, unknown>) => unknown) => request({ get: getMock, patch: patchMock }),
}));
vi.mock("@/lib/session", () => ({ getSessionUserId: getSessionUserIdMock }));

const { getMyProfile, getUserInfo, getUsersInfo, updateBio, updateName, updatePhoto } = await import("./user.service");

const dto = (userId: string) => ({ userId, username: userId, displayName: `Nome ${userId}`, bio: null, avatarUrl: null });

const apiError = (status: number) =>
  new AxiosError("falha", undefined, undefined, null, { status, data: {} } as AxiosResponse);

describe("getMyProfile", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSessionUserIdMock.mockResolvedValue("eu");
  });

  it("busca o perfil pelo id do token", async () => {
    getMock.mockResolvedValue({ data: dto("eu") });

    expect(await getMyProfile()).toEqual({ userId: "eu", username: "eu", displayName: "Nome eu", bio: null, avatarUrl: null });
    expect(getMock).toHaveBeenCalledExactlyOnceWith("/user-info/eu");
  });

  it("devolve null quando o perfil não existe", async () => {
    getMock.mockRejectedValue(apiError(404));

    expect(await getMyProfile()).toBeNull();
  });

  it("repassa as outras falhas", async () => {
    getMock.mockRejectedValue(apiError(503));

    await expect(getMyProfile()).rejects.toMatchObject({ response: { status: 503 } });
  });

  it("não chama a API sem id na sessão", async () => {
    getSessionUserIdMock.mockResolvedValue(null);

    expect(await getMyProfile()).toBeNull();
    expect(getMock).not.toHaveBeenCalled();
  });
});

describe("getUserInfo e getUsersInfo", () => {
  beforeEach(() => vi.resetAllMocks());

  it("busca o perfil pelo id", async () => {
    getMock.mockResolvedValue({ data: { ...dto("ana"), avatarUrl: "https://r2.example/a.png" } });

    expect(await getUserInfo("ana")).toMatchObject({ displayName: "Nome ana", avatarUrl: "https://r2.example/a.png" });
    expect(getMock).toHaveBeenCalledWith("/user-info/ana");
  });

  it("faz uma requisição por usuário e ignora os que falharem", async () => {
    getMock.mockImplementation((url: string) =>
      url.endsWith("/sumiu") ? Promise.reject(new Error("404")) : Promise.resolve({ data: dto(url.split("/").pop()!) }),
    );

    const users = await getUsersInfo(["ana", "bruno", "ana", "sumiu"]);

    expect([...users.keys()]).toEqual(["ana", "bruno"]);
    expect(getMock).toHaveBeenCalledTimes(3);
  });

  it("não engole o redirect de sessão expirada", async () => {
    getMock.mockImplementation(() => redirect("/logout"));

    await expect(getUserInfo("ana")).rejects.toMatchObject({ digest: expect.stringContaining("/logout") });
  });
});

describe("atualização do perfil (PATCH /user)", () => {
  beforeEach(() => vi.resetAllMocks());

  it("envia só o campo alterado em JSON", async () => {
    await updateName({ displayName: "Ana" });
    await updateBio({ bio: null });

    expect(patchMock).toHaveBeenNthCalledWith(1, "/user", { displayName: "Ana" });
    expect(patchMock).toHaveBeenNthCalledWith(2, "/user", { bio: null });
  });

  it("envia a foto em multipart só com image", async () => {
    await updatePhoto({ image: new File([new Uint8Array(10)], "eu.png", { type: "image/png" }) });

    const [url, body] = patchMock.mock.calls[0];
    expect(url).toBe("/user");
    expect([...(body as FormData).keys()]).toEqual(["image"]);
  });
});
