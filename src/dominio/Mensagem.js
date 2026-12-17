// DOMÍNIO — mensagem da conversa entre cliente e loja, ligada a um pedido
// (tabela mensagem; autor nos mesmos valores do CHECK ck_mensagem_autor)
export const AUTORES = ['cliente', 'responsavel'];

export class Mensagem {
  constructor({ idPedido, autor, texto }) {
    if (!Number.isInteger(idPedido) || idPedido <= 0) {
      throw new Error('Mensagem precisa estar ligada a um pedido.');
    }
    if (!AUTORES.includes(autor)) {
      throw new Error('Autor da mensagem inválido (cliente ou responsavel).');
    }
    const limpo = (texto ?? '').trim();
    if (!limpo) throw new Error('Escreva uma mensagem antes de enviar.');
    if (limpo.length > 500) throw new Error('A mensagem pode ter no máximo 500 caracteres.');

    this.idPedido = idPedido;
    this.autor = autor;
    this.texto = limpo;
  }
}
