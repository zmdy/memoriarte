# Proposta de Novas Páginas — Ateliê Memoriarte

A home2.html agora linka para 8 páginas de produto/B2B que ainda não existem, além de páginas institucionais básicas que faltam no site. Abaixo, a lista completa com prioridade, propósito e conteúdo sugerido para cada uma. Todas devem usar `pagina-interna.html` como base (header com breadcrumb, `.feature-block`, `.info-cards-grid`, `.cta-block` já prontos).

## Prioridade Alta — Produtos já anunciados na home2 (8 páginas)

### 1. fotos-e-quadros.html
**Propósito:** vender Fotos Tradicionais (borda/Full Frame) e Quadros Decorativos em MDF na mesma página, já que são produtos complementares (foto solta vs. foto emoldurada).
**Público:** quem já decidiu revelar fotos e está decidindo o acabamento.
**Seções:** breadcrumb → hero com H1 "Fotos e Quadros" → `.feature-block` 1 (Fotos Tradicionais: borda branca x Full Frame, com exemplos) → `.feature-block.reverse` 2 (Quadros em MDF: tamanhos 10x15/A4, durabilidade) → `.info-cards-grid` comparando os 4 formatos (preço, tamanho, uso ideal) → CTA para o customizador.
**CTA principal:** abrir customizador de fotos tradicionais (reaproveitar modal existente ou linkar para seção `#produtos` da home).
**SEO:** título "Fotos Tradicionais e Quadros Decorativos em MDF | Memoriarte"; keyword primária "quadro decorativo em MDF"; secundárias "foto full frame", "revelação de fotos".

### 2. imas-decorativos.html
**Propósito:** destacar o diferencial 3D (textura/relevo) frente ao ímã tradicional plano, justificando preço mais alto.
**Público:** clientes que já compram ímãs comuns e buscam algo "diferente" para presentear.
**Seções:** hero comparando 3D x tradicional (antes/depois visual) → `.feature-block` explicando o processo de produção → `.info-cards-grid` com casos de uso (geladeira, quadro de recados, presente) → CTA.
**CTA principal:** linkar para o customizador de ímãs com a opção 3D pré-selecionada.
**SEO:** título "Ímãs Decorativos 3D Personalizados | Memoriarte"; keyword "ímã 3D personalizado"; secundária "ímã de geladeira decorativo".

### 3. varal-de-fotos.html
**Propósito:** vender o kit varal + polaroids + fio de fada como produto de decoração de ambiente, não só "porta-retrato".
**Público:** decoração de quarto (o post de blog #6 já criado sobre isso pode linkar direto pra essa página).
**Seções:** hero com foto de ambiente decorado → `.feature-block` "O que vem no kit" (varal, prendedores, fio de fada, quantidade de polaroids) → passo a passo resumido de montagem (reaproveitando o conteúdo do post de blog #6) → `.info-cards-grid` com variações de tamanho/comprimento → CTA.
**CTA principal:** comprar kit (definir quantidade de polaroids inclusas).
**SEO:** título "Varal de Fotos com Fio de Fada | Memoriarte"; keyword "varal de fotos decorativo"; secundária "varal de fotos com luzinha".

### 4. quadro-iluminado.html
**Propósito:** página de maior ticket médio do catálogo B2C — merece a página mais "premium" visualmente, com foco em ambientação (fotos em quarto/sala com luz acesa).
**Público:** presente de alto valor percebido (aniversário, casamento, dia dos namorados).
**Seções:** hero com imagem ambientada (luz acesa, ambiente escuro) → `.feature-block` explicando o mecanismo de luz (USB/pilha, regulagem) → `.feature-block.reverse` com depoimento/testimonial → `.info-cards-grid` de ocasiões de presente → CTA com urgência sazonal (ex: datas comemorativas).
**CTA principal:** comprar/personalizar.
**SEO:** título "Quadro Iluminado com Polaroids | Presente Personalizado"; keyword "quadro iluminado personalizado"; secundária "presente com luz de led personalizado".

### 5. papelaria-personalizada.html
**Propósito:** mostrar a amplitude de customização (cores, datas, textos, emojis) já que é o produto mais "aberto" do catálogo.
**Público:** planners/organização pessoal, também presenteáveis.
**Seções:** hero → `.feature-block` "Personalize do seu jeito" (grid de exemplos de customização) → `.info-cards-grid` com os tipos de papelaria disponíveis → CTA.
**CTA principal:** abrir configurador de papelaria.
**SEO:** título "Papelaria Personalizada | Memoriarte"; keyword "papelaria personalizada"; secundária "planner personalizado".

## Prioridade Alta — Ferramentas B2B (3 páginas)

### 6. kits-digitais.html
**Propósito:** funcionar como uma mini-vitrine/loja dos kits (cada kit é um produto separado), não uma única oferta genérica.
**Público:** donos de ateliê/gráfica que revendem artes digitais.
**Seções:** hero → grid de kits disponíveis (cards com preview, tipo de arte, preço) → `.feature-block` "Por que comprar pronto em vez de criar do zero" (ROI de tempo) → FAQ (licença de uso, formato de arquivo) → CTA.
**CTA principal:** ver kits/comprar.
**SEO:** título "Kits Digitais Prontos para Vender | Memoriarte"; keyword "kit digital para vender"; secundária "artes digitais prontas para revenda". Reaproveitar o post de blog #10 já escrito como base de conteúdo.

### 7. sistema-precificacao.html
**Propósito:** página de "produto SaaS" — precisa comunicar o problema (prejuízo por precificar errado) antes da solução.
**Público:** empreendedores de papelaria/gráfica que não têm controle de custo.
**Seções:** hero com dor específica → `.feature-block` explicando como o sistema calcula (material + tempo + taxas de plataforma) → `.info-cards-grid` com benefícios (margem garantida, menos tempo em planilha) → prints/mockup da interface → CTA de teste.
**CTA principal:** testar o sistema / agendar demonstração.
**SEO:** título "Sistema de Precificação Inteligente para Ateliês | Memoriarte"; keyword "como precificar produtos personalizados"; secundária "calculadora de preço para artesanato". Reaproveitar o post de blog #8.

### 8. sistema-gestao-artes.html
**Propósito:** resolver a dor de aprovação de arte via WhatsApp (bagunça, retrabalho).
**Público:** mesmo público do sistema de precificação — possível cross-sell entre os dois.
**Seções:** hero → `.feature-block` "Do caos do WhatsApp para um fluxo organizado" (antes/depois) → `.info-cards-grid` com funcionalidades (aprovação, histórico, status do pedido) → CTA.
**CTA principal:** conhecer o sistema / agendar demonstração.
**SEO:** título "Sistema de Gerenciamento de Artes para Ateliês | Memoriarte"; keyword "organizar aprovação de arte com cliente"; secundária "sistema de pedidos para ateliê". Reaproveitar o post de blog #9.

## Prioridade Média — Institucionais (3 páginas)

### 9. sobre.html
**Propósito:** dar rosto/história à marca — hoje o manifesto vive só num trecho da home2, merece página própria e linkável (rodapé, menu).
**Conteúdo:** história do ateliê, missão, o que diferencia (B2C + B2B na mesma marca), bastidores/produção.
**SEO:** título "Sobre o Ateliê Memoriarte"; keyword "ateliê de fotos personalizadas".

### 10. contato.html
**Propósito:** canal formal de contato (hoje o site provavelmente só tem WhatsApp/Instagram nos links do rodapé) — importante para SEO local e para leads B2B que preferem formulário/e-mail.
**Conteúdo:** formulário simples (nome, e-mail, assunto, mensagem), links diretos WhatsApp/Instagram/e-mail, horário de atendimento.
**SEO:** título "Contato | Ateliê Memoriarte".

### 11. politica-de-privacidade.html
**Propósito:** obrigatória para conformidade com LGPD, principalmente por coletar dados em formulários (contato, checkout, sistema B2B).
**Conteúdo:** texto padrão de política de privacidade adaptado ao negócio.

## Prioridade Baixa — Opcional

### 12. para-empreendedores.html (hub B2B)
Só faz sentido se a linha B2B crescer para mais de 3 produtos. Por ora, a seção B2B da home2 (`#para-negocio`) já cumpre esse papel de vitrine consolidada — criar um hub separado antes disso seria redundante.

## Resumo de prioridade

| Prioridade | Páginas |
|---|---|
| Alta (bloqueiam links já publicados na home2) | fotos-e-quadros, imas-decorativos, varal-de-fotos, quadro-iluminado, papelaria-personalizada, kits-digitais, sistema-precificacao, sistema-gestao-artes |
| Média | sobre, contato, política-de-privacidade |
| Baixa | para-empreendedores (hub B2B) |

As 8 páginas de prioridade alta devem vir primeiro — são links já ativos e clicáveis na home2 que hoje levam a 404. As institucionais podem seguir depois, sem pressa técnica.
