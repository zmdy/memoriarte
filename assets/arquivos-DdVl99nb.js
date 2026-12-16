import{i as v,a as f,b as q,c as b,u as _,d as x,e as P,f as h,g as A}from"./produtos-D6WrZcZl.js";import{i as G}from"./faq-XUZwRihx.js";import{s as S,p as D,i as k,a as j,b as B,c as M,d as y,e as F,f as T,g as V}from"./pagination-DSPz5Gkd.js";const w=`---\r
titulo: Gabarito para revelação de polaroids 10x15\r
resumo: Gabarito pronto para posicionar até 4 fotos polaroid por folha 10x15, com margens e sangria já configuradas.\r
categoria: Gabaritos\r
imagem: assets/couple.jpg\r
tags: polaroid, gabarito, revelação, gráfica\r
data: 2026-10-01\r
formato: PDF, PSD\r
tamanho: 6 MB\r
indexar: false\r
titulo_destaque: polaroids 10x15\r
seo_titulo: Gabarito de Polaroid 10x15 Grátis para Gráficas | Memoriarte\r
seo_descricao: Baixe grátis o gabarito de polaroid 10x15 com sangria e margens prontas para gráficas e ateliês de revelação fotográfica.\r
cta_eyebrow: Arquivos gratuitos\r
cta_titulo: Sua produção *mais rápida* e profissional.\r
cta_texto: Veja outros gabaritos e templates gratuitos e acelere o seu fluxo de trabalho.\r
cta_botao: Ver todos os arquivos\r
cta_link: arquivos\r
cta_icone: ai ai-image\r
---\r
\r
*Arquivo de exemplo: troque este texto, a imagem e o link de download pelos do seu arquivo.*\r
\r
Gabarito para posicionar até quatro fotos polaroid por folha 10x15, com sangria de 3 mm, marcas de corte e área segura já configuradas. Funciona em Photoshop e também em qualquer editor que abra PDF.\r
\r
## O que vem no pacote\r
\r
- Gabarito em PSD com camadas nomeadas\r
- PDF com marcas de corte para impressão direta\r
- Guia rápido de uso (no próprio arquivo)\r
\r
## Como usar\r
\r
1. Baixe o arquivo e abra o PSD\r
2. Arraste as fotos para as molduras indicadas\r
3. Exporte em PDF com as marcas de corte\r
\r
[Baixar gabarito (PSD + PDF)](#)\r
\r
Uso livre em trabalhos de clientes. Pedimos apenas que não revenda o arquivo.\r
`,C=`---\r
titulo: Kit de ilustrações afetivas em PNG e SVG\r
resumo: Coleção de ilustrações em traço manual para decorar álbuns, journals e cartões. PNG com fundo transparente e SVG vetorial.\r
categoria: Ilustrações\r
imagem: assets/sunset.jpg\r
tags: ilustração, png, svg, journal\r
data: 2026-09-05\r
formato: PNG, SVG\r
tamanho: 14 MB\r
indexar: false\r
titulo_destaque: ilustrações afetivas\r
cta_eyebrow: Arquivos gratuitos\r
cta_titulo: Ilustrações *para criar* com carinho.\r
cta_texto: Baixe outros kits e use nos seus álbuns, journals e peças personalizadas.\r
cta_botao: Ver todos os arquivos\r
cta_link: arquivos\r
cta_icone: ai ai-image\r
---\r
\r
*Arquivo de exemplo: troque este texto, a imagem e o link de download pelos do seu arquivo.*\r
\r
Mais de 40 ilustrações em traço manual — flores, molduras, setas e detalhes — para aplicar em álbuns, journals, cartões e embalagens.\r
\r
## Incluído\r
\r
- 40 ilustrações em PNG com fundo transparente (3000 px)\r
- Versão vetorial em SVG\r
- Arquivo com a paleta de cores sugerida\r
\r
[Baixar kit completo](#)\r
`,L=`---\r
titulo: Template de foto-ímã 5x5 cm para impressão\r
resumo: Template de foto-ímã quadrado 5x5 cm com 12 posições por folha A4, pronto para encaixar as fotos e imprimir.\r
categoria: Templates\r
imagem: assets/pet.jpg\r
tags: foto-ímã, template, 5x5, gráfica\r
data: 2026-09-20\r
formato: PSD, AI\r
tamanho: 9 MB\r
indexar: false\r
titulo_destaque: 5x5 cm\r
cta_eyebrow: Arquivos gratuitos\r
cta_titulo: Mais arquivos *para o seu ateliê.*\r
cta_texto: Gabaritos e templates gratuitos para produzir foto-ímãs, polaroids e álbuns.\r
cta_botao: Ver todos os arquivos\r
cta_link: arquivos\r
cta_icone: ai ai-image\r
---\r
\r
*Arquivo de exemplo: troque este texto, a imagem e o link de download pelos do seu arquivo.*\r
\r
Template com 12 foto-ímãs de 5x5 cm por folha A4, com sangria e guias de corte. Ideal para quem produz ímãs de geladeira em pequena escala.\r
\r
## Detalhes técnicos\r
\r
- Resolução: 300 dpi\r
- Cor: RGB (converta para CMYK se a sua gráfica preferir)\r
- Sangria: 2 mm\r
\r
[Baixar template (PSD)](#)\r
\r
[Baixar template (AI)](#)\r
`,N=Object.assign({"../../arquivos/gabarito-polaroid-10x15.md":w,"../../arquivos/kit-ilustracoes-memorias.md":C,"../../arquivos/template-foto-imas-5x5.md":L}),m=S(Object.entries(N).map(([o,n])=>D(n,o.split("/").pop().replace(/\.md$/,"")))),d=o=>o.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");function z(){const o=document.querySelector("#arquivos-filters"),n=document.querySelector("#arquivos-search"),l=document.querySelector("#arquivos-grid"),p=document.querySelector("#arquivos-empty"),i=document.querySelector("#arquivos-pagination");if(!l)return;const g=k(V),a={categoria:"Todos",termo:"",pagina:j()};function u(e=!1){const r=d(a.termo),c=m.filter(t=>(a.categoria==="Todos"||t.categoria===a.categoria)&&(!r||d([t.titulo,t.resumo,t.categoria,t.formato,...t.tags].join(" ")).includes(r))),s=T(c,a.pagina,g);a.pagina=s.pagina,l.innerHTML=s.itens.map(B).join(""),i&&(i.innerHTML=M(s.totalPaginas,s.pagina)),y(s.pagina),e&&(o.closest(".blog-toolbar")||l).scrollIntoView({behavior:"smooth",block:"start"}),p.hidden=c.length>0,o.innerHTML=F(m,a.categoria)}o.addEventListener("click",e=>{const r=e.target.closest("[data-categoria]");r&&(a.categoria=r.dataset.categoria,a.pagina=1,u())}),n.addEventListener("input",()=>{a.termo=n.value.trim(),a.pagina=1,u()}),i==null||i.addEventListener("click",e=>{const r=e.target.closest("[data-pagina]");r&&(e.preventDefault(),a.pagina=Number(r.dataset.pagina),u(!0))}),u()}v();f();q();b();G();_();x();P();z();requestAnimationFrame(()=>h());A();
