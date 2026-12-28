# Contrato da API (Instagram CT Junior API 1.0.0)

Levantado do Swagger (`GET /docs/openapi.json`) e testado com `curl` contra o backend local em
2026-12-23 (commit `04e7174` do backend). Se o script `openapi_resumo.py` mostrar algo diferente,
o Swagger vence e este arquivo deve ser atualizado.

## Sumário

- [Regras gerais](#regras-gerais)
- [Schemas](#schemas)
- [Usuários e login](#usuários-e-login)
- [Perfis](#perfis)
- [Publicações](#publicações)
- [Comentários](#comentários)
- [Mensagens de erro reais](#mensagens-de-erro-reais)

## Regras gerais

- Todas as rotas exigem `Authorization: Bearer <accessToken>`, exceto `POST /user` e `POST /login`.
  Sem token válido: `401 {"message":"Unauthorized","statusCode":401}` + header `WWW-Authenticate: Bearer`.
- JWT RS256 com payload `{ sub: userId, exp }`, validade de **2 horas**. Não há refresh token.
- Erros: `{ statusCode: number, message: string, error?: string }`. `message` vem **em inglês**.
- IDs são UUID. Id malformado na rota → `400 "Validation failed (uuid is expected)"`.
- Paginação (`limit`, `offset` na query): `limit` 1–100, `offset` 0–2147483647, só dígitos.
  Mandar só `offset` usa `limit=20`. Em `/posts` e `/my-posts`, sem nenhum dos dois **não há
  paginação** (volta tudo). Em `/profiles` e comentários o padrão é 20 a partir de 0.
  A resposta é um array sem total.
- Imagens: PNG, JPEG ou WebP até 5 MiB, validados pelos **bytes** (assinatura, CRC do PNG etc.).
  Arquivo renomeado ou corrompido → 400. Maior que 5 MiB → 413 `"File too large"`.
- `imageUrl` e `avatarUrl` são URLs pré-assinadas do Cloudflare R2 que **expiram em 15 min**.
- R2 indisponível → `503 "Image storage is unavailable"` em qualquer rota que gera URL de imagem
  (listagens de posts, `/profiles`, criação de post, avatar).

## Schemas

```ts
type User = { id: string; email: string; createdAt: string; updatedAt: string };

type Profile = {
  id: string; userId: string;
  username: string;        // ^[a-zA-Z0-9_]{3,30}$
  displayName: string;     // 1–80
  bio: string | null;      // até 160
  avatarUrl: string | null;
  createdAt: string; updatedAt: string;
};

type PublicProfile = Pick<Profile, "userId" | "username" | "displayName" | "bio" | "avatarUrl">;

type Post = {
  id: string; userId: string;
  description: string | null;  // sem limite de tamanho; não pode ter caractere NUL
  imageUrl: string;
  createdAt: string;
};

type Comment = { id: string; postId: string; userId: string; text: string; createdAt: string };
```

Repare: `Post` e `Comment` **não trazem dados do autor**, só `userId`.

## Usuários e login

### `POST /user` (público) — cadastro
- Corpo JSON: `{ email, password, username, displayName? }`.
  - `password`: 6–60 caracteres com **pelo menos um símbolo ou pontuação**.
  - `username`: `^[a-zA-Z0-9_]{3,30}$`. `displayName` 1–80; se omitido, vira o username.
- `201 { user: User, profile: Profile }`. Não devolve token: faça login em seguida.
- `400` dados inválidos (mensagem do primeiro problema, ex.: `"Password must contain 6 to 60 characters and at least one special character"`).
- `409` `"Email is already in use"` ou `"Username is already in use"`.

### `POST /login` (público)
- Corpo JSON: `{ email, password }` (`password` 1–120).
- `200 { accessToken: string }`.
- `401 "Invalid email or password"`.

### `PATCH /user` — atualizar o próprio perfil **ou** o avatar
Duas formas, nunca juntas:
- JSON com pelo menos um de `{ username?, displayName?, bio? }` (`bio: null` limpa). Campo
  desconhecido é recusado. Vazio → `400 "Send at least one of username, displayName or bio"`.
- `multipart/form-data` **só** com o arquivo `image` (zero campos de texto).
- `204` sem corpo. Erros: 400, 401, 404 (perfil), 409 (username), 413, 503.

## Perfis

### `GET /user-info/:id`
- `id` é o UUID do usuário (`userId`). → 200 `PublicProfile`. 400 (id inválido), 404 (perfil não existe), 503.

### `GET /profiles`
- Query: **exatamente um** de `search` (trecho do displayName, 1–80) ou `username` (exato),
  mais `limit`/`offset`.
- Nenhum ou os dois → `400 "Provide either search or username"`.
- `200 PublicProfile[]` (com `username`, no máximo 1 item). Erros: 400, 401, 503.
- Não busca por `userId` (use `GET /user-info/:id`). Não existe `GET /me`.

## Publicações

### `POST /post` — criar
- `multipart/form-data`: `image` (obrigatório) e `description` (opcional). **No máximo um campo de
  texto**: qualquer campo extra → `400 "Too many fields"`.
- `201 Post`. Erros: 400 (imagem/descrição), 401, 413, 503.

### `PATCH /post/{id}` — editar descrição (só o autor)
- JSON `{ description: string | null }` (obrigatório; `null` limpa).
- `204`. Erros: 400, 401, 403 (não é o autor), 404.

### `DELETE /post/{id}` — excluir (só o autor)
- Responde **200 sem corpo** (não 204). Apaga os comentários junto; a imagem é removida em
  segundo plano.
- Erros: 400, 401, 403, 404.

### `GET /posts` — feed
- Query: `authorId?` (UUID), `limit?`, `offset?`. Ordem: mais recente primeiro.
- `200 Post[]`. Erros: 400, 401, 503.

### `GET /my-posts` — posts do usuário logado
- Query: `limit?`, `offset?`. `200 Post[]`. Equivale a `/posts?authorId=<sub>`.

## Comentários

### `GET /post/{postId}/comments`
- Query `limit?`, `offset?` (padrão 20/0). Mais recente primeiro.
- `200 Comment[]` (vazio se a página não tiver itens). Erros: 400, 401, 404 (post).

### `POST /post/{postId}/comments`
- JSON `{ text }`, 1–500 caracteres **após trim**. Qualquer usuário logado pode comentar.
- `201 Comment`. Erros: 400 `"Comment must contain 1 to 500 valid characters"`, 401, 404.

### `DELETE /post/{postId}/comments/{id}` (só o autor do comentário)
- `204`. Erros: 400, 401, 403, 404 (comentário não existe nesse post).

## Mensagens de erro reais

Úteis para decidir em qual campo mostrar o erro (compare com `includes`, nunca exiba direto):

| Rota | Status | `message` |
| --- | --- | --- |
| `POST /user` | 400 | `Password must contain 6 to 60 characters and at least one special character` |
| `POST /user` | 409 | `Email is already in use` / `Username is already in use` |
| `POST /login` | 401 | `Invalid email or password` |
| qualquer protegida | 401 | `Unauthorized` |
| paginação | 400 | `Limit must be 1 to 100 and offset must be 0 to 2147483647` / `Limit and offset must be non-negative integers` |
| `GET /profiles` | 400 | `Provide either search or username` |
| `PATCH /user` | 400 | `Send at least one of username, displayName or bio` |
| `POST /post` | 400 | `Send a PNG, JPEG or WebP image up to 5 MB` / `Too many fields` / `Description must be a string or null` |
| upload | 413 | `File too large` |
| `PATCH /post/:id` | 400 | `Description is required` |
| posts | 404 | `Post not found` |
| comentários | 400 | `Comment must contain 1 to 500 valid characters` |
| imagens | 503 | `Image storage is unavailable` |
| rota inexistente | 404 | `Cannot GET /rota` |
