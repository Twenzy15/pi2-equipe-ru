// APRESENTAÇÃO — API HTTP + tela. Não tem regra de negócio: só traduz HTTP <-> domínio.
import 'dotenv/config'; // lê o arquivo .env
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pedido } from '../dominio/Pedido.js';
import { PedidoRepository } from '../persistencia/PedidoRepository.js';

const app = express();
const repo = new PedidoRepository();
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

app.use(express.json());
app.use(express.static(publicDir));

app.get('/api/cardapio', async (_req, res) => {
  res.json(await repo.listarCardapio());
});

app.get('/api/pedidos', async (_req, res) => {
  res.json(await repo.listarRecentes());
});

app.post('/api/pedidos', async (req, res) => {
  try {
    const { cliente, itens = [], formaPagamento } = req.body;

    // preço vem do banco, não da tela
    const cardapio = await repo.buscarItensAtivos(itens.map((i) => i.itemCardapioId));
    const itensDominio = itens.map((i) => {
      const c = cardapio.find((x) => x.id_item === i.itemCardapioId);
      if (!c) throw new Error('Item do cardápio não encontrado ou indisponível.');
      return {
        idItem: c.id_item,
        nome: c.nome,
        precoUnitario: Number(c.preco),
        quantidade: i.quantidade,
      };
    });

    const pedido = new Pedido({ cliente, itens: itensDominio, formaPagamento }); // regras do domínio
    const id = await repo.salvar(pedido);                                         // persistência
    res.status(201).json({ id, total: pedido.total(), status: pedido.status });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

const porta = process.env.PORT ?? 3000;
app.listen(porta, () => console.log(`VENDA DIGITAL rodando em http://localhost:${porta}`));
