// ==========================================================================
// FOTOAFETO - LOGICA COMUM A TODAS AS PAGINAS (index, home, home2, home3)
// Particles, split de texto do heading, estado global (carrinho), pool de
// fotos/legendas, carrossel de tamanhos, animacoes de scroll, modais dos
// customizadores, carrinho de compras e sliders de inspiracao/depoimentos.
//
// Expoe window.photoPool / window.captionsPool para os arquivos de hero
// especificos de cada pagina (js/hero-*.js), que carregam DEPOIS deste.
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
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

    // Exposto globalmente para os scripts de hero especificos de cada pagina
    // (js/hero-polaroid-deck.js, js/home.js, js/home2.js, js/home3.js), que
    // rodam em seus proprios listeners de DOMContentLoaded e precisam
    // reaproveitar o mesmo pool de fotos/legendas.
    window.photoPool = photoPool;
    window.captionsPool = captionsPool;

    // ==========================================================================
    // SIZES COMPARISON CAROUSEL LINEUP SECTION
    // ==========================================================================
    const sizesData = {
        'mini': {
            badge: 'COMPACTA',
            title: 'Mini Polaroid 5x7',
            dims: '5,0 × 7,0 cm (Foto: 4,4 × 4,9 cm)',
            price: 'R$ 0,79',
            desc: 'A menor da família, ideal para carregar na carteira, colar no verso do celular ou criar varais de recordações super delicados.'
        },
        'instax': {
            badge: 'TIRINHA',
            title: 'Tirinha 5x15 (3 fotos)',
            dims: '5,0 × 15,0 cm (Fotos: 4,4 × 3,9 cm)',
            price: 'R$ 1,50',
            desc: 'O formato clássico das cabines de fotos. Perfeito para contar uma história com 3 momentos especiais em sequência.'
        },
        'instax-square': {
            badge: 'QUADRADA',
            title: 'Polaroid Quadrada 7x7',
            dims: '7,0 × 7,0 cm (Foto: 6,4 × 4,4 cm)',
            price: 'R$ 1,09',
            desc: 'O charme quadrado perfeito. Excelente para retratos centralizados e composições minimalistas modernas.'
        },
        'horizontal': {
            badge: 'PANORÂMICA',
            title: 'Polaroid Horizontal 10x7',
            dims: '10,0 × 7,0 cm (Foto: 9,4 × 4,4 cm)',
            price: 'R$ 1,19',
            desc: 'O formato wide dá uma atmosfera cinematográfica única. Perfeito para fotos de paisagem, horizontes e grandes fotos de grupo com amigos.'
        },
        'normal': {
            badge: 'CLÁSSICA',
            title: 'Polaroid 7x10',
            dims: '7,0 × 10,0 cm (Foto: 6,4 × 7,4 cm)',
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

    // Card (MorphCard) que simula o tamanho físico do formato selecionado, na
    // coluna ao lado das informações — foto/legenda fixas, só o tamanho muda.
    const detailsSizeMorphCardEl = document.getElementById('details-size-morph-card');
    const detailsSizeMorphCard = (detailsSizeMorphCardEl && typeof MorphCard !== 'undefined')
        ? new MorphCard(detailsSizeMorphCardEl)
        : null;
    // Largura física real de cada formato (cm), usada só pra escalar a largura
    // do card em px — dá pra comparar visualmente o tamanho entre os formatos
    // (mesmos valores do "dims" de sizesData, só a primeira medida).
    const SIZE_DEMO_WIDTH_CM = {
        mini: 5.0,
        instax: 5.0,
        'instax-square': 7.0,
        horizontal: 10.0,
        normal: 7.0
    };
    const SIZE_DEMO_PX_PER_CM = 20;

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

                // Redimensiona o card de simulação de tamanho — foto e legenda fixas
                // (sempre a mesma), só a largura/proporção do card acompanha o formato.
                if (detailsSizeMorphCard) {
                    const demoWidth = Math.round((SIZE_DEMO_WIDTH_CM[size] || SIZE_DEMO_WIDTH_CM.normal) * SIZE_DEMO_PX_PER_CM);
                    detailsSizeMorphCard.renderAsPolaroid(
                        { photo: photoPool[0].src, caption: photoPool[0].caption },
                        size,
                        { width: demoWidth, frame: 'classic' }
                    );
                }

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
    // As seções abaixo (como-funciona, produtos, inspiração, estatísticas,
    // depoimentos, banner de desconto) só existem nas páginas home — guardado
    // com querySelector pra esse mesmo common.js poder ser reaproveitado em
    // páginas internas/blog sem essas seções, sem tentar criar ScrollTrigger
    // pra um trigger que não existe no DOM.
    // Seção Como Funciona
    if (document.querySelector(".how-it-works")) {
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
    }

    // Seção Produtos
    if (document.querySelector(".products-section")) {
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
    }

    // Seção Inspirações
    if (document.querySelector(".inspiration-section")) {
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
    }

    // Seção Estatísticas
    if (document.querySelector(".trust-badges")) {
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
    }

    // Seção Depoimentos
    if (document.querySelector(".testimonials-section")) {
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
    }

    // Banner de Desconto
    if (document.querySelector(".promo-banner")) {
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
    }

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

    // Abrir customizador de polaroids (modal em páginas antigas, scroll até o estúdio
    // inline em criar.html, ou navega para criar.html a partir de outras páginas)
    const criarStudioAnchor = document.getElementById('criar-studio-anchor');
    document.querySelectorAll('.btn-open-polaroid-customizer').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSize = btn.dataset.size || btn.getAttribute('data-size');

            if (polaroidModal) {
                polaroidModal.classList.add('open');
                initPolaroidPreviewParallax();
                if (targetSize) {
                    const opt = document.querySelector(`#polaroid-size-selector .selector-option[data-size="${targetSize}"]`);
                    if (opt) opt.click();
                }
            } else if (criarStudioAnchor) {
                criarStudioAnchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (targetSize) {
                    const opt = document.querySelector(`#polaroid-size-selector .selector-option[data-size="${targetSize}"]`);
                    if (opt) opt.click();
                }
            } else {
                // Página sem modal e sem estúdio inline (ex: index.html) — manda pra criar.html,
                // já levando o tamanho escolhido via querystring
                window.location.href = 'criar.html' + (targetSize ? `?size=${encodeURIComponent(targetSize)}` : '');
            }
        });
    });

    // Abrir customizador de imãs
    document.querySelectorAll('.btn-open-magnet-customizer').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            magnetModal?.classList.add('open');
        });
    });

    // --------------------------------------------------------------------------
    // Lógica do Customizador de Polaroids
    // (inline em criar.html, ou dentro do modal em páginas antigas — este bloco
    // inteiro só roda se os elementos existirem na página atual)
    // --------------------------------------------------------------------------
    const polaroidFileInput = document.getElementById('polaroid-file-input');
    const polaroidPreviewImg = document.getElementById('polaroid-preview-img');
    const polaroidUploadTip = document.getElementById('polaroid-upload-tip');
    const polaroidCaptionInput = document.getElementById('polaroid-caption-input');
    const polaroidPreviewCaption = document.getElementById('polaroid-preview-caption');
    const polaroidLiveCard = document.getElementById('polaroid-live-card');
    const polaroidUnitPriceEl = document.getElementById('polaroid-unit-price');
    const polaroidQtyValEl = document.getElementById('polaroid-customizer-qty');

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

    if (polaroidFileInput) {
        // Numa página sem modal (criar.html) o preview já fica visível o tempo todo — ativa o parallax direto
        if (!polaroidModal) initPolaroidPreviewParallax();

        // Simular Upload de Imagem no Preview
        polaroidFileInput.addEventListener('change', function(e) {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(evt) {
                    state.polaroidCustomizer.imageSrc = evt.target.result;
                    if (state.polaroidCustomizer.size === 'tirinha') {
                        const imgs = polaroidLiveCard.querySelectorAll('.photo-container img');
                        if (imgs.length > 0) {
                            imgs.forEach(img => img.src = evt.target.result);
                        }
                    } else {
                        const mainImg = document.getElementById('polaroid-preview-img');
                        if (mainImg) mainImg.src = evt.target.result;
                    }
                    const tip = document.getElementById('polaroid-upload-tip');
                    if (tip) tip.style.display = 'none';
                };
                reader.readAsDataURL(file);
            }
        });

        // Seleção de tamanho da Polaroid
        const sizeOptions = document.querySelectorAll('#polaroid-size-selector .selector-option');
        const traditionalBorderGroup = document.getElementById('traditional-border-group');
        const polaroidCaptionGroup = document.getElementById('polaroid-caption-group');
        const traditionalBorderOptions = document.querySelectorAll('#traditional-border-selector .selector-option');

        // State default for traditional border: com borda
        let currentTradBorder = 'com';

        // Border toggle click listeners
        traditionalBorderOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                traditionalBorderOptions.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
                currentTradBorder = opt.dataset.border;
                updateBorderClasses();
            });
        });

        function updateBorderClasses() {
            const isTrad = state.polaroidCustomizer.size && state.polaroidCustomizer.size.startsWith('trad-');
            if (isTrad) {
                if (currentTradBorder === 'com') {
                    polaroidLiveCard.classList.remove('sem-borda');
                    polaroidLiveCard.classList.add('com-borda');
                } else {
                    polaroidLiveCard.classList.remove('com-borda');
                    polaroidLiveCard.classList.add('sem-borda');
                }
            } else {
                polaroidLiveCard.classList.remove('com-borda', 'sem-borda');
            }
        }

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

                // Mostrar/esconder controles baseado se é foto tradicional ou não
                const isTrad = size.startsWith('trad-');
                if (isTrad) {
                    if (traditionalBorderGroup) traditionalBorderGroup.style.display = 'block';
                    if (polaroidCaptionGroup) polaroidCaptionGroup.style.display = 'none';
                    updateBorderClasses();
                } else {
                    if (traditionalBorderGroup) traditionalBorderGroup.style.display = 'none';
                    if (polaroidCaptionGroup) polaroidCaptionGroup.style.display = 'block';
                    polaroidLiveCard.classList.remove('com-borda', 'sem-borda');
                }

                // Atualizar conteúdo interno (1 imagem vs 3 imagens para tirinha)
                const photoContainer = polaroidLiveCard.querySelector('.photo-container');
                const currentImgSrc = state.polaroidCustomizer.imageSrc || 'assets/couple.jpg';
                if (size === 'tirinha') {
                    photoContainer.innerHTML = `
                        <img src="${currentImgSrc}" alt="Tirinha 1">
                        <img src="assets/friends.jpg" alt="Tirinha 2">
                        <img src="assets/pet.jpg" alt="Tirinha 3">
                        <div class="placeholder-msg" id="polaroid-upload-tip" style="display: none;">Arraste uma foto ou use padrão</div>
                    `;
                } else {
                    photoContainer.innerHTML = `
                        <img src="${currentImgSrc}" alt="Foto para prévia" id="polaroid-preview-img">
                        <div class="placeholder-msg" id="polaroid-upload-tip" style="display: ${state.polaroidCustomizer.imageSrc ? 'none' : 'block'};">Arraste uma foto ou use padrão</div>
                    `;
                }
            });
        });

        // Se chegamos em criar.html vindos de um link com ?size=..., já seleciona
        // o tamanho certo no estúdio (ex: clique em "Personalizar este tamanho" na home)
        const sizeFromUrl = new URLSearchParams(window.location.search).get('size');
        if (sizeFromUrl) {
            const preselectedOpt = document.querySelector(`#polaroid-size-selector .selector-option[data-size="${sizeFromUrl}"]`);
            if (preselectedOpt) preselectedOpt.click();
        }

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

        // Adicionar Polaroid/Foto Customizada ao Carrinho
        document.getElementById('btn-add-polaroid-to-cart').addEventListener('click', () => {
            const size = state.polaroidCustomizer.size || '7x10';
            const isTrad = size.startsWith('trad-');
            const detailsText = isTrad
                ? `Tipo: Foto Tradicional | Borda: ${currentTradBorder === 'com' ? 'Com Borda (3mm)' : 'Sem Borda'}`
                : `Borda: ${state.polaroidCustomizer.frame} | Legenda: "${state.polaroidCustomizer.caption || ''}"`;

            const item = {
                id: 'polaroid_' + Date.now(),
                type: isTrad ? 'Foto Tradicional' : 'Polaroid',
                title: isTrad
                    ? `Foto Tradicional (${size.replace('trad-', '').toUpperCase()})`
                    : `Polaroid (${size.toUpperCase()})`,
                details: detailsText,
                imageSrc: state.polaroidCustomizer.imageSrc,
                quantity: state.polaroidCustomizer.quantity,
                price: state.polaroidCustomizer.unitPrice
            };

            addToCart(item);
            polaroidModal?.classList.remove('open');
            openCartDrawer();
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
    // TESTIMONIALS SLIDER - AVALIAÇÕES REAIS (ARRASTAR) OU PAGINAÇÃO POR BOTÕES
    // ==========================================================================
    const testTrack = document.getElementById('testimonial-slider-track');

    if (testTrack && testTrack.classList.contains('real-reviews')) {
        // Vitrine com 20+ avaliações reais: arrastar horizontalmente (mesmo padrão do insTrack)
        // + setas de navegação (avançam/recuam um card por clique, dentro dos mesmos limites do drag)
        const testMinX = () => -testTrack.scrollWidth + testTrack.parentElement.offsetWidth - 20;
        const testMaxX = 0;

        const [testDraggable] = Draggable.create(testTrack, {
            type: "x",
            edgeResistance: 0.8,
            bounds: {
                minX: testMinX(),
                maxX: testMaxX
            },
            inertia: true
        });

        const testPrevBtn = document.getElementById('testimonial-prev');
        const testNextBtn = document.getElementById('testimonial-next');

        function moveTestimonials(direction) {
            const card = testTrack.querySelector('.testimonial-card');
            if (!card) return;
            const step = card.offsetWidth + 20; // largura do card + gap
            const currentX = gsap.getProperty(testTrack, "x");
            let newX = currentX - (direction * step);
            newX = Math.max(testMinX(), Math.min(testMaxX, newX));
            gsap.to(testTrack, {
                x: newX,
                duration: 0.5,
                ease: "power2.out",
                onUpdate: () => testDraggable && testDraggable.update()
            });
        }

        if (testPrevBtn) testPrevBtn.addEventListener('click', () => moveTestimonials(-1));
        if (testNextBtn) testNextBtn.addEventListener('click', () => moveTestimonials(1));
    } else if (testTrack) {
        // Slider antigo com poucos cards fixos, navegado por dots de paginação
        const dots = document.querySelectorAll('#testimonial-pagination .pag-dot');
        if (dots.length > 0) {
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
    }
});
