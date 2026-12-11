// DOMÍNIO — item de um pedido
export class ItemPedido {
  constructor({ idItem, nome, precoUnitario, quantidade }) {
    if (!Number.isInteger(quantidade) || quantidade <= 0) {
      throw new Error('A quantidade do item deve ser um número inteiro maior que zero.');
    }
    if (typeof precoUnitario !== 'number' || !(precoUnitario > 0)) {
      throw new Error('O preço unitário do item deve ser maior que zero.');
    }
    this.idItem = idItem;
    this.nome = nome;
    this.precoUnitario = precoUnitario;
    this.quantidade = quantidade;
  }

  subtotal() {
    return Math.round(this.precoUnitario * this.quantidade * 100) / 100;
  }
}
