## Semana de 21/09
- O que fiz: Entrevista com o proprietário da pastelaria. 
- Onde travei: -
- O que vou fazer na próxima semana: Reunião com a equipe.

## Semana de 28/09
- O que fiz: Reunião com a equipe para discutir ideias
- Onde travei: -
- O que vou fazer na próxima semana: Prototipo do aplicativo

## Semana de 05/10
- O que fiz: Protótipo do aplicativo
- Onde travei: -
- O que vou fazer na próxima semana: Aprofundar na modelagem UML

## Semana de 12/10
- O que fiz: Me aprofundei na questão da modelagem UML
- Onde travei: -
- O que vou fazer na próxima semana: Iniciar o esboço do diagrama de casos de uso

## Semana de 19/10
- O que fiz: Comecei a esboçar o diagrama de casos de uso
- Onde travei: -
- O que vou fazer na próxima semana: Fechar o diagrama de casos de uso e montar o diagrama de classes

## Semana de 26/10
- O que fiz: Fechei a modelagem da Entrega 2: 7 casos de uso (atores Responsável e Cliente) e diagrama de classes com 6 classes. Preenchi o documento da Entrega 2.
- Onde travei: -
- O que vou fazer na próxima semana: Testar o app com o Firebase novo

## Semana de 02/11
- O que fiz: Troquei o Firebase do app para um projeto novo, em outra conta, e testei o fluxo completo (pedido, aceite, despacho e chat).
- Onde travei: -
- O que vou fazer na próxima semana: indefinido

## Semana de 09/11
- O que fiz: -
- Onde travei: -
- O que vou fazer na próxima semana: -

## Semana de 16/11
- O que fiz: -
- Onde travei: -
- O que vou fazer na próxima semana: Começar a Entrega 3 (modelo de dados e scripts)

## Semana de 23/11
- O que fiz: Traduzi o diagrama de classes em tabelas (chaves, relacionamentos e cardinalidades) e montei a lista do que ainda não dava para traduzir.
- Onde travei: -
- O que vou fazer na próxima semana: Escrever os scripts do banco e o documento de decisões

## Semana de 30/11
- O que fiz: Fiz o modelo lógico, o 01_schema.sql, o 02_carga.sql (MySQL) e o documento de decisões da Entrega 3.
- Onde travei: -
- O que vou fazer na próxima semana: Subir os arquivos no repositório da equipe e conferir as 9 verificações

## Semana de 07/12
- O que fiz: Organizei a aplicação do Checkpoint 3 no repositório da equipe, nas camadas de apresentação, domínio e persistência: tela do cliente, API de pedidos ligada ao MySQL e testes do domínio. Preparei a apresentação do checkpoint, mostrando uma operação completa da tela até o registro no banco e a regra RN03 (forma de pagamento obrigatória).
- Onde travei: O repositório ainda não tinha a aplicação, só as pastas de documentos e diagramas; precisei conferir arquivo por arquivo o que faltava subir.
- O que vou fazer na próxima semana: Começar a Entrega 4 pelo painel do dono.

## Semana de 14/12
- O que fiz: Implementei a Entrega 4: painel do dono para aceitar, despachar, finalizar e cancelar pedidos, tela de relatório de vendas a partir da view vw_relatorio_vendas e chat entre cliente e loja usando a tabela mensagem. A suíte de testes foi de 11 para 30 testes, cobrindo domínio e API, e testei o fluxo completo no meu MySQL local.
- Onde travei: Esqueci a senha do MySQL (recuperei pelo .env antigo do projeto) e a conexão caiu no erro PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED, do caching_sha2_password; corrigi liberando a chave pública na conexão local (allowPublicKeyRetrieval no db.js).
- O que vou fazer na próxima semana: Revisar a Entrega 4 com a equipe e preparar a apresentação final. O deploy foi avaliado e, por ser um projeto da disciplina, decidi manter rodando local por enquanto.
