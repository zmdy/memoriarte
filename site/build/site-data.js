import fs from 'node:fs';
import { resolve } from 'node:path';

/**
 * Dados do site mantidos em src/docs/*.json:
 *   site.json    → nome, domínio (url), descrição, imagem padrão
 *   contato.json → WhatsApp, e-mail, endereço e redes sociais
 * Os HTMLs usam tokens como {{contato.whatsapp_url}}; o build e o `npm run dev` os substituem.
 */
export const DOCS_DIR = resolve(process.cwd(), 'src', 'docs');

const ler = nome => JSON.parse(fs.readFileSync(resolve(DOCS_DIR, nome), 'utf8'));

export const loadSite = () => {
  const site = ler('site.json');
  return { ...site, url: (process.env.SITE_URL || site.url).replace(/\/+$/, '') };
};
export const loadContato = () => ler('contato.json');

const esc = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const whatsappUrl = (contato, mensagem = '') =>
  `https://wa.me/${contato.whatsapp}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ''}`;

export const enderecoTexto = c => [c.endereco.cidade, c.endereco.estado].filter(Boolean).join(' - ');

const REDES = {
  instagram: ['Instagram', 'fa-brands fa-instagram'],
  tiktok: ['TikTok', 'fa-brands fa-tiktok'],
  pinterest: ['Pinterest', 'fa-brands fa-pinterest'],
  facebook: ['Facebook', 'fa-brands fa-facebook'],
  youtube: ['YouTube', 'fa-brands fa-youtube']
};

/** Links de redes sociais preenchidas (+ WhatsApp), prontos para o rodapé. */
export function redesHtml(contato) {
  const links = Object.entries(REDES)
    .filter(([chave]) => contato.redes?.[chave])
    .map(([chave, [nome, icone]]) =>
      `<a href="${esc(contato.redes[chave])}" class="social-icon" aria-label="${nome}" target="_blank" rel="noopener noreferrer"><i class="${icone}"></i></a>`);
  links.push(`<a href="${esc(whatsappUrl(contato))}" class="social-icon" aria-label="WhatsApp" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp"></i></a>`);
  return links.join('\n            ');
}

/** Tokens disponíveis nos HTMLs: {{contato.x}} e {{site.x}}. */
export function tokens() {
  const contato = loadContato();
  const site = loadSite();
  const mapa = {
    'site.nome': site.nome,
    'site.url': site.url,
    'site.descricao': site.descricao,
    'contato.nome': contato.nome,
    'contato.whatsapp': contato.whatsapp,
    'contato.whatsapp_url': whatsappUrl(contato),
    'contato.whatsapp_link': whatsappUrl(contato, contato.whatsapp_mensagem),
    'contato.email': contato.email,
    'contato.telefone': contato.telefone,
    'contato.cidade': contato.endereco.cidade,
    'contato.estado': contato.endereco.estado,
    'contato.endereco': enderecoTexto(contato),
    'contato.horario': contato.horario_atendimento,
    'contato.email_item': contato.email
      ? `<li><a href="mailto:${esc(contato.email)}"><i class="fa-regular fa-envelope"></i> ${esc(contato.email)}</a></li>`
      : '',
    'contato.redes_html': redesHtml(contato)
  };
  for (const [rede, url] of Object.entries(contato.redes || {})) mapa[`contato.${rede}`] = url;
  return mapa;
}

/** Substitui {{contato.*}} e {{site.*}}; tokens desconhecidos geram erro de build. */
export function aplicarTokens(html) {
  const mapa = tokens();
  return html.replace(/\{\{((?:contato|site)\.[a-z_]+)\}\}/g, (m, chave) => {
    if (!(chave in mapa)) throw new Error(`Token desconhecido: ${m} (veja build/site-data.js)`);
    return mapa[chave];
  });
}
