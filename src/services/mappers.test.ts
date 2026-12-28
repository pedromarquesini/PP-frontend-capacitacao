import { describe, expect, it } from "vitest";
import { toPost, toPostComment, toUserProfile } from "./mappers";

describe("mappers", () => {
  it("converte o comentário", () => {
    const createdAt = "2026-12-23T19:32:21.972Z";
    expect(toPostComment({ id: "c1", postId: "p1", userId: "u1", text: "Oi", createdAt })).toEqual({
      id: "c1",
      authorId: "u1",
      author: null,
      text: "Oi",
      createdAt,
    });
    const profile = { userId: "u1", username: "ana_ct", displayName: "Ana", bio: null, avatarUrl: "https://r2.example/a.png" };
    expect(toPostComment({ id: "c1", postId: "p1", userId: "u1", text: "Oi", createdAt }, profile).author).toEqual({
      name: "Ana",
      avatarUrl: "https://r2.example/a.png",
    });
  });

  it("converte o perfil e trata nome e foto ausentes como null", () => {
    const dto = { userId: "u1", username: "ana_ct", displayName: "Ana", bio: null, avatarUrl: "https://r2.example/a.png" };

    expect(toUserProfile(dto)).toEqual({ userId: "u1", username: "ana_ct", displayName: "Ana", bio: null, avatarUrl: dto.avatarUrl });
    expect(toUserProfile({ ...dto, displayName: " ", avatarUrl: null })).toMatchObject({ displayName: null, avatarUrl: null });
    expect(toUserProfile({ ...dto, displayName: null }).displayName).toBeNull();
  });

  it("converte o post da API e trata descrição nula", () => {
    const dto = {
      id: "p1",
      userId: "u1",
      description: null,
      imageUrl: "https://r2.example/p1.png",
      createdAt: "2026-12-23T19:32:21.972Z",
    };

    expect(toPost(dto)).toEqual({
      id: "p1",
      authorId: "u1",
      caption: "",
      imageUrl: "https://r2.example/p1.png",
      createdAt: "2026-12-23T19:32:21.972Z",
    });
    expect(toPost({ ...dto, description: "Oi" }).caption).toBe("Oi");
  });
});
