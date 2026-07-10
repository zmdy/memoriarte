// ==========================================================================
// FOTOAFETO - INTERATIVIDADE, CUSTOMIZADOR & ANIMAÇÕES (GSAP)
// A classe MorphCard (usada na hero da home2.html) mora em morph-card.js
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
    // Registrar Plugins do GSAP
    gsap.registerPlugin(ScrollTrigger, Draggable);

    // ==========================================================================
    // 🌟 CONFIGURAÇÃO DO PARTICLES.JS (Efeito Caramel Bokeh Dust)
    // ==========================================================================
    if (typeof particlesJS !== 'undefined') {
        particlesJS('particles-js', {
            "particles": {
                "number": {
                    "value": 35,
                    "density": {
                        "enable": true,
                        "value_area": 800
                    }
                },
                "color": {
                    "value": "#c97c54" // var(--accent-caramel) (Terracota/Dourada)
                },
                "shape": {
                    "type": "circle"
                },
                "opacity": {
                    "value": 0.25,
                    "random": true,
                    "anim": {
                        "enable": true,
                        "speed": 0.5,
                        "opacity_min": 0.05,
                        "sync": false
                    }
                },
                "size": {
                    "value": 6,
                    "random": true,
                    "anim": {
                        "enable": true,
                        "speed": 2,
                        "size_min": 2,
                        "sync": false
                    }
                },
                "line_linked": {
                    "enable": false // Desabilitar linhas teias para manter minimalista e chic
                },
                "move": {
                    "enable": true,
                    "speed": 1.2,
                    "direction": "top", // Drift ascendente clássico e chique
                    "random": true,
                    "straight": false,
                    "out_mode": "out",
                    "bounce": false,
                    "attract": {
                        "enable": false
                    }
                }
            },
            "interactivity": {
                "detect_on": "canvas",
                "events": {
                    "onhover": {
                        "enable": true,
                        "mode": "bubble" // Efeito suave de repulsão/bolha ao passar o mouse
                    },
                    "onclick": {
                        "enable": false
                    },
                    "resize": true
                },
                "modes": {
                    "bubble": {
                        "distance": 120,
                        "size": 8,
                        "duration": 2,
                        "opacity": 0.4,
                        "speed": 3
                    }
                }
            },
            "retina_detect": true
        });
    }



    // ==========================================================================
    // ✍️ DIVISOR DE TEXTO PARA ANIMAÇÃO DE LETRAS (Anime.js)
    // ==========================================================================
    function splitTextNodes(element) {
        if (!element) return;
        
        const childNodes = Array.from(element.childNodes);
        childNodes.forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent;
                if (text.trim() === '') return;
                
                const fragment = document.createDocumentFragment();
                // Split text by spaces to identify individual words
                const parts = text.split(/(\s+)/);
                
                parts.forEach(part => {
                    if (part.trim() === '') {
                        // Preserve space nodes
                        fragment.appendChild(document.createTextNode(part));
                    } else {
                        // Wrap word to prevent character-level line wrapping
                        const wordSpan = document.createElement('span');
                        wordSpan.className = 'word';
                        
                        for (let i = 0; i < part.length; i++) {
                            const char = part[i];
                            const letterSpan = document.createElement('span');
                            letterSpan.className = 'letter';
                            letterSpan.textContent = char;
                            wordSpan.appendChild(letterSpan);
                        }
                        
                        fragment.appendChild(wordSpan);
                    }
                });
                
                node.parentNode.replaceChild(fragment, node);
            } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'BR') {
                splitTextNodes(node);
            }
        });
    }

    // Executar revelação tipográfica na Hero
    const heroHeading = document.getElementById('hero-heading');
    if (heroHeading) {
        splitTextNodes(heroHeading);
        
        anime({
            targets: '#hero-heading .letter',
            opacity: [0, 1],
            translateY: [35, 0],
            rotateX: [-45, 0],
            filter: ['blur(12px)', 'blur(0px)'],
            delay: anime.stagger(20, {start: 350}),
            duration: 1100,
            easing: 'easeOutExpo'
        });
    }

    // ==========================================================================
    // ESTADO GLOBAL DA APLICAÇÃO (CARRINHO E DADOS DE PRODUTOS)
    // ==========================================================================
    const state = {
        cart: [],
        couponApplied: false,
        couponDiscount: 0.05, // 5% de desconto
        couponCode: "PRIMEIRAFOTO",
        polaroidCustomizer: {
            imageSrc: 'assets/couple.jpg', // Padrão
            size: 'normal',
            frame: 'classic',
            caption: 'Love is in the air',
            quantity: 1,
            unitPrice: 0.89
        },
        magnetCustomizer: {
            imageSrc: 'assets/sunset.jpg', // Padrão
            shape: 'square',
            quantity: 1,
            unitPrice: 1.29
        }
    };

    // Pool de fotos para a Hero
    const photoPool = [
        { src: 'assets/couple.jpg', caption: 'Com você, tudo faz sentido ♡' },
        { src: 'assets/sunset.jpg', caption: 'Pôr do sol ☀️' },
        { src: 'assets/pet.jpg', caption: 'Meu melhor amigo ♡' },
        { src: 'assets/travel.jpg', caption: 'Viajar faz bem! ♡' },
        { src: 'assets/friends.jpg', caption: 'Melhores risadas! ♡' }
    ];

    const captionsPool = [
        'Colecionando histórias ♡',
        'Dias de sol ☀️',
        'Momentos especiais ♡',
        'Tudo fica bem com você ♡',
        'Agradecer sempre ✨',
        'Melhor dia de todos ♡',
        'Meu lugar favorito ☀️',
        'Nossa história ♡'
    ];

    // ==========================================================================
    // HERO - MOCKUP DE FEED INSTAGRAM (MorphCard + Motion + Anime.js) — usado apenas em home.html
    // ==========================================================================
    (function initHeroInstagramFeed() {
        const cardEl = document.getElementById('hero-instagram-card');
        if (!cardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(cardEl);

        const feedSubtexts = [
            'Momentos reais ✦',
            'Fotos que ficam ✦',
            'Direto do coração ✦',
            'Lembranças em papel ✦',
            'Feito com carinho ✦'
        ];

        card.renderAsInstagram({
            avatar: photoPool[0].src,
            username: 'memoriarte.fotos',
            subtexts: feedSubtexts,
            photos: photoPool,
            likes: 128
        });

        // Entrada do card (Motion) — a flutuação em si é 100% CSS (@keyframes morphCardFloat), sempre ativa
        mAnimate(card.root, { opacity: [0, 1], scale: [0.92, 1], y: [30, 0] }, { duration: 0.9, delay: 0.4, easing: [0.22, 1, 0.36, 1] });

        // Carrossel contínuo de fotos, com curtida ocasional (nunca vira polaroid nesta página)
        card.startInstagramCarousel();

        // Primeira curtida logo na entrada, para dar vida imediata ao card
        setTimeout(() => card.triggerLike(), 2000);
    })();

    // ==========================================================================
    // HERO - POLAROIDS FLUTUANTES DINEÂMICAS E INTERATIVAS (usado apenas em index.html)
    // ==========================================================================
    const heroDeck = document.getElementById('hero-photo-deck');
    const heroDeckFront = document.getElementById('hero-photo-deck-front');
    let currentHeroCards = [];
    let photoIndex = 0;

    // Tamanhos definidos pelo CSS: normal, instax, instax-square, horizontal, mini
    const sizeClasses = ['polaroid-normal', 'polaroid-instax', 'polaroid-instax-square', 'polaroid-horizontal', 'polaroid-mini'];
    const frameClasses = ['frame-classic', 'frame-vintage', 'frame-pink', 'frame-dark', 'frame-floral'];

    // Tamanhos do deck (menores que os do MorphCard.POLAROID_SIZES, que são pensados
    // pra hero única em ~320px) — portados dos antigos .polaroid-{size} em px fixo, pra
    // manter o deck com a mesma escala visual de sempre, agora renderizado via MorphCard.
    const DECK_POLAROID_SIZES = {
        normal:          { width: 190, radius: 2, paddingTop: 12, paddingSides: 12, paddingBottom: 24, photoRatio: '1 / 1' },
        instax:          { width: 140, radius: 2, paddingTop: 10, paddingSides: 10, paddingBottom: 30, photoRatio: '3 / 4' },
        'instax-square': { width: 170, radius: 2, paddingTop: 10, paddingSides: 10, paddingBottom: 22, photoRatio: '1 / 1' },
        horizontal:      { width: 220, radius: 2, paddingTop: 10, paddingSides: 10, paddingBottom: 22, photoRatio: '4 / 3' },
        mini:            { width: 100, radius: 2, paddingTop: 8,  paddingSides: 8,  paddingBottom: 20, photoRatio: '3 / 4' }
    };

    // Pre-arranged layouts with carefully distributed coordinates to prevent overlapping
    const prearrangedLayouts = [
        // Layout A — slots 1-4 usados na home2 (2 atrás + 2 na frente da polaroid
        // principal); o 5º slot só aparece no deck completo da index.html.
        [
            { left: '8%',  top: '8%',  rZ: -12, z: -50, size: 'polaroid-instax',        zIndex: 11, layer: 'back' },
            { left: '26%', top: '55%', rZ: 6,   z: 10,  size: 'polaroid-normal',        zIndex: 14, layer: 'front' },
            { left: '50%', top: '15%', rZ: -4,  z: 40,  size: 'polaroid-instax-square', zIndex: 15, layer: 'front' },
            { left: '72%', top: '58%', rZ: 10,  z: -30, size: 'polaroid-horizontal',    zIndex: 12, layer: 'back' },
            { left: '84%', top: '10%', rZ: -8,  z: -70, size: 'polaroid-mini',          zIndex: 10, layer: 'back' }
        ],
        // Layout B
        [
            { left: '10%', top: '22%', rZ: 8,   z: -20, size: 'polaroid-normal',        zIndex: 12, layer: 'back' },
            { left: '26%', top: '65%', rZ: -14, z: -60, size: 'polaroid-mini',          zIndex: 11, layer: 'back' },
            { left: '46%', top: '38%', rZ: -3,  z: 50,  size: 'polaroid-instax-square', zIndex: 15, layer: 'front' },
            { left: '68%', top: '8%',  rZ: 6,   z: -30, size: 'polaroid-instax',        zIndex: 13, layer: 'front' },
            { left: '82%', top: '52%', rZ: -10, z: -50, size: 'polaroid-normal',        zIndex: 12, layer: 'back' }
        ],
        // Layout C
        [
            { left: '6%',  top: '6%',  rZ: -6,  z: -80, size: 'polaroid-mini',          zIndex: 10, layer: 'back' },
            { left: '18%', top: '48%', rZ: 10,  z: 20,  size: 'polaroid-horizontal',    zIndex: 14, layer: 'front' },
            { left: '42%', top: '12%', rZ: -4,  z: -10, size: 'polaroid-normal',        zIndex: 13, layer: 'back' },
            { left: '65%', top: '58%', rZ: 4,   z: 40,  size: 'polaroid-instax-square', zIndex: 15, layer: 'front' },
            { left: '84%', top: '22%', rZ: -12, z: -40, size: 'polaroid-instax',        zIndex: 11, layer: 'back' }
        ],
        // Layout D
        [
            { left: '8%',  top: '55%', rZ: -10, z: -40, size: 'polaroid-instax-square', zIndex: 12, layer: 'back' },
            { left: '24%', top: '12%', rZ: 6,   z: 15,  size: 'polaroid-normal',        zIndex: 14, layer: 'front' },
            { left: '48%', top: '52%', rZ: -5,  z: 50,  size: 'polaroid-horizontal',    zIndex: 15, layer: 'front' },
            { left: '72%', top: '18%', rZ: 8,   z: -20, size: 'polaroid-instax',        zIndex: 13, layer: 'back' },
            { left: '85%', top: '58%', rZ: -8,  z: -70, size: 'polaroid-mini',          zIndex: 11, layer: 'back' }
        ]
    ];

    let lastLayoutIdx = -1;

    function getSpacedSlots(clusterFactor = 1) {
        let idx;
        do {
            idx = Math.floor(Math.random() * prearrangedLayouts.length);
        } while (idx === lastLayoutIdx && prearrangedLayouts.length > 1);
        lastLayoutIdx = idx;
        const layout = prearrangedLayouts[idx];

        if (clusterFactor === 1) return layout;

        // Aproxima cada slot do centro (50%/50%) mantendo o mesmo "desenho" do layout,
        // só mais compacto — usado quando existe uma polaroid principal na cena
        // (home2.html), pra o deck ficar visivelmente ao redor/atrás dela em vez de
        // espalhado pela hero inteira como em index.html (clusterFactor = 1, sem mudança).
        return layout.map((slot) => Object.assign({}, slot, {
            left: `${50 + (parseFloat(slot.left) - 50) * clusterFactor}%`,
            top: `${50 + (parseFloat(slot.top) - 50) * clusterFactor}%`
        }));
    }

    function createHeroScatteredPolaroid(photoData, slot, hasCaption, container) {
        const card = document.createElement('div');
        card.className = 'morph-card';
        card.innerHTML = `
            <div class="morph-header"></div>
            <div class="morph-image"></div>
            <div class="morph-footer"></div>
        `;

        // slot.size vem como "polaroid-normal" etc. (nome de classe legado) — MorphCard
        // usa só a chave ("normal") tanto pra POLAROID_SIZES quanto pra DECK_POLAROID_SIZES
        const sizeKey = slot.size.replace(/^polaroid-/, '');
        const frameKey = frameClasses[Math.floor(Math.random() * frameClasses.length)].replace(/^frame-/, '');

        const morphCard = new MorphCard(card);
        morphCard.renderAsPolaroid(
            { photo: photoData.src, caption: photoData.caption },
            sizeKey,
            Object.assign({ rotate: 0, frame: frameKey }, DECK_POLAROID_SIZES[sizeKey])
        );
        // A legenda visível começa vazia e é "digitada" depois (mesmo comportamento de
        // sempre) — o alt da imagem já foi preenchido com o texto completo acima
        const captionTextEl = card.querySelector('.morph-caption-text');
        if (captionTextEl) captionTextEl.textContent = '';
        card._morphCard = morphCard;

        // Position: use left/top percentages directly from slot
        card.style.position = 'absolute';
        card.style.left = slot.left;
        card.style.top = slot.top;

        (container || heroDeck).appendChild(card);

        // Set 3D transforms via GSAP (relative to positioned left/top) — a rotação em si
        // fica só por conta do GSAP (rotationZ via transform); o MorphCard não aplica
        // nenhuma rotação própria pra esses cards (rotate:0 passado acima)
        gsap.set(card, {
            rotationZ: slot.rZ,
            z: slot.z,
            zIndex: slot.zIndex,
            opacity: 0,
            scale: 0.5
        });

        return card;
    }

    let maxZIndex = 20;

    function cycleHeroScattered() {
        if (!heroDeck) return;

        // Exit animation for current cards
        if (currentHeroCards.length > 0) {
            gsap.to(currentHeroCards, {
                opacity: 0,
                scale: 0.4,
                rotationZ: (i) => (Math.random() * 60) - 30,
                y: (i) => i % 2 === 0 ? -120 : 120,
                duration: 0.9,
                stagger: 0.07,
                ease: 'power2.inOut',
                onComplete: () => {
                    currentHeroCards.forEach(c => c.remove());
                    currentHeroCards = [];
                    renderRound();
                }
            });
        } else {
            renderRound();
        }

        function renderRound() {
            // Layout original (mesmo espalhamento de sempre, testado em index.html) —
            // clusterizar demais os slots pra perto do centro fazia os cards ficarem
            // escondidos atrás da própria polaroid principal (com z-index abaixo dela
            // e posição quase idêntica, ficavam 100% cobertos). O efeito de "sair de
            // trás dela" já fica claro com o nascimento a partir do centro (abaixo) +
            // o z-index mais baixo do deck.
            const hasMainCard = !!document.getElementById('hero-morph-card');
            // Na home2 (com polaroid principal) usamos só 4 dos 5 slots do layout
            // (2 atrás + 2 na frente, conforme a tag `layer` de cada slot); na
            // index.html (sem polaroid principal) o deck completo de 5 continua igual.
            const slots = hasMainCard ? getSpacedSlots().slice(0, 4) : getSpacedSlots();

            // Os novos cards nascem do centro do deck — que é onde a polaroid principal
            // está centralizada — em vez de simplesmente aparecerem já no lugar final.
            // Cálculo feito só com % do próprio deck (sem misturar com
            // getBoundingClientRect do card principal, que fica "dentro" de outro
            // contexto 3D/perspective e dava origem a deslocamentos errados, jogando
            // os cards pra fora da hero).
            const deckRect = hasMainCard ? heroDeck.getBoundingClientRect() : null;

            slots.forEach((slot, idx) => {
                const photo = photoPool[photoIndex % photoPool.length];
                photoIndex++;

                // ~40% chance of no caption
                const hasCaption = Math.random() > 0.4;
                const captionText = hasCaption
                    ? (Math.random() > 0.5 ? photo.caption : captionsPool[Math.floor(Math.random() * captionsPool.length)])
                    : '';

                // Slots marcados como 'front' vão para a camada de cima (z-index acima
                // da polaroid principal); os demais vão para a camada de trás de sempre.
                // Sem polaroid principal (index.html) tudo cai na camada única de trás.
                const targetContainer = (hasMainCard && slot.layer === 'front' && heroDeckFront) ? heroDeckFront : heroDeck;
                const card = createHeroScatteredPolaroid({ src: photo.src, caption: captionText }, slot, hasCaption, targetContainer);

                // Each card gets a unique parallax attraction force (0.3 – 1.8)
                // Lower value = more attracted to cursor (moves more), higher = less attracted
                card._parallaxForce = 0.3 + Math.random() * 1.5;

                currentHeroCards.push(card);

                // Nasce do centro do deck (onde a polaroid principal está) até o lugar final
                if (deckRect && deckRect.width && deckRect.height) {
                    const slotCenterX = (parseFloat(slot.left) / 100) * deckRect.width;
                    const slotCenterY = (parseFloat(slot.top) / 100) * deckRect.height;
                    gsap.set(card, {
                        x: (deckRect.width / 2) - slotCenterX,
                        y: (deckRect.height / 2) - slotCenterY
                    });
                }

                // Entrance animation: fly in from behind/sides with bounce (ou, quando há
                // polaroid principal, "nascendo" de trás dela até o lugar final no deck)
                gsap.to(card, {
                    opacity: 1,
                    scale: 1,
                    x: 0,
                    y: 0,
                    duration: 1.3,
                    delay: idx * 0.12,
                    ease: 'back.out(1.4)',
                    onComplete: () => {
                        // Typewriter caption only if card has one
                        if (hasCaption && captionText && card._morphCard) {
                            card._morphCard.typewriteCaption(captionText, { typewriterMinDelay: 80, typewriterMaxDelay: 50 });
                        }
                        startFloatingScattered(card);
                    }
                });
            });
        }
    }

    function startFloatingScattered(card) {
        if (!card.parentNode) return;

        const floatY = (Math.random() * 14) + 6;
        const floatX = (Math.random() * 8) - 4;
        const floatRot = (Math.random() * 4) - 2;
        const duration = (Math.random() * 2.5) + 3.5;

        gsap.to(card, {
            x: `+=${floatX}`,
            y: `+=${floatY}`,
            rotationZ: `+=${floatRot}`,
            duration: duration,
            yoyo: true,
            repeat: -1,
            ease: 'sine.inOut'
        });
    }

    // Per-card individual parallax mouse tracking
    // Each card has its own _parallaxForce, creating a layered depth sensation
    let heroMouseRaw = { x: 0, y: 0 };
    let heroMouseLerp = { x: 0, y: 0 };
    let heroMouseActive = false;

    const heroSection = document.querySelector('.hero');
    if (heroSection) {
        heroSection.addEventListener('mousemove', (e) => {
            const rect = heroSection.getBoundingClientRect();
            // Normalized -1 to +1
            heroMouseRaw.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            heroMouseRaw.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
            heroMouseActive = true;
        });

        heroSection.addEventListener('mouseleave', () => {
            heroMouseRaw.x = 0;
            heroMouseRaw.y = 0;
            heroMouseActive = false;
        });
    }

    // Per-card offset state (smooth lerp per card)
    const cardMouseState = new WeakMap();

    gsap.ticker.add(() => {
        // Global lerp of mouse
        heroMouseLerp.x += (heroMouseRaw.x - heroMouseLerp.x) * 0.07;
        heroMouseLerp.y += (heroMouseRaw.y - heroMouseLerp.y) * 0.07;

        // Apply per-card parallax using each card's unique force
        currentHeroCards.forEach(card => {
            if (!card.parentNode) return;
            const force = card._parallaxForce || 1;

            // Get or create per-card lerp state
            if (!cardMouseState.has(card)) {
                cardMouseState.set(card, { cx: 0, cy: 0 });
            }
            const state = cardMouseState.get(card);

            // Each card has its own lerp speed too (more force = snappier response)
            const lerpSpeed = 0.04 + (force / 1.8) * 0.06;
            const maxShift = 28 * force; // more force = more displacement

            state.cx += (heroMouseLerp.x * maxShift - state.cx) * lerpSpeed;
            state.cy += (heroMouseLerp.y * maxShift - state.cy) * lerpSpeed;

            // Apply as an additional x/y offset on top of float animation
            // We use a CSS custom property approach to not conflict with GSAP float
            gsap.set(card, {
                '--px': `${state.cx}px`,
                '--py': `${state.cy}px`
            });
        });
    });

    // Initialize cycling gallery (cycle every 9s)
    // Em home2.html a primeira exibição é disparada pelo intro do MorphCard
    // (initHeroInstagramIntro); home3.html usa o modelo de perfil (sem deck)
    if (!document.getElementById('hero-morph-card')
        && !document.getElementById('hero-camera-morph-card')
        && !document.getElementById('hero-profile-morph-card')) {
        cycleHeroScattered();
        setInterval(cycleHeroScattered, 9000);
    }

    // ==========================================================================
    // HERO - INTRO INSTAGRAM → POLAROID (MorphCard + Motion + Anime.js) — usado apenas em home2.html
    // ==========================================================================
    (function initHeroInstagramIntro() {
        const morphCardEl = document.getElementById('hero-morph-card');
        if (!morphCardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(morphCardEl);

        const introPhoto = photoPool[0]; // mesma foto/legenda que abrem o deck de polaroids logo depois
        card.renderAsInstagram({
            avatar: introPhoto.src,
            username: 'memoriarte.fotos',
            subtext: 'Momentos reais ✦',
            photo: introPhoto.src,
            caption: introPhoto.caption,
            likes: 128
        });

        // Tempo em tela como post do Instagram antes de começar a virar polaroid
        const INTRO_TRIGGER_DELAY = 3200; // ms
        // Espera só o suficiente pra moldura/imagem terminarem de virar polaroid
        // (frameDelay + frameDuration do MorphCard.DEFAULT_MORPH_TIMING, + folga) — não
        // espera a legenda inteira terminar de digitar, senão o deck demora demais pra nascer
        const DECK_DELAY = 2000; // ms
        // Tamanho um pouco menor pra polaroid principal quando o deck aparece ao redor dela
        const MAIN_CARD_SHRINK_WIDTH = 230; // px

        // Entrada do card (Motion) — a flutuação em si é 100% CSS (@keyframes morphCardFloat), sempre ativa
        mAnimate(card.root, { opacity: [0, 1], scale: [0.92, 1], y: [30, 0] }, { duration: 0.9, delay: 0.4, easing: [0.22, 1, 0.36, 1] });

        // Curtida rápida para dar vida ao card antes da transformação (mesmo efeito do home.html)
        setTimeout(() => {
            card.triggerLike();
        }, 1200);

        // Dispara a transformação (Instagram → Polaroid) depois que o card já foi "lido"
        setTimeout(() => {
            card.morphToPolaroid({ photo: introPhoto.src, caption: introPhoto.caption }, 'normal', { captionEffect: 'letters' });

            // O deck de polaroids nasce de trás da polaroid principal e assume o resto
            // da cena assim que a moldura já virou polaroid (a legenda pode continuar
            // digitando em paralelo, sem travar o deck)
            setTimeout(() => {
                const fromWidth = getComputedStyle(card.root).width;
                mAnimate(card.root, { width: [fromWidth, `${MAIN_CARD_SHRINK_WIDTH}px`] }, { duration: 0.7, easing: [0.22, 1, 0.36, 1] });

                cycleHeroScattered();
                setInterval(cycleHeroScattered, 9000);
            }, DECK_DELAY);
        }, INTRO_TRIGGER_DELAY);
    })();

    // ==========================================================================
    // HERO - INTRO CÂMERA → POLAROID (MorphCard + Motion) — usado apenas em home3.html
    // A foto aparece dentro da "tela" do ícone da câmera (assets/camera-screen.svg)
    // e, depois de um tempo, o MorphCard assume o formato de polaroid.
    // ==========================================================================
    (function initHeroCameraIntro() {
        const morphCardEl = document.getElementById('hero-camera-morph-card');
        if (!morphCardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(morphCardEl);
        const cameraIcon = document.querySelector('#hero-camera-frame .camera-frame-icon');

        const introPhoto = photoPool[0]; // mesma foto/legenda que abrem o deck de polaroids logo depois
        card.renderAsCameraScreen({
            photo: introPhoto.src,
            caption: introPhoto.caption
        });

        // Tempo em tela como foto no visor da câmera antes de começar a virar polaroid
        const INTRO_TRIGGER_DELAY = 3200; // ms
        // Espera antes do deck de polaroids assumir o resto da cena (dá tempo da transformação assentar)
        const DECK_DELAY = 2600; // ms

        // Entrada do card e do ícone da câmera (Motion)
        mAnimate(card.root, { opacity: [0, 1], scale: [0.92, 1], y: [30, 0] }, { duration: 0.9, delay: 0.4, easing: [0.22, 1, 0.36, 1] });
        if (cameraIcon) {
            mAnimate(cameraIcon, { opacity: [0, 0.94], scale: [0.92, 1] }, { duration: 0.9, delay: 0.4, easing: [0.22, 1, 0.36, 1] });
        }

        // Dispara a transformação (Câmera → Polaroid) depois que a foto já "assentou" na tela
        // (o morphToPolaroid já toca o flash da câmera e desfaz o ícone sozinho)
        setTimeout(() => {
            card.morphToPolaroid({ photo: introPhoto.src, caption: introPhoto.caption }, 'normal', { captionEffect: 'letters' });

            // O deck de polaroids assume o restante da cena ao redor da polaroid principal,
            // já com a transformação e a legenda assentadas
            setTimeout(() => {
                cycleHeroScattered();
                setInterval(cycleHeroScattered, 9000);
            }, DECK_DELAY);
        }, INTRO_TRIGGER_DELAY);
    })();

    // ==========================================================================
    // HERO - PERFIL INSTAGRAM COM GRID DE FOTOS (MorphCard + Motion) — usado apenas em home3.html
    // ==========================================================================
    (function initHeroProfileShowcase() {
        const morphCardEl = document.getElementById('hero-profile-morph-card');
        if (!morphCardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(morphCardEl);

        // Reaproveita o pool de fotos existente, repetindo a primeira pra fechar uma grid 3x2
        const gridPhotos = [...photoPool, photoPool[0]];

        card.renderAsProfile({
            avatar: photoPool[0].src,
            username: 'memoriarte.fotos',
            name: 'Ateliê Memoriarte',
            bio: 'Lembranças reais em polaroid ✦',
            bioLink: 'memoriarte.fotos',
            stats: { posts: 334, followers: '21.1K', following: 134 },
            highlights: [
                { label: 'Polaroids', icon: 'fa-image' },
                { label: 'Ímãs', icon: 'fa-magnet' },
                { label: 'Kits', icon: 'fa-gift' },
                { label: 'Clientes', icon: 'fa-heart' }
            ],
            photos: gridPhotos
        });

        // Entrada do card (Motion)
        mAnimate(card.root, { opacity: [0, 1], scale: [0.92, 1], y: [30, 0] }, { duration: 0.9, delay: 0.4, easing: [0.22, 1, 0.36, 1] });

        // Revelação em cascata das fotos da grid, logo depois do card assentar
        const gridItems = card.image.querySelectorAll('.morph-profile-grid-item');
        gridItems.forEach((item, i) => {
            mAnimate(item, { opacity: [0, 1], scale: [0.85, 1] }, {
                duration: 0.5,
                delay: 0.9 + i * 0.07,
                easing: [0.22, 1, 0.36, 1]
            });
        });
    })();

    // ==========================================================================
    // SIZES COMPARISON CAROUSEL LINEUP SECTION
    // ==========================================================================
    const sizesData = {
        'mini': {
            badge: 'COMPACTA',
            title: 'Mini Polaroid',
            dims: '4,6 × 4,6 cm (Foto: 3,4 × 3,4 cm)',
            price: 'R$ 0,79',
            desc: 'A menor da família, ideal para carregar na carteira, colar no verso do celular ou criar varais de recordações super delicados.'
        },
        'instax': {
            badge: 'DELICADA',
            title: 'Instax Mini',
            dims: '5,4 × 8,6 cm (Foto: 4,6 × 6,2 cm)',
            price: 'R$ 0,99',
            desc: 'O formato clássico das câmeras instantâneas Instax. Retangular vertical, excelente para álbuns de viagem e painéis magnéticos.'
        },
        'instax-square': {
            badge: 'QUADRADA',
            title: 'Instax Square',
            dims: '6,2 × 6,2 cm (Foto: 6,2 × 6,2 cm)',
            price: 'R$ 1,09',
            desc: 'O charme quadrado perfeito. Excelente para retratos centralizados e composições minimalistas modernas.'
        },
        'horizontal': {
            badge: 'PANORÂMICA',
            title: 'Polaroid Horizontal (Wide)',
            dims: '10,2 × 7,6 cm (Foto: 9,0 × 6,2 cm)',
            price: 'R$ 1,19',
            desc: 'O formato wide dá uma atmosfera cinematográfica única. Perfeito para fotos de paisagem, horizontes e grandes fotos de grupo com amigos.'
        },
        'normal': {
            badge: 'CLÁSSICA',
            title: 'Polaroid Normal',
            dims: '7,9 × 7,9 cm (Foto: 7,9 × 7,9 cm)',
            price: 'R$ 0,89',
            desc: 'A legítima e inconfundível. Com borda branca inferior ideal para legendar momentos especiais à mão. O formato mais amado do mundo.'
        }
    };

    const sizeKeys = ['mini', 'instax', 'instax-square', 'horizontal', 'normal'];

    const slots = [
        { left: '12%', scale: 0.75, rZ: -12, zIndex: 5, opacity: 0.65 },
        { left: '31%', scale: 0.9,  rZ: -5,  zIndex: 8, opacity: 0.95 },
        { left: '50%', scale: 1.15, rZ: 1,   zIndex: 10, opacity: 1 },
        { left: '69%', scale: 0.9,  rZ: 6,   zIndex: 8, opacity: 0.95 },
        { left: '88%', scale: 0.75, rZ: 13,  zIndex: 5, opacity: 0.65 }
    ];

    const lineupContainer = document.getElementById('sizes-lineup');
    const lineupItems = document.querySelectorAll('.lineup-item');
    const detailsBox = document.getElementById('size-details-box');
    const detailsBadge = document.getElementById('details-badge');
    const detailsTitle = document.getElementById('details-title');
    const detailsDims = document.getElementById('details-dims');
    const detailsDesc = document.getElementById('details-desc');
    const detailsPriceValue = document.getElementById('details-price-value');
    const detailsBtnCta = document.getElementById('details-btn-cta');

    const btnPrev = document.getElementById('details-prev');
    const btnNext = document.getElementById('details-next');
    const lineupDots = document.querySelectorAll('#slider-dots .dot');

    let activeIdx = 4; // Start with Normal size (index 4)

    // 1. Independent floating anims on the card wraps to not conflict with layout GSAP positioning
    lineupItems.forEach(item => {
        const card = item.querySelector('.lineup-demo-card');
        if (!card) return;

        const floatY = (Math.random() * 8) + 4;
        const floatX = (Math.random() * 4) - 2;
        const floatRot = (Math.random() * 2) - 1;
        const duration = (Math.random() * 2) + 3;

        gsap.to(card, {
            x: `+=${floatX}`,
            y: `+=${floatY}`,
            rotationZ: `+=${floatRot}`,
            duration: duration,
            yoyo: true,
            repeat: -1,
            ease: 'sine.inOut'
        });
    });

    // 2. Scroll Reveal Observer for carousel area
    if (lineupContainer) {
        const sizeObserver = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    lineupContainer.classList.add('revealed');
                    sizeObserver.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });
        sizeObserver.observe(lineupContainer);
    }

    // 3. Carousel Rotator Layout Logic
    function updateDetailsBox(size) {
        const data = sizesData[size];
        if (!data || !detailsBox) return;

        gsap.to(detailsBox, {
            opacity: 0.4,
            y: 8,
            duration: 0.15,
            onComplete: () => {
                detailsBadge.textContent = data.badge;
                detailsBadge.className = 'details-badge';
                if (size === 'instax') detailsBadge.classList.add('size-badge-warm');
                if (size === 'instax-square') detailsBadge.classList.add('size-badge-pink');
                if (size === 'horizontal') detailsBadge.classList.add('size-badge-dark');

                detailsTitle.textContent = data.title;
                detailsDims.textContent = data.dims;
                detailsDesc.textContent = data.desc;
                detailsPriceValue.textContent = data.price;
                
                detailsBtnCta.setAttribute('data-size', size);
                detailsBtnCta.dataset.size = size;

                gsap.to(detailsBox, {
                    opacity: 1,
                    y: 0,
                    duration: 0.25
                });
            }
        });
    }

    function updateLineupCarousel() {
        lineupItems.forEach((item, j) => {
            // Formula to compute slot index: focused element activeIdx goes to slots[2]
            const slotIndex = (j - activeIdx + 2 + 5) % 5;
            const slot = slots[slotIndex];

            if (slotIndex === 2) {
                item.classList.add('active');
            } else {
                item.classList.remove('active');
            }

            // Animate parent item to absolute coordinates
            gsap.to(item, {
                left: slot.left,
                xPercent: -50,
                scale: slot.scale,
                rotationZ: slot.rZ,
                zIndex: slot.zIndex,
                opacity: slot.opacity,
                duration: 0.8,
                ease: 'power3.out',
                overwrite: 'auto'
            });
        });

        // Update dot indicator states
        lineupDots.forEach((dot, idx) => {
            if (idx === activeIdx) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });

        // Update details text box
        const sizeKey = sizeKeys[activeIdx];
        updateDetailsBox(sizeKey);
    }

    // 4. Bind Carousel navigation events
    lineupItems.forEach((item, idx) => {
        item.addEventListener('click', () => {
            activeIdx = idx;
            updateLineupCarousel();
        });
    });

    if (btnPrev) {
        btnPrev.addEventListener('click', () => {
            activeIdx = (activeIdx - 1 + 5) % 5;
            updateLineupCarousel();
        });
    }

    if (btnNext) {
        btnNext.addEventListener('click', () => {
            activeIdx = (activeIdx + 1) % 5;
            updateLineupCarousel();
        });
    }

    lineupDots.forEach(dot => {
        dot.addEventListener('click', () => {
            activeIdx = parseInt(dot.dataset.index);
            updateLineupCarousel();
        });
    });

    // Initial setup lineup positioning
    updateLineupCarousel();

    // ==========================================================================
    // INTERAÇÕES GERAIS DE NAVEGAÇÃO E ANIMAÇÃO ENTRADA (GSAP)
    // ==========================================================================
    
    // Efeito scroll no Header
    window.addEventListener('scroll', () => {
        const header = document.getElementById('main-header');
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });

    // Animação de entrada dos blocos secundários da Hero (Slide + Fade suave)
    gsap.from("#hero-badge", { opacity: 0, y: -15, duration: 0.8, delay: 0.2, ease: "power2.out" });
    gsap.from("#hero-paragraph", { opacity: 0, y: 15, duration: 0.8, delay: 0.6, ease: "power2.out" });
    gsap.from(".hero-btns", { opacity: 0, y: 15, duration: 0.8, delay: 0.8, ease: "power2.out" });
    gsap.from(".hero-highlights", { opacity: 0, y: 15, duration: 0.8, delay: 1.0, ease: "power2.out" });
    gsap.from("#hero-photo-deck", { opacity: 0, scale: 0.96, duration: 1.2, delay: 0.4, ease: "power3.out" });
    // Entrada do card do mockup Instagram (home.html) é feita via Motion dentro de initHeroInstagramMockup()

    // 🌪️ OTIMIZAÇÃO PERFORMANCE: REVEAL SUAVE NO SCROLL COM STAGGER POR SEÇÃO (Sem Blurs Pesados)
    // Seção Como Funciona
    gsap.from(".how-header h2, .how-step", {
        scrollTrigger: {
            trigger: ".how-it-works",
            start: "top 85%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 25,
        stagger: 0.1,
        duration: 0.8,
        ease: "power2.out"
    });

    // Seção Produtos
    gsap.from(".products-section .section-header, .product-card", {
        scrollTrigger: {
            trigger: ".products-section",
            start: "top 85%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 25,
        stagger: 0.15,
        duration: 0.8,
        ease: "power2.out"
    });

    // Seção Inspirações
    gsap.from(".inspiration-info, .ins-card", {
        scrollTrigger: {
            trigger: ".inspiration-section",
            start: "top 85%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 25,
        stagger: 0.15,
        duration: 0.8,
        ease: "power2.out"
    });

    // Seção Estatísticas
    gsap.from(".badges-bar .badge-item", {
        scrollTrigger: {
            trigger: ".trust-badges",
            start: "top 90%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 20,
        stagger: 0.1,
        duration: 0.7,
        ease: "power2.out"
    });

    // Seção Depoimentos
    gsap.from(".testimonials-section .section-title, .testimonial-card", {
        scrollTrigger: {
            trigger: ".testimonials-section",
            start: "top 85%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 25,
        stagger: 0.15,
        duration: 0.8,
        ease: "power2.out"
    });

    // Banner de Desconto
    gsap.from(".promo-card", {
        scrollTrigger: {
            trigger: ".promo-banner",
            start: "top 90%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 25,
        duration: 0.8,
        ease: "power2.out"
    });

    // Rodapé
    gsap.from("footer .footer-grid > *", {
        scrollTrigger: {
            trigger: "footer",
            start: "top 95%",
            toggleActions: "play none none none"
        },
        opacity: 0,
        y: 20,
        stagger: 0.08,
        duration: 0.8,
        ease: "power2.out"
    });

    // ==========================================================================
    // MODAIS E CUSTOMIZADORES INTERATIVOS
    // ==========================================================================
    const polaroidModal = document.getElementById('polaroid-customizer-modal');
    const magnetModal = document.getElementById('magnet-customizer-modal');
    const successModal = document.getElementById('checkout-success-modal');

    // Fechar modais genérico
    document.querySelectorAll('.close-modal-btn, .modal-overlay').forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-overlay') || e.target.closest('.close-modal-btn')) {
                document.querySelectorAll('.modal-overlay').forEach(modal => modal.classList.remove('open'));
            }
        });
    });

    // Abrir customizador de polaroids
    document.querySelectorAll('.btn-open-polaroid-customizer').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            polaroidModal.classList.add('open');
            initPolaroidPreviewParallax();

            // Sync size from dataset if present
            const targetSize = btn.dataset.size || btn.getAttribute('data-size');
            if (targetSize) {
                const opt = document.querySelector(`#polaroid-size-selector .selector-option[data-size="${targetSize}"]`);
                if (opt) opt.click();
            }
        });
    });

    // Abrir customizador de imãs
    document.querySelectorAll('.btn-open-magnet-customizer').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            magnetModal.classList.add('open');
        });
    });

    // --------------------------------------------------------------------------
    // Lógica do Customizador de Polaroids
    // --------------------------------------------------------------------------
    const polaroidFileInput = document.getElementById('polaroid-file-input');
    const polaroidPreviewImg = document.getElementById('polaroid-preview-img');
    const polaroidUploadTip = document.getElementById('polaroid-upload-tip');
    const polaroidCaptionInput = document.getElementById('polaroid-caption-input');
    const polaroidPreviewCaption = document.getElementById('polaroid-preview-caption');
    const polaroidLiveCard = document.getElementById('polaroid-live-card');
    const polaroidUnitPriceEl = document.getElementById('polaroid-unit-price');
    const polaroidQtyValEl = document.getElementById('polaroid-customizer-qty');

    // Simular Upload de Imagem no Preview
    polaroidFileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                polaroidPreviewImg.src = evt.target.result;
                state.polaroidCustomizer.imageSrc = evt.target.result;
                polaroidUploadTip.style.display = 'none';
            };
            reader.readAsDataURL(file);
        }
    });

    // Seleção de tamanho da Polaroid
    const sizeOptions = document.querySelectorAll('#polaroid-size-selector .selector-option');
    sizeOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            sizeOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            
            const size = opt.dataset.size;
            const price = parseFloat(opt.dataset.price);
            
            state.polaroidCustomizer.size = size;
            state.polaroidCustomizer.unitPrice = price;
            
            // Atualizar tamanho do preview visual da Polaroid
            polaroidLiveCard.className = `polaroid-card polaroid-${size} live-polaroid-preview frame-${state.polaroidCustomizer.frame}`;
            polaroidUnitPriceEl.textContent = `R$ ${price.toFixed(2)}`;
        });
    });

    // Seleção de moldura da Polaroid
    const frameOptions = document.querySelectorAll('#polaroid-frame-selector .selector-option');
    frameOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            frameOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            
            const frame = opt.dataset.frame;
            state.polaroidCustomizer.frame = frame;
            
            // Mudar classe do frame no preview da Polaroid
            polaroidLiveCard.className = `polaroid-card polaroid-${state.polaroidCustomizer.size} live-polaroid-preview frame-${frame}`;
        });
    });

    // Atualização da legenda em tempo real
    polaroidCaptionInput.addEventListener('input', (e) => {
        const val = e.target.value || 'Sua legenda aqui';
        polaroidPreviewCaption.textContent = val;
        state.polaroidCustomizer.caption = val;
    });

    // Controles de quantidade no customizador
    document.getElementById('btn-polaroid-qty-minus').addEventListener('click', () => {
        if (state.polaroidCustomizer.quantity > 1) {
            state.polaroidCustomizer.quantity--;
            polaroidQtyValEl.textContent = state.polaroidCustomizer.quantity;
        }
    });
    document.getElementById('btn-polaroid-qty-plus').addEventListener('click', () => {
        state.polaroidCustomizer.quantity++;
        polaroidQtyValEl.textContent = state.polaroidCustomizer.quantity;
    });

    // Adicionar Polaroid Customizada ao Carrinho
    document.getElementById('btn-add-polaroid-to-cart').addEventListener('click', () => {
        const item = {
            id: 'polaroid_' + Date.now(),
            type: 'Polaroid',
            title: `Polaroid (${state.polaroidCustomizer.size.toUpperCase()})`,
            details: `Borda: ${state.polaroidCustomizer.frame} | Legenda: "${state.polaroidCustomizer.caption}"`,
            imageSrc: state.polaroidCustomizer.imageSrc,
            quantity: state.polaroidCustomizer.quantity,
            price: state.polaroidCustomizer.unitPrice
        };
        
        addToCart(item);
        polaroidModal.classList.remove('open');
        openCartDrawer();
    });

    // Efeito Parallax/Tilt 3D no Preview da Polaroid com o Mouse
    const previewArea = document.getElementById('polaroid-preview-area');
    const tiltWrapper = document.getElementById('polaroid-3d-wrapper');

    function initPolaroidPreviewParallax() {
        if (!previewArea) return;
        previewArea.addEventListener('mousemove', (e) => {
            const rect = previewArea.getBoundingClientRect();
            const x = e.clientX - rect.left; // x position inside element.
            const y = e.clientY - rect.top;  // y position inside element.
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotX = -((y - centerY) / centerY) * 15; // Max 15 deg
            const rotY = ((x - centerX) / centerX) * 15;
            
            gsap.to(tiltWrapper, {
                rotationX: rotX,
                rotationY: rotY,
                transformOrigin: "center center",
                ease: "power1.out",
                duration: 0.3
            });
        });

        previewArea.addEventListener('mouseleave', () => {
            gsap.to(tiltWrapper, {
                rotationX: 0,
                rotationY: 0,
                ease: "power2.out",
                duration: 0.6
            });
        });
    }

    // --------------------------------------------------------------------------
    // Lógica do Customizador de Ímãs de Geladeira
    // --------------------------------------------------------------------------
    const magnetFileInput = document.getElementById('magnet-file-input');
    const magnetPreviewImg = document.getElementById('magnet-preview-img');
    const magnetLiveCard = document.getElementById('magnet-live-card');
    const magnetUnitPriceEl = document.getElementById('magnet-unit-price');
    const magnetQtyValEl = document.getElementById('magnet-customizer-qty');

    // Simular Upload de Imagem no Preview
    magnetFileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(evt) {
                magnetPreviewImg.src = evt.target.result;
                state.magnetCustomizer.imageSrc = evt.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    // Seleção de formato do Ímã
    const shapeOptions = document.querySelectorAll('#magnet-shape-selector .selector-option');
    shapeOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            shapeOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');
            
            const shape = opt.dataset.shape;
            const price = parseFloat(opt.dataset.price);
            
            state.magnetCustomizer.shape = shape;
            state.magnetCustomizer.unitPrice = price;
            
            // Mudar borda do preview (redondo / quadrado)
            magnetLiveCard.className = `magnet-card magnet-${shape}`;
            magnetUnitPriceEl.textContent = `R$ ${price.toFixed(2)}`;
        });
    });

    // Controles de quantidade no customizador
    document.getElementById('btn-magnet-qty-minus').addEventListener('click', () => {
        if (state.magnetCustomizer.quantity > 1) {
            state.magnetCustomizer.quantity--;
            magnetQtyValEl.textContent = state.magnetCustomizer.quantity;
        }
    });
    document.getElementById('btn-magnet-qty-plus').addEventListener('click', () => {
        state.magnetCustomizer.quantity++;
        magnetQtyValEl.textContent = state.magnetCustomizer.quantity;
    });

    // Adicionar Ímã Customizado ao Carrinho
    document.getElementById('btn-add-magnet-to-cart').addEventListener('click', () => {
        const item = {
            id: 'magnet_' + Date.now(),
            type: 'Ímã',
            title: `Ímã de Geladeira (${state.magnetCustomizer.shape.toUpperCase()})`,
            details: `Formato: ${state.magnetCustomizer.shape}`,
            imageSrc: state.magnetCustomizer.imageSrc,
            quantity: state.magnetCustomizer.quantity,
            price: state.magnetCustomizer.unitPrice
        };
        
        addToCart(item);
        magnetModal.classList.remove('open');
        openCartDrawer();
    });


    // ==========================================================================
    // GERENCIAMENTO DO CARRINHO DE COMPRAS (ESTADO E RENDERIZAÇÃO)
    // ==========================================================================
    const cartDrawer = document.getElementById('cart-drawer');
    const cartOverlay = document.getElementById('cart-drawer-overlay');
    const cartItemsList = document.getElementById('cart-drawer-items-list');
    const cartCounter = document.getElementById('cart-counter');
    const cartSubtotalEl = document.getElementById('cart-subtotal');
    const cartDiscountRow = document.getElementById('cart-discount-row');
    const cartDiscountEl = document.getElementById('cart-discount');
    const cartTotalEl = document.getElementById('cart-total');
    const cartEmptyMsg = document.getElementById('cart-empty-msg');

    // Adicionar item
    function addToCart(newItem) {
        // Verificar se já existe item idêntico para somar quantidade
        const existingItem = state.cart.find(i => 
            i.type === newItem.type && 
            i.details === newItem.details && 
            i.imageSrc === newItem.imageSrc
        );

        if (existingItem) {
            existingItem.quantity += newItem.quantity;
        } else {
            state.cart.push(newItem);
        }
        
        updateCartUI();
    }

    // Remover item
    function removeFromCart(itemId) {
        state.cart = state.cart.filter(i => i.id !== itemId);
        updateCartUI();
    }

    // Alterar quantidade de item no carrinho
    function changeQty(itemId, amount) {
        const item = state.cart.find(i => i.id === itemId);
        if (item) {
            item.quantity += amount;
            if (item.quantity <= 0) {
                removeFromCart(itemId);
            } else {
                updateCartUI();
            }
        }
    }

    // Atualizar HTML do Carrinho
    function updateCartUI() {
        // Limpar lista exceto a mensagem de vazio
        const items = cartItemsList.querySelectorAll('.cart-item');
        items.forEach(el => el.remove());

        let totalQty = 0;
        let subtotal = 0;

        if (state.cart.length === 0) {
            cartEmptyMsg.style.display = 'block';
        } else {
            cartEmptyMsg.style.display = 'none';
            
            state.cart.forEach(item => {
                totalQty += item.quantity;
                const itemTotal = item.price * item.quantity;
                subtotal += itemTotal;

                const itemRow = document.createElement('div');
                itemRow.className = 'cart-item';
                itemRow.dataset.id = item.id;
                
                // Polaroid/Magnet thumbnail HTML structure
                const previewFrameClass = item.type === 'Polaroid' ? 'cart-item-preview' : 'magnet-card magnet-square';
                const previewStyle = item.type === 'Polaroid' ? '' : 'width:50px; height:50px; flex-shrink:0;';
                
                itemRow.innerHTML = `
                    <div class="${previewFrameClass}" style="${previewStyle}">
                        <div class="thumb" style="width:100%; height:100%;">
                            <img src="${item.imageSrc}" alt="Miniatura">
                        </div>
                    </div>
                    <div class="cart-item-info">
                        <h4>${item.title}</h4>
                        <p>${item.details}</p>
                        <div class="cart-item-quantity">
                            <button class="qty-btn qty-minus" data-id="${item.id}">-</button>
                            <span class="qty-val">${item.quantity}</span>
                            <button class="qty-btn qty-plus" data-id="${item.id}">+</button>
                        </div>
                    </div>
                    <div class="cart-item-price">
                        R$ ${itemTotal.toFixed(2)}
                        <button class="remove-item-btn" data-id="${item.id}" aria-label="Remover"><i class="fa-regular fa-trash-can"></i></button>
                    </div>
                `;
                
                cartItemsList.appendChild(itemRow);
            });
        }

        // Atualizar contador do header
        cartCounter.textContent = totalQty;
        
        // Efeito rápido de "pulso" no contador de carrinho
        gsap.fromTo(cartCounter, { scale: 0.7 }, { scale: 1, duration: 0.3, ease: "back.out" });

        // Cálculos de descontos e taxas
        let discount = 0;
        if (state.couponApplied) {
            discount = subtotal * state.couponDiscount;
            cartDiscountRow.style.display = 'flex';
            cartDiscountEl.textContent = `- R$ ${discount.toFixed(2)}`;
        } else {
            cartDiscountRow.style.display = 'none';
        }

        const total = subtotal - discount;

        cartSubtotalEl.textContent = `R$ ${subtotal.toFixed(2)}`;
        cartTotalEl.textContent = `R$ ${total.toFixed(2)}`;

        // Re-vincular eventos para botões dinâmicos do carrinho
        cartItemsList.querySelectorAll('.qty-minus').forEach(btn => {
            btn.addEventListener('click', () => changeQty(btn.dataset.id, -1));
        });
        cartItemsList.querySelectorAll('.qty-plus').forEach(btn => {
            btn.addEventListener('click', () => changeQty(btn.dataset.id, 1));
        });
        cartItemsList.querySelectorAll('.remove-item-btn').forEach(btn => {
            btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
        });
    }

    // Controle de abertura/fechamento do painel do carrinho
    function openCartDrawer() {
        cartDrawer.classList.add('open');
        cartOverlay.classList.add('open');
    }

    function closeCartDrawer() {
        cartDrawer.classList.remove('open');
        cartOverlay.classList.remove('open');
    }

    document.getElementById('btn-cart').addEventListener('click', openCartDrawer);
    document.getElementById('btn-close-cart').addEventListener('click', closeCartDrawer);
    cartOverlay.addEventListener('click', closeCartDrawer);

    // Aplicar cupom de desconto no Carrinho
    document.getElementById('btn-apply-cart-coupon').addEventListener('click', () => {
        const inputVal = document.getElementById('cart-coupon-input').value.trim().toUpperCase();
        if (inputVal === state.couponCode) {
            state.couponApplied = true;
            updateCartUI();
            alert('Cupom PRIMEIRAFOTO aplicado! Você ganhou 5% de desconto.');
        } else {
            alert('Cupom inválido. Experimente PRIMEIRAFOTO');
        }
    });

    // Copiar cupom com um clique (usabilidade premium)
    function setupCopyCoupon(btnId, textVal) {
        const btn = document.getElementById(btnId);
        if (btn) {
            btn.addEventListener('click', () => {
                navigator.clipboard.writeText(textVal).then(() => {
                    const originalText = btn.textContent;
                    btn.textContent = "Copiado! ✓";
                    gsap.to(btn, { scale: 1.05, duration: 0.15, yoyo: true, repeat: 1 });
                    setTimeout(() => {
                        btn.textContent = originalText;
                    }, 2000);
                });
            });
        }
    }
    setupCopyCoupon('btn-copy-coupon-footer', state.couponCode);

    // Finalizar compra (simulação completa)
    document.getElementById('btn-checkout').addEventListener('click', () => {
        if (state.cart.length === 0) {
            alert('Seu carrinho está vazio. Adicione produtos antes de finalizar.');
            return;
        }
        
        closeCartDrawer();
        successModal.classList.add('open');
        
        // Limpar carrinho após compra simulada
        state.cart = [];
        state.couponApplied = false;
        document.getElementById('cart-coupon-input').value = "";
        updateCartUI();
    });

    document.getElementById('btn-success-close').addEventListener('click', () => {
        successModal.classList.remove('open');
    });
    document.getElementById('btn-close-success-modal').addEventListener('click', () => {
        successModal.classList.remove('open');
    });

    // ==========================================================================
    // INSPIRATION SLIDER - DRAG E NAVEGAÇÃO DE FOTOS
    // ==========================================================================
    const insTrack = document.getElementById('inspiration-track');
    if (insTrack) {
        Draggable.create(insTrack, {
            type: "x",
            edgeResistance: 0.8,
            bounds: {
                minX: -insTrack.scrollWidth + insTrack.parentElement.offsetWidth - 20,
                maxX: 0
            },
            inertia: true
        });
    }

    // ==========================================================================
    // TESTIMONIALS SLIDER - INTEGRADO COM PAGINAÇÃO POR BOTÕES
    // ==========================================================================
    const testTrack = document.getElementById('testimonial-slider-track');
    const dots = document.querySelectorAll('#testimonial-pagination .pag-dot');
    
    if (testTrack && dots.length > 0) {
        let currentSlide = 0;
        const totalSlides = dots.length;

        function goToSlide(index) {
            dots.forEach(d => d.classList.remove('active'));
            dots[index].classList.add('active');
            
            // Mover trilha de depoimentos
            const slideWidth = testTrack.children[0].offsetWidth + 24; // Card width + gap
            gsap.to(testTrack, {
                x: -index * slideWidth,
                duration: 0.6,
                ease: "power2.out"
            });
            currentSlide = index;
        }

        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const idx = parseInt(dot.dataset.index);
                goToSlide(idx);
            });
        });

        // Loop automático lento dos depoimentos
        setInterval(() => {
            let next = (currentSlide + 1) % totalSlides;
            goToSlide(next);
        }, 6000);
    }
});
