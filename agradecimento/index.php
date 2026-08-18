<?php
/**
 * Página de agradecimento — recebe DOIS parâmetros na URL:
 *
 *   ?pedido=XXX&tipo=fotoima
 *
 * "pedido" é uma string em base64 (URL-safe ou padrão) com os campos
 * abaixo, separados por "|" (pipe):
 *
 *   nome do cliente | id do pedido | cor do envelope
 *
 * "tipo" vem solto na URL (fora do base64) e aceita, por enquanto:
 *   - "fotoima"        → kit de revelação de fotos / fotoímãs
 *   - "ima_decorativo" → kit de ímãs decorativos 3D
 * Se "tipo" não for informado (ou vier com um valor desconhecido), a página
 * assume "fotoima" como padrão.
 *
 * "cor do envelope" vem no mesmo formato usado pelo Shopee Envelope Maker
 * (ver colorPlainLabel() em envelope-renderer.js): um hex sólido em
 * maiúsculas com "#" (ex.: "#C97C54") ou dois hex separados por "-", sem "#"
 * (ex.: "C97C54-0AD9FF"), representando um gradiente. Usamos essa cor só
 * como um toque de identidade visual (acento) nesta página — nunca como
 * plano de fundo inteiro, pra não comprometer a legibilidade.
 */

// ==========================================================================
// CONFIGURAÇÃO — edite os valores abaixo conforme necessário
// ==========================================================================

// Número de WhatsApp que recebe o clique do botão "Falar no WhatsApp"
// (formato internacional, só dígitos: código do país + DDD + número).
$CONFIG_WHATSAPP_NUMERO = '5511999999999';

// Links das redes sociais exibidos nesta página.
$CONFIG_INSTAGRAM_URL = 'https://instagram.com/memoriarte.design';
$CONFIG_TIKTOK_URL    = 'https://tiktok.com/@memoriarte.design';
$CONFIG_PINTEREST_URL = 'https://pinterest.com/memoriartedesign';

// Cupom de desconto pra próxima compra — troque o código e o texto do
// desconto quando quiser rodar uma campanha diferente. A validade exibida é
// calculada automaticamente como o último dia do mês atual (ver mais abaixo),
// então não precisa mexer em datas aqui.
$CONFIG_CUPOM_CODIGO   = 'OBRIGADO10';
$CONFIG_CUPOM_DESCONTO = '10% OFF';

// ==========================================================================
// DECODIFICAÇÃO DO PARÂMETRO "pedido"
// ==========================================================================

$nomeCliente = '';
$idPedido = '';
$corEnvelopeRaw = '';
$erro = null;

if (isset($_GET['pedido']) && $_GET['pedido'] !== '') {
    $token = $_GET['pedido'];

    // Normaliza o base64 antes de decodificar: aceita tanto o alfabeto
    // padrão quanto o "URL-safe" (- e _ no lugar de + e /), e recompõe o
    // padding (=) caso tenha sido removido ao montar a URL.
    $normalizado = strtr($token, '-_', '+/');
    $restoPadding = strlen($normalizado) % 4;
    if ($restoPadding > 0) {
        $normalizado .= str_repeat('=', 4 - $restoPadding);
    }

    $decodificado = base64_decode($normalizado, true);

    if ($decodificado === false) {
        $erro = 'Não foi possível decodificar as informações do pedido. Verifique se o link está completo e correto.';
    } else {
        $partes = explode('|', $decodificado);
        $nomeCliente    = isset($partes[0]) ? trim($partes[0]) : '';
        $idPedido       = isset($partes[1]) ? trim($partes[1]) : '';
        $corEnvelopeRaw = isset($partes[2]) ? trim($partes[2]) : '';

        if ($nomeCliente === '') {
            $erro = 'As informações do pedido vieram incompletas.';
        }
    }
} else {
    $erro = 'Nenhum pedido foi informado na URL (parâmetro "pedido" ausente).';
}

// "tipo" é um parâmetro solto na URL (não faz parte do base64 de "pedido").
// Qualquer valor fora da lista conhecida (ou ausente) cai em "fotoima".
$tipoProduto = isset($_GET['tipo']) ? trim((string) $_GET['tipo']) : '';

// ==========================================================================
// LOG DE ACESSOS — grava CADA visita (com pedido válido ou não) num arquivo
// .txt em /agradecimento/logs, um arquivo novo por semana (ex.:
// "acessos_2026-W34.txt", semana ISO de segunda a domingo). Cada linha traz
// id do pedido, data E hora, IP e navegador (user agent) de quem acessou.
//
// É best-effort: se a pasta não existir e não puder ser criada, ou não tiver
// permissão de escrita, a página continua funcionando normalmente sem
// quebrar (nunca deixamos um problema de log derrubar a página do cliente).
// ==========================================================================
function registrarAcessoNoLog($idPedidoAcesso) {
    $pastaLogs = __DIR__ . '/logs';

    if (!is_dir($pastaLogs)) {
        @mkdir($pastaLogs, 0755, true);
    }
    if (!is_dir($pastaLogs) || !is_writable($pastaLogs)) {
        return;
    }

    // Protege a pasta de logs de acesso direto pelo navegador (os arquivos
    // .txt guardam IP e outras informações de quem acessou a página).
    $htaccess = $pastaLogs . '/.htaccess';
    if (!file_exists($htaccess)) {
        @file_put_contents(
            $htaccess,
            "<IfModule mod_authz_core.c>\n    Require all denied\n</IfModule>\n" .
            "<IfModule !mod_authz_core.c>\n    Order deny,allow\n    Deny from all\n</IfModule>\n"
        );
    }

    $agora = new DateTime('now');
    // Nome do arquivo por semana ISO (segunda a domingo) — ex.: acessos_2026-W34.txt
    $nomeArquivo = 'acessos_' . $agora->format('o-\WW') . '.txt';
    $caminhoArquivo = $pastaLogs . '/' . $nomeArquivo;

    // X-Forwarded-For pode vir com uma cadeia de IPs (proxy/CDN na frente do
    // servidor) — o primeiro da lista é o do visitante original.
    $ipBruto = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
    $ip = trim(explode(',', $ipBruto)[0]);
    if ($ip === '') {
        $ip = 'desconhecido';
    }

    $userAgent = $_SERVER['HTTP_USER_AGENT'] ?? 'desconhecido';
    $idCliente = $idPedidoAcesso !== '' ? $idPedidoAcesso : 'sem-id';

    // Data E hora completas (Y-m-d H:i:s) em cada linha do log.
    $linha = sprintf(
        "[%s] id_cliente=%s ip=%s browser=%s\n",
        $agora->format('Y-m-d H:i:s'),
        $idCliente,
        $ip,
        $userAgent
    );

    $arquivo = @fopen($caminhoArquivo, 'a');
    if ($arquivo !== false) {
        if (flock($arquivo, LOCK_EX)) {
            fwrite($arquivo, $linha);
            flock($arquivo, LOCK_UN);
        }
        fclose($arquivo);
    }
}

registrarAcessoNoLog($idPedido);

/** Escapa valores pra exibição segura em HTML. */
function h($valor) {
    return htmlspecialchars((string) $valor, ENT_QUOTES, 'UTF-8');
}

/**
 * Primeiro nome do cliente, pra saudações mais próximas ("Olá, Maria!" em
 * vez do nome completo em blocos de texto corrido).
 */
function primeiroNome($nomeCompleto) {
    $partes = preg_split('/\s+/', trim((string) $nomeCompleto));
    return $partes[0] !== '' ? $partes[0] : (string) $nomeCompleto;
}

/**
 * Valida e normaliza a cor do envelope recebida na URL pro formato usado
 * nesta página (uma cor sólida em CSS, ou um gradiente entre duas cores).
 * Qualquer coisa fora do padrão esperado (hex de 3 ou 6 dígitos, sozinho ou
 * em par separado por "-") é ignorada e cai no acento padrão da marca — a
 * validação é rígida de propósito, já que esse valor entra direto no CSS da
 * página.
 */
function corEnvelopeParaCss($raw, $corPadrao = '#c97c54') {
    $raw = trim((string) $raw);
    if ($raw === '') {
        return ['tipo' => 'solid', 'css' => $corPadrao, 'from' => $corPadrao, 'to' => $corPadrao];
    }

    $hexPattern = '/^#?[0-9A-Fa-f]{3}$|^#?[0-9A-Fa-f]{6}$/';

    if (strpos($raw, '-') !== false) {
        $lados = explode('-', $raw, 2);
        $de = trim($lados[0]);
        $para = trim($lados[1]);
        if (preg_match($hexPattern, $de) && preg_match($hexPattern, $para)) {
            $de = '#' . ltrim($de, '#');
            $para = '#' . ltrim($para, '#');
            return [
                'tipo' => 'gradient',
                'css' => "linear-gradient(135deg, {$de}, {$para})",
                'from' => $de,
                'to' => $para,
            ];
        }
        return ['tipo' => 'solid', 'css' => $corPadrao, 'from' => $corPadrao, 'to' => $corPadrao];
    }

    if (preg_match($hexPattern, $raw)) {
        $solido = '#' . ltrim($raw, '#');
        return ['tipo' => 'solid', 'css' => $solido, 'from' => $solido, 'to' => $solido];
    }

    return ['tipo' => 'solid', 'css' => $corPadrao, 'from' => $corPadrao, 'to' => $corPadrao];
}

$corEnvelope = corEnvelopeParaCss($corEnvelopeRaw);

/**
 * Converte um hex (#RGB ou #RRGGBB) em "r, g, b" pra montar rgba() em CSS —
 * usado pra criar versões translúcidas ("soft") da cor do envelope em vários
 * pontos da página (ícones, brilhos de fundo, bordas), sem precisar de
 * color-mix()/suporte de navegador mais recente.
 */
function hexParaRgbComponentes($hex) {
    $hex = ltrim((string) $hex, '#');
    if (strlen($hex) === 3) {
        $hex = $hex[0] . $hex[0] . $hex[1] . $hex[1] . $hex[2] . $hex[2];
    }
    if (!preg_match('/^[0-9A-Fa-f]{6}$/', $hex)) {
        $hex = 'c97c54'; // acento padrão da marca, se algo inesperado chegar aqui
    }
    return implode(', ', [
        hexdec(substr($hex, 0, 2)),
        hexdec(substr($hex, 2, 2)),
        hexdec(substr($hex, 4, 2)),
    ]);
}

function corEnvelopeRgba($hex, $alpha) {
    return 'rgba(' . hexParaRgbComponentes($hex) . ', ' . $alpha . ')';
}

$corEnvelopeRgbComponentes = hexParaRgbComponentes($corEnvelope['from']);

// ==========================================================================
// TEXTOS POR TIPO DE PRODUTO (com variações, cicladas por pedido)
// ==========================================================================
// Cada tipo tem um pequeno banco de variações (introdução + 3 blocos de
// cuidado). A variação exibida é escolhida de forma determinística a partir
// do id do pedido — assim o mesmo link sempre mostra o mesmo texto (em vez
// de mudar a cada visita), mas pedidos diferentes tendem a ver textos
// diferentes.

$textosFotoima = [
    [
        'intro' => 'Suas fotos agora ganharam vida e dá para pegar nelas! Para que as suas lembranças continuem lindas e coloridas por muitos e muitos anos, veja três regrinhas simples de amor:',
        'cards' => [
            [
                'icone' => 'fa-solid fa-sun',
                'titulo' => 'Proteja do sol e da umidade',
                'texto' => 'O sol fica lindo nas fotos, mas no papel ele pode apagar o brilho das cores com o tempo. Guarde e coloque suas peças em um cantinho seco e longe do sol direto.',
            ],
            [
                'icone' => 'fa-solid fa-box-open',
                'titulo' => 'Amor em cada detalhe',
                'texto' => 'Sua encomenda foi cortada e embalada com todo o carinho do mundo. Se algo não chegar perfeito, fale com a gente que fazemos questão de arrumar na hora!',
            ],
            [
                'icone' => 'fa-brands fa-instagram',
                'titulo' => 'Mostre para o mundo',
                'texto' => 'A gente ama ver onde as suas memórias vão morar! Tire uma foto do seu cantinho, marque o Ateliê Memoriarte no Instagram e espalhe esse afeto por aí.',
            ],
        ],
    ],
    [
        'intro' => 'Sua história saiu da tela e virou um chamego de verdade! Peças feitas à mão pedem apenas um carinho simples para durarem a vida inteira.',
        'cards' => [
            [
                'icone' => 'fa-solid fa-droplet-slash',
                'titulo' => 'Carinho com o seu papel',
                'texto' => 'Procure colocar suas fotos e ímãs em um ambiente bem arejado. Evite paredes úmidas ou locais onde bata muito sol no dia a dia.',
            ],
            [
                'icone' => 'fa-solid fa-headset',
                'titulo' => 'Gente cuidando de gente',
                'texto' => 'Por trás do seu pacote, existem pessoas de verdade que cuidaram de cada pedacinho. Precisou de ajuda? Nosso atendimento está sempre de portas abertas!',
            ],
            [
                'icone' => 'fa-solid fa-camera',
                'titulo' => 'Seu lar com a sua cara',
                'texto' => 'Na geladeira, no painel do quarto ou no cantinho do café: poste uma foto do seu kit e inspire outras pessoas a tirarem suas fotos da tela!',
            ],
        ],
    ],
    [
        'intro' => 'O que antes vivia preso no celular, agora traz aconchego para a sua casa. Para guardar esse momento para sempre, guarde essas dicas rápidas:',
        'cards' => [
            [
                'icone' => 'fa-solid fa-sun',
                'titulo' => 'Cores vivas por mais tempo',
                'texto' => 'Para proteger suas fotos, evite molhar o papel e proteja-o do calor excessivo. Assim, o brilho de hoje continua o mesmo daqui a muitos anos.',
            ],
            [
                'icone' => 'fa-regular fa-heart',
                'titulo' => 'Feito com o coração',
                'texto' => 'Aqui no ateliê, cada pedido é único. Se você não ficou 100% feliz com a sua encomenda, nos avise na hora para deixarmos tudo do jeitinho que você sonhou.',
            ],
            [
                'icone' => 'fa-solid fa-gift',
                'titulo' => 'Divida essa alegria',
                'texto' => 'Grave o momento de abrir a caixinha ou tire uma foto bem bonita do seu kit. Vamos adorar ver e repostar no nosso perfil!',
            ],
        ],
    ],
];

$textosImaDecorativo = [
    [
        'intro' => 'Esperamos de coração que você ame o seu novo kit de Ímãs Decorativos tanto quanto a gente amou fazer! Cada pecinha foi produzida à mão para deixar o seu cantinho ainda mais aconchegante.',
        'cards' => [
            [
                'icone' => 'fa-solid fa-images',
                'titulo' => 'Suas fotos também fora da tela',
                'texto' => 'Sabia que além de decorar, a gente também transforma as fotos do seu celular em lembranças de papel e fotoímãs cheios de afeto? Dá para juntar tudo no seu espaço!',
            ],
            [
                'icone' => 'fa-solid fa-shapes',
                'titulo' => 'Monte do seu jeito',
                'texto' => 'Experimente colocar seus ímãs novos perto de fotos especiais da família e de viagens. Essa mistura deixa a decoração leve, alegre e cheia de significado.',
            ],
            [
                'icone' => 'fa-solid fa-headset',
                'titulo' => 'A gente cuida de você',
                'texto' => 'Preparamos tudo com muito capricho, mas se por acaso alguma pecinha precisar de atenção, estamos aqui pertinho para te dar todo o carinho e suporte.',
            ],
        ],
    ],
    [
        'intro' => 'Seu kit de Ímãs Decorativos chegou para trazer cor e leveza ao seu dia a dia! E a nossa amizade está só começando...',
        'cards' => [
            [
                'icone' => 'fa-solid fa-images',
                'titulo' => 'Encha sua casa de fotos',
                'texto' => 'Gostou da experiência? Traga também suas memórias preferidas para o mundo real! Temos vários formatos fofos de fotos para você combinar com seus ímãs.',
            ],
            [
                'icone' => 'fa-solid fa-palette',
                'titulo' => 'Um cantinho só seu',
                'texto' => 'Misture as formas e cores dos seus ímãs no mural ou na geladeira. O importante é criar um espaço onde você olhe e se sinta bem.',
            ],
            [
                'icone' => 'fa-solid fa-headset',
                'titulo' => 'Sempre ao seu lado',
                'texto' => 'Cuidamos de cada detalhe com as nossas próprias mãos. Teve qualquer probleminha com a entrega? Fale com a gente que resolvemos rapidinho com você.',
            ],
        ],
    ],
    [
        'intro' => 'Que o seu novo kit traga aquele toque de charme e aconchego que a sua casa merece! Foi uma alegria produzir esse mimos para você.',
        'cards' => [
            [
                'icone' => 'fa-solid fa-camera-retro',
                'titulo' => 'Colecione momentos felizes',
                'texto' => 'O mundo real é bem mais bonito com o seu toque! Aproveite para transformar suas lembranças em fotos de verdade e encher sua casa de sorrisos.',
            ],
            [
                'icone' => 'fa-solid fa-house',
                'titulo' => 'Sua casa, suas regras',
                'texto' => 'Não tem jeito certo ou errado: espalhe seus ímãs onde der mais alegria ao seu dia! O seu cantinho merece essa dose extra de carinho.',
            ],
            [
                'icone' => 'fa-brands fa-whatsapp',
                'titulo' => 'Feito para te ver sorrir',
                'texto' => 'Nossa maior felicidade é saber que você sorriu ao abrir o pacote. Se precisar de qualquer ajuda, nosso WhatsApp está a um clique de distância.',
            ],
        ],
    ],
];

$tiposDisponiveis = [
    'fotoima' => [
        'label' => 'Fotoímã',
        'variacoes' => $textosFotoima,
    ],
    'ima_decorativo' => [
        'label' => 'Ímãs Decorativos 3D',
        'variacoes' => $textosImaDecorativo,
    ],
];

// Tipo desconhecido/ausente cai no conteúdo de "fotoima" por padrão (regra
// pedida: "caso tipo não seja informado considere fotoima como default"),
// nunca deixando a página sem o bloco de cuidados.
$tipoConhecido = isset($tiposDisponiveis[$tipoProduto]);
$tipoConfig = $tipoConhecido ? $tiposDisponiveis[$tipoProduto] : $tiposDisponiveis['fotoima'];
$tipoLabel = $tipoConfig['label'];

$variacoes = $tipoConfig['variacoes'];
// crc32 do id do pedido garante que o mesmo pedido sempre veja a mesma
// variação de texto, mas pedidos diferentes tendem a se distribuir entre
// as opções disponíveis.
$indiceVariacao = count($variacoes) > 0 ? (crc32((string) $idPedido) % count($variacoes)) : 0;
$conteudo = $variacoes[$indiceVariacao];

// ==========================================================================
// CUPOM — validade calculada automaticamente (último dia do mês atual)
// ==========================================================================

$mesesPtBr = [
    1 => 'janeiro', 2 => 'fevereiro', 3 => 'março', 4 => 'abril',
    5 => 'maio', 6 => 'junho', 7 => 'julho', 8 => 'agosto',
    9 => 'setembro', 10 => 'outubro', 11 => 'novembro', 12 => 'dezembro',
];
$hoje = new DateTime('now');
$ultimoDiaMes = (int) $hoje->format('t');
$nomeMesAtual = $mesesPtBr[(int) $hoje->format('n')];
$anoAtual = $hoje->format('Y');
$cupomValidadeTexto = "{$ultimoDiaMes} de {$nomeMesAtual} de {$anoAtual}";

// Título da seção do cupom também varia por pedido (mesma técnica dos
// textos de cuidado acima), entre a copy nova e a copy original.
$titulosCupom = [
    'Um presente do nosso coração para o seu',
    'Um mimo pra sua próxima compra',
];
$indiceTituloCupom = crc32((string) $idPedido . '-cupom') % count($titulosCupom);
$tituloCupom = $titulosCupom[$indiceTituloCupom];

// ==========================================================================
// WHATSAPP — link com o nome do cliente e o id do pedido já preenchidos
// ==========================================================================

$whatsappMensagem = "Olá! Meu nome é {$nomeCliente} e meu pedido é o #{$idPedido}. Vim através da página de agradecimento e gostaria de falar com vocês.";
$whatsappUrl = 'https://wa.me/' . preg_replace('/\D/', '', $CONFIG_WHATSAPP_NUMERO) . '?text=' . rawurlencode($whatsappMensagem);

$primeiroNomeCliente = primeiroNome($nomeCliente);
?>
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-PXGBK63Q');</script>
    <!-- End Google Tag Manager -->
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Obrigado pela sua compra — Ateliê Memoriarte</title>
    <meta name="description" content="Página de agradecimento do pedido — dicas de cuidado, cupom de desconto e canais de contato do Ateliê Memoriarte.">
    <link rel="icon" type="image/svg+xml" href="../favicon.svg">
    <!-- CSS Stylesheet -->
    <link rel="stylesheet" href="../styles.css">
    <!-- Google Fonts & Icon CDN (FontAwesome) -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <!-- Material Icons (fallback/complemento de icones) -->
    <link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons">
    <style>
        /* ---- Estilos específicos desta página de agradecimento ---- */

        :root {
            /* Cor decodificada do parâmetro "pedido" (ver corEnvelopeParaCss()
               no PHP acima) — usada como toque de identidade em vários pontos
               da página: partículas da hero, bolhas de fundo, ícones, bordas. */
            --cor-envelope: <?= $corEnvelope['css'] ?>;
            --cor-envelope-solid: <?= $corEnvelope['from'] ?>;
            --cor-envelope-rgb: <?= $corEnvelopeRgbComponentes ?>;
        }

        .thanks-envelope-accent {
            width: 100%;
            height: 5px;
            background: var(--cor-envelope);
        }

        /* ---- Hero (page-header-section) com partículas + bolhas bokeh,
           igual à home (ver #particles-js/.hero-bokeh-wrapper em styles.css),
           só que a cor das partículas/bolhas vem da cor do envelope do pedido. ---- */
        .thanks-hero {
            position: relative;
            overflow: hidden;
        }

        .thanks-hero .container {
            position: relative;
            z-index: 10;
        }

        .thanks-hero .hero-bokeh-wrapper .orb-1,
        .thanks-hero .hero-bokeh-wrapper .orb-3 {
            background: radial-gradient(circle, rgba(var(--cor-envelope-rgb), 0.55) 0%, rgba(var(--cor-envelope-rgb), 0) 70%);
        }

        /* ---- Indicador de "tem mais conteúdo abaixo" — seta pulsante no
           final da hero, some assim que a página é rolada. ---- */
        .thanks-scroll-cue {
            position: absolute;
            left: 50%;
            bottom: 20px;
            transform: translateX(-50%);
            z-index: 10;
            width: 42px;
            height: 42px;
            border-radius: 50%;
            border: 1px solid rgba(var(--cor-envelope-rgb), 0.35);
            background: rgba(255, 255, 255, 0.65);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            color: var(--cor-envelope-solid);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 15px;
            cursor: pointer;
            padding: 0;
            animation: thanksScrollCuePulse 1.8s ease-in-out infinite;
            transition: opacity 0.4s ease;
        }

        .thanks-scroll-cue.is-hidden {
            opacity: 0;
            pointer-events: none;
        }

        @keyframes thanksScrollCuePulse {
            0%, 100% { transform: translateX(-50%) translateY(0); opacity: 0.6; }
            50% { transform: translateX(-50%) translateY(9px); opacity: 1; }
        }

        @media (prefers-reduced-motion: reduce) {
            .thanks-scroll-cue { animation: none; }
        }

        /* ---- Revelação tipográfica letra-a-letra (mesma técnica da home,
           ver splitTextNodes()/anime() em js/common.js) aplicada ao h1 desta
           página — classes .word/.letter já vêm de styles.css. ---- */
        #thanks-heading .letter {
            will-change: transform, opacity, filter;
        }

        /* ---- Acentos que usam a cor do envelope do pedido pela página ---- */
        .thanks-care-section .info-card-icon {
            background: rgba(var(--cor-envelope-rgb), 0.12);
            color: var(--cor-envelope-solid);
        }

        .thanks-hero .hero-tag,
        .thanks-care-section .hero-tag {
            border-color: rgba(var(--cor-envelope-rgb), 0.35);
            color: var(--cor-envelope-solid);
            background: rgba(var(--cor-envelope-rgb), 0.10);
        }

        .thanks-care-section .hero-tag {
            margin-bottom: 0;
        }

        .gallery-grid figure {
            transition: var(--transition-smooth);
        }

        .gallery-grid figure:hover {
            border-color: var(--cor-envelope-solid);
            box-shadow: var(--shadow-md);
        }

        .contact-block-socials a:hover {
            background: rgba(var(--cor-envelope-rgb), 0.4);
        }

        .thanks-order-chip {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: 50px;
            padding: 6px 16px 6px 6px;
            font-size: 12px;
            color: var(--text-muted);
            margin-top: 18px;
        }

        .thanks-order-chip .swatch {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: <?= $corEnvelope['css'] ?>;
            border: 1px solid rgba(38, 40, 42, 0.15);
            flex-shrink: 0;
        }

        /* Galeria de prova social — reaproveita o "feel" dos testimonial-card */
        .gallery-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 18px;
            max-width: 1100px;
            margin: 40px auto 0;
        }

        .gallery-grid figure {
            margin: 0;
            border-radius: var(--radius-md);
            overflow: hidden;
            box-shadow: var(--shadow-sm);
            border: 1px solid var(--border-color);
            aspect-ratio: 1 / 1;
        }

        .gallery-grid img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
            transition: var(--transition-smooth);
        }

        .gallery-grid figure:hover img {
            transform: scale(1.05);
        }

        .gallery-cta {
            text-align: center;
            margin-top: 26px;
            font-size: 13px;
            color: var(--text-muted);
        }

        .gallery-cta a {
            color: var(--accent-teal);
            font-weight: 600;
            text-decoration: none;
        }

        /* Cupom de desconto — variação do .promo-card já existente, agora com
           tudo centralizado (ícone/texto em cima, botão/cupom empilhados embaixo,
           sem o card do cupom ficar ao lado do card de desconto). */
        .coupon-section .promo-card {
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 22px;
            border: 1px dashed var(--cor-envelope-solid);
        }

        .coupon-section .promo-text {
            flex-direction: column;
            text-align: center;
        }

        .coupon-section .promo-text i {
            color: var(--cor-envelope-solid);
        }

        .coupon-urgency {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            font-size: 11px;
            font-weight: 600;
            color: var(--cor-envelope-solid);
            background: rgba(var(--cor-envelope-rgb), 0.10);
            padding: 5px 12px;
            border-radius: 50px;
            margin-top: 6px;
        }

        /* ---- Cupom escondido até o clique em "Revelar cupom" ---- */
        .coupon-code {
            min-width: 90px;
            display: inline-block;
        }

        .coupon-code .letter {
            will-change: transform, opacity, filter;
        }

        #btn-reveal-coupon {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            background: var(--cor-envelope-solid);
        }

        #btn-reveal-coupon:hover {
            filter: brightness(0.92);
        }

        #btn-reveal-coupon:disabled {
            opacity: 0.75;
            cursor: default;
            filter: none;
        }

        /* Bloco final de contato/redes sociais */
        .contact-block {
            max-width: 800px;
            margin: 0 auto;
            text-align: center;
            background: var(--text-main);
            color: var(--bg-light);
            border-radius: var(--radius-lg);
            padding: 54px 44px;
        }

        .contact-block h2 {
            font-family: var(--font-heading);
            font-size: 28px;
            color: var(--bg-light);
            margin-bottom: 12px;
        }

        .contact-block p {
            font-size: 14px;
            color: rgba(253, 252, 251, 0.75);
            max-width: 520px;
            margin: 0 auto 28px;
        }

        .contact-block-actions {
            display: flex;
            flex-wrap: wrap;
            justify-content: center;
            gap: 14px;
        }

        .btn-whatsapp {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            background: #25D366;
            color: #ffffff;
            font-weight: 600;
            font-size: 14px;
            padding: 14px 28px;
            border-radius: 50px;
            text-decoration: none;
            transition: var(--transition-fast);
        }

        .btn-whatsapp:hover {
            filter: brightness(1.06);
            transform: translateY(-1px);
        }

        .contact-block-socials {
            display: flex;
            justify-content: center;
            gap: 14px;
            margin-top: 26px;
        }

        .contact-block-socials a {
            width: 42px;
            height: 42px;
            border-radius: 50%;
            background: rgba(253, 252, 251, 0.10);
            color: var(--bg-light);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            text-decoration: none;
            transition: var(--transition-fast);
        }

        .contact-block-socials a:hover {
            background: rgba(253, 252, 251, 0.2);
        }

        .contact-block-tag {
            font-size: 12px;
            color: rgba(253, 252, 251, 0.6);
            margin-top: 18px;
        }

        /* Rodapé mínimo (só copyright) — landing page standalone, sem o
           rodapé completo do site principal. */
        .thanks-minimal-footer {
            padding: 26px 0 34px;
            text-align: center;
        }

        .thanks-minimal-footer p {
            font-size: 12px;
            color: var(--text-muted);
        }

        @media (max-width: 900px) {
            .gallery-grid {
                grid-template-columns: repeat(2, 1fr);
            }
        }
    </style>
</head>
<body>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PXGBK63Q"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->

    <div class="thanks-envelope-accent"></div>

    <!-- Landing page standalone — sem menu/header nem breadcrumb do site principal
       (removidos a pedido). O <header id="main-header"> abaixo fica vazio e
       escondido só pra não quebrar o js/common.js (compartilhado com o resto do
       site), que assume que esse elemento sempre existe em algumas rotinas
       (ex.: o listener de scroll que alterna a classe "scrolled" nele). -->
    <header id="main-header" style="display: none;" aria-hidden="true"></header>

    <!-- ==========================================================================
       PAGE HEADER
       ========================================================================== -->
    <section class="page-header-section thanks-hero">
        <div id="particles-js"></div>
        <div class="hero-bokeh-wrapper">
            <div class="bokeh-orb orb-1"></div>
            <div class="bokeh-orb orb-2"></div>
            <div class="bokeh-orb orb-3"></div>
            <div class="bokeh-orb orb-4"></div>
        </div>
        <div class="container">
            <div class="hero-tag" id="thanks-badge"><span>★</span> Feito à mão e com o coração</div>
            <?php if ($erro): ?>
                <h1 class="page-header-title" id="thanks-heading">Puxa, deu um pequeno desencontro...</h1>
                <p class="page-header-subtitle" id="thanks-subtitle"><?= h($erro) ?> — Mas não se preocupe! É só mandar uma mensagem para a gente no <a href="<?= h($whatsappUrl) ?>" target="_blank" rel="noopener"><strong>WhatsApp</strong></a> que resolvemos tudo num instante para você com o maior carinho.</p>
            <?php else: ?>
                <h1 class="page-header-title" id="thanks-heading">Que alegria ter você aqui, <?= h($primeiroNomeCliente) ?>!</h1>
                <p class="page-header-subtitle" id="thanks-subtitle">Muito obrigado por deixar a gente fazer parte da sua vida! Preparamos o seu pedido com todo o amor do mundo para que as suas lembranças saiam do celular e encham o seu lar de carinho. Separamos aqui embaixo umas dicas bem simples de cuidado e um presente feito especialmente para você.</p>
                <div class="thanks-order-chip" id="thanks-chip">
                    <span class="swatch" aria-hidden="true"></span>
                    Pedido #<?= h($idPedido) ?><?= $tipoLabel !== '' ? ' · ' . h($tipoLabel) : '' ?>
                </div>
            <?php endif; ?>
        </div>
        <button type="button" class="thanks-scroll-cue" id="thanksScrollCue" aria-label="Rolar para ver mais conteúdo">
            <i class="fa-solid fa-chevron-down"></i>
        </button>
    </section>

    <?php if (!$erro): ?>

    <!-- ==========================================================================
       SEÇÃO — CUIDADOS COM O PRODUTO (texto varia por tipo de produto/pedido)
       ========================================================================== -->
    <section class="internal-content-section thanks-care-section">
        <div class="container">
            <div class="section-header" style="justify-content: center; align-items: center; text-align: center; border-bottom: none; flex-direction: column; gap: 10px;">
                <div class="hero-tag" id="care-eyebrow"><span>★</span> Manual de cuidado</div>
                <h2 class="section-title" style="justify-content: center;">Como cuidar dos seus imãs</h2>
            </div>
            <div class="internal-prose" style="text-align: center;">
                <p><?= h($conteudo['intro']) ?></p>
            </div>
            <div class="info-cards-grid">
                <?php foreach ($conteudo['cards'] as $card): ?>
                <div class="info-card">
                    <div class="info-card-icon"><i class="<?= h($card['icone']) ?>"></i></div>
                    <h3><?= h($card['titulo']) ?></h3>
                    <p><?= h($card['texto']) ?></p>
                </div>
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <!-- ==========================================================================
       SEÇÃO — PROVA SOCIAL (mini galeria + convite pro Instagram)
       ========================================================================== -->
    <section class="internal-content-section alt-bg thanks-gallery-section">
        <div class="container">
            <div class="section-header" style="justify-content: center; align-items: center; text-align: center; border-bottom: none; flex-direction: column; gap: 6px;">
                <h2 class="section-title" style="justify-content: center;">Olha só o carinho no cantinho dos nossos clientes</h2>
            </div>
            <p style="text-align: center; max-width: 560px; margin: 0 auto 8px; font-size: 14px; color: var(--text-muted);">Cada casa tem uma história linda. Veja como outras pessoas usaram nossos mimos para dar mais vida ao seu espaço:</p>
            <div class="testimonials-rating-summary">
                <strong>4.9</strong>
                <span><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></span>
                <span>Mais de 500 avaliações cheias de amor na Shopee</span>
            </div>

            <div class="testimonials-nav-wrap">
                <button class="slider-arrow arrow-prev" id="testimonial-prev" aria-label="Avaliação anterior">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>
                <div class="testimonials-container">
                    <div class="testimonials-track real-reviews" id="testimonial-slider-track">
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Cor:As fotos tem cores vivas e vibrantes que destacam muito bem cada detalhe delas ❤️
Acabamento:acabamento impecável sem palavras 🤌🏻🙂‍↕️❤️
Fixação:Perfeita 🤌🏻🙂‍↕️❤️

As fotos chegaram antes do prazo de entrega, porque algumas era para minha mãe e pedi que enviassem o mais rápido possível para chegar até o dia das mães e o vendedor foi super atencioso respondendo minhas mensagens ansiosa todos os dias sem saber se chegaria a tempo🥹 e chegou e elas são lindas e pude presentear meu marido minha mãe e minha melhor amiga e todos amaram e eu também amei muito super indico não apenas pelo produto ser ótimo e de ótima qualidade mais por todo o carinho e atenção do vendedor pelo atendimento e o todo! Muito obrigado! ❤️❤️ Com certeza comprarei mais vezes ❤️</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lo-mo2m90juf2f64f" alt="Foto enviada por luanaolnegue na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820la-mo2m90jyeccg77" alt="Foto enviada por luanaolnegue na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820m9-mo2m90jyfqww2d" alt="Foto enviada por luanaolnegue na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <div class="author-img-initial">L</div>
                            <div class="author-info">
                                <h4>luanaolnegue</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Ímãs de Geladeira com Foto</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:qualidade das fotos é boa
Acabamento:o acabamento também parece ser muito bom

Nossa, quanto carinho! Assim o coração da grávida não aguenta hahaha A equipe Cybernow consegui transformar trabalho em amor e fizeram uma entrega além do que eu esperava e de mimo ainda recebi três fotos grandes. Obrigada por todo carinho, eu amei e consegui receber emoção que vocês enviaram em forma de correspondência. Trabalho incrível, entrega muito rápida mesmo com feriado e atendimento ótimo. 
Super indico!</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lf-mmnafaqe1nno4c" alt="Foto enviada por carol.carvalho28 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134004-7r98o-lxinrvemsu4629" alt="carol.carvalho28" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>carol.carvalho28</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:vem em boa nitidez, as imagens foram feitas exatamente como foi pedido.
Cor:as cores são vibrantes
Acabamento:Bom acabamento e o imã é grande, então fica bem preso na geladeira

Veio bem embalado, e a entrega foi rápida, muito bom!</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820m9-mmda49eo0jr445" alt="Foto enviada por ns.inspirados03 na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lb-mmda49f0rvgnb5" alt="Foto enviada por ns.inspirados03 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/68e3f6989fee4257cd87a7e951de7b52" alt="ns.inspirados03" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>ns.inspirados03</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:adorei a quaidade
Tamanho:o tamamho ideal para colocar varias sequencias

Fora o carinho e o cuidado nos detalhes ! Mto obrigada</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lz-mm0l44i1q4u839" alt="Foto enviada por luizacastanheira na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820m8-mm0l44i1rjeo8b" alt="Foto enviada por luizacastanheira na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820mh-mm0l44i1ucjk20" alt="Foto enviada por luizacastanheira na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <div class="author-img-initial">L</div>
                            <div class="author-info">
                                <h4>luizacastanheira</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Ímãs Quadrados 5x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Chegou antes do prazo, equipe entrou em contato para saber o que eu precisava da arte. Me deram varias opções de escolha. Foi uma excelente compra</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820l5-moazfx5lxf5ze4" alt="Foto enviada por daniepaixao na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lh-moazfx5ojj7n49" alt="Foto enviada por daniepaixao na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134226-7r98o-lwbqm4vrviba58" alt="daniepaixao" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>daniepaixao</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> 50 Ímãs de Geladeira Personalizado Brinde Cor</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:amei de coração muito lindas a qualidade e muito oba tá de parabéns 😍👏🏻</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820m9-mpif9qbgnx8g80" alt="Foto enviada por maguilenegonalves na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820m8-mpif9qbjbfuq4b" alt="Foto enviada por maguilenegonalves na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820l8-mpif9qbj8mpu89" alt="Foto enviada por maguilenegonalves na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-81ztc-mk2ed96p9blv86" alt="maguilenegonalves" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>maguilenegonalves</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Ímãs de Geladeira com Foto</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:Otima qualidade e ainda vem com um plastico por cima para melhor fixação das fotos
Acabamento:É excelente

Olha o capricho dessa entrega, tudo embaladinho e ainda veio mimo, 3 imãs fofinhos e 2 fotinhas maiores, eu simplesmente amei o cuidado e a qualidade dos produtos, assim que puder comprarei novamente</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lg-mqdoltg2hhc35b" alt="Foto enviada por luanacamargos739 na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lw-mqdoltfvjg8y21" alt="Foto enviada por luanacamargos739 na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820me-mqdoltg409hd22" alt="Foto enviada por luanacamargos739 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-7r98o-lqxhwuw6npdncc" alt="luanacamargos739" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>luanacamargos739</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:Achei as fotos com uma boa qualidade de impressão
Acabamento:acabamento ótimo, feito com muito profissionalismo

A entrega foi rápida e o pedido muito bem embalado</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820l9-mpjyfeg3sg7656" alt="Foto enviada por ana121622 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/5f766bec4bc1b2886342004d73b34265" alt="ana121622" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>ana121622</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:gostei bastante 😍, ainda ganhei 2 minis imas 😍</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820l6-mou9jnig7cp289" alt="Foto enviada por amandafrancadasilva na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-820lu-mok7c6nflqf7c2" alt="amandafrancadasilva" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>amandafrancadasilva</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Ímãs Quadrados 5x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Muito prestativos, por conta de um problema que tiveram, eles me compensaram com produtos a mais sem mudar o valor... Gostei da iniciativa ☺️</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820ld-mo8cig16e6tc51" alt="Foto enviada por kallelake na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820mh-mo8cig13wagyff" alt="Foto enviada por kallelake na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lk-mo8cig13xp1e1d" alt="Foto enviada por kallelake na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-7r98o-m97pawhhutrt6a" alt="kallelake" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>kallelake</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> 50 Ímãs de Geladeira Personalizado Brinde Cor</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Amei as fotos 💗💖trabalho excelente,comprem sem medo</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820m5-mozii3kliozqc1" alt="Foto enviada por millenamayara na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lt-mozii3kb28sm8b" alt="Foto enviada por millenamayara na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lu-mozii3kn73er9e" alt="Foto enviada por millenamayara na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/cd18675210718b07b1ff6f73e63f98e0" alt="millenamayara" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>millenamayara</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Ímãs de Geladeira com Foto</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Chegaram certinho, dentro do prazo. Veio uma repetida pq eu esqueci de enviar mais uma, só mandei 23, veio mais duas de brinde que dá para colocar uma descrição e veio tbm mais dois imãs fofos como na foto. Super satisfeita.</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820la-mpatej1ik6ip33" alt="Foto enviada por magda330 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-7r98o-mc1drar0y753db" alt="magda330" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>magda330</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:perfeito

Amei…. Foi rápido, chegou antes do previsto, assim como pedi, ainda veio brindes…. Veio muito bem embalado</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lm-mpuyoa8y9o1u4b" alt="Foto enviada por leticiakarenaraujosouzalves na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-820ld-mn72z5bcr6yo45" alt="leticiakarenaraujosouzalves" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>leticiakarenaraujosouzalves</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:ameiiii e eles mandam tudo bem certinho</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820mc-mmdyf43d5i4g98" alt="Foto enviada por luizapeliserdietrich na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <div class="author-img-initial">L</div>
                            <div class="author-info">
                                <h4>luizapeliserdietrich</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Ímãs Quadrados 5x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Envio rápido e qualidade boa.</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820ls-mn5y8gz897usa7" alt="Foto enviada por gracieledapaixaonogueira na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/5e4de67371208a1e3f08f4d09d0ca882" alt="gracieledapaixaonogueira" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>gracieledapaixaonogueira</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Ímãs de Geladeira com Foto</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:excelente qualidade
Acabamento:com uma película de brilho em cima

Um capricho desde a embalagem que vem em um envelope personalizado com o seu nome, uma cartinha e uma foto de brinde de tamanho maior. Eu amei !</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820mg-moq3ur36ig3pab" alt="Foto enviada por amanda.izabelly na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-7qukw-lkig9ve52eef89" alt="amanda.izabelly" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>amanda.izabelly</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Chegou td certinho, recomendo a loja e o produto. Os imãs são mto lindos, podem comprar. Fotos aleatórias pois estou sem ele.</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820l5-mlf85m5xzq4n69" alt="Foto enviada por fabimimi na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-81z1k-mfjzxez9xfyf00" alt="fabimimi" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>fabimimi</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Chegou tudo certo,  são lindas as fotos amei</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-81zum-mkwwlgofckxvbc" alt="Foto enviada por ma.jesus55 na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-81zul-mkwwlgofdzib51" alt="Foto enviada por ma.jesus55 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <div class="author-img-initial">M</div>
                            <div class="author-info">
                                <h4>ma.jesus55</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Ímãs Quadrados 5x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:gostei bastante da minha comprinha.vieram até brindes...e também o que me chamou a minha atenção foi uma mensagem que me deixou bastante emocionada.obrigada,Deus abençoe.</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lb-mp006tvvbq4me6" alt="Foto enviada por lyi9muc_51 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <div class="author-img-initial">L</div>
                            <div class="author-info">
                                <h4>lyi9muc_51</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:lindo demais, parece ser bem resistente, e acho que vem com um plástico na frente pra proteção</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820mh-mmwiabwkkpvo5a" alt="Foto enviada por ellengalvo862 na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <div class="author-img-initial">E</div>
                            <div class="author-info">
                                <h4>ellengalvo862</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Qualidade:Excelente
Acabamento:Ok

É a minha segunda compra e nada a reclamar pois as fotos chegaram com ótima qualidade, postaram rápido e o atendimento via chat é excelente.</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820l8-mnsqqt3ppd6sa3" alt="Foto enviada por kakaylj na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134216-820lk-mn5wj53b4dflf7" alt="kakaylj" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>kakaylj</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Muito lindo, veio do jeitinho que eu pedi! Ainda vieram dois mimos e a embalagem super carinhosa!</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820lb-mpowtawfwlj680" alt="Foto enviada por katiahelenamachado na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/7fcd5f49aceb06d23749a075ef6b482a" alt="katiahelenamachado" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>katiahelenamachado</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Veio bem embalado, qualidade boa das fotos, tamanho ok, adorei a cartinha. Só achei que o imã poderia ser no tamanho da foto, sem sobras para ficar bem rente na geladeira</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820ln-mo5vq3g4c0zma2" alt="Foto enviada por gbertelli na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820lt-mo5vq3fyr5s02a" alt="Foto enviada por gbertelli na avaliacao" loading="lazy"><img src="https://cf.shopee.com.br/file/br-11134103-820le-mo5vq3fyskcg56" alt="Foto enviada por gbertelli na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/ab60deabc987d45e2a81118e559ae92f" alt="gbertelli" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>gbertelli</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Kit Foto Magnética Retangular 7x5cm</div>
                    </div>
                    <div class="testimonial-card real-review">
                        <div class="author-rating"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>
                        <p class="quote-text">Gostei muito da compra
Ficaram lindas
Concerteza voltarei a comprar</p>
                        <div class="review-photos-row"><img src="https://cf.shopee.com.br/file/br-11134103-820ls-mn0blm3prqis47" alt="Foto enviada por gisianetramontin na avaliacao" loading="lazy"></div>
                        <div class="quote-author">
                            <img src="https://cf.shopee.com.br/file/br-11134233-7r98o-m5c0vo9wchbmaa" alt="gisianetramontin" class="author-img" loading="lazy">
                            <div class="author-info">
                                <h4>gisianetramontin</h4>
                            </div>
                        </div>
                        <div class="review-product-tag"><i class="fa-solid fa-tag"></i> Foto Ímã Retrô 9x7cm</div>
                    </div>
                    </div>
                </div>
                <button class="slider-arrow arrow-next" id="testimonial-next" aria-label="Próxima avaliação">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>
            </div>
            <p class="gallery-cta">Quer ver mais ideias fofas para a sua casa? <a href="<?= h($CONFIG_INSTAGRAM_URL) ?>" target="_blank" rel="noopener">Siga o Ateliê Memoriarte no Instagram</a></p>
        </div>
    </section>

    <!-- ==========================================================================
       SEÇÃO — CUPOM DE DESCONTO (código/validade configuráveis no topo do PHP)
       ========================================================================== -->
    <section class="internal-content-section coupon-section">
        <div class="container">
            <div class="section-header" style="justify-content: center; align-items: center; text-align: center; border-bottom: none; flex-direction: column; gap: 6px;">
                <h2 class="section-title" style="justify-content: center;"><?= h($tituloCupom) ?></h2>
            </div>
            <div class="promo-card" style="max-width: 640px; margin: 0 auto;">
                <div class="promo-text">
                    <i class="fa-solid fa-gift"></i>
                    <div>
                        <h2><?= h($CONFIG_CUPOM_DESCONTO) ?> no seu próximo pedido</h2>
                        <p>A gente sabe que dá vontade de encher a casa inteira de lembranças! Por isso, preparamos esse cupom especial para você continuar trazendo suas melhores memórias para perto de você.</p>
                        <span class="coupon-urgency">⏱️ Válido até <?= h($cupomValidadeTexto) ?></span>
                    </div>
                </div>
                <button class="btn-copy" id="btn-reveal-coupon" type="button"><i class="fa-solid fa-gift"></i> Abrir meu presente</button>
                <div class="promo-coupon" id="promo-coupon-reveal" style="display: none;">
                    <span class="coupon-label">Cupom</span>
                    <span class="coupon-code" id="coupon-code-value" data-codigo="<?= h($CONFIG_CUPOM_CODIGO) ?>"></span>
                </div>
            </div>
        </div>
    </section>

    <!-- ==========================================================================
       SEÇÃO — CONTATO / REDES SOCIAIS / WHATSAPP
       ========================================================================== -->
    <section class="internal-content-section alt-bg thanks-contact-section">
        <div class="container">
            <div class="contact-block">
                <h2>Alguma dúvida sobre o seu pedido?</h2>
                <p>Preparamos tudo com muito carinho. Se algo não estiver perfeito, ou se surgir qualquer dúvida, fale com a gente — já deixamos seu nome e o número do pedido prontos na mensagem.</p>
                <div class="contact-block-actions">
                    <a class="btn-whatsapp" href="<?= h($whatsappUrl) ?>" target="_blank" rel="noopener">
                        <i class="fa-brands fa-whatsapp"></i> Falar no WhatsApp
                    </a>
                </div>
                <div class="contact-block-socials">
                    <a href="<?= h($CONFIG_INSTAGRAM_URL) ?>" target="_blank" rel="noopener" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
                    <a href="<?= h($CONFIG_TIKTOK_URL) ?>" target="_blank" rel="noopener" aria-label="TikTok"><i class="fa-brands fa-tiktok"></i></a>
                    <a href="<?= h($CONFIG_PINTEREST_URL) ?>" target="_blank" rel="noopener" aria-label="Pinterest"><i class="fa-brands fa-pinterest"></i></a>
                </div>
                <p class="contact-block-tag">Siga a gente pra ver os bastidores de cada pedido saindo do ateliê.</p>
            </div>
        </div>
    </section>

    <?php endif; ?>

    <!-- Rodapé do site principal (menu, links institucionais, newsletter,
       drawer do carrinho) removido a pedido — esta é uma landing page
       standalone, sem os elementos de navegação do site. Um rodapé mínimo,
       só com o copyright, fica logo abaixo do bloco de contato. -->
    <div class="thanks-minimal-footer">
        <div class="container">
            <p>&copy; <?= h($anoAtual) ?> Ateliê Memoriarte. Todos os direitos reservados.</p>
        </div>
    </div>

    <!-- ==========================================================================
       GSAP ANIMATIONS & CORE JAVASCRIPT CDN
       ========================================================================== -->
    <script src="https://cdn.jsdelivr.net/npm/particles.js@2.0.0/particles.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/animejs/3.2.1/anime.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/ScrollTrigger.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/Draggable.min.js"></script>
    <script src="../js/common.js"></script>
    <script>
        // ==========================================================================
        // ANIMAÇÕES DESTA PÁGINA (hero com partículas na cor do pedido, revelação
        // tipográfica letra-a-letra no título e reveal com blur ao rolar a página).
        // Independente do common.js — usa um id de partículas próprio
        // O common.js também tenta iniciar partículas em "#particles-js" (com
        // a cor fixa da marca) assim que a página carrega — isso é
        // inofensivo aqui: nosso init abaixo roda depois (script incluído
        // depois de common.js) e substitui o canvas pela cor deste pedido
        // (particlesJS() limpa o canvas anterior antes de criar um novo).
        // ==========================================================================
        // ---- Divide o texto de um elemento em spans .word > .letter (reutilizada
        // pelo título da hero e pelo reveal do cupom mais abaixo) ----
        function dividirEmLetras(elemento) {
            if (!elemento) return;
            var texto = elemento.textContent;
            elemento.textContent = '';
            var fragmento = document.createDocumentFragment();
            texto.split(/(\s+)/).forEach(function (parte) {
                if (parte.trim() === '') {
                    fragmento.appendChild(document.createTextNode(parte));
                    return;
                }
                var wordSpan = document.createElement('span');
                wordSpan.className = 'word';
                for (var i = 0; i < parte.length; i++) {
                    var letterSpan = document.createElement('span');
                    letterSpan.className = 'letter';
                    letterSpan.textContent = parte[i];
                    wordSpan.appendChild(letterSpan);
                }
                fragmento.appendChild(wordSpan);
            });
            elemento.appendChild(fragmento);
        }

        document.addEventListener('DOMContentLoaded', function () {
            // ---- Partículas da hero, na cor do envelope deste pedido ----
            if (typeof particlesJS !== 'undefined' && document.getElementById('particles-js')) {
                particlesJS('particles-js', {
                    particles: {
                        number: { value: 30, density: { enable: true, value_area: 800 } },
                        color: { value: '<?= addslashes($corEnvelope['from']) ?>' },
                        shape: { type: 'circle' },
                        opacity: {
                            value: 0.28,
                            random: true,
                            anim: { enable: true, speed: 0.5, opacity_min: 0.05, sync: false }
                        },
                        size: {
                            value: 6,
                            random: true,
                            anim: { enable: true, speed: 2, size_min: 2, sync: false }
                        },
                        line_linked: { enable: false },
                        move: {
                            enable: true,
                            speed: 1.2,
                            direction: 'top',
                            random: true,
                            straight: false,
                            out_mode: 'out',
                            bounce: false,
                            attract: { enable: false }
                        }
                    },
                    interactivity: {
                        detect_on: 'canvas',
                        events: {
                            onhover: { enable: true, mode: 'bubble' },
                            onclick: { enable: false },
                            resize: true
                        },
                        modes: {
                            bubble: { distance: 120, size: 8, duration: 2, opacity: 0.4, speed: 3 }
                        }
                    },
                    retina_detect: true
                });
            }

            // ---- Revelação letra-a-letra do título (mesma técnica da home:
            // ver splitTextNodes()/anime() em js/common.js) ----
            var heading = document.getElementById('thanks-heading');
            if (heading && typeof anime !== 'undefined') {
                dividirEmLetras(heading);
                anime({
                    targets: '#thanks-heading .letter',
                    opacity: [0, 1],
                    translateY: [35, 0],
                    rotateX: [-45, 0],
                    filter: ['blur(12px)', 'blur(0px)'],
                    delay: anime.stagger(20, { start: 200 }),
                    duration: 1100,
                    easing: 'easeOutExpo'
                });
            }

            if (typeof gsap === 'undefined') return;

            // ---- Entrada em blur+fade dos blocos secundários da hero ----
            gsap.from('#thanks-badge', { opacity: 0, y: -15, filter: 'blur(6px)', duration: 0.8, delay: 0.1, ease: 'power2.out' });
            gsap.from('#thanks-subtitle', { opacity: 0, y: 15, filter: 'blur(6px)', duration: 0.8, delay: 0.6, ease: 'power2.out' });
            gsap.from('#thanks-chip', { opacity: 0, y: 15, scale: 0.92, filter: 'blur(6px)', duration: 0.7, delay: 0.9, ease: 'back.out(1.6)' });

            // ---- Reveal com blur ao rolar, seção por seção ----
            //
            // Usa IntersectionObserver (API nativa do navegador) em vez do
            // GSAP ScrollTrigger pra isso. O ScrollTrigger calcula a posição
            // em pixels de cada seção UMA VEZ (no carregamento da página) e
            // só recalcula se algo chamar ScrollTrigger.refresh() depois —
            // como esta página tem imagens (galeria) e usa uma fonte
            // carregada via @import no CSS (Fraunces/Outfit, ver styles.css),
            // o texto/layout ainda muda de tamanho DEPOIS desse cálculo
            // inicial, então a posição "certa" da seção não bate mais com a
            // guardada — e a seção pode nunca ser considerada "visível",
            // ficando travada no estado inicial (opacity/blur do gsap.from).
            // Foi exatamente esse o bug relatado ("algumas seções não
            // apareceram"). IntersectionObserver não tem esse problema: ele
            // reavalia a posição de cada elemento continuamente, então
            // funciona mesmo com layout mudando depois do carregamento.
            function revelarAoAparecer(selector, staggerSegundos) {
                var elementos = Array.prototype.slice.call(document.querySelectorAll(selector));
                if (!elementos.length) return;

                if (typeof IntersectionObserver === 'undefined') {
                    // Navegador muito antigo sem suporte — melhor manter tudo
                    // visível (CSS padrão) do que arriscar esconder pra sempre.
                    return;
                }

                gsap.set(elementos, { opacity: 0, y: 25, filter: 'blur(8px)' });

                var observer = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        if (!entry.isIntersecting) return;
                        var indice = elementos.indexOf(entry.target);
                        gsap.to(entry.target, {
                            opacity: 1,
                            y: 0,
                            filter: 'blur(0px)',
                            duration: 0.9,
                            delay: Math.max(0, indice) * (staggerSegundos || 0),
                            ease: 'power2.out'
                        });
                        observer.unobserve(entry.target);
                    });
                }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

                elementos.forEach(function (el) { observer.observe(el); });
            }

            revelarAoAparecer('.thanks-care-section .section-header, .thanks-care-section .internal-prose, .thanks-care-section .info-card', 0.12);
            revelarAoAparecer('.thanks-gallery-section .section-header, .thanks-gallery-section > .container > p, .thanks-gallery-section .testimonials-rating-summary', 0.1);
            // Sem stagger nos cards de depoimento: eles ficam num carrossel que
            // arrasta pro lado (ver testTrack em js/common.js), então a maioria só
            // "aparece" muito depois, quando o cliente arrasta até ali — um atraso
            // calculado pelo índice global deixaria esses cards tardios com uma
            // pausa longa e estranha antes de aparecer. Cada card revela assim que
            // entra na tela, independente da posição dele na lista.
            revelarAoAparecer('.thanks-gallery-section .testimonial-card', 0);
            revelarAoAparecer('.coupon-section .section-header, .coupon-section .promo-card', 0.12);
            revelarAoAparecer('.thanks-contact-section .contact-block', 0);

            // Indicador "role para ver mais" — clica pra descer até a próxima
            // sessão e some sozinho assim que o cliente já começou a rolar.
            var scrollCue = document.getElementById('thanksScrollCue');
            if (scrollCue) {
                scrollCue.addEventListener('click', function () {
                    var proximaSecao = document.querySelector('.thanks-care-section');
                    if (proximaSecao) {
                        proximaSecao.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                });

                var ocultarScrollCue = function () {
                    if (window.scrollY > window.innerHeight * 0.3) {
                        scrollCue.classList.add('is-hidden');
                    } else {
                        scrollCue.classList.remove('is-hidden');
                    }
                };
                ocultarScrollCue();
                window.addEventListener('scroll', ocultarScrollCue, { passive: true });
            }
        });

        // ---- Revelação "scramble" (efeito decodificador: cada caractere
        // pisca por letras aleatórias antes de travar na letra certa, em
        // onda da esquerda pra direita) — usada no reveal do cupom. ----
        function revelarComScramble(elemento, textoFinal, opcoes) {
            var duracao = (opcoes && opcoes.duration) || 1650;
            var stagger = (opcoes && opcoes.stagger) || 35;
            var charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&';
            var reduzMovimento = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            elemento.style.fontVariantNumeric = 'tabular-nums';
            elemento.textContent = '';

            var aoTerminar = (opcoes && opcoes.aoTerminar) || function () {};

            if (reduzMovimento || typeof requestAnimationFrame === 'undefined') {
                elemento.textContent = textoFinal;
                aoTerminar();
                return;
            }

            var caracteres = textoFinal.split('');
            var spans = caracteres.map(function (c) {
                var s = document.createElement('span');
                s.className = 'letter';
                s.textContent = c === ' ' ? ' ' : c;
                elemento.appendChild(s);
                return s;
            });

            // Tempo, em ms desde o início, em que cada caractere trava na
            // letra final — em onda: os primeiros travam antes, os últimos
            // completam exatamente quando "duracao" termina.
            var duracaoPorLetra = Math.max(250, duracao - (caracteres.length - 1) * stagger);
            var travaEm = caracteres.map(function (_, i) { return i * stagger + duracaoPorLetra; });

            var inicio = null;
            var ultimoFrame = 0;
            var frameMs = 40;

            function randomChar() {
                return charset[Math.floor(Math.random() * charset.length)];
            }

            function passo(timestamp) {
                if (inicio === null) inicio = timestamp;
                var decorrido = timestamp - inicio;
                var terminou = true;

                if (decorrido - ultimoFrame >= frameMs) {
                    ultimoFrame = decorrido;
                    caracteres.forEach(function (c, i) {
                        if (c === ' ') return;
                        if (decorrido >= travaEm[i]) {
                            spans[i].textContent = c;
                        } else {
                            spans[i].textContent = randomChar();
                            terminou = false;
                        }
                    });
                } else {
                    terminou = decorrido >= travaEm[travaEm.length - 1];
                }

                if (!terminou) {
                    requestAnimationFrame(passo);
                } else {
                    caracteres.forEach(function (c, i) { spans[i].textContent = c === ' ' ? ' ' : c; });
                    aoTerminar();
                }
            }

            requestAnimationFrame(passo);
        }

        // Botão do cupom — três estados, no MESMO botão:
        //   1) "Abrir meu presente" → clique revela o cupom (animação
        //      "scramble"); o botão fica escondido enquanto ela roda.
        //   2) Assim que a animação termina, o botão reaparece como
        //      "Copiar cupom".
        //   3) Só quando esse segundo clique acontece é que o código é
        //      copiado de fato, e o texto vira "Cupom copiado com sucesso! 🤍"
        //      (voltando pra "Copiar cupom" depois de alguns segundos).
        (function () {
            var revealBtn = document.getElementById('btn-reveal-coupon');
            var couponReveal = document.getElementById('promo-coupon-reveal');
            var codeEl = document.getElementById('coupon-code-value');
            if (!revealBtn || !couponReveal || !codeEl) return;

            function copiarParaAreaDeTransferencia(texto, aoFinalizar) {
                var aplicarFallback = function () {
                    var temp = document.createElement('textarea');
                    temp.value = texto;
                    temp.style.position = 'fixed';
                    temp.style.opacity = '0';
                    document.body.appendChild(temp);
                    temp.select();
                    try { document.execCommand('copy'); } catch (e) {}
                    document.body.removeChild(temp);
                    if (aoFinalizar) aoFinalizar();
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(texto).then(aoFinalizar, aplicarFallback);
                } else {
                    aplicarFallback();
                }
            }

            function aoClicarCopiar() {
                var codigo = codeEl.getAttribute('data-codigo') || '';
                var textoBotaoCopiar = revealBtn.innerHTML;
                copiarParaAreaDeTransferencia(codigo, function () {
                    revealBtn.innerHTML = 'Cupom copiado com sucesso! 🤍';
                    setTimeout(function () { revealBtn.innerHTML = textoBotaoCopiar; }, 2500);
                });
            }

            function mostrarBotaoCopiar() {
                revealBtn.removeEventListener('click', aoClicarAbrir);
                revealBtn.innerHTML = '<i class="fa-solid fa-copy"></i> Copiar cupom';
                revealBtn.disabled = false;
                revealBtn.style.visibility = 'visible';
                if (typeof gsap !== 'undefined') {
                    gsap.fromTo(revealBtn, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
                }
                revealBtn.addEventListener('click', aoClicarCopiar);
            }

            function aoClicarAbrir() {
                var codigo = codeEl.getAttribute('data-codigo') || '';

                // Esconde o botão enquanto o cupom está aparecendo — ele só
                // volta a ficar visível (como "Copiar cupom") depois que a
                // revelação terminar.
                revealBtn.disabled = true;
                revealBtn.style.visibility = 'hidden';
                couponReveal.style.display = 'flex';

                if (typeof gsap !== 'undefined') {
                    gsap.fromTo(couponReveal,
                        { opacity: 0, y: 14 },
                        { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }
                    );
                }

                revelarComScramble(codeEl, codigo, {
                    duration: 1650,
                    stagger: 35,
                    aoTerminar: mostrarBotaoCopiar
                });
            }

            revealBtn.addEventListener('click', aoClicarAbrir);
        })();
    </script>
</body>
</html>
