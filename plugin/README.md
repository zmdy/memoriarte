# Memoriarte — Shopee & WhatsApp Helper

Extensão para Chrome (Manifest V3) que integra [seller.shopee.com.br](https://seller.shopee.com.br) e [web.whatsapp.com](https://web.whatsapp.com) com o painel do Memoriarte.

## O que faz

1. **Cadastro de clientes a partir dos pedidos** — na página `Meus Pedidos`
   (`https://seller.shopee.com.br/portal/sale/order`), clique no ícone da
   extensão para ver um popup com todos os pedidos listados na tela atual.
   Clique em "Cadastrar cliente" em qualquer pedido, escolha os formatos e
   quantidades, e a extensão chama `POST {API}/api/criar` para criar o
   cliente e o link de envio — pronto para copiar e mandar por mensagem.
2. **Captura de fotos do chat da Shopee** — enquanto a conversa com o
   cliente estiver aberta, a extensão observa as imagens trocadas no chat
   (inclusive no preview em tela cheia) e mostra um painel flutuante com
   duas opções: baixar tudo localmente, ou **enviar direto para o
   sistema** (o servidor baixa as fotos pelas URLs e já salva nos formatos
   do cliente, na ordem configurada).
3. **Captura de fotos e arquivos no WhatsApp Web** — com uma conversa
   aberta em `web.whatsapp.com`, um painel semelhante aparece listando as
   fotos e os arquivos anexados visíveis na tela, com opções para baixar
   tudo localmente ou enviar as fotos direto para o sistema. Como as fotos
   do WhatsApp só existem como `blob:` dentro da aba (não são links
   públicos), a extensão lê os bytes no navegador e envia o conteúdo em
   base64 para a API — o servidor não baixa nenhuma URL externa aqui.
   Arquivos anexados (PDF, etc.) só têm download local em lote, clicando
   em cada um em sequência: o WhatsApp Web só decripta esse tipo de anexo
   no clique, então não há bytes para capturar antes disso. Álbuns com mais
   fotos do que cabem na grade (overlay "+N") são abertos automaticamente
   durante "Rolar conversa e carregar tudo", percorrendo cada foto do álbum
   até capturar todas.
4. **Resposta automática de avaliações da Shopee** — na página de
   avaliações da loja, ao abrir o modal "Responder", a extensão levanta
   nome, nota, texto e fotos da avaliação e pede ao **Gemini** uma resposta
   personalizada na voz do ateliê (veja "Respostas com IA" abaixo). Sem chave
   configurada, ou se a API falhar, preenche com uma mensagem sorteada de um
   banco por nota, citando o nome do cliente.

Os scripts de automação (2, 3 e 4) usam a mesma chave de configuração
("captura de fotos do chat" / "resposta automática") e podem ser
desligados nas configurações da extensão.

### Vinculando uma conversa a um cliente

O envio de fotos para o sistema (Shopee ou WhatsApp) precisa saber qual
cliente cadastrado corresponde à conversa aberta:

- Na Shopee, isso acontece automaticamente — o popup lembra o cliente
  pelo nome de usuário do comprador assim que você o cadastra.
- No WhatsApp, o nome/telefone da conversa raramente é igual ao nome
  cadastrado na Shopee. Se a extensão não encontrar automaticamente, o
  painel mostra um campo para colar o **token do link** do cliente (a
  parte final do link de envio, ex.: `cdb7216e` em
  `.../enviar-fotos/cdb7216e`) e vincular manualmente essa conversa a ele.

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
- **Formatos disponíveis**: busque automaticamente (botão "Buscar formatos
  automaticamente") ou cadastre manualmente os IDs que aparecem na aba
  "Formatos" do dashboard — são eles que aparecem no popup ao registrar
  um pedido.
- Ligue/desligue a captura de fotos do chat (Shopee + WhatsApp) e a
  resposta automática de avaliações conforme necessário.

## Estrutura

```
plugin/
  manifest.json              Configuração da extensão (MV3)
  background.js               Service worker — faz as chamadas à API por trás dos content scripts
  popup.html / .css / .js     Popup de pedidos da Shopee (ação da extensão)
  options.html / .js          Página de configurações
  shared.js                    Helpers de storage e chamada à API, compartilhados entre popup/opções/content scripts
  content/
    chat-image-grabber.js     Captura/baixa/envia fotos do chat da Shopee
    auto-reply.js              Preenche respostas de avaliação da Shopee
    whatsapp-grabber.js        Captura/baixa/envia fotos e lista arquivos do WhatsApp Web
  icons/                       Ícones da extensão
```

## Respostas com IA (Gemini)

1. Crie uma chave em <https://aistudio.google.com/apikey>.
2. Em **Opções da extensão → Respostas de avaliações com IA**, cole a chave, escolha o modelo (padrão `gemini-2.0-flash`) e ajuste, se quiser, a "Voz e regras do ateliê" — é o texto de instruções enviado ao Gemini em toda resposta (tom, o que fazer em cada nota, limite de tamanho, emoji). O botão "Testar" gera uma resposta de exemplo sem precisar abrir a Shopee.
3. Na Shopee, ao abrir o modal "Responder": a mensagem do banco entra na hora e, em seguida, é substituída pela resposta do Gemini (aparece "Gerando resposta personalizada…"). O botão **✨ Gerar com IA** acima do campo gera uma nova variação. Revise antes de enviar: a resposta nunca é enviada sozinha.
- O que vai para o Gemini: nome do cliente, nota, texto da avaliação, quantidade de fotos e o texto da tela de resposta. A chave fica só no armazenamento local do navegador.

## Exportar avaliações em HTML (página de gestão de avaliações)

Na página `seller.shopee.com.br/portal/settings/shop/rating` aparece um painel flutuante que identifica as avaliações da tela (nota, autor, data, texto e imagens) e vai acumulando as que forem aparecendo.
- **Filtros do HTML:** estrelas (1★ a 5★), **comentário** (Todas / Com comentário / Sem comentário) e **fotos e vídeos** (Todas / Com mídia / Sem mídia). Os filtros escolhidos aparecem no topo do arquivo gerado e no nome do arquivo.
- **O que é capturado de cada avaliação:** comprador e foto do comprador, ID do pedido, produto, nota, comentário (os cortados com "Mais" são expandidos), data, **fotos e vídeos da avaliação** (links da Shopee) e a resposta do vendedor. Vídeos entram com a miniatura e o link; se a Shopee expuser o arquivo, vira um player.
- **Capturar todas as páginas:** percorre a paginação da lista sozinho e captura cada página.
- **Gerar HTML e baixar:** cria um arquivo `avaliacoes_AAAA-MM-DD_<estrelas>.html` único, com resumo (nota média e contagem por estrela) e um cartão por avaliação. "Incorporar fotos" salva as imagens dentro do arquivo (maior, mas funciona offline); desmarcado, mantém os links da Shopee.
- Pode ser desligado em Opções → "Exportar avaliações em HTML".
- A Shopee não tem API pública para isso: a leitura é feita pela estrutura da página, de forma tolerante. Se a Shopee mudar o layout e algo deixar de ser reconhecido, os pontos para ajustar estão no topo de `content/rating-exporter.js` (seletores de estrelas, paginação, regex de data).

## Painéis flutuantes: mover e minimizar

Os painéis da extensão (fotos do chat da Shopee, avaliações da Shopee e WhatsApp Web) têm uma barra superior:
- **Mover:** clique e arraste a barra. A posição fica salva por painel e o painel nunca sai da tela.
- **Minimizar / expandir:** botão **–** / **+** da barra (ou duplo clique nela). Minimizado, mostra só o título/contador; o estado também fica salvo.
