// TESTES DO CHAT E DO RELATÓRIO — sem banco, com repositório falso em memória.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarApp } from '../src/apresentacao/server.js';
import { Mensagem } from '../src/dominio/Mensagem.js';

test('Mensagem: texto vazio, autor inválido e texto longo demais são recusados', () => {
  assert.throws(() => new Mensagem({ idPedido: 1, autor: 'cliente', texto: '   ' }), /Escreva/);
  assert.throws(() => new Mensagem({ idPedido: 1, autor: 'entregador', texto: 'oi' }), /Autor/);
  assert.throws(
    () => new Mensagem({ idPedido: 1, autor: 'cliente', texto: 'a'.repeat(501) }),
    /500/
  );
  const m = new Mensagem({ idPedido: 1, autor: 'responsavel', texto: '  já sai  ' });
  assert.equal(m.texto, 'já sai');
});

function repoFalso() {
  const pedidos = new Map([
    [1, {
      id: 1, cliente: 'Maria Silva', telefone: '83999990001',
      data_hora: '2026-12-17T20:00:00', forma_pagamento: 'pix', status: 'recebido',
      itens: [{ id_item: 1, nome: 'Pastel de carne', quantidade: 2, preco_unitario: 8.5 }],
      total: 17,
    }],
  ]);
  const mensagens = [];
  let proximoId = 1;
  return {
    pedidos,
    mensagens,
    async buscarPorId(id) { return pedidos.get(id) ?? null; },
    async atualizarStatus(id, anterior, novo) {
      const p = pedidos.get(id);
      if (!p || p.status !== anterior) return false;
      p.status = novo;
      return true;
    },
    async listarMensagens(idPedido) {
      return mensagens.filter((m) => m.idPedido === idPedido);
    },
    async inserirMensagem(m) {
      const registro = { id: proximoId++, ...m, enviada_em: new Date().toISOString() };
      mensagens.push(registro);
      return registro.id;
    },
    async apagarMensagensDoPedido(idPedido) {
      for (let i = mensagens.length - 1; i >= 0; i--) {
        if (mensagens[i].idPedido === idPedido) mensagens.splice(i, 1);
      }
    },
    async relatorioVendas() {
      return [
        { dia: '2026-12-17', qtd_pedidos: 3, total_vendido: 69 },
        { dia: '2026-12-16', qtd_pedidos: 1, total_vendido: 23 },
      ];
    },
  };
}

async function comServidor(repo, fn) {
  const servidor = criarApp(repo).listen(0);
  const base = `http://127.0.0.1:${servidor.address().port}`;
  try {
    await fn(base);
  } finally {
    servidor.close();
  }
}

const postJson = (url, corpo) =>
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });

test('cliente e dono conversam no pedido', async () => {
  await comServidor(repoFalso(), async (base) => {
    let r = await postJson(`${base}/api/pedidos/1/mensagens`,
      { telefone: '(83) 99999-0001', texto: 'sem cebola, por favor' });
    assert.equal(r.status, 201);

    r = await postJson(`${base}/api/dono/pedidos/1/mensagens`, { texto: 'pode deixar!' });
    assert.equal(r.status, 201);

    r = await fetch(`${base}/api/pedidos/1/mensagens?telefone=83999990001`);
    const dados = await r.json();
    assert.equal(dados.pedido.status, 'recebido');
    assert.deepEqual(dados.mensagens.map((m) => [m.autor, m.texto]), [
      ['cliente', 'sem cebola, por favor'],
      ['responsavel', 'pode deixar!'],
    ]);
  });
});

test('cliente com telefone errado não lê nem escreve na conversa (403)', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r1 = await fetch(`${base}/api/pedidos/1/mensagens?telefone=83911112222`);
    assert.equal(r1.status, 403);
    const r2 = await postJson(`${base}/api/pedidos/1/mensagens`,
      { telefone: '83911112222', texto: 'oi' });
    assert.equal(r2.status, 403);
  });
});

test('mensagem vazia responde 400 e pedido inexistente 404', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r1 = await postJson(`${base}/api/dono/pedidos/1/mensagens`, { texto: '  ' });
    assert.equal(r1.status, 400);
    const r2 = await postJson(`${base}/api/dono/pedidos/999/mensagens`, { texto: 'oi' });
    assert.equal(r2.status, 404);
  });
});

test('finalizar o pedido apaga a conversa e encerra o chat', async () => {
  const repo = repoFalso();
  repo.pedidos.get(1).status = 'despachado';
  await comServidor(repo, async (base) => {
    await postJson(`${base}/api/dono/pedidos/1/mensagens`, { texto: 'saiu pra entrega' });
    assert.equal(repo.mensagens.length, 1);

    const r = await fetch(`${base}/api/dono/pedidos/1/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acao: 'finalizar' }),
    });
    assert.equal(r.status, 200);
    assert.equal(repo.mensagens.length, 0);

    const r2 = await postJson(`${base}/api/pedidos/1/mensagens`,
      { telefone: '83999990001', texto: 'chegou, obrigada!' });
    assert.equal(r2.status, 409);
  });
});

test('relatório soma o período e calcula o ticket médio', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r = await fetch(`${base}/api/dono/relatorio?dias=30`);
    assert.equal(r.status, 200);
    const dados = await r.json();
    assert.equal(dados.porDia.length, 2);
    assert.deepEqual(dados.resumo, { totalPedidos: 4, totalVendido: 92, ticketMedio: 23 });
  });
});

test('relatório recusa período inválido', async () => {
  await comServidor(repoFalso(), async (base) => {
    for (const dias of ['0', '-5', 'abc', '400']) {
      const r = await fetch(`${base}/api/dono/relatorio?dias=${dias}`);
      assert.equal(r.status, 400, `dias=${dias}`);
    }
  });
});
