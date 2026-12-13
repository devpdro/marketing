# Marketing — Design system v0.1

Referência visual executável: http://127.0.0.1:3011/design-system

## Fonte de verdade

- Tokens: `frontend/src/presentation/design-system/tokens.css`.
- Componentes: `frontend/src/presentation/design-system/components.tsx`.
- Catálogo: `frontend/src/pages/design-system.tsx`.
- Fonte global: Satoshi, configurada em `frontend/src/pages/_app.tsx` a partir do arquivo local. O Next hospeda a fonte junto da aplicação.

## Regras

- Satoshi 550 para leitura e apoio, 600 para controles e 650 para títulos. Evitar peso 400 em textos pequenos, que perde legibilidade nesta interface escura. Escala: 12, 14, 16, 20, 24 e 32 px. Títulos de apresentação podem ultrapassar essa escala.
- Grafite como base; roxo para ações e destaque. Sucesso, aviso e erro sempre com texto, nunca apenas cor.
- Temas: escuro é o padrão; claro usa fundo `#F3F2F6`, moldura e cartões brancos, barra lateral `#FAF9FC`, texto `#26222E` e roxo de ação `#6941A5`. A escolha fica neste navegador (`marketing.theme`) e, ao ser alterada dentro do produto, também é salva no usuário no PostgreSQL. Novas telas devem usar os tokens `--ds-*`, não copiar cores escuras diretamente.
- O controle de tema alterna claro/escuro no cabeçalho e no catálogo. Superfícies, bordas, texto secundário, seleção e estados semânticos têm variantes próprias; o painel de marca do login permanece roxo nos dois temas.
- A busca do cabeçalho é navegação por páginas prontas: ⌘K/Ctrl+K abre, setas escolhem, Enter navega e Esc fecha. Páginas ainda “em breve” não entram nos resultados.
- Espaçamentos: 4, 8, 12, 16, 24, 32 e 48 px. Cantos: 6, 8 e 12 px.
- Uma ação primária por etapa. Botões comuns não enviam formulários: definir `type="submit"` explicitamente.
- Campos com rótulo persistente, descrição associada e erro legível. Não usar placeholder como único rótulo.
- Controles principais com altura mínima de 44 px. No fluxo de clientes, campos de uma linha, busca, ação "Novo cliente" e botões do modal compartilham a altura compacta de 38 px no desktop; no celular, voltam a 44 px.
- Campos usam uma borda única de foco com halo roxo suave, sem contorno duplo. Campos de erro preservam a cor de erro. Respeitar movimento reduzido.
- Usar Button, Field, Card, GlassSurface e Badge; não copiar os estilos do catálogo para uma nova tela.
- O catálogo usa os mesmos componentes do produto. Atualizar ambos juntos ao criar variantes.

## Superfície translúcida

- `GlassSurface` é a variante para menus, popovers e elementos sobrepostos. Usa `--ds-glass`, `--ds-glass-border`, `--ds-glass-shadow` e `--ds-glass-filter`, com valores próprios nos temas claro e escuro.
- `GlassSurface variant="dialog"` usa `--ds-glass-dialog` e `--ds-glass-dialog-filter` para diálogos maiores, com a mesma transparência e desfoque leve dos menus. O fundo da página permanece visível; campos no diálogo podem usar `--ds-glass-field` para manter a leitura.
- A transparência é propositalmente alta: 10% de fundo escuro ou 14% de branco, com desfoque leve. O conteúdo atrás deve continuar perceptível. Use `--ds-glass-hover` para linhas interativas; não substitua por um hover opaco.
- A variante padrão não deve receber formulários longos. Para um fluxo em modal, usar a variante `dialog`, área rolável e cabeçalho/ações fixos. Se o navegador não suportar desfoque de fundo, o componente usa painel sólido para preservar a legibilidade.
- A amostra ao vivo está em `/design-system`, e o menu da conta usa o mesmo componente.

## Exemplo

```tsx
import { Button, Field, Card, GlassSurface, Badge } from "@/presentation/design-system/components";

<Card>
  <Badge>Rascunho</Badge>
  <Field label="Empresa" required />
  <Button type="submit">Salvar e continuar</Button>
</Card>

<GlassSurface>
  <p>Conteúdo de um menu sobreposto</p>
</GlassSurface>

<GlassSurface variant="dialog" role="dialog" aria-modal="true">
  <p>Conteúdo de um diálogo sobreposto</p>
</GlassSurface>
```

## Adoção

Satoshi é global. Tokens essenciais já são consumidos pelas telas existentes e os botões de Clientes usam o componente compartilhado. A migração integral dos campos e cards antigos é incremental; esta versão não afirma que todo o CSS anterior já está padronizado. Não adicionar biblioteca de UI ou novas variantes sem necessidade concreta.
