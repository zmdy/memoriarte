// ==========================================================================
// FOTOAFETO - INTERATIVIDADE, CUSTOMIZADOR & ANIMAÇÕES (GSAP)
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
                    "value": "#a67a64" // var(--accent-caramel)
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
    // 🎨 GERADOR DE ELEMENTOS DE SHAPE ALEATÓRIOS (assets/shapes_png/)
    // ==========================================================================
    const shapesContainer = document.getElementById('hero-shapes-container');
    
    function cycleBackgroundShapes() {
        if (!shapesContainer) return;
        
        const oldShapes = Array.from(shapesContainer.querySelectorAll('.bg-shape'));
        
        if (oldShapes.length > 0) {
            // Animar saída das formas antigas
            gsap.to(oldShapes, {
                opacity: 0,
                scale: 0.4,
                duration: 1.0,
                stagger: 0.05,
                ease: "power2.inOut",
                onComplete: () => {
                    oldShapes.forEach(s => s.remove());
                    renderNewShapes();
                }
            });
        } else {
            renderNewShapes();
        }
        
        function renderNewShapes() {
            const shapeCount = 5 + Math.floor(Math.random() * 2);
            const totalAvailableShapes = 38;
            
            for (let i = 0; i < shapeCount; i++) {
                const randomNum = Math.floor(Math.random() * totalAvailableShapes) + 1;
                const numStr = randomNum < 10 ? `0${randomNum}` : `${randomNum}`;
                const shapeImgSrc = `assets/shapes_png/Abstract modern trendy shapes set png-${numStr}.png`;
                
                const img = document.createElement('img');
                img.src = shapeImgSrc;
                img.className = 'bg-shape';
                img.alt = `Shape Decorativo ${numStr}`;
                
                const size = Math.random() * 50 + 40;
                const left = Math.random() * 85 + 5;
                const top = Math.random() * 80 + 10;
                const rotation = Math.random() * 360;
                const finalScale = Math.random() * 0.4 + 0.8;
                
                gsap.set(img, {
                    width: size,
                    height: size,
                    left: `${left}%`,
                    top: `${top}%`,
                    rotation: rotation,
                    scale: 0.3,
                    opacity: 0,
                    xPercent: -50,
                    yPercent: -50
                });
                
                shapesContainer.appendChild(img);
                
                gsap.to(img, {
                    opacity: 0.12,
                    scale: finalScale,
                    duration: 1.2,
                    ease: "power2.out",
                    delay: i * 0.08
                });
                
                animateBackgroundShape(img);
            }
        }
    }
    
    function animateBackgroundShape(img) {
        const floatDuration = Math.random() * 15 + 15;
        const rotationDuration = Math.random() * 40 + 40;
        const moveX = (Math.random() * 40) - 20;
        const moveY = (Math.random() * 40) - 20;
        
        gsap.to(img, {
            rotation: "+=360",
            duration: rotationDuration,
            ease: "none",
            repeat: -1
        });
        
        gsap.to(img, {
            x: `+=${moveX}`,
            y: `+=${moveY}`,
            duration: floatDuration,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1
        });
    }
    
    cycleBackgroundShapes();

    // ==========================================================================
    // ✍️ DIVISOR DE TEXTO PARA ANIMAÇÃO DE LETRAS (Anime.js)
    // ==========================================================================
    function splitTextNodes(element) {
        if (!element) return;
        
        const childNodes = Array.from(element.childNodes);
        childNodes.forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent;
                const fragment = document.createDocumentFragment();
                
                for (let i = 0; i < text.length; i++) {
                    const char = text[i];
                    if (char.trim() === '') {
                        fragment.appendChild(document.createTextNode(char));
                    } else {
                        const span = document.createElement('span');
                        span.className = 'letter';
                        span.textContent = char;
                        fragment.appendChild(span);
                    }
                }
                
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
    // HERO - POLAROIDS FLUTUANTES DINEÂMICAS E INTERATIVAS
    // ==========================================================================
    const heroDeck = document.getElementById('hero-photo-deck');
    let currentHeroCards = [];
    let photoIndex = 0;

    // Tamanhos definidos pelo CSS: normal, instax, instax-square, horizontal, mini
    const sizeClasses = ['polaroid-normal', 'polaroid-instax', 'polaroid-instax-square', 'polaroid-horizontal', 'polaroid-mini'];
    const frameClasses = ['frame-classic', 'frame-vintage', 'frame-pink', 'frame-dark', 'frame-floral'];

    // Efeito elegante de escrita à mão na legenda
    function typeCaption(card, text) {
        const captionElement = card.querySelector('.caption');
        if (!captionElement) return;
        
        captionElement.textContent = '';
        let charIndex = 0;
        
        function typeChar() {
            if (!card.parentNode) return; // Se o card foi removido
            if (charIndex < text.length) {
                captionElement.textContent += text.charAt(charIndex);
                charIndex++;
                setTimeout(typeChar, 80 + Math.random() * 50); // Velocidade humana variável
            }
        }
        
        typeChar();
    }

    function createHeroPolaroid(photoData, index, total) {
        const card = document.createElement('div');
        
        // Randomizar o tamanho e a moldura
        const sizeClass = sizeClasses[Math.floor(Math.random() * sizeClasses.length)];
        const frameClass = frameClasses[Math.floor(Math.random() * frameClasses.length)];
        
        card.className = `polaroid-card ${sizeClass} ${frameClass}`;
        
        // Estrutura HTML da Polaroid gerada (legenda começa vazia para animar)
        card.innerHTML = `
            <div class="photo-container">
                <img src="${photoData.src}" alt="${photoData.caption}">
            </div>
            <div class="caption"></div>
        `;
        
        // Posicionar a polaroid em quadrantes para evitar sobreposição excessiva na Hero
        const stageWidth = heroDeck.offsetWidth || 500;
        const stageHeight = heroDeck.offsetHeight || 500;
        
        // Quadrantes lógicos
        let left, top;
        if (total === 4) {
            const quad = index % 4;
            left = (quad % 2) * (stageWidth * 0.45) + (Math.random() * 40);
            top = Math.floor(quad / 2) * (stageHeight * 0.4) + (Math.random() * 30) + 20;
        } else {
            const quad = index % 5;
            left = (quad % 3) * (stageWidth * 0.3) + (Math.random() * 50);
            top = Math.floor(quad / 3) * (stageHeight * 0.45) + (Math.random() * 40) + 10;
        }

        // Aplicar estilos de posições
        gsap.set(card, {
            left: left,
            top: top,
            rotation: (Math.random() * 24) - 12,
            scale: 0.8 + (Math.random() * 0.3),
            zIndex: index + 10
        });

        heroDeck.appendChild(card);
        
        // Habilitar Draggable da GSAP para poder arrastar e jogar as fotos
        Draggable.create(card, {
            type: "x,y",
            edgeResistance: 0.65,
            bounds: heroDeck,
            inertia: true,
            onClick: function() {
                // Trazer para frente no clique
                gsap.set(card, { zIndex: ++maxZIndex });
            },
            onDragStart: function() {
                gsap.set(card, { zIndex: ++maxZIndex });
            }
        });

        return card;
    }

    let maxZIndex = 20;

    // Iniciar ou trocar rodada de fotos flutuantes
    function cycleHeroPolaroids() {
        const count = 4 + Math.floor(Math.random() * 2); // Mostra 4 ou 5 fotos
        
        // Trocar os shapes de fundo em sincronia com as polaroids
        cycleBackgroundShapes();
        
        // Animação de saída das fotos atuais
        if (currentHeroCards.length > 0) {
            gsap.to(currentHeroCards, {
                opacity: 0,
                scale: 0.5,
                y: (i) => i % 2 === 0 ? -150 : 150,
                x: (i) => i % 2 === 0 ? 150 : -150,
                rotation: () => (Math.random() * 90) - 45,
                duration: 1.2,
                stagger: 0.1,
                ease: "power2.inOut",
                onComplete: () => {
                    // Remover elementos antigos
                    currentHeroCards.forEach(c => c.remove());
                    currentHeroCards = [];
                    renderNewRound();
                }
            });
        } else {
            renderNewRound();
        }

        function renderNewRound() {
            // Obter sub-seleção de fotos da pool de forma circular
            const roundPhotos = [];
            for (let i = 0; i < count; i++) {
                const photo = photoPool[photoIndex];
                // Randomizar a legenda um pouco
                const customCaption = Math.random() > 0.4 ? photo.caption : captionsPool[Math.floor(Math.random() * captionsPool.length)];
                roundPhotos.push({
                    src: photo.src,
                    caption: customCaption
                });
                photoIndex = (photoIndex + 1) % photoPool.length;
            }

            // Criar e animar a entrada dos novos cards
            roundPhotos.forEach((photoData, idx) => {
                const card = createHeroPolaroid(photoData, idx, count);
                currentHeroCards.push(card);
                
                // Animação de entrada (surge do centro ou escala com bounce)
                gsap.from(card, {
                    opacity: 0,
                    scale: 0,
                    x: (Math.random() * 100) - 50,
                    y: (Math.random() * 100) - 50,
                    rotation: (Math.random() * 180) - 90,
                    duration: 1.2,
                    delay: idx * 0.15,
                    ease: "back.out(1.5)",
                    onStart: () => {
                        // Iniciar efeito de escrita com um pequeno atraso após o card começar a surgir
                        setTimeout(() => {
                            typeCaption(card, photoData.caption);
                        }, 400);
                    },
                    onComplete: () => {
                        // Iniciar flutuação sutil contínua
                        startFloatingAnimation(card);
                    }
                });
            });
        }
    }

    // Animação contínua e suave de flutuação
    function startFloatingAnimation(card) {
        if (!card.parentNode) return; // Se já foi removido
        
        const floatY = (Math.random() * 15) + 5;
        const floatRot = (Math.random() * 4) - 2;
        const duration = (Math.random() * 2) + 3;

        gsap.to(card, {
            y: `+=${floatY}`,
            rotation: `+=${floatRot}`,
            duration: duration,
            yoyo: true,
            repeat: -1,
            ease: "sine.inOut"
        });
    }

    // Inicializar o ciclo e configurar intervalo (a cada 9 segundos troca as fotos)
    cycleHeroPolaroids();
    setInterval(cycleHeroPolaroids, 9000);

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
