# Controle de Perda de Massas

Sistema web para registrar a produção diária de pastel, pizza, pão, cremes e outros insumos, e acompanhar as perdas.

## O problema

O controle era feito em planilhas, com uma aba por dia e várias fórmulas copiadas à mão. Isso causava:

- **Cálculos inconsistentes:** algumas fórmulas de saldo eram diferentes das demais.
- **Lançamento demorado:** caixas, armários e placas precisavam ser convertidos em unidades e quilos.
- **Pouca visibilidade:** era difícil saber no mesmo dia se a diferença ou o lixo estavam fora da meta.
- **Estoque difícil de acompanhar:** o subproduto feito num dia pode ser usado só depois.
- **Dados isolados:** a planilha ficava num arquivo, sem atualização entre aparelhos.

## A solução

| Problema | Como o sistema resolve |
|---|---|
| Cálculos inconsistentes | A mesma conta é aplicada a todos os lançamentos |
| Lançamento demorado | Caixas, armários e placas viram unidades e quilos automaticamente |
| Pouca visibilidade | Painel com % de diferença, % de lixo, metas e eficiência |
| Estoque de subprodutos | Saldo atualizado ao salvar a produção e o uso em produtos acabados |
| Dados isolados | Sincronização com o Firebase (Firestore) |

### Telas

- **Painel:** indicadores, pendências, estoque, consumo de insumos e histórico.
- **Lançamento:** kits, sobras, lixo, produção, metas e motivo das perdas.
- **Subprodutos:** saldo acumulado por tipo.
- **Cadastros:** produtos, pesos, unidades, composições e metas.
- **Relatório:** resumo do dia, com opção de salvar em PDF.

### Metas

| Indicador | Na meta | Atenção | Fora |
|---|---|---|---|
| Diferença | até 3% | até 5% | acima de 5% |
| Lixo | abaixo de 1% | 1% | acima de 1% |

## Estrutura do projeto

```
index.html          página e ordem dos scripts
css/                aparência
js/config/          configuração do Firebase
js/data/            dados iniciais das planilhas
js/views/           lançamento, cadastros e relatório
js/services/        sincronização com o Firebase
js/core.js          cálculos, estado e painel
js/ux.js            navegação e usabilidade
js/main.js          inicialização
firestore.rules     regras do banco
```

## Como configurar

1. No console do Firebase, crie o **Firestore Database** com o ID `(default)`.
2. Publique o conteúdo de `firestore.rules` na aba **Regras**.
3. Confira os dados em `js/config/firebase-config.js`.
4. Envie os arquivos para o GitHub e ative o **GitHub Pages**.
5. Abra o sistema primeiro no aparelho que tem os dados mais atuais.

## Limitações

- **Sem login:** quem tiver o endereço pode ver, alterar e apagar os dados.
- **Dados expostos:** os arquivos de `js/data/` ficam visíveis na página publicada.
- **Edição simultânea:** em Subprodutos e Cadastros, vale a última gravação.
