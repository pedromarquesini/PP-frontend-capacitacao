import "server-only";
import type { CreatePostInput, UpdatePostInput } from "@/schemas/post";
import type { PostDTO, PostPage } from "@/types/post";
import { authedRequest } from "./http";
import { toPost } from "./mappers";

export const FEED_PAGE_SIZE = 20;

/**
 * GET /posts?limit&offset → 200 Post[] (mais recentes primeiro, sem total).
 * Sempre envia `limit`: sem paginação o backend devolve todos os posts.
 * `page` começa em 0.
 */
export async function getFeed(page = 0): Promise<PostPage> {
  return getPostPage("/posts", page);
}

/** GET /my-posts?limit&offset → 200 Post[] do usuário logado (mesma paginação do feed). */
export async function getMyPosts(page = 0): Promise<PostPage> {
  return getPostPage("/my-posts", page);
}

async function getPostPage(path: "/posts" | "/my-posts", page: number): Promise<PostPage> {
  const data = await authedRequest((api) =>
    api
      .get<PostDTO[]>(path, { params: { limit: FEED_PAGE_SIZE, offset: page * FEED_PAGE_SIZE } })
      .then((res) => res.data),
  );
  return { posts: data.map(toPost), hasNextPage: data.length === FEED_PAGE_SIZE };
}

/**
 * POST /post (multipart/form-data: `image` + `description` opcional) → 201 Post.
 * O backend aceita no máximo UM campo de texto além do arquivo, por isso o
 * FormData é montado aqui, e não repassado do formulário. Erros: 400 (imagem
 * inválida pelo conteúdo), 413 (> 5 MiB), 503 (armazenamento de imagens fora do ar).
 */
export async function createPost({ caption, image }: CreatePostInput): Promise<void> {
  const body = new FormData();
  body.set("image", image, image.name);
  if (caption) body.set("description", caption);

  await authedRequest((api) => api.post("/post", body));
}

/** PATCH /post/:id { description } → 204. 403 se não for o autor, 404 se o post não existe. */
export async function updatePostCaption(id: string, { caption }: UpdatePostInput): Promise<void> {
  await authedRequest((api) => api.patch(`/post/${id}`, { description: caption }));
}

/** DELETE /post/:id → 200 sem corpo (apaga os comentários junto). 403 se não for o autor, 404 se não existe. */
export async function deletePost(id: string): Promise<void> {
  await authedRequest((api) => api.delete(`/post/${id}`));
}
