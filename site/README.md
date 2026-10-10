# Ateliê Memoriarte — Site Oficial

Site institucional e e-commerce de decorações afetivas do **Ateliê Memoriarte** (Belo Horizonte - MG).

---

## 🎨 Tipografia & Identidade Visual
- **Títulos e Destaques:** [Fraunces](https://fonts.google.com/specimen/Fraunces) (Google Fonts)
- **Textos, Botões e UI:** [Outfit](https://fonts.google.com/specimen/Outfit) (Google Fonts)
- **Paleta Oficial:** Terracota (`#c97c54`), Areia (`#f5efe6`), Grafite (`#26282a`), Petróleo (`#0a8fa8`), Verde WhatsApp (`#25D366`).

---

## 🚀 Funcionalidades Implementadas

1. **Barra de Progresso no Topo do Site (Header):**
   - Barra gradiente `#scroll-progress` fixa no topo do cabeçalho que avança suavemente conforme a leitura e rolagem da página.

2. **Cadastro Centralizado em JSON (Produtos & Blog):**
   - Arquivo de produtos: `src/data/produtos.json`
   - Blog: um arquivo por postagem em `blog/<slug>.md` (front-matter + texto; veja abaixo)

3. **Dupla Renderização (SSG Estático no Build + Reativo via JS):**
   - **No `npm run build`:** O plugin do Vite (`memoriarteStaticBuildPlugin`) pré-renderiza todos os cards de produtos e posts diretamente no HTML de saída (`dist/`), ideal para SEO e carregamento instantâneo.
   - **Via JavaScript:** Em runtime, os produtos são reativos, suportam filtros por categoria (Revelação, Ímãs, Álbuns, Quadros, Journals) e abrem o modal de compra.

4. **Popup Modal de Compra:**
   - Ao clicar em qualquer card de produto, abre um popup com imagem, nome, descrição afetiva, faixa de preço, garantia de qualidade e botões:
     - **Adicionar ao Carrinho:** Salva no `localStorage` com toast de confirmação e contador na barra de navegação.
     - **Comprar Agora:** Redireciona para o **WhatsApp** com mensagem pronta contendo o nome e o valor do produto escolhido.

5. **Páginas Criadas:**
   - **Home (`index.html`):** Hero com rotador dinâmico de palavras (*quadros, ímãs, álbuns, artes, memórias, presentes*), polaroids ilustrativas com fotos reais de BH, destaques rápidos, seção Sobre o Ateliê com Missão/Visão/Valores, catálogo de coleções, métricas com contadores animados, seção para gráficas/papelarias e preview do blog.
   - **Produtos (`produtos.html`):** Catálogo completo com filtro dinâmico por categoria e seção B2B para gráficas.
   - **Blog (`blog.html`):** Arquivo de artigos em layout masonry (colunas CSS).
   - **Postagem (`/blog/<slug>`):** Página estática gerada no build a partir de `post-template.html` + `blog/<slug>.md`, com artigos relacionados.

---

## 🛠️ Comandos

Na pasta `/site`:

```bash
# Instalar dependências
npm install

# Rodar servidor de desenvolvimento (HMR ativo)
npm run dev

# Gerar build de produção com pré-renderização estática (SSG)
npm run build

# Pré-visualizar build localmente
npm run preview
```

---

## 🌐 Acesso via Apache (XAMPP)

O site está pronto para ser acessado diretamente pelo navegador através do servidor Apache:
- **Página Inicial:** [http://127.0.0.1/site_memoriarte/site/](http://127.0.0.1/site_memoriarte/site/)
- **Produtos:** [http://127.0.0.1/site_memoriarte/site/produtos.html](http://127.0.0.1/site_memoriarte/site/produtos.html)
- **Blog:** [http://127.0.0.1/site_memoriarte/site/blog](http://127.0.0.1/site_memoriarte/site/blog)
- **Post:** [http://127.0.0.1/site_memoriarte/site/blog/como-criar-album-de-fotos-personalizado](http://127.0.0.1/site_memoriarte/site/blog/como-criar-album-de-fotos-personalizado)

---

## 📱 Configuração do WhatsApp

Para alterar o número de atendimento do WhatsApp:
1. Abra `src/docs/contato.json`.
2. Edite `whatsapp` em `src/docs/contato.json` (DDI + DDD + número, ex.: `5531999999999`).
3. Execute `npm run build` para atualizar os arquivos de produção.

## Componentes HTML compartilhados

As quatro páginas usam `<!-- partial:nome -->`, expandido pelo plugin local
`build/html-partials.js` antes do processamento de assets do Vite. Não há fetch
no navegador: o HTML final já contém os componentes.

Edite em `src/partials/`:
- `head-assets.html`: fontes, favicons e ícones.
- `header.html`: logo, navegação e ações do menu (o JS comum marca a página ativa).
- `footer.html`: rodapé único para todas as páginas.
- `scroll-progress.html`: barra de progresso.

`npm run dev` recarrega as páginas ao alterar um partial. `npm run build` gera
as quatro páginas completas em `dist/`, servidas pelo Apache. Inclusões ausentes
ou circulares interrompem o build com erro. Títulos e descrições SEO continuam
nos HTMLs de cada página. Os backgrounds são importados pelo CSS a partir de
`../assets` (pasta do repositório) e recebem nomes versionados no build.


## Postagens do blog

Cada postagem é um arquivo em `blog/<slug>.md`; o nome do arquivo vira a URL (`/blog/<slug>`):

```
---
titulo: Título do artigo
resumo: Resumo exibido nos cards e na meta description
categoria: Tutoriais
imagem: assets/friends.jpg
tags: álbum, fotos
data: 2026-09-15
leitura_min: 5
destaque: true
---

Parágrafos separados por linha em branco.

1. Linhas iniciadas por "1." viram lista numerada
- Linhas iniciadas por "-" viram lista com marcadores

## Linha iniciada por ## vira subtítulo
```

- Template: `post-template.html` (placeholders documentados no topo do arquivo).
- `npm run build` gera `dist/blog/<slug>.html` para cada post (plugin `memoriarte-posts` em `vite.config.js`); o archive, a home e os relacionados leem os mesmos arquivos.
- Posts são ordenados por `data` (mais recente primeiro); `data_formatada` é calculada.
- `.htaccess`: `/blog/<slug>` serve `dist/blog/<slug>.html`; links antigos `post?slug=x` redirecionam (301) para `/blog/x`; os `.md` não são servidos.

## SEO

- **Domínio:** gere o build com o domínio real para canonicals, Open Graph e sitemap: `SITE_URL=https://www.seudominio.com.br npm run build` (padrão atual: `https://www.memoriarte.com.br`, definido em `build/seo.js`).
- **Páginas principais:** `<title>` e `meta description` ficam no HTML de cada página; o plugin `memoriarte-seo` injeta canonical, robots, Open Graph, Twitter Cards e JSON-LD (LocalBusiness + WebSite na home, ItemList de Product em produtos, Blog no arquivo, BreadcrumbList).
- **Postagens:** `<title>`, descrição, canonical, Open Graph, `BlogPosting` e breadcrumb são gerados de cada `blog/<slug>.md`. Campos opcionais no front-matter: `seo_titulo`, `seo_descricao` e `atualizado` (AAAA-MM-DD, vira `dateModified`). Sem eles, usa título e resumo.
- **Build:** gera `dist/sitemap.xml` (home, produtos, blog e cada post, com `lastmod`) e `dist/robots.txt` apontando para o sitemap.
- **Boas práticas:** título com até ~60 caracteres, descrição entre 120 e 160, um único `<h1>` por página, `alt` nas imagens e a imagem de destaque do post usada no compartilhamento social.

## Contato e dados do site (`src/docs/`)

- `src/docs/contato.json`: WhatsApp, mensagem padrão, e-mail, telefone, endereço, horário e redes sociais (instagram, tiktok, pinterest, facebook, youtube). Campos vazios não aparecem no site (ex.: rede sem URL não gera ícone no rodapé).
- `src/docs/site.json`: nome, domínio (`url`), descrição, idioma, imagem padrão e logo.
- Os HTMLs usam tokens substituídos no `npm run build` e no `npm run dev`: `{{contato.whatsapp_url}}`, `{{contato.whatsapp_link}}` (com mensagem padrão), `{{contato.email}}`, `{{contato.endereco}}`, `{{contato.redes_html}}`, `{{site.url}}` etc. (lista em `build/site-data.js`). Nos posts, `cta_link: whatsapp` aponta para o WhatsApp do contato.
- O mesmo JSON alimenta o JSON-LD (LocalBusiness) e o `llms.txt`.

## sitemap.xml, robots.txt e llms.txt

Gerados automaticamente a cada `npm run build` (em `dist/`) e servidos dinamicamente no `npm run dev`:
- **Páginas:** todo `*.html` da raiz entra sozinho (título e descrição lidos do próprio HTML). Para tirar uma página, use `<meta name="robots" content="noindex">`.
- **Posts:** todo `blog/*.md`. Front-matter opcional por post: `indexar: false` (noindex e fora do sitemap/llms), `sitemap_frequencia`, `sitemap_prioridade`, `atualizado` (lastmod) e `llms` (frase própria para o llms.txt).
- **llms.txt:** resume o site (páginas, produtos com preço, posts e contatos).

## Animações (Aurora)

Usa o [Aurora](https://github.com/zmdy/aurora) (MIT; builds e licença em `src/vendor/aurora/`), iniciado por `src/js/animations.js` em todas as páginas:
- **Hero da home:** Animated Headline do tipo `blur`. A palavra rotativa usa Fraunces e o texto antes/depois segue em Outfit. Para trocar as palavras, edite `data-headline-phrases` (uma por linha, separadas por `&#10;`) e `data-headline-before`/`data-headline-after` no `<span class="hero-headline">` do `index.html`.
- **Títulos** (`.section-title`, `.post-hero-title`): Text `blur-reveal`, palavra a palavra. **Textos de apoio** (`.section-subtitle`, `.hero-desc`, `.post-hero-subtitle`): Text `clip-wrap`. Depois da animação o markup original é restaurado (SEO e acessibilidade).
- **Seções, grades e rodapé:** Animate Children (`fade` com subida suave e entrada em sequência), ao rolar a página.
- Ajustes (efeito, duração, stagger, seletores) ficam no topo de `src/js/animations.js`. Com `prefers-reduced-motion` as animações são desligadas.

> **Velocidade do headline da hero:** `hold` (tempo parada) e `transition` (duração da troca, em ms; `0` = ritmo padrão do efeito) em `initHeroHeadline`, `src/js/animations.js`. O Aurora é atualizado copiando de `docs/` do branch `dev` para `src/vendor/aurora/`.

## Arquivos gratuitos (`/arquivos`)

Página para gráficas e colegas do setor, no mesmo formato do blog: `arquivos.html` (arquivo com filtro por tipo, busca e masonry) + uma página por item em `/arquivos/<slug>`.

- **Cadastro:** um `.md` por arquivo em `arquivos/` (front-matter igual ao do blog). `categoria` é o **tipo de arquivo** usado no filtro (ex.: Gabaritos, Templates, Ilustrações). Campos extras: `formato` (ex.: `PDF, PSD`) e `tamanho` (ex.: `6 MB`).
- **Links de download no corpo do markdown:** `[texto](url)`. Um parágrafo só com um link vira botão de download (`[Baixar PDF](assets/arquivo.pdf)`); links dentro de frases e listas são links normais. Links `https://` abrem em nova aba.
- **Template:** `arquivo-template.html`. O `npm run build` gera `dist/arquivos/<slug>.html` para cada `.md` (e o `npm run dev` renderiza na hora).
- Sitemap, `llms.txt`, SEO e JSON-LD (`CreativeWork`) funcionam como no blog. `indexar: false` mantém o item fora do Google.
- Os 3 arquivos que já estão em `arquivos/` são **exemplos** (com `indexar: false`): troque pelos seus e remova essa linha.
- Menu e rodapé: o item agora é "Arquivos gratuitos" e aponta para `/arquivos`.

## Paginação (blog e arquivos gratuitos)

- **Itens por página:** `paginacao.itens_por_pagina` em `src/docs/site.json` (padrão `10`). Vale para `/blog` e `/arquivos`; abaixo desse total a navegação não aparece.
- No blog a paginação conta a lista do masonry (os 3 destaques aparecem só na página 1, sem filtro). Filtro e busca voltam para a página 1.
- A página atual fica na URL (`?pagina=2`), então dá para compartilhar o link; o HTML gerado no build já traz a primeira página e a navegação.

## Popup de identificação antes do WhatsApp

Os botões de WhatsApp (flutuante, "Fale conosco" do menu lateral e "Continuar pedido" do carrinho) abrem primeiro um popup com **nome**, **WhatsApp** e **tipo de produto**; depois abrem o WhatsApp com a mensagem já preenchida.
- As opções da lista ficam em `src/docs/contato.json` → `formulario_whatsapp.interesses`; `interesse_carrinho` é o texto pré-selecionado no fluxo do carrinho ("Quero comprar esses itens"), que também leva os itens e o total na mensagem.
- Nome e WhatsApp ficam salvos no navegador do visitante para a próxima vez. O código está em `src/js/produtos.js` (`openLeadModal`).

## Popups padronizados

Produto, carrinho e formulário do WhatsApp usam o mesmo módulo (`src/js/modal.js`, `createModal`): mesmo overlay, caixa `.modal-box` (fundo, raio, sombra e animação únicos), botão de fechar no mesmo lugar e as mesmas formas de fechar (X, clique fora e Esc). Tamanhos: `sm` (formulário), `md` (carrinho) e `lg` (produto). Cores e medidas ficam nos tokens `--modal-*` e `--wa-solid` no fim do `style.css`; para criar um popup novo basta chamar `createModal({ id, size, label, html })`.
