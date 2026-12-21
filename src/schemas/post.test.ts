import { describe, expect, it } from "vitest";
import { POST_IMAGE_MAX_BYTES, createPostSchema } from "./post";

function image(type = "image/png", size = 10) {
  return new File([new Uint8Array(size)], "foto", { type });
}

describe("createPostSchema", () => {
  it("aceita legenda e foto PNG, JPEG ou WebP", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      expect(createPostSchema.safeParse({ caption: "Oi", image: image(type) }).success).toBe(true);
    }
  });

  it("exige legenda e foto", () => {
    const result = createPostSchema.safeParse({ caption: "   ", image: null });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["caption", "image"]);
  });

  it("recusa outros tipos de arquivo", () => {
    const result = createPostSchema.safeParse({ caption: "Oi", image: image("image/gif") });
    expect(result.error?.issues[0].message).toBe("A foto deve ser PNG, JPEG ou WebP");
  });

  it("recusa fotos acima de 5 MB", () => {
    const result = createPostSchema.safeParse({ caption: "Oi", image: image("image/png", POST_IMAGE_MAX_BYTES + 1) });
    expect(result.error?.issues[0].message).toBe("A foto deve ter no máximo 5 MB");
  });
});
