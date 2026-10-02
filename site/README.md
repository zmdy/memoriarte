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
   - Arquivo do blog: `src/data/posts.json`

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
   - **Blog (`blog.html`):** Grid de artigos sobre organização fotográfica, presentes afetivos e dicas de produção.
   - **Single Post (`post.html`):** Leitura de artigo com barra de progresso, formatação editorial, suporte ao parâmetro `?slug=...` e artigos relacionados.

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
- **Blog:** [http://127.0.0.1/site_memoriarte/site/blog.html](http://127.0.0.1/site_memoriarte/site/blog.html)
- **Post:** [http://127.0.0.1/site_memoriarte/site/post.html?slug=como-criar-album-de-fotos-personalizado](http://127.0.0.1/site_memoriarte/site/post.html?slug=como-criar-album-de-fotos-personalizado)

---

## 📱 Configuração do WhatsApp

Para alterar o número de atendimento do WhatsApp:
1. Abra `src/js/produtos.js`.
2. Altere a constante `WHATSAPP_NUMBER`:
   ```javascript
   const WHATSAPP_NUMBER = '5531999999999'; // Seu DDI + DDD + Número
   ```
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
