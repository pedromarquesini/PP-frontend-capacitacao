# Padrões de código para integrar uma rota

Modelos no estilo que o projeto já usa. Adapte nomes e campos; não copie às cegas.

## Sumário

1. [DTO e modelo](#1-dto-e-modelo)
2. [Mapper](#2-mapper)
3. [Service de leitura com paginação](#3-service-de-leitura-com-paginação)
4. [Service de upload multipart](#4-service-de-upload-multipart)
5. [Tradução de erros para pt-BR](#5-tradução-de-erros-para-pt-br)
6. [Server Action de mutação](#6-server-action-de-mutação)
7. [Página que lê dados](#7-página-que-lê-dados)
8. [Usuário logado a partir do JWT](#8-usuário-logado-a-partir-do-jwt)
9. [Testes](#9-testes)

## 1. DTO e modelo

```ts
// src/types/post.ts
/** Schema `Post` do Swagger (GET /posts, GET /my-posts, POST /post). */
export type PostDTO = {
  id: string;
  userId: string;
  description: string | null;
  imageUrl: string; // URL assinada, expira em 15 min
  createdAt: string; // ISO 8601
};

/** Modelo usado pela interface. */
export type Post = {
  id: string;
  authorId: string;
  caption: string;
  imageUrl: string;
  createdAt: Date;
};
```

## 2. Mapper

```ts
// src/services/mappers.ts
export function toPost(dto: PostDTO): Post {
  return {
    id: dto.id,
    authorId: dto.userId,
    caption: dto.description ?? "",
    imageUrl: dto.imageUrl,
    createdAt: new Date(dto.createdAt),
  };
}
```

Atenção: um `Date` não atravessa a fronteira server → client como `Date` em todos os casos. Se o
modelo for passado como prop para um Client Component, prefira manter `createdAt: string` e
formatar na exibição.

## 3. Service de leitura com paginação

```ts
// src/services/post.service.ts
import "server-only";
import type { PostDTO, Post } from "@/types/post";
import { authedRequest } from "./http";
import { toPost } from "./mappers";

export const FEED_PAGE_SIZE = 20;

/** GET /posts?limit&offset → 200 Post[] (mais recente primeiro, sem total). */
export async function getFeed({ page = 0, authorId }: { page?: number; authorId?: string } = {}) {
  const data = await authedRequest((api) =>
    api
      .get<PostDTO[]>("/posts", {
        // Sempre envie limit: sem ele o backend devolve todos os posts.
        params: { limit: FEED_PAGE_SIZE, offset: page * FEED_PAGE_SIZE, authorId },
      })
      .then((res) => res.data),
  );
  return { posts: data.map(toPost), hasNextPage: data.length === FEED_PAGE_SIZE };
}
```

O Axios omite parâmetros `undefined` da query, então `authorId` opcional é seguro.

## 4. Service de upload multipart

```ts
/**
 * POST /post (multipart: image + description) → 201 Post.
 * O backend aceita no máximo 1 campo de texto: monte um FormData novo em vez de
 * repassar o do formulário (que traz campos internos do Next).
 */
export async function createPost({ caption, image }: CreatePostInput): Promise<Post> {
  const body = new FormData();
  body.set("image", image, image.name);
  if (caption) body.set("description", caption);

  const data = await authedRequest((api) => api.post<PostDTO>("/post", body).then((res) => res.data));
  return toPost(data);
}

/** PATCH /user (multipart só com image) → 204. */
export async function updateAvatar(image: File): Promise<void> {
  const body = new FormData();
  body.set("image", image, image.name);
  await authedRequest((api) => api.patch("/user", body));
}
```

Não defina `Content-Type` manualmente: o Axios gera o `boundary` do multipart sozinho.
Lembre do `serverActions.bodySizeLimit` em `next.config.ts` (hoje 6 MB) para arquivos de até 5 MB.

## 5. Tradução de erros para pt-BR

O backend manda `message` em inglês. Centralize a tradução por status em `src/lib/errors.ts` e
passe mensagens específicas de cada action quando precisar:

```ts
// src/lib/errors.ts
const STATUS_MESSAGES: Partial<Record<number, string>> = {
  403: "Você só pode alterar o que publicou.",
  404: "Este conteúdo não existe mais.",
  413: "A foto deve ter no máximo 5 MB.",
  503: "Imagens indisponíveis no momento. Tente de novo em instantes.",
};

export function getApiErrorMessagePtBr(
  error: unknown,
  fallback: string,
  overrides: Partial<Record<number, string>> = {},
): string {
  if (isAxiosError(error) && !error.response) return NETWORK_ERROR_MESSAGE;
  const status = getApiErrorStatus(error);
  return (status && (overrides[status] ?? STATUS_MESSAGES[status])) || fallback;
}
```

Para 400 e 409, decida o campo pelo texto de `message` (ex.: `message.startsWith("Username")`),
porque o mesmo status cobre vários campos.

## 6. Server Action de mutação

```ts
// src/actions/posts.ts
"use server";

export async function deletePostAction(postId: string): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!uuidSchema.safeParse(postId).success) return { ok: false, message: "Post inválido." };

  try {
    await postService.deletePost(postId); // DELETE /post/:id → 200 sem corpo
  } catch (error) {
    unstable_rethrow(error); // deixa passar o redirect("/logout") do authedRequest
    if (getApiErrorStatus(error) === 404) revalidatePath("/entrada"); // já sumiu: atualize a lista
    return { ok: false, message: getApiErrorMessagePtBr(error, "Não foi possível excluir o post.") };
  }

  revalidatePath("/entrada");
  revalidatePath("/perfil");
  return { ok: true };
}
```

Formulários seguem o mesmo esqueleto com `FormState` e `validationErrorState` (veja
`src/actions/posts.ts`). O id vem por `.bind(null, id)`.

## 7. Página que lê dados

```tsx
// src/app/(app)/post/[id]/comentarios/page.tsx
export default async function CommentsPage({ params }: PageProps<"/post/[id]/comentarios">) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();

  try {
    const comments = await commentService.listComments(id, { page: 0 });
    return <CommentList comments={comments} />;
  } catch (error) {
    unstable_rethrow(error);
    if (getApiErrorStatus(error) === 404) notFound();
    throw error; // vai para o error.tsx do grupo (app)
  }
}
```

## 8. Usuário logado a partir do JWT

Não há `GET /me`. O id do usuário está no `sub` do token:

```ts
// src/lib/jwt.ts: extraia a decodificação que hoje está dentro de getTokenExpiration
function decodePayload(token: string): Record<string, unknown> | null {
  const [, payload] = token.split(".");
  if (!payload) return null;
  try {
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function getTokenSubject(token: string): string | null {
  const sub = decodePayload(token)?.sub;
  return typeof sub === "string" && sub ? sub : null;
}
```

```ts
// src/services/user.service.ts
export const getCurrentUserId = cache(async () => {
  const token = await getToken();
  const id = token ? getTokenSubject(token) : null;
  if (!id) redirect("/logout");
  return id;
});
```

Use esse id para comparar com `post.userId` ("é meu post?") e filtrar `/posts?authorId=`. Isso é
só para a interface: o backend continua validando a autoria (403).

## 9. Testes

- **Mapper**: DTO de exemplo copiado do Swagger → modelo esperado, incluindo `null`.
- **Service** (`*.service.test.ts`): mocke `./http` e verifique rota, método, query e corpo, como
  em `src/services/email.service.test.ts`.
- **Action**: mocke o service, `next/cache` e `next/navigation` (veja `src/actions/posts.test.ts`).
  Cubra sucesso, validação local (não chama a API) e cada status relevante (403, 404, 503).
  Para simular um erro HTTP:
  ```ts
  import { AxiosError, AxiosHeaders } from "axios";
  function httpError(status: number, message = "x") {
    return new AxiosError("falhou", String(status), undefined, undefined, {
      status, statusText: "", headers: {}, config: { headers: new AxiosHeaders() }, data: { statusCode: status, message },
    });
  }
  ```
