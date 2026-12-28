---
name: simplificar-codigo
description: Simplifica código do frontend do Instagram da CT sem mudar o comportamento, removendo duplicação e código morto, reaproveitando components/ui e helpers de lib, e desfazendo abstrações desnecessárias. Use sempre que o usuário pedir para simplificar, limpar, refatorar, enxugar, "tirar código repetido", "remover o que não usa", "tá muito complicado isso", ou para limpar sobras do template de e-mail neste projeto. Não é para caçar bugs (revisar-codigo) nem para criar funcionalidade.
---

# Simplificar código (Instagram da CT)

O objetivo é que a próxima pessoa entenda o código mais rápido. Menos linhas costuma ser
consequência disso, não a meta. O comportamento, os textos e a aparência continuam iguais.

## 1. Defina o alvo e o ponto de partida

Use o alvo que o usuário indicar. Sem alvo, use as mudanças não commitadas (`git status --short` e
`git diff HEAD`, lendo por inteiro os arquivos novos). Não expanda para o projeto todo sem pedido:
um diff enorme é difícil de revisar e mistura assuntos.

Rode `npm run check` **antes** de mexer. Sem um ponto de partida verde, não dá para saber se foi a
simplificação que quebrou algo. Se já estiver falhando, avise e não misture a correção com a limpeza.

Se o trecho não tiver teste e a mudança não for óbvia, escreva primeiro um teste do comportamento atual.

## 2. Procure oportunidades

**Reaproveitar o que já existe**

| Se encontrar | Use |
|---|---|
| `<button>` estilizado à mão | `Button`, `SubmitButton` |
| label + input + erro montados à mão | `Field` |
| aviso de sucesso ou erro de formulário | `FormMessage` |
| lista vazia, cabeçalho, paginação | `EmptyState`, `PageHeader`, `PaginationNav` |
| foto com fallback, indicador de carregamento | `Avatar`, `Spinner` |
| classes concatenadas com template string | `cn()` |
| leitura de `FormData` e erros do Zod à mão | `formDataToObject`, `validationErrorState` |
| `isAxiosError` espalhado | `getApiErrorMessage`, `getApiErrorStatus` |
| tipo repetindo um schema | `z.infer` |

Leia o componente antes de trocar: se ele precisar de várias props novas só para caber neste caso,
o reaproveitamento está complicando.

**Remover**
- Exports, props, parâmetros e arquivos sem uso. Confirme com `rg` em `src` e `tests`. Arquivos
  especiais do Next (`page`, `layout`, `error`, `loading`, `not-found`, `route`, `proxy`) e exports
  como `metadata` são usados pelo framework, mesmo sem import.
- Sobras do template "E-mail da CT" (caixa de entrada, envio de e-mails). O campo **e-mail do
  usuário** em login, cadastro e perfil é do domínio atual e fica.
- Estado que pode ser calculado na renderização, e `useEffect` que só sincroniza estado.
- Comentário que repete o código.

**Desfazer complexidade**
- Função ou componente que só repassa argumentos e é usado uma vez.
- Ternários aninhados e `else` depois de `return`: prefira retorno antecipado.
- `"use client"` alto demais: isole a parte interativa num componente menor.

## 3. O que não é excesso

Estas partes parecem redundantes, mas existem por um motivo:

- Validação repetida na action: a do navegador pode ser contornada.
- `unstable_rethrow(error)` no `catch`: sem ele, o `redirect()` é engolido.
- `import "server-only"`: impede que segredo vá para o navegador.
- Separação DTO → mapper → modelo, mesmo quando os campos são parecidos.
- `<img>` com `eslint-disable` para fotos externas ou com URL assinada: `next/image` não serve ali.
- Atributos `aria-*`, `role`, `sr-only` e `motion-reduce:`.
- Comentários que explicam o *porquê*.

Duas ocorrências parecidas não pedem abstração. Extraia quando houver três, ou quando as cópias
precisarem mudar sempre juntas. Código parecido por coincidência deve continuar separado.

## 4. Aplique

Faça uma simplificação por vez, na camada certa. Se um teste precisar de outra expectativa para
passar, o comportamento mudou: desfaça. Ajustar import ou nome no teste é normal.

Pergunte antes de trocar dependências, mexer em `next.config.ts`, alterar a arquitetura de camadas
ou apagar arquivos que não estejam claramente mortos. Não altere `../backend`.

Se achar um bug, não corrija junto: relate à parte, para a limpeza continuar sem mudança de comportamento.

Termine com `npm run check` e uma leitura do `git diff`, conferindo que toda linha alterada tem motivo.
Não faça commit sem pedido.

## 5. Relate

```markdown
**`npm run check`:** antes <resultado> · depois <resultado>

### O que mudou
- [arquivo.tsx](src/caminho/arquivo.tsx): <o que ficou mais simples e por quê>

### Deixei como está
- <trecho que parece simplificável, e o motivo de não mexer>

### Bugs encontrados (não corrigidos)
```

Omita seções vazias. Se o código já estiver simples, diga isso e não mude nada.
