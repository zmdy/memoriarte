// ==========================================================================
// FOTOAFETO - HERO da home.html (mockup de feed do Instagram, MorphCard)
// Depende de js/common.js (window.photoPool) carregado antes deste.
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // HERO - MOCKUP DE FEED INSTAGRAM (MorphCard + Motion + Anime.js) — usado apenas em home.html
    // ==========================================================================
    (function initHeroInstagramFeed() {
        const cardEl = document.getElementById('hero-instagram-card');
        if (!cardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(cardEl);

        const photoPool = window.photoPool;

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

});
