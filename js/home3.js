// ==========================================================================
// FOTOAFETO - HERO da home3.html (perfil Instagram com grid de fotos, MorphCard)
// Depende de js/common.js (window.photoPool) carregado antes deste.
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // HERO - PERFIL INSTAGRAM COM GRID DE FOTOS (MorphCard + Motion) — usado apenas em home3.html
    // ==========================================================================
    (function initHeroProfileShowcase() {
        const morphCardEl = document.getElementById('hero-profile-morph-card');
        if (!morphCardEl || typeof Motion === 'undefined') return;

        const { animate: mAnimate } = Motion;
        const card = new MorphCard(morphCardEl);

        // Reaproveita o pool de fotos existente, repetindo a primeira pra fechar uma grid 3x2
        const photoPool = window.photoPool;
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

});
