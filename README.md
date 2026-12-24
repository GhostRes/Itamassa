# Controle de Perda de Massas

## Estrutura
- `index.html`: página e ordem de carregamento dos scripts (não altere a ordem)
- `css/styles.css`: aparência
- `js/config/`: configuração do Firebase
- `js/data/`: dados iniciais vindos das planilhas
- `js/core.js`: cálculos, estado e painel
- `js/views/`: lançamento, cadastros e relatório
- `js/ux.js`: melhorias de navegação
- `js/services/`: sincronização com o Firebase
- `firestore.rules`: regras de segurança

## Firebase
1. Authentication: ative E-mail/senha e crie os usuários.
2. Firestore: crie o banco e publique `firestore.rules`.
3. Crie a coleção `usuarios` com um documento por pessoa (ID = UID).
4. Authentication > Domínios autorizados: adicione `SEU-USUARIO.github.io`.
5. Faça o primeiro login no aparelho que tem os dados.
