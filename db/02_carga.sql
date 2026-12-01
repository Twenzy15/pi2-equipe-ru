-- ============================================================
-- 02_carga.sql — dados fictícios. Rodar DEPOIS do 01_schema.sql,
-- em banco recém-criado (os ids saem 1, 2, 3... na ordem dos INSERTs).
-- ============================================================

USE venda_digital;

INSERT INTO cliente (nome, telefone) VALUES
    ('Maria Silva',     '83999990001'),   -- 1: pede toda semana
    ('João Pereira',    '83999990002'),   -- 2
    ('Ana Souza',       '83999990003'),   -- 3
    ('Carlos Lima',     '83999990004'),   -- 4
    ('Fernanda Alves',  '83999990005');   -- 5: EXCEÇÃO: cliente sem nenhum pedido

INSERT INTO item_cardapio (nome, preco, ativo) VALUES
    ('Pastel de carne',            8.50, TRUE),   -- 1: preço reajustado (pedidos antigos saíram a 8.00)
    ('Pastel de queijo',           8.00, TRUE),   -- 2
    ('Pastel de frango c/ catupiry', 9.50, TRUE), -- 3
    ('Pastel de pizza',            8.50, TRUE),   -- 4
    ('Caldo de cana',              6.00, TRUE),   -- 5
    ('Refrigerante lata',          5.00, TRUE),   -- 6
    ('Pastel doce de chocolate',   9.00, TRUE),   -- 7: EXCEÇÃO: item nunca pedido
    ('Suco de acerola',            6.50, FALSE);  -- 8: EXCEÇÃO: item inativo, mas já vendido

INSERT INTO pedido (id_cliente, data_hora, status, forma_pagamento) VALUES
    (1, '2026-11-20 19:10:00', 'finalizado', 'pix'),       -- 1
    (1, '2026-11-22 20:05:00', 'finalizado', 'dinheiro'),  -- 2
    (2, '2026-11-23 18:40:00', 'finalizado', 'cartao'),    -- 3
    (3, '2026-11-24 19:30:00', 'cancelado',  'pix'),       -- 4: EXCEÇÃO: pedido cancelado
    (4, '2026-11-25 20:15:00', 'despachado', 'pix'),       -- 5: em andamento
    (2, '2026-11-26 19:00:00', 'recebido',   'dinheiro');  -- 6: acabou de chegar

INSERT INTO item_pedido (id_pedido, id_item, quantidade, preco_unitario) VALUES
    (1, 1, 2, 8.00),  (1, 5, 1, 6.00),
    (2, 3, 1, 9.50),  (2, 6, 2, 5.00),
    (3, 2, 3, 8.00),  (3, 8, 1, 6.50),
    (4, 1, 1, 8.00),
    (5, 2, 2, 8.00),  (5, 4, 1, 8.50),  (5, 5, 2, 6.00),
    (6, 1, 4, 8.50);

-- Chat só existe nos pedidos em andamento (5 e 6); os finalizados já foram limpos.
INSERT INTO mensagem (id_pedido, autor, texto, enviada_em) VALUES
    (5, 'cliente',     'Pode caprichar no queijo?',          '2026-11-25 20:17:00'),
    (5, 'responsavel', 'Pode deixar! Já saiu para entrega.', '2026-11-25 20:30:00'),
    (6, 'cliente',     'Vou pagar em dinheiro, tem troco?',  '2026-11-26 19:02:00');
