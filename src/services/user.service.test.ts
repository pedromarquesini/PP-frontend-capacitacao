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

const { getMyProfile, getProfileDirectory, updateBio, updateName, updatePhoto } = await import("./user.service");

const dto = (userId: string) => ({ userId, username: userId, displayName: `Nome ${userId}`, bio: null, avatarUrl: null });

describe("getMyProfile", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getSessionUserIdMock.mockResolvedValue("eu");
  });

  it("devolve só o perfil cujo userId é o do token e para de buscar", async () => {
    getMock.mockResolvedValue({ data: [dto("outro"), dto("eu")] });

    expect(await getMyProfile()).toEqual({ userId: "eu", username: "eu", displayName: "Nome eu", bio: null, avatarUrl: null });
    expect(getMock).toHaveBeenCalledOnce();
    expect(getMock).toHaveBeenCalledWith("/profiles", { params: { search: "a", limit: 100, offset: 0 } });
  });

  it("avança a página quando ela vem cheia", async () => {
    getMock
      .mockResolvedValueOnce({ data: Array.from({ length: 100 }, (_, i) => dto(`u${i}`)) })
      .mockResolvedValueOnce({ data: [dto("eu")] });

    expect((await getMyProfile())?.userId).toBe("eu");
    expect(getMock).toHaveBeenLastCalledWith("/profiles", { params: { search: "a", limit: 100, offset: 100 } });
  });

  it("devolve null quando nenhuma busca encontra o usuário", async () => {
    getMock.mockResolvedValue({ data: [dto("outro")] });

    expect(await getMyProfile()).toBeNull();
    expect(getMock).toHaveBeenCalledTimes(5);
  });

  it("limita o número de requisições", async () => {
    getMock.mockResolvedValue({ data: Array.from({ length: 100 }, (_, i) => dto(`u${i}`)) });

    expect(await getMyProfile()).toBeNull();
    expect(getMock).toHaveBeenCalledTimes(10);
  });

  it("não chama a API sem id na sessão", async () => {
    getSessionUserIdMock.mockResolvedValue(null);

    expect(await getMyProfile()).toBeNull();
    expect(getMock).not.toHaveBeenCalled();
  });
});

describe("getProfileDirectory", () => {
  beforeEach(() => vi.resetAllMocks());

  it("junta os perfis de todas as buscas por id", async () => {
    getMock.mockImplementation((_url, { params }) => Promise.resolve({ data: params.search === "a" ? [dto("ana")] : [dto("bruno")] }));

    const directory = await getProfileDirectory();

    expect([...directory.keys()].sort()).toEqual(["ana", "bruno"]);
    expect(directory.get("ana")?.displayName).toBe("Nome ana");
    expect(getMock).toHaveBeenCalledTimes(5);
  });

  it("limita o número de requisições", async () => {
    getMock.mockResolvedValue({ data: Array.from({ length: 100 }, (_, i) => dto(`u${i}`)) });

    await getProfileDirectory();

    expect(getMock).toHaveBeenCalledTimes(10);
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
