# Memoriarte — Shopee Seller Helper

Extensão para Chrome (Manifest V3) que integra o [seller.shopee.com.br](https://seller.shopee.com.br) com o painel do Memoriarte.

## O que faz

1. **Cadastro de clientes a partir dos pedidos** — na página `Meus Pedidos`
   (`https://seller.shopee.com.br/portal/sale/order`), clique no ícone da
   extensão para ver um popup com todos os pedidos listados na tela atual.
   Clique em "Cadastrar cliente" em qualquer pedido, escolha os formatos e
   quantidades, e a extensão chama `POST {API}/api/criar` para criar o
   cliente e o link de envio — pronto para copiar e mandar por mensagem.
2. **Captura de fotos do chat** — enquanto a conversa com o cliente estiver
   aberta, a extensão observa as imagens trocadas no chat (inclusive no
   preview em tela cheia) e mostra um botão flutuante para baixar tudo em
   alta resolução, um arquivo por foto.
3. **Resposta automática de avaliações** — na página de avaliações da loja,
   ao abrir o modal "Responder", a extensão já preenche a resposta com uma
   mensagem (sorteada de um banco por nota, sempre citando o nome do
   cliente).

Os dois scripts de automação (2 e 3) podem ser desligados individualmente
nas configurações da extensão.

## Instalação (modo desenvolvedor)

1. Abra `chrome://extensions`.
2. Ative o "Modo do desenvolvedor" (canto superior direito).
3. Clique em "Carregar sem compactação" e selecione esta pasta
   (`site_memoriarte/plugin`).

## Configuração

Clique com o botão direito no ícone da extensão → "Opções" (ou clique no
ícone de engrenagem dentro do popup):

- **URL base da API**: em desenvolvimento, `http://127.0.0.1/site_memoriarte/criador`.
- **Token de integração**: crie um na aba "Integrações e logs" do dashboard
  (`/criador/dashboard/`) e cole aqui.
- **Formatos disponíveis**: cadastre aqui os mesmos IDs que aparecem na aba
  "Formatos" do dashboard, com um nome amigável — são eles que aparecem no
  popup ao registrar um pedido.
- Ligue/desligue a captura de fotos do chat e a resposta automática de
  avaliações conforme necessário.

## Estrutura

```
plugin/
  manifest.json           Configuração da extensão (MV3)
  popup.html / .css / .js Popup de pedidos (ação da extensão)
  options.html / .js      Página de configurações
  shared.js                Helpers de storage e chamada à API, usados no popup e nas opções
  content/
    chat-image-grabber.js Captura/baixa fotos do chat (liga/desliga via configurações)
    auto-reply.js          Preenche respostas de avaliação (liga/desliga via configurações)
  icons/                   Ícones da extensão
```
