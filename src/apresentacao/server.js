// APRESENTAÇÃO — API HTTP + telas. Não tem regra de negócio: só traduz HTTP <-> domínio.
import 'dotenv/config'; // lê o arquivo .env
import express from 'express';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Pedido } from '../dominio/Pedido.js';
import { Mensagem } from '../dominio/Mensagem.js';
import { PedidoRepository } from '../persistencia/PedidoRepository.js';

const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

// Ações que o painel do dono pode pedir. Cada uma é um método do domínio,
// que decide se a transição de status é permitida.
const ACOES_DONO = ['aceitar', 'despachar', 'finalizar', 'cancelar'];

// O repositório entra por parâmetro para os testes da API rodarem sem banco,
// com um repositório falso no lugar do MySQL.
export function criarApp(repo = new PedidoRepository()) {
  const app = express();
  app.use(express.json());
  app.use(express.static(publicDir));

  app.get('/api/cardapio', async (_req, res) => {
    try {
      res.json(await repo.listarCardapio());
    } catch (err) {
      console.error(err);
      res.status(500).json({ erro: 'Erro ao carregar o cardápio.' });
    }
  });

  app.get('/api/pedidos', async (_req, res) => {
    try {
      res.json(await repo.listarRecentes());
    } catch (err) {
      console.error(err);
      res.status(500).json({ erro: 'Erro ao listar os pedidos.' });
    }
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

  // ---- Painel do dono (dono.html) ----

  app.get('/api/dono/pedidos', async (_req, res) => {
    try {
      res.json(await repo.listarParaPainel());
    } catch (err) {
      console.error(err);
      res.status(500).json({ erro: 'Erro ao carregar os pedidos do painel.' });
    }
  });

  // PATCH /api/dono/pedidos/12/status  { "acao": "aceitar" }
  app.patch('/api/dono/pedidos/:id/status', async (req, res) => {
    const id = Number(req.params.id);
    const { acao } = req.body ?? {};
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ erro: 'Id do pedido inválido.' });
    }
    if (!ACOES_DONO.includes(acao)) {
      return res.status(400).json({ erro: `Ação inválida. Use uma destas: ${ACOES_DONO.join(', ')}.` });
    }

    try {
      const registro = await repo.buscarPorId(id);
      if (!registro) return res.status(404).json({ erro: 'Pedido não encontrado.' });

      // Remonta o pedido no domínio com o status que está no banco;
      // é o domínio que diz se a transição pode acontecer.
      const pedido = new Pedido({
        cliente: { nome: registro.cliente, telefone: registro.telefone },
        itens: registro.itens.map((i) => ({
          idItem: i.id_item,
          nome: i.nome,
          precoUnitario: Number(i.preco_unitario),
          quantidade: i.quantidade,
        })),
        formaPagamento: registro.forma_pagamento,
        status: registro.status,
      });

      const statusAnterior = pedido.status;
      try {
        pedido[acao]();
      } catch (err) {
        return res.status(409).json({ erro: err.message, status: statusAnterior });
      }

      const mudou = await repo.atualizarStatus(id, statusAnterior, pedido.status);
      if (!mudou) {
        return res.status(409).json({ erro: 'O pedido mudou enquanto você olhava. Atualize o painel.' });
      }
      // Pedido encerrado apaga a conversa (schema da Entrega 3).
      if (pedido.status === 'finalizado' || pedido.status === 'cancelado') {
        try {
          await repo.apagarMensagensDoPedido(id);
        } catch (err) {
          console.error('Erro ao apagar as mensagens do pedido encerrado:', err);
        }
      }
      res.json({ id, status: pedido.status });
    } catch (err) {
      console.error(err);
      res.status(500).json({ erro: 'Erro ao atualizar o pedido.' });
    }
  });

  // GET /api/dono/relatorio?dias=30 — vendas por dia (vw_relatorio_vendas)
  app.get('/api/dono/relatorio', async (req, res) => {
    const dias = req.query.dias === undefined ? 30 : Number(req.query.dias);
    if (!Number.isInteger(dias) || dias < 1 || dias > 365) {
      return res.status(400).json({ erro: 'Informe dias como um número inteiro entre 1 e 365.' });
    }
    try {
      const porDia = await repo.relatorioVendas(dias);
      const totalPedidos = porDia.reduce((s, d) => s + d.qtd_pedidos, 0);
      const totalVendido = Math.round(porDia.reduce((s, d) => s + d.total_vendido, 0) * 100) / 100;
      res.json({
        dias,
        porDia,
        resumo: {
          totalPedidos,
          totalVendido,
          ticketMedio: totalPedidos === 0 ? 0 : Math.round((totalVendido / totalPedidos) * 100) / 100,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ erro: 'Erro ao carregar o relatório de vendas.' });
    }
  });

  // ---- Chat do pedido ----
  // Cliente se identifica com número do pedido + telefone (sem cadastro,
  // igual ao resto do app). Dono acessa pelo painel.
  const soDigitos = (v) => String(v ?? '').replace(/\D/g, '');

  async function pedidoDaConversa(req, res, telefoneInformado) {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ erro: 'Id do pedido inválido.' });
      return null;
    }
    const registro = await repo.buscarPorId(id);
    if (!registro) {
      res.status(404).json({ erro: 'Pedido não encontrado.' });
      return null;
    }
    if (telefoneInformado !== undefined && soDigitos(telefoneInformado) !== registro.telefone) {
      res.status(403).json({ erro: 'Telefone não confere com o do pedido.' });
      return null;
    }
    return registro;
  }

  function listarConversa(autor) {
    return async (req, res) => {
      try {
        const telefone = autor === 'cliente' ? req.query.telefone : undefined;
        const registro = await pedidoDaConversa(req, res, telefone);
        if (!registro) return;
        res.json({
          pedido: { id: registro.id, status: registro.status, cliente: registro.cliente },
          mensagens: await repo.listarMensagens(registro.id),
        });
      } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao carregar a conversa.' });
      }
    };
  }

  function enviarMensagem(autor) {
    return async (req, res) => {
      try {
        const telefone = autor === 'cliente' ? req.body?.telefone : undefined;
        const registro = await pedidoDaConversa(req, res, telefone);
        if (!registro) return;
        if (registro.status === 'finalizado' || registro.status === 'cancelado') {
          return res.status(409).json({ erro: 'Conversa encerrada: o pedido já foi finalizado ou cancelado.' });
        }
        let mensagem;
        try {
          mensagem = new Mensagem({ idPedido: registro.id, autor, texto: req.body?.texto });
        } catch (err) {
          return res.status(400).json({ erro: err.message });
        }
        const id = await repo.inserirMensagem(mensagem);
        res.status(201).json({ id, autor: mensagem.autor, texto: mensagem.texto });
      } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao enviar a mensagem.' });
      }
    };
  }

  app.get('/api/pedidos/:id/mensagens', listarConversa('cliente'));
  app.post('/api/pedidos/:id/mensagens', enviarMensagem('cliente'));
  app.get('/api/dono/pedidos/:id/mensagens', listarConversa('responsavel'));
  app.post('/api/dono/pedidos/:id/mensagens', enviarMensagem('responsavel'));

  return app;
}

// Só sobe o servidor quando este arquivo é executado direto (npm start),
// não quando ele é importado pelos testes.
const executadoDireto =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (executadoDireto) {
  const porta = process.env.PORT ?? 3000;
  criarApp().listen(porta, () =>
    console.log(
      `VENDA DIGITAL rodando em http://localhost:${porta}\n` +
      `  cliente: http://localhost:${porta}/cliente.html\n` +
      `  dono:    http://localhost:${porta}/dono.html\n` +
      `  vendas:  http://localhost:${porta}/relatorio.html`
    )
  );
}
