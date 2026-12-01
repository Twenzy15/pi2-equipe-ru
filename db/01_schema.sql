-- ============================================================
-- 01_schema.sql — Entrega 3 · PIPP II · EQUIPE R.U (VENDA DIGITAL)
-- Dialeto: MySQL 8.0.16 ou superior (CHECK só é aplicado a partir daí).
-- Rodar em servidor sem o banco venda_digital, de cima para baixo.
-- Ordem: primeiro as tabelas que não dependem de ninguém.
-- ============================================================

CREATE DATABASE venda_digital CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE venda_digital;

-- 1) Quem faz o pedido. Sem cadastro: o telefone identifica a pessoa
--    de verdade; o id é só a chave técnica.
CREATE TABLE cliente (
    id_cliente  INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nome        VARCHAR(100)  NOT NULL,
    telefone    VARCHAR(15)   NOT NULL,
    criado_em   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cliente_telefone UNIQUE (telefone)
) ENGINE=InnoDB;

-- 2) O que a pastelaria vende.
CREATE TABLE item_cardapio (
    id_item  INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nome     VARCHAR(80)   NOT NULL,
    preco    DECIMAL(10,2) NOT NULL,
    ativo    BOOLEAN       NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_item_nome UNIQUE (nome),
    CONSTRAINT ck_item_preco CHECK (preco > 0)
) ENGINE=InnoDB;

-- 3) O pedido. O status (StatusPedido do diagrama) é coluna com valores
--    fixos; a forma de pagamento é obrigatória (RN03).
CREATE TABLE pedido (
    id_pedido        INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_cliente       INT      NOT NULL,
    data_hora        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status           VARCHAR(12)  NOT NULL DEFAULT 'recebido',
    forma_pagamento  VARCHAR(10)  NOT NULL,
    CONSTRAINT fk_pedido_cliente FOREIGN KEY (id_cliente)
        REFERENCES cliente (id_cliente) ON DELETE RESTRICT,
    CONSTRAINT ck_pedido_status CHECK
        (status IN ('recebido','aceito','despachado','finalizado','cancelado')),
    CONSTRAINT ck_pedido_pagamento CHECK
        (forma_pagamento IN ('pix','dinheiro','cartao'))
) ENGINE=InnoDB;

-- 4) Tabela de ligação do muitos-para-muitos pedido x item_cardapio.
--    preco_unitario guarda o preço NO MOMENTO da venda (ver decisoes.md).
CREATE TABLE item_pedido (
    id_pedido       INT       NOT NULL,
    id_item         INT       NOT NULL,
    quantidade      INT       NOT NULL,
    preco_unitario  DECIMAL(10,2) NOT NULL,
    CONSTRAINT pk_item_pedido PRIMARY KEY (id_pedido, id_item),
    CONSTRAINT fk_itempedido_pedido FOREIGN KEY (id_pedido)
        REFERENCES pedido (id_pedido) ON DELETE CASCADE,
    CONSTRAINT fk_itempedido_item FOREIGN KEY (id_item)
        REFERENCES item_cardapio (id_item) ON DELETE RESTRICT,
    CONSTRAINT ck_itempedido_qtd CHECK (quantidade > 0),
    CONSTRAINT ck_itempedido_preco CHECK (preco_unitario > 0)
) ENGINE=InnoDB;

-- 5) Chat do pedido (some quando o pedido é finalizado — feito pelo app).
CREATE TABLE mensagem (
    id_mensagem  INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_pedido    INT      NOT NULL,
    autor        VARCHAR(12)  NOT NULL,
    texto        VARCHAR(500) NOT NULL,
    enviada_em   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mensagem_pedido FOREIGN KEY (id_pedido)
        REFERENCES pedido (id_pedido) ON DELETE CASCADE,
    CONSTRAINT ck_mensagem_autor CHECK (autor IN ('cliente','responsavel'))
) ENGINE=InnoDB;

-- 6) RelatorioVendas não é tabela: é consulta sobre pedido e item_pedido.
CREATE VIEW vw_relatorio_vendas AS
SELECT  DATE(p.data_hora)                      AS dia,
        COUNT(DISTINCT p.id_pedido)            AS qtd_pedidos,
        SUM(ip.quantidade * ip.preco_unitario) AS total_vendido
FROM    pedido p
JOIN    item_pedido ip ON ip.id_pedido = p.id_pedido
WHERE   p.status = 'finalizado'
GROUP BY DATE(p.data_hora);
