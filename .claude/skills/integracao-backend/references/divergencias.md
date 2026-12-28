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

- **Usuário logado (`/me`)**: o `sub` do JWT dá o `userId`, mas o perfil só sai por
  `GET /profiles?username=`. Opções, da mais simples para a mais completa:
  1. Guardar o `username` em outro cookie httpOnly no login (o front sabe o e-mail, não o
     username: exigiria o usuário digitar o username, ou guardar o do cadastro). Frágil.
  2. Guardar o perfil retornado por `POST /user` no cadastro. Não cobre logins futuros.
  3. Pedir ao backend um `GET /me` ou `GET /profiles?userId=`. **Recomendado**; confirme com o
     usuário antes, porque altera o backend.
  Enquanto isso, `getMyProfile` (`services/user.service.ts`) percorre `GET /profiles?search=` por
  vogais até achar o `userId` do token (2026-12-28). É um contorno: troque se surgir a rota.
- **Autor dos posts e comentários**: `Post`/`Comment` trazem só `userId`. Sem rota de perfil por
  id, não há como mostrar nome/avatar de terceiros. Mesma recomendação: pedir ao backend que
  inclua um resumo do autor na resposta ou um filtro por `userId` em `/profiles`.
  Enquanto isso, os comentários usam `getProfileDirectory` (`services/user.service.ts`), que monta
  um mapa de perfis por id com as buscas por vogais, uma vez por renderização (2026-12-28).
- **Total de itens** nas listagens: não existe. Use "há mais se veio `limit` itens".

Ao esbarrar numa lacuna, não crie rota imaginária no service: explique a limitação ao usuário e
proponha a mudança no backend.
