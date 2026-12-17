// DOMÍNIO — entidade Pedido e suas regras de negócio
import { StatusPedido } from './StatusPedido.js';
import { ItemPedido } from './ItemPedido.js';

// Mesmos valores do CHECK ck_pedido_pagamento em 01_schema.sql
export const FORMAS_PAGAMENTO = ['pix', 'dinheiro', 'cartao'];

export class Pedido {
  // Um pedido novo nasce "recebido". O status só é informado ao remontar
  // um pedido que já existe no banco (painel do dono), nunca pela tela.
  constructor({ cliente, itens, formaPagamento, status = StatusPedido.RECEBIDO }) {
    // Cliente se identifica só com nome + telefone (sem cadastro).
    // O telefone é guardado só com dígitos (coluna VARCHAR(15), UNIQUE).
    const nome = cliente?.nome?.trim();
    const telefone = (cliente?.telefone ?? '').replace(/\D/g, '');
    if (!nome) throw new Error('Informe o nome do cliente.');
    if (telefone.length < 10 || telefone.length > 15) {
      throw new Error('Informe um telefone válido, com DDD.');
    }

    // Regra: um pedido precisa ter pelo menos um item
    if (!Array.isArray(itens) || itens.length === 0) {
      throw new Error('O pedido precisa ter pelo menos um item.');
    }

    // RN03: a forma de pagamento é obrigatória no pedido
    if (!FORMAS_PAGAMENTO.includes(formaPagamento)) {
      throw new Error('RN03: a forma de pagamento é obrigatória (pix, dinheiro ou cartao).');
    }

    if (!Object.values(StatusPedido).includes(status)) {
      throw new Error(`Status de pedido inválido: ${status}.`);
    }

    this.cliente = { nome, telefone };
    this.itens = Pedido.#agrupar(itens.map((i) => (i instanceof ItemPedido ? i : new ItemPedido(i))));
    this.formaPagamento = formaPagamento;
    this.status = status;
  }

  // O mesmo item só pode aparecer uma vez no pedido (PK de item_pedido = id_pedido + id_item),
  // então itens repetidos são somados em uma linha só.
  static #agrupar(itens) {
    const porId = new Map();
    for (const i of itens) {
      const existente = porId.get(i.idItem);
      if (existente) existente.quantidade += i.quantidade;
      else porId.set(i.idItem, i);
    }
    return [...porId.values()];
  }

  // Total calculado a partir dos itens (nunca vem da tela e não é coluna do banco)
  total() {
    const soma = this.itens.reduce((acc, i) => acc + i.subtotal(), 0);
    return Math.round(soma * 100) / 100;
  }

  // Fluxo do painel do dono:
  // recebido -> aceito -> despachado -> finalizado
  // recebido/aceito -> cancelado (depois de despachado, não cancela mais)
  // Só pedido finalizado entra no relatório (vw_relatorio_vendas).
  aceitar() {
    this.#mudarStatus([StatusPedido.RECEBIDO], StatusPedido.ACEITO);
  }

  despachar() {
    this.#mudarStatus([StatusPedido.ACEITO], StatusPedido.DESPACHADO);
  }

  finalizar() {
    this.#mudarStatus([StatusPedido.DESPACHADO], StatusPedido.FINALIZADO);
  }

  cancelar() {
    this.#mudarStatus([StatusPedido.RECEBIDO, StatusPedido.ACEITO], StatusPedido.CANCELADO);
  }

  #mudarStatus(esperados, novo) {
    if (!esperados.includes(this.status)) {
      throw new Error(`Não é possível ir de ${this.status} para ${novo}.`);
    }
    this.status = novo;
  }
}
