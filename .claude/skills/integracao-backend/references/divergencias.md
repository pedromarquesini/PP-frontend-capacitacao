# Divergências: frontend atual × backend real

O frontend nasceu do template de e-mails (backend Fastify do Projeto Piloto). Várias chamadas
ainda apontam para rotas e campos que **não existem** no backend do Instagram. Situação em
2026-12-23; confira o código antes de assumir que algo ainda está pendente.

## Rotas e campos

| Onde no front | O que o front faz hoje | O backend real | O que fazer |
| --- | --- | --- | --- |
| `services/auth.service.ts` `login` | `POST /login { email, senha }` → `{ token }` | `{ email, password }` → `{ accessToken }` | Renomear no service; o schema pode manter `senha` como nome do campo do formulário. |
| `actions/auth.ts` `loginAction` | Trata **400** como senha errada | Senha errada é **401** | Mapear 401 → "E-mail ou senha inválidos." `createApi()` não redireciona, então 401 aqui é seguro. |
| `services/auth.service.ts` `register` | `POST /user { nome, email, senha }` | `{ email, password, username, displayName? }` | Formulário precisa de `username` (regex `^[a-zA-Z0-9_]{3,30}$`); `nome` vira `displayName`. |
| `schemas/auth.ts` | Senha: mínimo 6 | 6–60 **e** pelo menos um símbolo/pontuação | Espelhar no Zod (`/[^A-Za-z0-9]/`). |
| `actions/auth.ts` `registerAction` | 409 = e-mail repetido | 409 pode ser e-mail **ou** username | Escolher o campo por `message` (`Email...`/`Username...`). |
| (removido) `getCurrentUser` | Chamava `GET /me`, que **não existe** | — | Removido em 2026-12-23: o layout e o perfil não mostram mais dados do usuário. Se voltar a precisar, veja "Usuário logado" abaixo. |
| `services/user.service.ts` `updateName` | — | `PATCH /user { displayName }` (JSON, 204) | **Feito** (2026-12-28), junto com `updateBio` (`{ bio }`). |
| `services/user.service.ts` `updatePhoto` | — | `PATCH /user` multipart só com `image` | **Feito** (2026-12-28). |
| `types/user.ts` (removido) | — | `Profile`/`PublicProfile` (`username`, `displayName`, `bio`, `avatarUrl`) | Ao integrar perfil, criar o DTO novo + mapper. |
| `services/post.service.ts` `createPost` | — | `POST /post` com `description` | **Feito** (2026-12-23). |
| `services/post.service.ts` `updatePostCaption` / `deletePost` | — | `PATCH /post/:id { description }` → 204; `DELETE /post/:id` → 200; 403 se não for o autor | **Feito** (2026-12-23), com 403/404 traduzidos em `actions/posts.ts`. |
| `schemas/post.ts` | Legenda obrigatória (1–2200) | `description` opcional, sem limite | Regra de produto: pode manter o limite no front, mas a legenda vazia é aceita pelo backend. |
| (removido) `services/email.service.ts` | Rotas de e-mail | **Não existem** | **Removido** (2026-12-28), com a rota `/email/[id]`, types, schemas, actions e componentes. |
| `lib/mock-api.ts` | Simula a API antiga | — | Reescrever as rotas simuladas com o contrato novo junto com cada migração. |

## Lacunas do backend (não há rota para isso)

- **Usuário logado (`/me`)**: não existe, mas o `sub` do JWT dá o `userId` e `GET /user-info/:id`
  devolve o perfil. Resolvido em 2026-12-28 em `getMyProfile` (`services/user.service.ts`).
- **Autor dos posts e comentários**: `Post`/`Comment` trazem só `userId`. Resolvido em 2026-12-28 com
  `GET /user-info/:id` (`getUsersInfo` em `services/user.service.ts`), ao custo de uma requisição por
  autor distinto. Um resumo do autor na própria resposta evitaria essas chamadas.
- **Total de itens** nas listagens: não existe. Use "há mais se veio `limit` itens".

Ao esbarrar numa lacuna, não crie rota imaginária no service: explique a limitação ao usuário e
proponha a mudança no backend.
