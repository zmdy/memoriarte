// ==========================================================================
// FOTOAFETO - HERO estilo camera fotografica (Camera -> Polaroid)
// NAO utilizado por nenhuma pagina no momento (home3.html foi revertida para
// o modelo de perfil do Instagram). Mantido aqui, fora do bundle de nenhuma
// pagina, caso a ideia da camera volte a ser usada no futuro.
// Depende de js/common.js (window.photoPool) e de js/hero-polaroid-deck.js
// (window.cycleHeroScattered), caso venha a ser religado a alguma pagina.
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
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

        const photoPool = window.photoPool;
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
                window.cycleHeroScattered();
                setInterval(window.cycleHeroScattered, 9000);
            }, DECK_DELAY);
        }, INTRO_TRIGGER_DELAY);
    })();

});
