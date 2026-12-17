// TESTES DA API DO DONO — rodam sem banco: o repositório é falso,
// guardando os pedidos em memória do mesmo jeito que o MySQL guardaria.
import test from 'node:test';
import assert from 'node:assert/strict';
import { criarApp } from '../src/apresentacao/server.js';

function repoFalso() {
  const pedidos = new Map([
    [1, {
      id: 1, cliente: 'Maria Silva', telefone: '83999990001',
      data_hora: '2026-12-17T20:00:00', forma_pagamento: 'pix', status: 'recebido',
      itens: [{ id_item: 1, nome: 'Pastel de carne', quantidade: 2, preco_unitario: 8.5 }],
      total: 17,
    }],
    [2, {
      id: 2, cliente: 'João Souza', telefone: '83988880002',
      data_hora: '2026-12-17T20:05:00', forma_pagamento: 'dinheiro', status: 'despachado',
      itens: [{ id_item: 5, nome: 'Caldo de cana', quantidade: 1, preco_unitario: 6 }],
      total: 6,
    }],
  ]);
  return {
    pedidos,
    async listarParaPainel() { return [...pedidos.values()]; },
    async buscarPorId(id) { return pedidos.get(id) ?? null; },
    async apagarMensagensDoPedido() {},
    // Mesmo contrato do MySQL: só muda se o status ainda for o esperado.
    async atualizarStatus(id, statusAnterior, novoStatus) {
      const p = pedidos.get(id);
      if (!p || p.status !== statusAnterior) return false;
      p.status = novoStatus;
      return true;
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

const patchStatus = (base, id, acao) =>
  fetch(`${base}/api/dono/pedidos/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ acao }),
  });

test('GET /api/dono/pedidos lista os pedidos do painel', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r = await fetch(`${base}/api/dono/pedidos`);
    assert.equal(r.status, 200);
    const dados = await r.json();
    assert.equal(dados.length, 2);
    assert.equal(dados[0].cliente, 'Maria Silva');
  });
});

test('dono aceita, despacha e finaliza o pedido pela API', async () => {
  const repo = repoFalso();
  await comServidor(repo, async (base) => {
    for (const [acao, esperado] of [
      ['aceitar', 'aceito'],
      ['despachar', 'despachado'],
      ['finalizar', 'finalizado'],
    ]) {
      const r = await patchStatus(base, 1, acao);
      assert.equal(r.status, 200);
      assert.deepEqual(await r.json(), { id: 1, status: esperado });
    }
    assert.equal(repo.pedidos.get(1).status, 'finalizado');
  });
});

test('transição fora de ordem responde 409 e não muda o pedido', async () => {
  const repo = repoFalso();
  await comServidor(repo, async (base) => {
    const r = await patchStatus(base, 1, 'despachar'); // ainda está recebido
    assert.equal(r.status, 409);
    assert.match((await r.json()).erro, /Não é possível/);
    assert.equal(repo.pedidos.get(1).status, 'recebido');
  });
});

test('cancelar pedido despachado responde 409', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r = await patchStatus(base, 2, 'cancelar');
    assert.equal(r.status, 409);
  });
});

test('pedido que não existe responde 404', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r = await patchStatus(base, 999, 'aceitar');
    assert.equal(r.status, 404);
  });
});

test('ação desconhecida responde 400', async () => {
  await comServidor(repoFalso(), async (base) => {
    const r = await patchStatus(base, 1, 'entregar');
    assert.equal(r.status, 400);
  });
});
