// PERSISTÊNCIA — grava e lê pedidos no MySQL (esquema: db/01_schema.sql)
import { pool } from './db.js';

export class PedidoRepository {
  // Só itens ativos aparecem no cardápio
  async listarCardapio() {
    const [rows] = await pool.query(
      'SELECT id_item AS id, nome, preco FROM item_cardapio WHERE ativo = TRUE ORDER BY nome'
    );
    return rows;
  }

  // Busca o preço real no banco (a tela nunca decide preço). Item inativo não pode ser pedido.
  async buscarItensAtivos(ids) {
    if (ids.length === 0) return [];
    const [rows] = await pool.query(
      'SELECT id_item, nome, preco FROM item_cardapio WHERE ativo = TRUE AND id_item IN (?)',
      [ids]
    );
    return rows;
  }

  // Salva cliente + pedido + itens numa transação só.
  // O telefone é UNIQUE: se o cliente já existe, reaproveita o registro (e atualiza o nome).
  async salvar(pedido) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [cli] = await conn.query(
        `INSERT INTO cliente (nome, telefone) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE nome = VALUES(nome), id_cliente = LAST_INSERT_ID(id_cliente)`,
        [pedido.cliente.nome, pedido.cliente.telefone]
      );

      const [ped] = await conn.query(
        'INSERT INTO pedido (id_cliente, status, forma_pagamento) VALUES (?, ?, ?)',
        [cli.insertId, pedido.status, pedido.formaPagamento]
      );

      for (const i of pedido.itens) {
        await conn.query(
          'INSERT INTO item_pedido (id_pedido, id_item, quantidade, preco_unitario) VALUES (?, ?, ?, ?)',
          [ped.insertId, i.idItem, i.quantidade, i.precoUnitario]
        );
      }

      await conn.commit();
      return ped.insertId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  // Total vem da soma dos itens (o schema não guarda total no pedido)
  async listarRecentes() {
    const [rows] = await pool.query(
      `SELECT p.id_pedido AS id, c.nome AS cliente, c.telefone, p.data_hora,
              p.forma_pagamento, p.status,
              SUM(ip.quantidade * ip.preco_unitario) AS total
         FROM pedido p
         JOIN cliente c      ON c.id_cliente = p.id_cliente
         JOIN item_pedido ip ON ip.id_pedido = p.id_pedido
        GROUP BY p.id_pedido, c.nome, c.telefone, p.data_hora, p.forma_pagamento, p.status
        ORDER BY p.id_pedido DESC
        LIMIT 20`
    );
    return rows;
  }
}
