/**
 * Memoriarte — Preços por quantidade e cupons de desconto
 * Módulo puro: usado no navegador (produtos.js) e no build (vite.config.js).
 *
 * Em produtos.json cada produto tem:
 *   "precos": {
 *     "preco_original": "R$ 38,00",   // preço "de" (riscado), por unidade
 *     "preco_unitario": "R$ 30,00",   // preço de 1 unidade
 *     "1": "R$ 30,00",                // valor TOTAL para exatamente 1 unidade
 *     "2": "R$ 58,00",                // valor TOTAL para exatamente 2 unidades
 *     "3+": "R$ 85,00"                // valor TOTAL de 3 unidades; de 3 em diante mantém essa taxa por unidade
 *   }
 * Valores aceitam número (30) ou texto ("R$ 30,00").
 */

export const brl = valor => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function parsePreco(valor) {
  if (typeof valor === 'number') return valor;
  if (typeof valor !== 'string') return NaN;
  return Number(valor.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.'));
}

export function descontoPct(original, preco) {
  if (!original || !preco || preco >= original) return 0;
  return Math.round((1 - preco / original) * 100);
}

/** Faixas de quantidade ordenadas: [{ qtd, plus, total }] */
function faixas(produto) {
  return Object.entries(produto.precos || {})
    .map(([chave, valor]) => {
      const m = chave.match(/^(\d+)(\+)?$/);
      return m ? { qtd: Number(m[1]), plus: Boolean(m[2]), total: parsePreco(valor) } : null;
    })
    .filter(f => f && f.total > 0)
    .sort((a, b) => a.qtd - b.qtd);
}

/** Total a pagar por `qty` unidades, considerando as faixas cadastradas. */
export function calcularTotal(produto, qty) {
  const unitario = parsePreco(produto.precos?.preco_unitario);
  const original = parsePreco(produto.precos?.preco_original);
  const lista = faixas(produto);

  let total = unitario * qty;
  const exata = lista.find(f => f.qtd === qty);
  if (exata) {
    total = exata.total;
  } else {
    // maior faixa "N+" que já vale para esta quantidade: mantém o valor por unidade da faixa
    const plus = [...lista].reverse().find(f => f.plus && f.qtd <= qty);
    if (plus) total = (plus.total / plus.qtd) * qty;
  }

  const totalOriginal = original ? original * qty : 0;
  return {
    total,
    original: totalOriginal,
    porUnidade: total / qty,
    desconto_pct: descontoPct(totalOriginal, total)
  };
}

/** Preenche os campos derivados (preco, preco_formatado, desconto_badge...) a partir de `precos`. */
export function prepararProduto(produto) {
  const preco = parsePreco(produto.precos?.preco_unitario);
  const original = parsePreco(produto.precos?.preco_original);
  const pct = descontoPct(original, preco);
  return {
    ...produto,
    preco,
    preco_original: original || null,
    preco_formatado: brl(preco),
    preco_original_formatado: original ? brl(original) : '',
    desconto_badge: pct ? `${pct}% OFF` : ''
  };
}

/** Faixas para exibição: [{ rotulo: '2 kits', valor: 'R$ 58,00' }] */
export function faixasParaExibir(produto) {
  const unidade = produto.unidade_label || 'un.';
  return faixas(produto).map(f => ({
    rotulo: `${f.qtd}${f.plus ? '+' : ''} ${produto.unidade_label ? unidade + (f.qtd > 1 || f.plus ? 's' : '') : unidade}`,
    valor: brl(f.total)
  }));
}

// ─── Cupons ────────────────────────────────────────────────────────────────────
/**
 * linhas: [{ id, total }] (total já com preço por quantidade).
 * Cupom: { codigo, tipo: 'percentual'|'fixo', valor, minimo, validade, produtos: [ids], ativo }
 */
export function aplicarCupom(cupons, codigo, linhas, hoje = new Date()) {
  const subtotal = linhas.reduce((acc, l) => acc + l.total, 0);
  const cupom = cupons.find(c => c.codigo.toUpperCase() === String(codigo || '').trim().toUpperCase());

  if (!cupom || cupom.ativo === false) return { ok: false, erro: 'Cupom inválido.' };
  if (cupom.validade && new Date(`${cupom.validade}T23:59:59`) < hoje) return { ok: false, erro: 'Este cupom expirou.' };
  if (cupom.minimo && subtotal < cupom.minimo) {
    return { ok: false, erro: `Cupom válido para pedidos a partir de ${brl(cupom.minimo)}.` };
  }

  const restritos = cupom.produtos || [];
  const elegivel = linhas
    .filter(l => !restritos.length || restritos.includes(l.id))
    .reduce((acc, l) => acc + l.total, 0);
  if (elegivel <= 0) return { ok: false, erro: 'Este cupom não vale para os produtos do carrinho.' };

  const bruto = cupom.tipo === 'percentual' ? (elegivel * cupom.valor) / 100 : cupom.valor;
  const desconto = Math.min(Math.round(bruto * 100) / 100, elegivel);
  return { ok: true, cupom, desconto };
}
