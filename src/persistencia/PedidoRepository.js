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

  // ---- Painel do dono ----

  // Fila de trabalho: primeiro quem está esperando (mais antigo na frente),
  // depois finalizados/cancelados (mais recentes na frente).
  async listarParaPainel(limite = 50) {
    const [pedidos] = await pool.query(
      `SELECT p.id_pedido AS id, c.nome AS cliente, c.telefone, p.data_hora,
              p.forma_pagamento, p.status
         FROM pedido p
         JOIN cliente c ON c.id_cliente = p.id_cliente
        ORDER BY FIELD(p.status, 'recebido', 'aceito', 'despachado', 'finalizado', 'cancelado'),
                 CASE WHEN p.status IN ('recebido', 'aceito', 'despachado')
                      THEN p.data_hora END ASC,
                 CASE WHEN p.status IN ('finalizado', 'cancelado')
                      THEN p.data_hora END DESC
        LIMIT ?`,
      [limite]
    );
    return this.#comItens(pedidos);
  }

  async buscarPorId(id) {
    const [pedidos] = await pool.query(
      `SELECT p.id_pedido AS id, c.nome AS cliente, c.telefone, p.data_hora,
              p.forma_pagamento, p.status
         FROM pedido p
         JOIN cliente c ON c.id_cliente = p.id_cliente
        WHERE p.id_pedido = ?`,
      [id]
    );
    const [pedido] = await this.#comItens(pedidos);
    return pedido ?? null;
  }

  // Só muda se o status no banco ainda for o esperado. Se outra pessoa
  // mexeu no pedido no meio do caminho, nenhuma linha é alterada e a
  // apresentação responde 409 em vez de sobrescrever a mudança dela.
  async atualizarStatus(id, statusAnterior, novoStatus) {
    const [res] = await pool.query(
      'UPDATE pedido SET status = ? WHERE id_pedido = ? AND status = ?',
      [novoStatus, id, statusAnterior]
    );
    return res.affectedRows === 1;
  }

  // Junta os itens de cada pedido (2 consultas, sem N+1) e calcula o total.
  async #comItens(pedidos) {
    if (pedidos.length === 0) return [];
    const [itens] = await pool.query(
      `SELECT ip.id_pedido, ip.id_item, ic.nome, ip.quantidade, ip.preco_unitario
         FROM item_pedido ip
         JOIN item_cardapio ic ON ic.id_item = ip.id_item
        WHERE ip.id_pedido IN (?)
        ORDER BY ic.nome`,
      [pedidos.map((p) => p.id)]
    );
    return pedidos.map((p) => {
      const doPedido = itens
        .filter((i) => i.id_pedido === p.id)
        .map((i) => ({
          id_item: i.id_item,
          nome: i.nome,
          quantidade: i.quantidade,
          preco_unitario: Number(i.preco_unitario),
        }));
      const total = doPedido.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0);
      return { ...p, itens: doPedido, total: Math.round(total * 100) / 100 };
    });
  }

  // ---- Relatório de vendas ----

  // Lê a view da Entrega 3 (só pedidos finalizados entram nela).
  // O dia volta como texto AAAA-MM-DD para não mudar de dia por fuso horário.
  async relatorioVendas(dias = 30) {
    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(dia, '%Y-%m-%d') AS dia, qtd_pedidos, total_vendido
         FROM vw_relatorio_vendas
        WHERE dia >= CURDATE() - INTERVAL ? DAY
        ORDER BY dia DESC`,
      [dias - 1]
    );
    return rows.map((r) => ({
      dia: r.dia,
      qtd_pedidos: Number(r.qtd_pedidos),
      total_vendido: Math.round(Number(r.total_vendido) * 100) / 100,
    }));
  }

  // ---- Chat do pedido (tabela mensagem) ----

  async listarMensagens(idPedido) {
    const [rows] = await pool.query(
      `SELECT id_mensagem AS id, autor, texto, enviada_em
         FROM mensagem
        WHERE id_pedido = ?
        ORDER BY id_mensagem ASC`,
      [idPedido]
    );
    return rows;
  }

  async inserirMensagem(mensagem) {
    const [res] = await pool.query(
      'INSERT INTO mensagem (id_pedido, autor, texto) VALUES (?, ?, ?)',
      [mensagem.idPedido, mensagem.autor, mensagem.texto]
    );
    return res.insertId;
  }

  // O chat some quando o pedido termina (comentário do schema da Entrega 3).
  async apagarMensagensDoPedido(idPedido) {
    await pool.query('DELETE FROM mensagem WHERE id_pedido = ?', [idPedido]);
  }
}
