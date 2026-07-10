// ==========================================================================
// FOTOAFETO - DECK DE POLAROIDS ESPALHADAS (usado em index.html e home2.html)
// Em index.html o ciclo comeca sozinho (nao ha polaroid principal na cena).
// Em home2.html quem dispara o primeiro ciclo e o js/home2.js, depois que a
// polaroid principal termina de se transformar (chama window.cycleHeroScattered()).
// Depende de js/common.js (window.photoPool / window.captionsPool).
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // HERO - POLAROIDS FLUTUANTES DINEÂMICAS E INTERATIVAS (usado apenas em index.html)
    // ==========================================================================
    const photoPool = window.photoPool;
    const captionsPool = window.captionsPool;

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

    // Exposto globalmente para o js/home2.js poder disparar o primeiro ciclo
    // assim que a polaroid principal terminar de virar polaroid.
    window.cycleHeroScattered = cycleHeroScattered;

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

});
