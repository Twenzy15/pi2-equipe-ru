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
- HTML, CSS e JavaScript (tela do cliente)

## Como rodar
1. Banco (MySQL 8.0.16+):
   `mysql -u root -p --default-character-set=utf8mb4 < db/01_schema.sql`
   `mysql -u root -p --default-character-set=utf8mb4 < db/02_carga.sql`
2. Variáveis de ambiente: copie `.env.example` para `.env` e preencha (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, PORT).
3. `npm install`
4. `npm start` → http://localhost:3000/cliente.html
5. `npm test` → testes do domínio (não precisam de banco)

## Camadas
- `src/apresentacao` — tela e API HTTP
- `src/dominio` — entidades e regras de negócio
- `src/persistencia` — acesso ao MySQL
- `db` — schema e carga (Entrega 3)
- `test` — testes automatizados do domínio

## Estrutura do repositório
- `doc/` — documentos e entregas do projeto
- `equipe/` — contrato e diários da equipe
- `puml/` — diagramas (casos de uso, classes e sequência)
- `ROTEIRO.md` — roteiro de apresentação do Checkpoint 3

## Disciplina
Projeto Integrador e Prática Profissional II — 2026.2
Tecnologia em Análise e Desenvolvimento de Sistemas — UEPB
