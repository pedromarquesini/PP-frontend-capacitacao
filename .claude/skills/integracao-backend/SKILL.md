---
name: integracao-backend
description: Integra o frontend Next.js do Instagram da CT (instaCt/frontend) com a API NestJS do backend (instaCt/backend), usando o Swagger como fonte da verdade. Ensina a criar ou ajustar DTOs, mappers, services, Server Actions e páginas para cada endpoint, e a tratar autenticação JWT, upload multipart de imagem, paginação, URLs de imagem temporárias e códigos de erro (400/401/403/404/409/413/503). Use SEMPRE que a tarefa envolver chamar, consumir, conectar, migrar ou corrigir uma rota do backend no front, trocar a API de e-mails pela de posts, montar feed, perfil, comentários, cadastro/login, upload de foto, ou depurar respostas e erros da API, mesmo que o usuário não diga "integração" nem "Swagger".
---

# Integração frontend ↔ backend (Instagram da CT)

O frontend só fala com o backend **pelo servidor do Next** (Server Components e Server Actions via
Axios). O navegador nunca vê a `API_URL` nem o JWT. Toda integração segue o mesmo caminho e respeita
as regras do `AGENTS.md` do frontend; esta skill diz *como* aplicar isso a cada endpoint.

```
Swagger (contrato) → types/*DTO → services/mappers.ts → services/<dominio>.service.ts
                                                     ↘ actions/<dominio>.ts (mutações) → componentes
                                                     ↘ app/(app)/**/page.tsx (leituras)
```

## 1. Descubra o contrato real antes de escrever código

O contrato muda; não confie na memória nem no código antigo de e-mails.

1. Rode o resumo do Swagger (funciona com o backend no ar ou só com o código-fonte):
   ```bash
   python3 .claude/skills/integracao-backend/scripts/openapi_resumo.py            # http://localhost:3333
   python3 .claude/skills/integracao-backend/scripts/openapi_resumo.py --rota /post  # filtra por rota
   ```
   Sem servidor, o script lê `../backend/src/infra/http/openapi-document.ts`. Se ambos falharem,
   leia esse arquivo diretamente. A API de produção (`https://instagram-ct-junior.onrender.com`,
   a `API_URL` do `.env.example`) roda com `NODE_ENV=production` e **não expõe o Swagger**
   (`/docs` → 404): para ela o script cai sozinho no fallback do código-fonte.
2. Leia `references/contrato-api.md` para as regras que o Swagger **não** mostra (mensagens de erro
   reais, limite de campos no multipart, validação do conteúdo da imagem, URL de imagem que expira).
3. Leia `references/divergencias.md` se for mexer em algo que ainda usa a API antiga (login com
   `senha`, `/me`, `/my-name`, e-mails). Ele lista o que quebra e como resolver.
4. Para comportamento que nem o Swagger nem as referências explicam, leia o controller em
   `../backend/src/infra/http/*-controller.ts`. Se ainda houver dúvida, teste com `curl` contra o
   backend local (seção 5).

## 2. Implemente camada por camada

Siga esta ordem; ela evita que nomes do backend vazem para a interface. Modelos de código prontos
estão em `references/padroes-codigo.md`.

1. **DTO** em `src/types/<dominio>.ts`: copie o schema do Swagger campo a campo, com `| null` onde
   for `nullable`. Datas chegam como string ISO.
2. **Mapper** em `src/services/mappers.ts`: converta para o modelo da interface (ex.:
   `description` → `caption`, `createdAt` → `Date` ou string formatada só na exibição). Teste em
   `mappers.test.ts`.
3. **Schema Zod** em `src/schemas/`: espelhe os limites do backend (tamanho, regex, tipos) com
   mensagens em pt-BR. Assim o usuário recebe o erro antes da rede, e a action não envia nada
   que o backend vá recusar.
4. **Service** em `src/services/<dominio>.service.ts` com `import "server-only"`, sempre via
   `authedRequest` (rotas protegidas) ou `createApi()` (só `/login` e `POST /user`). Comente acima
   da função o método, a rota e o status de sucesso.
5. **Action** em `src/actions/` (mutações) ou chamada direta no `page.tsx` (leituras). Trate os
   erros pela tabela da seção 3 e chame `revalidatePath` nas telas afetadas.
6. **Modo demo**: se a rota for nova ou mudar, atualize `src/lib/mock-api.ts` com o mesmo formato
   de resposta e de erro, senão `MOCK_API=true` deixa de funcionar.
7. **Testes** e `npm run check`.

## 3. Como tratar cada resposta

O backend responde erros sempre como `{ statusCode, message, error? }`, com `message` **em
inglês**. Mostre ao usuário mensagens em pt-BR escolhidas pelo status (e, quando útil, pelo
texto de `message`), usando `getApiErrorStatus`/`getApiErrorMessage` de `src/lib/errors.ts`.

| Status | Significado no backend | O que o front faz |
| --- | --- | --- |
| 200/201 | Sucesso com corpo | Mapear o DTO. |
| 204 | Sucesso sem corpo (`PATCH /user`, `PATCH /post/:id`, `DELETE` de comentário) | Não ler `data`. |
| 400 | Validação (corpo, UUID, paginação, imagem inválida, "Too many fields") | Erro no campo ou mensagem geral; corrija o schema Zod se o front deixou passar. |
| 401 | JWT ausente/inválido/vencido **ou** senha errada no `/login` | Rotas protegidas: deixe o `authedRequest` mandar para `/logout`. No login: "E-mail ou senha inválidos." |
| 403 | Não é o autor do post/comentário | Mensagem "Você só pode alterar o que publicou." (403 não passa pelo redirect do `authedRequest`.) |
| 404 | Post, comentário ou perfil não existe | Em página: `notFound()`. Em action: mensagem + `revalidatePath`, pois o item sumiu. |
| 409 | E-mail ou username já usados | Erro no campo correspondente (veja `message`: `Email...` ou `Username...`). |
| 413 | Arquivo maior que 5 MiB | "A foto deve ter no máximo 5 MB." O schema do front deve barrar antes. |
| 503 | Armazenamento de imagens (R2) fora do ar | "Imagens indisponíveis no momento. Tente de novo em instantes." Nunca deslogue. |
| sem resposta | Backend desligado / timeout | `getApiErrorMessage` já devolve `NETWORK_ERROR_MESSAGE`. |

Por que isso importa: 401 é o único status que significa "sessão inválida". Tratar 403/503 como
logout expulsa o usuário sem motivo; deixar 401 sem redirect deixa a tela quebrada.

Lembre de chamar `unstable_rethrow(error)` no início de todo `catch`: o `redirect("/logout")` do
`authedRequest` funciona lançando uma exceção, e um `catch` genérico a engoliria.

## 4. Casos que exigem cuidado

- **Usuário logado**: não existe `GET /me`. O `userId` está no `sub` do JWT (hoje `src/lib/jwt.ts` só lê o
  `exp`; acrescente uma função `getTokenSubject` no mesmo padrão); o perfil completo exige `GET /profiles?username=` e o username não está no
  token. Veja as opções em `references/divergencias.md` antes de escolher uma.
- **Autor de post/comentário**: `Post` e `Comment` só trazem `userId`, e `/profiles` não filtra por
  id. Não invente endpoint: mostre o que dá (ex.: "Você" quando `userId === sub`) e registre a
  lacuna para o backend, ou peça ao usuário para decidir.
- **Upload**: `POST /post` aceita no máximo **um** campo de texto (`description`) além de `image`;
  `PATCH /user` multipart aceita **só** `image`. Monte o `FormData` no service, não repasse o do
  formulário (ele traz campos extras como `$ACTION_ID_*`). O backend valida os bytes da imagem, não a
  extensão nem o MIME.
- **URLs de imagem** (`imageUrl`, `avatarUrl`) são assinadas e expiram em **15 minutos**. Não as
  guarde em cache longo nem em estado do client; renderize a partir de dados buscados por
  requisição. Use `<img>` ou configure `images.remotePatterns` em `next.config.ts` (pedindo
  confirmação antes, como manda o `AGENTS.md`).
- **Paginação**: `limit` 1–100 e `offset` ≥ 0 em `/posts`, `/my-posts`, `/profiles` e comentários.
  Sem nenhum dos dois, `/posts` e `/my-posts` devolvem **tudo**; sempre envie `limit`. A resposta é
  um array puro, sem total: há próxima página se vierem `limit` itens.
- **Sessão**: o JWT dura 2 h (`SESSION_MAX_AGE_SECONDS` já reflete isso). O login devolve
  `{ accessToken }`.

## 5. Testar contra a API

Por padrão, teste contra a API de produção (`https://instagram-ct-junior.onrender.com`). Ela está
no plano gratuito do Render: a primeira requisição depois de um tempo parado pode levar ~1 min.
Passe a URL na linha de comando (`API_URL=... npm run dev`) em vez de criar `.env`. Lembre que é
o banco real: use usuários de teste identificáveis (ex.: `teste_<timestamp>`) e diga quais criou,
porque não existe rota para apagá-los.

Rode o backend localmente só quando precisar de algo que a produção não oferece (Swagger, uma
rota ainda não publicada). Não leia nem crie `.env` sem pedir. Para testar, passe variáveis na linha de comando:

```bash
cd ../backend
# Postgres: use o compose (POSTGRES_PASSWORD=... docker compose up -d) ou um container próprio
# se a porta 5432 estiver ocupada. Depois aplique as migrações:
npx prisma db migrate --db "$DATABASE_URL"
# Chaves RSA de teste: openssl genpkey -algorithm RSA -out secret.private && openssl rsa -in secret.private -pubout -out secret.public
PORT=3333 DATABASE_URL=... JWT_PRIVATE_KEY_PATH=... JWT_PUBLIC_KEY_PATH=... \
R2_ENDPOINT=https://teste.r2.cloudflarestorage.com R2_BUCKET=x R2_ACCESS_KEY_ID=x R2_SECRET_ACCESS_KEY=x \
npm run start
```

- Use `PORT=3333`: o padrão do backend é 3000, a mesma porta do `next dev`, e o `.env.example` do
  front aponta para 3333.
- Com R2 falso, tudo funciona menos imagens: upload responde 503 e o log mostra erro do
  `ImageCleanupWorker`. Isso é esperado.
- Swagger UI em `http://localhost:3333/docs` (só fora de produção).

## 6. Antes de concluir

- `npm run check` passou.
- Nenhum nome do backend fora de `types/*DTO` e `mappers.ts`.
- Cada status da seção 3 que a rota pode devolver tem tratamento (e teste, quando for uma action).
- `mock-api.ts` responde à rota nova no formato real.
- Se encontrou algo que o backend não oferece, diga isso na resposta em vez de contornar em
  silêncio.
