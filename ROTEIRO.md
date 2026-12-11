# Roteiro — Checkpoint 3 (10 min) — EQUIPE R.U / VENDA DIGITAL

## ANTES DE ENTRAR (faça agora)
1. MySQL 8.0.16+ rodando. Carregue o banco do zero (o `--default-character-set` evita acento quebrado no terminal):
   `mysql -u root -p --default-character-set=utf8mb4 < db/01_schema.sql`
   `mysql -u root -p --default-character-set=utf8mb4 < db/02_carga.sql`
   (no Workbench/DBeaver, é só executar os dois scripts em ordem)
2. `cp .env.example .env`, preencha a senha e rode `npm install` e `npm start`.
3. Abra em abas: `http://localhost:3000/cliente.html`, o MySQL, o GitHub, o VS Code com `Pedido.js`, `PedidoRepository.js` e `Pedido.test.js`.
4. Faça um pedido de teste antes e confirme que aparece no banco.
5. Print/vídeo de reserva caso algo falhe.

## 0:00–1:00 — Contextualização (Ian)
"O VENDA DIGITAL é um app para uma pastelaria de bairro que hoje recebe pedido por Instagram, WhatsApp e Facebook. O cliente faz o pedido numa tela só, sem cadastro, e o dono tem tudo registrado. Aqui está a aplicação conectada ao MySQL com o esquema da Entrega 3: cliente, item_cardapio, pedido, item_pedido e mensagem."
→ Mostre `SELECT * FROM item_cardapio;` e a tela carregando o cardápio (o item inativo, Suco de acerola, não aparece).

## 1:00–4:30 — Operação completa: fazer um pedido (João e Gabriel)
1. Na tela: escolher itens, nome, telefone, forma de pagamento, "Enviar pedido". Use o telefone da Maria (83999990001) para mostrar que o cliente existente é reaproveitado.
2. No banco:
   - `SELECT * FROM pedido ORDER BY id_pedido DESC LIMIT 1;`
   - `SELECT * FROM item_pedido WHERE id_pedido = <id>;` (note o preco_unitario gravado no momento da venda)
   - `SELECT * FROM cliente;` (a Maria continua com 1 registro só)
3. No código, seguir o caminho:
   - `cliente.html` → `fetch('/api/pedidos')`
   - `server.js` → busca o preço real no banco (a tela não decide preço) e cria `new Pedido(...)`
   - `Pedido.js` → valida as regras (RN03 etc.)
   - `PedidoRepository.js` → grava cliente, pedido e itens numa **transação**. O telefone é UNIQUE, então usa `ON DUPLICATE KEY UPDATE`.
4. Mostrar o erro: enviar sem forma de pagamento → a tela mostra a mensagem da RN03. (E o banco também protege: `ck_pedido_pagamento`.)

## 4:30–7:30 — GitHub e camadas (Leonardo)
- `src/apresentacao` → tela e API HTTP (só traduz HTTP ↔ domínio, sem regra de negócio)
- `src/dominio` → Pedido, ItemPedido, StatusPedido (regras, não sabem que existe banco)
- `src/persistencia` → conexão e repositório (único lugar com SQL)
- `db/` → schema e carga da Entrega 3
- Abrir `Pedido.js`: RN03 (forma de pagamento obrigatória), pelo menos um item, itens repetidos somados (por causa da PK id_pedido+id_item), total calculado (o schema não guarda total), fluxo de status.
- Abrir `test/Pedido.test.js` e rodar `npm test` ao vivo: 11 testes passando. Explicar que o teste da RN03 cria pedido sem pagamento e espera o erro, e outro cria com pagamento e espera sucesso.
- Justificar a separação: dá para testar a regra sem banco e sem tela.
- Bônus: `SELECT * FROM vw_relatorio_vendas;` mostra o RelatorioVendas como consulta, conforme a decisão da Entrega 3.

## 7:30–9:00 — O que falta (Ian)
(Ajustem à realidade da equipe.) Sugestão:
- Painel do dono: aceitar e despachar pedido (o domínio já tem `aceitar()` e `despachar()`; falta a tela e a rota que atualiza o status no banco).
- Chat entre cliente e dono por pedido (tabela `mensagem` já existe; falta a API e a tela) e a limpeza das mensagens ao finalizar o pedido.
- Tela do relatório de vendas (a view já existe).
- Testes da camada de persistência e da API.
- Deploy e teste com o proprietário da pastelaria.

## Perguntas prováveis
- "Por que o preço vem do banco?" → Para a tela não poder adulterar o valor. E o `preco_unitario` fica gravado no item_pedido, então reajustar o cardápio não muda pedidos antigos.
- "Por que transação?" → Se falhar um item, nada fica salvo pela metade.
- "O que acontece se o mesmo cliente pedir de novo?" → O telefone é UNIQUE; o repositório reaproveita o cliente existente.
- "Onde está a regra X?" → `src/dominio/Pedido.js`.
- "E o Firebase?" → Foi usado na prototipação do fluxo; a persistência oficial é o MySQL do esquema da Entrega 3.
