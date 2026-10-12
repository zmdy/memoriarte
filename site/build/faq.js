/**
 * Memoriarte — Componente FAQ
 * As perguntas ficam em src/data/faq.json, uma lista por grupo (sobre, produtos, arquivos).
 * Em qualquer HTML, o marcador <!-- faq:grupo --> é trocado pelo bloco completo da seção.
 * O comportamento (uma aberta por vez + transição) está em src/js/faq.js e o estilo em style.css.
 * O JSON-LD FAQPage é gerado do HTML final por faqSchemaFromHtml (build/seo.js).
 */
import fs from 'node:fs';
import { resolve } from 'node:path';

const escapeAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export function faqDataFile(srcDirectory) {
  return resolve(srcDirectory, 'data/faq.json');
}

export function renderFaq(grupo, dataFile) {
  const dados = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const g = dados[grupo];
  if (!g) throw new Error(`FAQ sem grupo "${grupo}" em src/data/faq.json`);
  const itens = g.itens.map((item, i) => `        <details class="faq-item"${i === 0 ? ' open' : ''}>
          <summary class="faq-question">${item.p}</summary>
          <div class="faq-answer"><p>${item.r}</p></div>
        </details>`).join('\n');

  return `<section class="section-py faq-section" id="perguntas-frequentes" aria-label="${escapeAttr(g.rotulo)}">
      <div class="container" style="max-width: 860px;">
        <div class="products-header">
          <p class="tag-pill tag-pill--blue reveal"><i class="fa-regular fa-comments" aria-hidden="true"></i> ${g.rotulo}</p>
          <h2 class="section-title reveal" style="margin-top: 12px;">
            ${g.titulo}
          </h2>
        </div>

        <div class="faq-list">
${itens}
        </div>
      </div>
    </section>`;
}
