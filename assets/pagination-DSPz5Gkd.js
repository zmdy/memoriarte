const m=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];function g(a){const[e,t,r]=a.split("-").map(Number);return`${r} de ${m[t-1]} de ${e}`}function b(a,e){const r=a.replace(/^﻿/,"").replace(/\r\n/g,`
`).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);if(!r)throw new Error(`Post "${e}": front-matter ausente`);const i={};for(const o of r[1].split(`
`)){const l=o.indexOf(":");l>0&&(i[o.slice(0,l).trim()]=o.slice(l+1).trim())}for(const o of["titulo","resumo","categoria","data"])if(!i[o])throw new Error(`Post "${e}": campo "${o}" obrigatório`);const s=r[2].trim(),n=s.split(/\s+/).length;return{slug:e,titulo:i.titulo,resumo:i.resumo,conteudo:s,categoria:i.categoria,imagem:i.imagem||"",tags:(i.tags||"").split(",").map(o=>o.trim()).filter(Boolean),data:i.data,data_formatada:g(i.data),leitura_min:Number(i.leitura_min)||Math.max(1,Math.ceil(n/200)),formato:i.formato||"",tamanho:i.tamanho||"",titulo_destaque:i.titulo_destaque||"",seo_titulo:i.seo_titulo||"",seo_descricao:i.seo_descricao||"",atualizado:i.atualizado||"",indexar:i.indexar!=="false",sitemap_frequencia:i.sitemap_frequencia||"",sitemap_prioridade:Number(i.sitemap_prioridade)||0,llms:i.llms||"",destaque:i.destaque==="true",cta:{eyebrow:i.cta_eyebrow||"Ateliê Memoriarte",titulo:i.cta_titulo||"Suas memórias merecem um *lugar especial.*",texto:i.cta_texto||"Dê vida às fotografias do seu celular com peças artesanais feitas para a sua casa.",botao:i.cta_botao||"Ver nossos produtos",link:i.cta_link||"produtos",icone:i.cta_icone||"ai ai-image"}}}function $(a){return[...a].sort((e,t)=>t.data.localeCompare(e.data))}const c=a=>a.imagem?`<img src="${a.imagem}" alt="${a.titulo}" loading="lazy">`:"",u=a=>`
  <span><i class="ai ai-clock" aria-hidden="true"></i> ${a.leitura_min} min de leitura</span>
  <span><i class="ai ai-calendar" aria-hidden="true"></i> <time datetime="${a.data}">${a.data_formatada}</time></span>`;function d(a,e){return`
    <a class="feature-card${e?" feature-card--lg":""}" href="blog/${a.slug}">
      ${c(a)}
      <div class="feature-card-body">
        <span class="blog-pill">${a.categoria}</span>
        <h3 class="feature-card-title">${a.titulo}</h3>
        ${e?`<p class="feature-card-excerpt">${a.resumo}</p>
        <span class="feature-card-more">Ler artigo <i class="ai ai-arrow-right" aria-hidden="true"></i></span>`:`<div class="feature-card-meta">${u(a)}</div>`}
      </div>
    </a>`}function v(a){if(!a.length)return"";const[e,...t]=a.slice(0,3);return`
    <div class="blog-featured${t.length?"":" blog-featured--single"}">
      ${d(e,!0)}
      ${t.length?`<div class="blog-featured-side">${t.map(r=>d(r,!1)).join("")}</div>`:""}
    </div>`}function _(a){return`
    <article class="blog-card">
      <a class="blog-card-img" href="blog/${a.slug}" tabindex="-1" aria-hidden="true">
        ${c(a)}
        <span class="blog-pill">${a.categoria}</span>
      </a>
      <div class="blog-card-body">
        <h3 class="blog-card-title"><a href="blog/${a.slug}">${a.titulo}</a></h3>
        <div class="blog-card-meta">${u(a)}</div>
      </div>
    </article>`}function w(a){const e=a.formato?`<span><i class="ai ai-file" aria-hidden="true"></i> ${a.formato}</span>`:"";return`
    <article class="blog-card arquivo-card">
      <a class="blog-card-img" href="arquivos/${a.slug}" tabindex="-1" aria-hidden="true">
        ${c(a)}
        <span class="blog-pill">${a.categoria}</span>
      </a>
      <div class="blog-card-body">
        <h3 class="blog-card-title"><a href="arquivos/${a.slug}">${a.titulo}</a></h3>
        <p class="blog-card-excerpt">${a.resumo}</p>
        <div class="blog-card-meta">${e}<span><i class="ai ai-calendar" aria-hidden="true"></i> <time datetime="${a.data}">${a.data_formatada}</time></span></div>
      </div>
    </article>`}function x(a,e="Todos"){return["Todos",...new Set(a.map(r=>r.categoria))].map(r=>`<button type="button" class="blog-filter${r===e?" is-active":""}" data-categoria="${r}" aria-pressed="${r===e}">${r}</button>`).join("")}const f={itens_por_pagina:10},P={paginacao:f},p=10;function q(a){var t;const e=Number((t=a==null?void 0:a.paginacao)==null?void 0:t.itens_por_pagina);return Number.isFinite(e)&&e>=1?Math.floor(e):p}function M(a,e,t){const r=Math.max(1,Math.ceil(a.length/t)),i=Math.min(Math.max(1,Math.floor(e)||1),r),s=(i-1)*t;return{itens:a.slice(s,s+t),pagina:i,totalPaginas:r}}function h(a,e){if(e<=7)return Array.from({length:e},(s,n)=>n+1);const t=new Set([1,e,a-1,a,a+1]);a<=3&&[2,3,4].forEach(s=>t.add(s)),a>=e-2&&[e-3,e-2,e-1].forEach(s=>t.add(s));const r=[...t].filter(s=>s>=1&&s<=e).sort((s,n)=>s-n),i=[];return r.forEach((s,n)=>{n&&s-r[n-1]>1&&i.push(null),i.push(s)}),i}function S(a,e){if(a<=1)return"";const t=(i,s,n="",o="")=>`<li><a class="pagination-link${n}" href="${i===1?"?":"?pagina="+i}" data-pagina="${i}"${o}>${s}</a></li>`,r=[];return r.push(e>1?t(e-1,'<i class="ai ai-chevron-left" aria-hidden="true"></i>'," pagination-nav",' aria-label="Página anterior"'):'<li><span class="pagination-link pagination-nav is-disabled" aria-hidden="true"><i class="ai ai-chevron-left"></i></span></li>'),h(e,a).forEach(i=>{i===null?r.push('<li><span class="pagination-gap" aria-hidden="true">…</span></li>'):i===e?r.push(`<li><span class="pagination-link is-active" aria-current="page">${i}</span></li>`):r.push(t(i,i,"",` aria-label="Página ${i}"`))}),r.push(e<a?t(e+1,'<i class="ai ai-chevron-right" aria-hidden="true"></i>'," pagination-nav",' aria-label="Próxima página"'):'<li><span class="pagination-link pagination-nav is-disabled" aria-hidden="true"><i class="ai ai-chevron-right"></i></span></li>'),`<nav aria-label="Paginação"><ul class="pagination-list">${r.join("")}</ul></nav>`}const y=()=>Number(new URLSearchParams(window.location.search).get("pagina"))||1;function E(a){const e=new URL(window.location.href);a>1?e.searchParams.set("pagina",a):e.searchParams.delete("pagina"),window.history.replaceState(null,"",e)}export{y as a,w as b,S as c,E as d,x as e,M as f,P as g,v as h,q as i,_ as j,b as p,$ as s};
