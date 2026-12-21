import "server-only";
import type { CreatePostInput, UpdatePostInput } from "@/schemas/post";
import { authedRequest } from "./http";

/**
 * POST /posts (multipart/form-data com `caption` e `image`).
 * A API de e-mails ainda não tem essa rota: ajuste o caminho e os nomes dos
 * campos aqui quando o backend de posts existir.
 */
export async function createPost({ caption, image }: CreatePostInput): Promise<void> {
  const body = new FormData();
  body.set("caption", caption);
  body.set("image", image, image.name);

  await authedRequest((api) => api.post("/posts", body));
}

/** PATCH /posts/:id — mesma observação do createPost: rota a confirmar com o backend. */
export async function updatePostCaption(id: string, { caption }: UpdatePostInput): Promise<void> {
  await authedRequest((api) => api.patch(`/posts/${id}`, { caption }), { redirectOnUnauthorized: false });
}
