# VENDA DIGITAL — Projeto Integrador II (EQUIPE R.U)

Aplicativo de vendas para pequenos negócios, desenvolvido a partir da realidade de uma pastelaria de bairro que hoje recebe pedidos por Instagram, WhatsApp e Facebook. O cliente faz o pedido em uma tela só, sem cadastro, e o negócio ganha registro e controle dos pedidos, dos itens e das vendas.

## Equipe
- Ian Enilson dos Santos Silva — @Twenzy15
- Leonardo Euler Silva Meneses — @Eulxrs
- João Batista Almeida — @joaobatistaalm
- Gabriel de Sousa Gonzaga — @gabrielgonzaga0

## Tecnologias
- Node.js + Express (API HTTP)
- MySQL 8.0.16+ (persistência)
- HTML, CSS e JavaScript (tela do cliente e painel do dono)

## Como rodar
1. Banco (MySQL 8.0.16+):
   `mysql -u root -p --default-character-set=utf8mb4 < db/01_schema.sql`
   `mysql -u root -p --default-character-set=utf8mb4 < db/02_carga.sql`
2. Variáveis de ambiente: copie `.env.example` para `.env` e preencha (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, PORT).
3. `npm install`
4. `npm start` → tela do cliente em http://localhost:3000/cliente.html e painel do dono em http://localhost:3000/dono.html
5. `npm test` → testes do domínio e da API do dono (não precisam de banco)

## Camadas
- `src/apresentacao` — tela e API HTTP
- `src/dominio` — entidades e regras de negócio
- `src/persistencia` — acesso ao MySQL
- `db` — schema e carga (Entrega 3)
- `test` — testes automatizados do domínio e da API

## Estrutura do repositório
- `doc/` — documentos e entregas do projeto
- `equipe/` — contrato e diários da equipe
- `puml/` — diagramas (casos de uso, classes e sequência)

## Disciplina
Projeto Integrador e Prática Profissional II — 2026.2
Tecnologia em Análise e Desenvolvimento de Sistemas — UEPB

## Painel do dono
Em `dono.html` o dono vê a fila de pedidos (quem chegou primeiro, primeiro),
com itens, total, forma de pagamento e telefone do cliente, e avança cada
pedido pelo fluxo: `recebido → aceito → despachado → finalizado`, podendo
cancelar enquanto o pedido está `recebido` ou `aceito`. As transições são
validadas pelo domínio (`Pedido.aceitar/despachar/finalizar/cancelar`) e a
API responde `409` quando a transição não é permitida. Só pedidos
`finalizado` entram no relatório (`vw_relatorio_vendas`).

## Relatório de vendas
Em `relatorio.html` (aba no painel do dono) o dono vê as vendas por dia dos
últimos 7/30/90/365 dias, com total vendido, pedidos finalizados e ticket
médio. Os números vêm da view `vw_relatorio_vendas`, então só pedido
`finalizado` conta — pedido cancelado ou ainda em andamento fica de fora.

## Chat do pedido
Cada pedido tem uma conversa entre cliente e loja (tabela `mensagem`). O
cliente fala pela tela dele: a conversa abre ao enviar o pedido e pode ser
reaberta depois com número do pedido + telefone, sem cadastro. O dono
responde pelo botão **Conversa** no painel. As telas atualizam a conversa a
cada 5 segundos. Quando o pedido é finalizado ou cancelado, a conversa é
apagada e não aceita mais mensagens.

## O que falta

A Entrega 4 (acompanhamento da implementação) está concluída: o núcleo do
sistema está implementado e descrito neste README — cardápio do dia, pedidos
com código de acompanhamento, painel do dono com avanço de status, chat por
pedido, relatório de vendas, banco MySQL e testes automatizados.

Para a Entrega 5 (final), restam:

- Publicação do sistema em produção (deploy)
- Documentação final do projeto
- Autenticação/login (hoje as telas são abertas)
- Atualização em tempo real (hoje é preciso recarregar a página)
- Paginação no relatório de vendas
