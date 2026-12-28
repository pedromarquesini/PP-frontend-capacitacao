---
name: revisar-codigo
description: Revisa as mudanças do frontend do Instagram da CT em busca de bugs e de violações das regras do AGENTS.md (camadas, Server Actions, sessão/JWT, revalidação, formulários, testes). Use sempre que o usuário pedir code review, "revisa meu código", "vê se tem bug", "posso commitar?", "tá certo isso?", ou antes de um commit ou PR neste projeto, mesmo sem citar a skill. Não é para limpar código que já funciona (simplificar-codigo) nem para auditoria de WCAG (revisar-acessibilidade).
---

# Revisão de código (Instagram da CT)

Encontre problemas que afetam o usuário ou quebram uma regra do projeto. Poucos achados comprovados
valem mais que uma lista longa de suspeitas: cada alarme falso faz o próximo aviso ser ignorado.

Por padrão, **só relate**. Corrija apenas se o usuário pedir.

## 1. Defina o que revisar

Use o alvo que o usuário indicar (arquivo, branch, PR). Sem alvo, revise o que não foi commitado:

```bash
git status --short
git diff HEAD
```

`git diff` não mostra arquivos novos: leia por inteiro os marcados com `??`. Se não houver nada
pendente, compare a branch atual com a `main`. Se também não houver diferença, pergunte o alvo.

Nunca abra `.env` nem `.env.local`.

## 2. Entenda a mudança

Leia os arquivos alterados inteiros, não só o diff, e procure quem usa o que mudou (`rg "NomeDoExport" src`).
Boa parte dos bugs está em quem chama: uma prop nova, um campo do `FormState` que ninguém lê, uma
tela que não foi revalidada.

Se a mudança usa API do Next, confira em `node_modules/next/dist/docs/`: esta versão difere do que
você conhece. Se toca uma rota do backend, use o contrato da skill `integracao-backend`. O
`../backend` é somente leitura.

## 3. Procure problemas

O `AGENTS.md` é a fonte das regras. Os pontos abaixo são os que mais causam defeito real aqui.

**Server Actions**
- Entrada sem `safeParse`, ou arquivo validado só no navegador. A action é um endpoint público.
- Id vindo de campo do formulário em vez de `.bind(null, id)`, ou usado sem validar.
- `catch` sem `unstable_rethrow(error)` no início: engole o `redirect()` de sessão expirada.
- `revalidatePath` faltando. Pergunte em quais telas o dado aparece: um post aparece em `/feed` e
  `/meus-posts`; nome e foto aparecem também na sidebar e nos posts.
- Senha devolvida em `values`, ou texto digitado perdido depois de um erro.
- Mensagem do backend, que vem em inglês, chegando à tela. `getApiErrorMessage` devolve a mensagem
  da API quando ela existe; status conhecidos precisam de texto próprio em pt-BR.

**Sessão e segurança**
- Token fora de `lib/session.ts`, em log, em props de Client Component ou no retorno de action.
- Arquivo que toca rede, cookies ou env sem `import "server-only"`.
- Chamada autenticada sem `authedRequest`, ou 401 que é regra de negócio sem
  `redirectOnUnauthorized: false` (o usuário seria deslogado sem motivo).
- Permissão garantida só escondendo o botão. O frontend pode esconder, mas precisa tratar o 403.
- Rota pública nova fora de `PUBLIC_ROUTES`.

**Camadas e dados**
- Componente importando `services/*` ou `lib/api.ts`.
- Nome de campo do backend fora dos DTOs e de `services/mappers.ts`.
- Campo `nullable` na API tratado como obrigatório.
- Contrato alterado sem atualizar `lib/mock-api.ts`: o modo demo quebra em silêncio.

**React e páginas**
- `params` ou `searchParams` sem `await`; id inválido sem `notFound()`.
- Busca de dados com `useEffect`; `"use client"` num componente maior que o necessário.
- `URL.createObjectURL` sem `revokeObjectURL` ao trocar a foto e ao desmontar.
- Clique duplo durante o envio, resposta antiga sobrescrevendo a nova, estado que sobra após erro.
- `<button>` sem `type="button"` dentro de formulário; exclusão sem confirmação.

**Testes**
- Comportamento novo sem teste, ou teste que passaria mesmo com o código quebrado.

## 4. Confirme cada achado

Antes de relatar, descreva a sequência concreta: *quem faz o quê → o que dá errado*. Procure no
código algo que já impeça o problema. Se não conseguir montar a sequência, descarte o achado ou
marque-o como dúvida.

Violação do `AGENTS.md` não precisa de cenário de falha, mas cite a regra.

Rode `npm run check` e guarde o resultado. Se falhar, veja se a causa é a mudança ou se já existia.

## 5. Relate

Ordene por gravidade e omita as seções vazias:

```markdown
**Veredito:** pode commitar | corrigir antes de commitar
**`npm run check`:** passou | falhou em <etapa> (<motivo>)

### Corrigir antes
1. [arquivo.tsx:42](src/caminho/arquivo.tsx:42): <o defeito em uma frase>
   - Acontece quando: <sequência concreta>
   - Correção: <o que mudar>

### Vale corrigir
### Dúvidas
```

- **Corrigir antes:** bug, falha de segurança, perda de dados ou `check` quebrado pela mudança.
- **Vale corrigir:** regra do projeto violada sem efeito imediato, ou teste importante faltando.
- **Dúvidas:** depende de uma informação que você não tem. Diga qual.

Problemas que já existiam antes da mudança vão à parte, identificados assim. Não relate gosto
pessoal nem o que o ESLint já cobre. Se não achou nada, diga isso, sem inventar ressalvas.
