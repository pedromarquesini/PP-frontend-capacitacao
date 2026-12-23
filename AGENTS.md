<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

## Contexto

Frontend do **Instagram da CT** (Capacitação Continuada 2026/2 da CT Junior). Nasceu do template
"E-mail da CT" e está sendo migrado do domínio **e-mails** para **posts** (feed, criação com foto,
edição e exclusão pelo autor). Durante a transição, telas de posts ainda consomem rotas de e-mail
(`services/email.service.ts`); `services/post.service.ts` aponta para rotas de posts que o backend
(`../backend`, NestJS) ainda vai expor.

Stack: Next.js 16 (App Router, Turbopack), React 19, TypeScript estrito, Tailwind CSS v4, Axios,
Zod 4, React Icons (Phosphor, `react-icons/pi`), Vitest + Testing Library.

## Comandos

- `npm run dev`: servidor de desenvolvimento (`http://localhost:3000`).
- `npm run check`: lint, typecheck e testes. É o gate obrigatório antes de concluir qualquer tarefa.
- `npm test -- <caminho>`: roda um arquivo de teste específico.
- `MOCK_API=true` no `.env.local` liga o modo de demonstração (dados em memória, só em dev).

## Arquitetura

```
src/
├── app/          # Rotas. (auth)/ = públicas, (app)/ = autenticadas, logout/route.ts
├── proxy.ts      # Proteção de rotas (substitui o antigo middleware)
├── actions/      # Server Actions ("use server"): toda mutação passa por aqui
├── services/     # Chamadas HTTP + mappers DTO → modelo ("server-only")
├── schemas/      # Schemas Zod, compartilhados entre action e client
├── types/        # DTOs da API e modelos da interface
├── lib/          # Sessão, Axios, env, erros, FormState, utilitários
└── components/   # ui/ (genéricos), layout/, posts/, emails/, profile/, auth/
```

Fluxo de dados (siga sempre):

```
Leitura: page.tsx (Server Component) → services/* → authedRequest → Axios → API
Escrita: <form action> (Client) → actions/* → Zod → services/* → API → revalidatePath()
```

## Regras

### Camadas

- Respeite a direção `app/components → actions → services → lib`. Componentes nunca importam
  `services/*` ou `lib/api.ts` diretamente; Client Components só chamam Server Actions.
- `services/`, `lib/api.ts`, `lib/env.ts`, `lib/session.ts` e `lib/mock-api.ts` começam com
  `import "server-only"`. Mantenha isso em todo arquivo novo que toque rede, cookies ou env.
- Toda chamada autenticada usa `authedRequest` (`services/http.ts`). Não crie instâncias de Axios
  avulsas nem leia o token fora de `lib/session.ts`.
- Nomes do backend (`titulo`, `enviado_por`, `fotoDePerfil`...) só existem em `types/*DTO` e em
  `services/mappers.ts`. O resto do app usa os modelos em inglês (`title`, `authorName`, `avatarUrl`).
- Ao integrar uma rota nova do backend, crie o DTO em `types/`, o mapper em `services/mappers.ts` e a
  função no service do domínio. Se o contrato for incerto, deixe isso comentado na função do service.

### Páginas e rotas

- Páginas são **Server Components `async`** que buscam dados com `await`. Não use `useEffect` ou
  `useState` para buscar dados. Carregamento fica em `loading.tsx` e falhas em `error.tsx`.
- Use os tipos globais `PageProps<"/rota">` e `LayoutProps<"/rota">`. `params` e `searchParams`
  são Promises: sempre `await params`.
- Valide parâmetros dinâmicos com Zod (ex.: `emailIdSchema`) e chame `notFound()` quando inválidos.
- `error.tsx` recebe `retry` (não `reset`) e precisa de `"use client"`.
- Exporte `metadata` em cada `page.tsx`. Rotas e textos da interface ficam em português
  (`/entrada`, `/enviar`, `/perfil`).
- Rota pública nova deve entrar em `PUBLIC_ROUTES` (`lib/session-config.ts`). Esse arquivo é
  lido pelo proxy e não pode importar `next/headers`.

### Server Actions e formulários

- Formulários usam `useActionState` + Server Action que devolve `FormState<Campos>`
  (`lib/form-state.ts`). Ações que não são de formulário devolvem `{ ok: true } | { ok: false; message }`.
- Toda action valida a entrada com `safeParse` do Zod, inclusive arquivos já validados no client.
  Em erro de validação, use `validationErrorState` e nunca devolva senhas em `values`.
- Ids vêm do servidor via `.bind(null, id)`, nunca de campo do formulário, e são validados.
- Dentro de `catch`, chame `unstable_rethrow(error)` antes de tratar o erro, para não engolir
  `redirect()`/`notFound()`. Mensagens vêm de `getApiErrorMessage(error, "fallback em pt-BR")`.
- Após mutação bem-sucedida, chame `revalidatePath` em cada tela afetada e devolva
  `resetKey: Date.now()` quando o formulário precisar ser limpo.
- 401 do backend redireciona para `/logout` por padrão. Use `redirectOnUnauthorized: false` em
  rotas onde 401 é regra de negócio (ex.: editar/apagar post de outro usuário).
- Uploads acima de 1 MB dependem de `serverActions.bodySizeLimit` em `next.config.ts` (hoje 6 MB).

### Componentes e estilo

- `"use client"` apenas no menor componente que precisa de estado, eventos ou hooks de navegador.
- Reutilize `components/ui` (`Button`, `Field`, `SubmitButton`, `FormMessage`, `EmptyState`,
  `PageHeader`, `Avatar`, `Spinner`) antes de criar um novo componente genérico.
- Estilize só com Tailwind usando os tokens de `src/app/globals.css` (`ct-orange`, `ct-black`,
  `ct-gray`, `danger`, `success`...). Não use cores hex soltas nem CSS fora do `@theme`.
  Junte classes condicionais com `cn()`.
- Layout responsivo mobile-first (sidebar no desktop, gaveta no celular).
- Acessibilidade: labels associados, `aria-invalid`/`aria-describedby` em erros, `role="alert"` em
  mensagens, `aria-hidden` em ícones decorativos, foco visível.
- Ações destrutivas (excluir post) exigem confirmação na interface antes de chamar a action.
- Upload de foto: PNG/JPEG/WebP até 5 MB (`schemas/post.ts`), com preview, drag-and-drop e
  feedback de envio. Revogue `URL.createObjectURL` ao trocar a foto ou desmontar o componente.

### Convenções de código

- Arquivos e pastas em `kebab-case`; componentes com **export nomeado** em PascalCase (exceto os
  arquivos especiais do Next, que usam `export default`). Services como `<dominio>.service.ts`.
- Identificadores em inglês; textos para o usuário, comentários e mensagens de erro em pt-BR.
- Imports absolutos com `@/`. Sem `any`; prefira tipos inferidos do Zod (`z.infer`).
- Variáveis de ambiente novas entram em `lib/env.ts` (validadas com Zod) e em `.env.example`.
  Nunca use o prefixo `NEXT_PUBLIC_` para URL ou segredo do backend.

### Testes

- Testes ficam ao lado do código (`*.test.ts(x)`). Preserve os existentes e cubra toda
  funcionalidade nova: schema, mapper, action (mockando service, `next/cache` e `next/navigation`)
  e componente com Testing Library (consultas por papel/label, `userEvent`).
- `server-only` é neutralizado por `tests/server-only-stub.ts`; não remova esse alias do `vitest.config.mts`.
- Ao mudar o modo demo (`lib/mock-api.ts`), mantenha-o coerente com o contrato real da API.

## Execução

- Antes de usar uma API do Next, confira a doc em `node_modules/next/dist/docs/`.
- Para chamar, migrar ou depurar qualquer rota do backend, siga a skill
  `.claude/skills/integracao-backend/SKILL.md` (contrato da API, tratamento de erros e padrões).
- Faça mudanças pequenas e na camada certa. Ao trocar o domínio e-mails → posts, mova types,
  schemas, services, actions, componentes e rotas juntos, e remova o código de e-mail que ficar morto.
- Considere a tarefa concluída só depois de `npm run check` passar. Informe na resposta o que foi
  executado e qualquer falha restante.
- Contratos novos com o backend devem ser confirmados em `../backend` (ou com o usuário) antes de
  serem tratados como definitivos.

## Segurança e autorização

- Nunca leia `.env` ou `.env.local`. Consulte nomes de variáveis em `.env.example`.
- O JWT vive só no cookie httpOnly `ct_token`. Não o exponha ao client, a logs ou a respostas de action.
- O proxy faz só uma checagem otimista; a autorização real é do backend. Não confie apenas no
  frontend para regras de permissão (ex.: "só o autor edita").
- Peça confirmação antes de adicionar ou trocar dependências, ligar `cacheComponents`, mudar a
  arquitetura de camadas ou alterar `next.config.ts`.
- Faça commits, push e abertura de PR apenas quando solicitado.
