// ==========================================================================
// FOTOAFETO - HERO da home2.html (Instagram -> Polaroid, MorphCard + Motion)
// Depende de js/common.js (window.photoPool) e de js/hero-polaroid-deck.js
// (window.cycleHeroScattered), ambos carregados antes deste.
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // HERO - INTRO INSTAGRAM → POLAROID (MorphCard + Motion + Anime.js) — usado apenas em home2.html
    // ==========================================================================
    (function initHeroInstagramIntro() {
        const morphCardEl = document.getElementById('hero-morph-card');
        if (!morphCardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(morphCardEl);

        const photoPool = window.photoPool;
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
                mAnimate(card.root, { width: [fromWidth, `${MAIN_CARD_SHRINK_WIDTH}px`] }, { duration: 0.7, easing: [0.22, 1, 0.36, 1] })
                    .finished.then(() => card.rescaleCaptionFont(MAIN_CARD_SHRINK_WIDTH));

                window.cycleHeroScattered();
                setInterval(window.cycleHeroScattered, 9000);
            }, DECK_DELAY);
        }, INTRO_TRIGGER_DELAY);
    })();

});
