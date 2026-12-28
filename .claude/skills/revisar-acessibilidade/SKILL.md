---
name: revisar-acessibilidade
description: Audita a acessibilidade (WCAG 2.1 AA) das telas e componentes do Instagram da CT, cobrindo contraste dos tokens ct-*, teclado, foco, leitor de tela, formulários, diálogos e gaveta do menu. Use sempre que o usuário pedir para revisar acessibilidade, a11y, contraste, navegação por teclado, foco, aria ou leitor de tela, perguntar se uma tela "é acessível" ou se "dá para ler essa cor", e depois de criar ou mudar um componente visual neste projeto.
---

# Revisão de acessibilidade (Instagram da CT)

Avalie pela experiência de quem usa teclado, leitor de tela, zoom ou enxerga pouco contraste. A
referência é o WCAG 2.1 nível AA. Por padrão, **só relate**; corrija apenas se o usuário pedir.

## 1. Defina o alvo

Use a tela ou o componente indicado. Sem alvo, use os componentes alterados (`git status --short` e
`git diff HEAD`, lendo os arquivos novos). Leia também os componentes de `components/ui` que eles
usam: um defeito em `Field` ou `Button` atinge o app inteiro e deve ser corrigido lá.

## 2. Meça o contraste

Não estime de olho. O script lê os tokens de `src/app/globals.css` e aceita opacidade como no Tailwind:

```bash
node .claude/skills/revisar-acessibilidade/scripts/contraste.mjs                       # pares comuns
node .claude/skills/revisar-acessibilidade/scripts/contraste.mjs ct-black/60 ct-gray   # texto e fundo
```

Mínimos: **4.5:1** para texto; **3:1** para texto grande (a partir de 24px, ou 18.66px em negrito), ícones
que transmitem informação e bordas que identificam um campo. Botão desabilitado, logo e enfeite estão isentos.

- `opacity-*` no elemento também reduz o contraste. Placeholder sem cor própria já vem com 50% de
  transparência do Tailwind, e um `placeholder:opacity-*` multiplica esse valor.
- Confira cada estado: hover, foco, erro, item ativo.
- Confira os dois tons (`tone="light"` e `tone="dark"`) quando o componente tiver ambos.
- Sobre o `PatternBackground` ou uma foto, o fundo varia: considere o ponto de pior contraste.

O laranja da marca é claro. Não proponha trocar o token por conta própria: ele afeta a identidade
da CT. Mostre as opções (texto preto sobre laranja, texto maior, tom mais escuro) com a razão de cada uma.

## 3. Leia o código

**Nome e semântica**
- Botão só com ícone tem `aria-label` que diz a ação e, em listas, o item ("Apagar post de 3 de maio").
- Ícone decorativo tem `aria-hidden`. Foto de post tem `alt` útil; `alt=""` só se o texto ao lado já disser tudo.
- Ação é `<button>` e navegação é `<Link>`; nada de `onClick` em `<div>` como único caminho.
- Um `h1` por página, títulos sem pular nível, listas em `<ul>`, item atual com `aria-current`.

**Formulários**
- Todo campo tem label visível; placeholder não substitui label.
- Erro usa `aria-invalid` + `aria-describedby`, diz como corrigir e não depende só da cor.
- `autoComplete` correto em nome, e-mail e senha (`current-password` ou `new-password`).
- Botão de mostrar senha troca o nome conforme o estado e não envia o formulário.
- Upload funciona sem arrastar.

**Foco e teclado**
- `outline-none` só com indicador substituto claro. Mudar apenas a cor de uma borda fina costuma não bastar.
- Gaveta ou painel fechado não recebe foco. Só tirar da tela com `translate` deixa os links no Tab:
  precisa de `inert`, `invisible` ou desmontar.
- `<dialog>` abre com `showModal()`, tem nome, fecha com Esc e devolve o foco a quem abriu.
- Quando um botão some (confirmar exclusão, item apagado), o foco vai para um lugar lógico em vez de se perder.

**Mudanças na tela**
- Erro com `role="alert"`; sucesso e carregamento com `role="status"`. A região de status deve existir
  antes de o texto mudar, senão alguns leitores não anunciam.
- Animação contínua respeita `motion-reduce:`.

**Toque e zoom**
- Alvos de toque: mire em 44×44px. Isso é recomendação (AAA no 2.1), então registre como melhoria.
  Abaixo de 24×24px, o mínimo AA do WCAG 2.2, trate como importante.
- Em 320px de largura e com zoom de 200%, nada é cortado nem exige rolagem horizontal.

## 4. Teste no navegador

O código não mostra ordem de foco nem layout quebrado. Use o servidor que o usuário já roda em
`http://localhost:3000`; não suba outra cópia. Se estiver fora do ar ou exigir login, peça ao usuário.

1. Percorra a tela só com Tab, Shift+Tab, Enter, Espaço e Esc. O foco deve estar sempre visível.
2. Abra e feche gaveta e diálogos e veja onde o foco para.
3. Envie formulários vazios e confira o erro na árvore de acessibilidade.
4. Repita em 320px e em desktop.

Não publique, edite ou apague conteúdo real sem autorização: pare na confirmação.

Você não consegue ouvir um leitor de tela. Diga o que ficou sem testar e sugira um teste rápido com o
NVDA quando houver diálogo ou mensagem dinâmica.

## 5. Relate

```markdown
**Alvo:** <telas/componentes> · **Referência:** WCAG 2.1 AA
**Testado:** código | contraste | teclado no navegador · **Não testado:** <o quê e por quê>

### Bloqueia o uso
1. [arquivo.tsx:42](src/caminho/arquivo.tsx:42): <problema> (WCAG 2.1.1)
   - Quem é afetado: <pessoa e o que ela não consegue fazer>
   - Correção: <mudança concreta>

### Importante
### Melhoria

### Contraste
| Elemento | Texto / fundo | Razão | Mínimo | Resultado |
|---|---|---|---|---|
```

- **Bloqueia o uso:** alguém não consegue concluir uma tarefa.
- **Importante:** viola o nível AA, mas há como contornar.
- **Melhoria:** boa prática além do AA.

Omita seções vazias. Junte repetições da mesma causa num achado só, apontando o componente de origem.

Ao corrigir, prefira HTML nativo a ARIA, cubra o comportamento com Testing Library (consultas por
papel e nome) e rode `npm run check`.
