// TESTES DO DOMÍNIO — rodam sem banco: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Pedido } from '../src/dominio/Pedido.js';

const cliente = { nome: 'Maria Silva', telefone: '(83) 99999-0001' };
const itens = [
  { idItem: 1, nome: 'Pastel de carne', precoUnitario: 8.5, quantidade: 2 },
  { idItem: 5, nome: 'Caldo de cana', precoUnitario: 6, quantidade: 1 },
];

test('RN03: pedido SEM forma de pagamento é recusado', () => {
  assert.throws(() => new Pedido({ cliente, itens }), /RN03/);
});

test('RN03: forma de pagamento inválida é recusada', () => {
  assert.throws(() => new Pedido({ cliente, itens, formaPagamento: 'fiado' }), /RN03/);
});

test('RN03: pedido COM forma de pagamento é aceito e nasce como recebido', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  assert.equal(p.status, 'recebido');
});

test('pedido sem itens é recusado', () => {
  assert.throws(() => new Pedido({ cliente, itens: [], formaPagamento: 'pix' }), /pelo menos um item/);
});

test('total é a soma dos subtotais dos itens', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  assert.equal(p.total(), 23); // 8,5*2 + 6
});

test('o mesmo item repetido vira uma linha só, com quantidades somadas', () => {
  const repetido = [
    { idItem: 1, nome: 'Pastel de carne', precoUnitario: 8.5, quantidade: 1 },
    { idItem: 1, nome: 'Pastel de carne', precoUnitario: 8.5, quantidade: 3 },
  ];
  const p = new Pedido({ cliente, itens: repetido, formaPagamento: 'pix' });
  assert.equal(p.itens.length, 1);
  assert.equal(p.itens[0].quantidade, 4);
  assert.equal(p.total(), 34);
});

test('telefone é guardado só com dígitos', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'dinheiro' });
  assert.equal(p.cliente.telefone, '83999990001');
});

test('telefone curto demais é recusado', () => {
  assert.throws(
    () => new Pedido({ cliente: { nome: 'Ana', telefone: '1234' }, itens, formaPagamento: 'pix' }),
    /telefone válido/
  );
});

test('item com quantidade zero ou preço zero é recusado', () => {
  const ruim = [{ idItem: 1, nome: 'X', precoUnitario: 8, quantidade: 0 }];
  assert.throws(() => new Pedido({ cliente, itens: ruim, formaPagamento: 'pix' }), /quantidade/);
  const grat = [{ idItem: 1, nome: 'X', precoUnitario: 0, quantidade: 1 }];
  assert.throws(() => new Pedido({ cliente, itens: grat, formaPagamento: 'pix' }), /preço/);
});

test('fluxo de status: recebido -> aceito -> despachado', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'dinheiro' });
  p.aceitar();
  p.despachar();
  assert.equal(p.status, 'despachado');
});

test('não permite despachar um pedido que ainda não foi aceito', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'cartao' });
  assert.throws(() => p.despachar(), /Não é possível/);
});

test('fluxo completo do dono: recebido -> aceito -> despachado -> finalizado', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  p.aceitar();
  p.despachar();
  p.finalizar();
  assert.equal(p.status, 'finalizado');
});

test('não permite finalizar um pedido que ainda não foi despachado', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  assert.throws(() => p.finalizar(), /Não é possível/);
  p.aceitar();
  assert.throws(() => p.finalizar(), /Não é possível/);
});

test('dono pode cancelar pedido recebido ou aceito', () => {
  const recebido = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  recebido.cancelar();
  assert.equal(recebido.status, 'cancelado');

  const aceito = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  aceito.aceitar();
  aceito.cancelar();
  assert.equal(aceito.status, 'cancelado');
});

test('não permite cancelar pedido já despachado, finalizado ou cancelado', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'pix' });
  p.aceitar();
  p.despachar();
  assert.throws(() => p.cancelar(), /Não é possível/);
  p.finalizar();
  assert.throws(() => p.cancelar(), /Não é possível/);
  assert.throws(() => p.aceitar(), /Não é possível/);
});

test('pedido remontado do banco mantém o status salvo', () => {
  const p = new Pedido({ cliente, itens, formaPagamento: 'pix', status: 'aceito' });
  assert.equal(p.status, 'aceito');
  p.despachar();
  assert.equal(p.status, 'despachado');
});

test('status fora da lista do banco é recusado ao remontar', () => {
  assert.throws(
    () => new Pedido({ cliente, itens, formaPagamento: 'pix', status: 'entregue' }),
    /Status de pedido inválido/
  );
});
