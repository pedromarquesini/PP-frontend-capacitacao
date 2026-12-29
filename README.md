# Instagram da CT

Frontend da rede social interna da CT Junior, feito na **Capacitação Continuada 2026/2**. Os membros publicam fotos com legenda, comentam nos posts e editam o próprio perfil.

O projeto nasceu do template **"E-mail da CT"** e foi migrado para posts, consumindo a API do Instagram da CT (NestJS).

- [Como o projeto era](#como-o-projeto-era)
- [O que mudou](#o-que-mudou)
- [Como está agora](#como-está-agora)
- [Como rodar](#como-rodar)
- [Arquitetura](#arquitetura)
- [Testes](#testes)
- [Desenvolvimento com IA](#desenvolvimento-com-ia)

## Como o projeto era

O ponto de partida foi o **Sistema de E-mails do Projeto Piloto**, feito em React + Vite e entregue à capacitação já reescrito em Next.js. O template trazia:

- login, cadastro e logout, com o token em cookie httpOnly e rotas protegidas;
- caixa de entrada, leitura de e-mail e lista de enviados, ligados à API de e-mails;
- perfil com troca de nome e de foto, esta por **link** de uma imagem;
- um rascunho das telas de post, com rotas de API ainda a confirmar;
- a arquitetura em camadas e os testes de exemplo, que foram mantidos.

<details>
<summary>Do Vite para o Next: o que o template já tinha resolvido</summary>

| Antes (Vite) | Template (Next) |
| --- | --- |
| `react-router-dom` + `App.tsx` | Pastas em `src/app/` (rotas por arquivo) |
| Sidebar copiada em cada página | Um `layout.tsx` compartilhado pelo grupo `(app)` |
| `useEffect` + `useState` para buscar dados | `async` Server Components |
| `js-cookie` (token legível pelo JS) | Cookie httpOnly definido no servidor |
| Sem proteção de rotas | `proxy.ts` |
| `react-hook-form` + `zodResolver` | Server Actions + `useActionState` + Zod |
| Erros só no `console.log` | Mensagens por campo e gerais na tela |
| `window.location.reload()` | `revalidatePath()` / `router.refresh()` |
| `@phosphor-icons/react` | `react-icons/pi` (mesmos ícones Phosphor) |
| Layout fixo em px | Responsivo (sidebar no desktop, gaveta no celular) |

</details>

## O que mudou

### Funcionalidades novas

As duas funcionalidades escolhidas para a capacitação:

1. **Comentários nos posts:** qualquer membro pode ler e escrever comentários de até 500 caracteres. O feed mostra os mais recentes, e uma janela com a foto inteira traz os demais. Cada pessoa pode apagar os próprios comentários.
2. **Biografia no perfil:** cada membro pode escrever um texto de até 160 caracteres sobre si em `/perfil`, e editar ou apagar quando quiser.

### Do template para o Instagram

| Área | Template (e-mails) | Agora (Instagram) |
| --- | --- | --- |
| Tela inicial | `/entrada`, com os e-mails recebidos | `/feed`, com os posts de todos, paginado |
| Publicação | `/enviar`, sem rota de API definida | `/postar`, integrado a `POST /post` |
| Itens do usuário | `/enviados` | `/meus-posts`, com edição da legenda e exclusão |
| Leitura de e-mail | `/email/[id]` | Removida |
| Cadastro | Nome, e-mail e senha | Também tem nome de usuário único, e a senha exige um símbolo |
| Foto de perfil | Link de uma imagem | Upload de arquivo com prévia |
| API | Backend de e-mails | API do Instagram da CT |

Também foram feitas estas mudanças:

- **Erros da API em português:** foto inválida ou grande demais, post de outra pessoa, post que não existe mais e armazenamento de imagens fora do ar têm mensagens próprias.
- **Visual:** fundo animado com desenhos da CT, que para se o sistema pedir menos movimento, e sidebar flutuante no desktop.
- **Acessibilidade dos formulários:** botão de mostrar senha, instrução da senha sempre visível, foco mais evidente e contraste maior nos campos.
- **Limpeza:** rotas, tipos, schemas, services e componentes de e-mail foram removidos.
- **Apoio ao desenvolvimento:** [`AGENTS.md`](AGENTS.md) com as regras do projeto e quatro skills.

As dependências são as mesmas do template.

## Como está agora

| Rota | O que faz | API |
| --- | --- | --- |
| `/login` | Entrar | `POST /login` |
| `/cadastro` | Criar conta | `POST /user` |
| `/feed` | Ver os posts e comentar | `GET /posts`, `GET /user-info/:id`, `GET` e `POST /post/:id/comments`, `DELETE /post/:id/comments/:commentId` |
| `/postar` | Publicar foto com legenda | `POST /post` |
| `/meus-posts` | Editar a legenda ou apagar os próprios posts | `GET /my-posts`, `PATCH` e `DELETE /post/:id` |
| `/perfil` | Trocar nome, biografia e foto | `GET /user-info/:id`, `PATCH /user` |
| `/logout` | Encerrar a sessão | Não usa |

- **Fotos:** PNG, JPEG ou WebP até 5 MB, por seleção ou arrastando, com prévia antes de enviar.
- **Permissões:** só o autor edita ou apaga um post, e só o autor apaga um comentário. Quem garante isso é o backend.
- **Exclusões** de posts e comentários pedem confirmação.
- **Limites de texto:** legenda com até 2.200 caracteres e comentário com até 500.

### Stack

| Tecnologia | Uso |
| --- | --- |
| **Next.js 16** (App Router) e **React 19** | Rotas, layouts, Server Components, Server Actions, Proxy |
| **TypeScript** | Tipagem do projeto inteiro |
| **Tailwind CSS v4** | Estilização (tokens da CT em `src/app/globals.css`) |
| **Axios** | Chamadas ao backend, somente no servidor |
| **Zod 4** | Validação dos formulários e das variáveis de ambiente |
| **React Icons** | Ícones Phosphor (`react-icons/pi`) |
| **Vitest + Testing Library** | Testes automatizados |

## Como rodar

Você precisa do Node 20.9 ou mais recente.

```bash
cp .env.example .env.local
npm install
npm run dev                  # http://localhost:3000
```

Escolha no `.env.local` de onde vêm os dados:

| Opção | Configuração |
| --- | --- |
| API publicada (padrão do `.env.example`) | `API_URL=https://instagram-ct-junior.onrender.com/` |
| Backend local | `API_URL=http://localhost:3333` |
| Demonstração, sem backend | `MOCK_API=true` |

> **A primeira requisição demora uns 30 segundos.** O backend está hospedado no plano gratuito do Render, que desliga o servidor quando ele fica sem uso. O app espera até 60 segundos por resposta, então basta aguardar o carregamento. Depois que o servidor acorda, as respostas voltam ao tempo normal.

> Na API publicada, o que você posta, edita ou apaga vale para todos. Para testar à vontade, use a demonstração: ela aceita qualquer e-mail válido com senha de 6 ou mais caracteres, guarda os dados só em memória e funciona apenas com `npm run dev`. `API_URL` precisa continuar preenchida.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` / `npm start` | Build e servidor de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Checagem de tipos (`tsc --noEmit`) |
| `npm test` / `npm run test:watch` | Testes (Vitest) |
| `npm run check` | Lint + typecheck + testes: rode antes de cada commit |

## Arquitetura

```
src/
├── app/                      # Rotas (App Router)
│   ├── (auth)/               # Rotas públicas: login, cadastro
│   ├── (app)/                # Rotas autenticadas: feed, postar, meus-posts, perfil
│   │   ├── loading.tsx       # Skeleton enquanto o servidor busca dados
│   │   └── error.tsx         # Tela de erro (ex.: backend fora do ar)
│   ├── logout/route.ts       # Limpa o cookie e vai para /login
│   └── layout.tsx            # Layout raiz (fonte, metadata)
├── proxy.ts                  # Protege rotas (o antigo "middleware")
├── actions/                  # Server Actions ("use server"): mutações
├── services/                 # Chamadas HTTP à API + mappers DTO → modelo
├── schemas/                  # Schemas Zod (validação de formulários)
├── types/                    # Tipos da API (DTO) e da interface
├── lib/                      # Sessão, Axios, erros, utilitários
└── components/               # ui/ (genéricos), layout/, posts/, profile/, auth/
```

### Fluxo de dados

```
Leitura:  page.tsx (Server Component) → services/* → Axios → API
Escrita:  <form action={...}> (Client) → actions/* (Server Action) → Zod → services/* → API
                                                         └→ revalidatePath() atualiza a tela
```

- **Páginas são Server Components.** Elas buscam dados com `await`, sem `useEffect`. O carregamento aparece pelo `loading.tsx` e os erros pelo `error.tsx`.
- **Formulários usam Server Actions + `useActionState`.** A action valida com Zod e devolve um `FormState` com erros por campo, mensagem geral e os valores digitados, menos as senhas.
- **Services isolam a API.** Os nomes do backend (`description`, `userId`...) são convertidos em `services/mappers.ts`. Se o contrato mudar, a mudança se concentra nessa camada.

### Autenticação

1. `loginAction` envia `POST /login` e salva o JWT num **cookie httpOnly** (`ct_token`). O JavaScript do navegador nunca lê o token.
2. `src/proxy.ts` roda antes das páginas. Sem sessão válida, manda para `/login`. Com sessão, tira o usuário de `/login` e `/cadastro`. Ele lê o `exp` do JWT para detectar token vencido.
3. Os services leem o cookie no servidor (`lib/session.ts`) e mandam `Authorization: Bearer <token>`. Se a API responder 401, o usuário vai para `/logout`.
4. `logoutAction` apaga o cookie e redireciona para `/login`.

> Como toda chamada à API sai do **servidor do Next**, o backend não precisa de CORS e a `API_URL` não vai para o navegador. Por isso ela **não** usa o prefixo `NEXT_PUBLIC_`.

## Testes

Os testes ficam junto do código (`*.test.ts(x)`) e cobrem schemas, utilitários, mappers, services, Server Actions, proxy e componentes. Rede, cookies e navegação são simulados, então não é preciso ter o backend no ar.

```bash
npm test                                  # todos
npm test -- src/actions/posts.test.ts     # um arquivo
```

Toda funcionalidade nova deve vir com testes.

## Desenvolvimento com IA

As regras do projeto estão no [`AGENTS.md`](AGENTS.md). As skills ficam em `.claude/skills/`:

| Skill | Para que serve |
| --- | --- |
| [`integracao-backend`](.claude/skills/integracao-backend/SKILL.md) | Integrar rotas da API: contrato, DTOs, mappers e erros |
| [`revisar-codigo`](.claude/skills/revisar-codigo/SKILL.md) | Procurar bugs e violações das regras antes do commit |
| [`simplificar-codigo`](.claude/skills/simplificar-codigo/SKILL.md) | Remover duplicação e código morto sem mudar o comportamento |
| [`revisar-acessibilidade`](.claude/skills/revisar-acessibilidade/SKILL.md) | Auditar contraste, teclado, foco e formulários (WCAG 2.1 AA) |

> Esta versão do Next.js tem mudanças em relação ao que você (e a IA) talvez conheça. Por exemplo, `middleware` virou `proxy`, `params` é uma Promise e `error.tsx` recebe `retry`. A documentação da versão instalada está em `node_modules/next/dist/docs/`.

**Nunca** coloque tokens, senhas ou o conteúdo do `.env` em prompts de IA.
