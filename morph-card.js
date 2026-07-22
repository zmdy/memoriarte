// ==========================================================================
// MORPH-CARD.JS
// Componente MorphCard, usado na hero da home2.html (transição
// Instagram -> Polaroid). Requer a lib "motion" (Motion One / Framer
// Motion vanilla) carregada globalmente antes deste arquivo.
// ==========================================================================

// ==========================================================================
// MorphCard — componente padronizado para cards que se transformam entre
// formatos (Instagram <-> Polaroid <-> futuros formatos), usado na hero.
//
// Estrutura fixa no HTML:
//   .morph-card
//       .morph-header
//       .morph-image
//       .morph-footer
//
// Cada "template" (renderAsInstagram, renderAsPolaroid, ...) só decide o que
// entra dentro dessas três zonas e quais classes de modo (card-instagram,
// card-polaroid, ...) ficam no elemento raiz. Novos formatos/tamanhos viram
// só mais um método/entrada de configuração, sem duplicar a estrutura.
//
// Também é possível anexar badges flutuantes (ex: "Nova curtida", igual aos
// usados na home.html) via showBadge(), reutilizáveis em qualquer modo/card.
// ==========================================================================
class MorphCard {
    // Proporções de cada tamanho de polaroid (espelham as classes .polaroid-* do CSS)
    static POLAROID_SIZES = {
        '7x10':          { photoRatio: '64 / 74', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        '10x7':          { photoRatio: '94 / 44', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        '7x7':           { photoRatio: '64 / 44', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        '5x7':           { photoRatio: '44 / 49', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 49, rotate: -2 },
        'tirinha':       { photoRatio: 'auto',    radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        
        // Fallbacks for existing JS code calls
        normal:          { photoRatio: '64 / 74', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        instax:          { photoRatio: 'auto',    radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        'instax-square': { photoRatio: '64 / 44', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        horizontal:      { photoRatio: '94 / 44', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 62, rotate: -2 },
        mini:            { photoRatio: '44 / 49', radius: 3, paddingTop: 8, paddingSides: 8, paddingBottom: 49, rotate: -2 }
    };

    // Tamanho da fonte da legenda, proporcional à largura do card — evita que a
    // legenda "vaze" da largura em polaroids pequenas (deck, card de simulação de
    // tamanho) e mantém o tamanho original nos cards grandes (hero). Ver
    // _captionFontSizeForWidth().
    static CAPTION_FONT_REFERENCE_WIDTH = 320; // px — largura de referência (polaroid normal na hero)
    static CAPTION_FONT_REFERENCE_SIZE = 21.6; // px (1.35rem) — tamanho original da legenda nessa largura
    static CAPTION_FONT_MIN = 11; // px — nunca fica menor que isso, mesmo em cards bem pequenos
    static CAPTION_FONT_MAX = 22; // px — nunca fica maior que o tamanho original

    // Ritmo padrão da transição Instagram -> Polaroid (parametrizável por chamada)
    static DEFAULT_MORPH_TIMING = {
        stripDuration: 0.7,      // s — colapso do header e das linhas de ações/curtidas/comentários
        stripStagger: 0.2,       // s — atraso entre o colapso do header e o das linhas do footer
        frameDuration: 1.6,      // s — moldura e imagem perdendo o border-radius / ajustando o padding
        frameDelay: 0.15,        // s — pequeno atraso pra moldura começar a mudar após o strip iniciar
        captionDelay: 1.1,       // s — quando a legenda começa a trocar de estilo
        captionOutDuration: 0.4, // s — legenda sumindo antes de virar legenda de polaroid
        captionInDuration: 0.5,  // s — recipiente da legenda reaparecendo (antes do efeito de texto)
        captionEffect: 'typewriter', // 'typewriter' | 'letters' — efeito de revelação do texto da legenda
        typewriterMinDelay: 55,  // ms — atraso mínimo entre caracteres do efeito typewriter
        typewriterMaxDelay: 40,  // ms — variação aleatória adicional por caractere
        lettersStagger: 20,      // ms — atraso entre letras no efeito "letters" (igual ao heading da hero)
        lettersStartDelay: 0,    // ms — atraso inicial antes da primeira letra aparecer
        lettersDuration: 1100    // ms — duração da animação de cada letra
    };

    constructor(rootEl) {
        this.root = rootEl;
        this.header = rootEl.querySelector('.morph-header');
        this.image = rootEl.querySelector('.morph-image');
        this.footer = rootEl.querySelector('.morph-footer');
        this.mode = null; // 'instagram' | 'polaroid'
    }

    // -------------------- Consultas auxiliares --------------------
    getLikeIcon() { return this.footer.querySelector('.ig-icon-like'); }
    getHeartBurst() { return this.image.querySelector('.ig-heart-burst'); }
    getLikesCountEl() { return this.footer.querySelector('.ig-likes-count'); }
    getCaptionEl() { return this.footer.querySelector('.ig-caption, .morph-caption'); }

    // -------------------- Utilitário: tamanho de fonte da legenda proporcional à largura --------------------
    // Sem "width" explícito, mede a largura atual renderizada do card (getBoundingClientRect,
    // força um reflow síncrono) — usado quando o card fica no tamanho padrão do CSS (hero).
    _captionFontSizeForWidth(width) {
        const effectiveWidth = width || this.root.getBoundingClientRect().width || MorphCard.CAPTION_FONT_REFERENCE_WIDTH;
        const ratio = effectiveWidth / MorphCard.CAPTION_FONT_REFERENCE_WIDTH;
        const size = ratio * MorphCard.CAPTION_FONT_REFERENCE_SIZE;
        return Math.max(MorphCard.CAPTION_FONT_MIN, Math.min(MorphCard.CAPTION_FONT_MAX, size));
    }

    // -------------------- Template: Instagram --------------------
    // data.photos: array de { src, caption } — vira um carrossel (com dots) quando
    // tem mais de uma foto. Para compatibilidade, data.photo/data.caption isolados
    // também funcionam (vira um carrossel de 1 item, sem dots).
    renderAsInstagram(data) {
        this.mode = 'instagram';
        this.root.classList.remove('card-polaroid');
        this.root.classList.add('card-instagram');
        this.root.style.borderRadius = '';
        this.root.style.padding = '';
        this.root.style.rotate = '';

        const photos = (data.photos && data.photos.length) ? data.photos : [{ src: data.photo, caption: data.caption || '' }];
        this._igPhotos = photos;
        this._igIndex = 0;
        this._igLikes = data.likes || 0;
        this._igSubtexts = (data.subtexts && data.subtexts.length) ? data.subtexts : [data.subtext || ''];
        this._igUsername = data.username || '';
        this.stopInstagramCarousel();

        this.header.className = 'morph-header ig-header';
        this.header.style.cssText = '';
        this.header.innerHTML = `
            <span class="ig-avatar-ring">
                <img src="${data.avatar || photos[0].src}" alt="${data.username}" class="ig-avatar-img">
            </span>
            <div class="ig-header-text">
                <p class="ig-username">${data.username}</p>
                <p class="ig-subtext">${this._igSubtexts[0]}</p>
            </div>
            <i class="fa-solid fa-ellipsis ig-more"></i>
        `;

        this.image.className = 'morph-image ig-photo-wrap';
        this.image.style.aspectRatio = '';
        this.image.style.borderRadius = '';
        const stageImgs = photos.map((p, i) => `<img class="ig-photo-item" src="${p.src}" alt="${p.caption || ''}" style="opacity: ${i === 0 ? 1 : 0};">`).join('');
        const dotsHtml = photos.length > 1
            ? `<div class="ig-dots">${photos.map((_, i) => `<span class="ig-dot${i === 0 ? ' active' : ''}"></span>`).join('')}</div>`
            : '';
        this.image.innerHTML = `${dotsHtml}${stageImgs}<div class="ig-heart-burst"><i class="fa-solid fa-heart"></i></div>`;

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = `
            <div class="ig-actions">
                <i class="fa-regular fa-heart ig-icon ig-icon-like"></i>
                <i class="fa-regular fa-comment ig-icon"></i>
                <i class="fa-regular fa-paper-plane ig-icon"></i>
                <i class="fa-regular fa-bookmark ig-icon ig-icon-save"></i>
            </div>
            <div class="ig-meta">
                <p class="ig-likes"><span class="ig-likes-count">${this._igLikes}</span> curtidas</p>
                <p class="ig-caption"><span class="ig-caption-user">${data.username}</span> <span class="ig-caption-text">${photos[0].caption || ''}</span></p>
                <p class="ig-comments">Ver todos os comentários</p>
            </div>
        `;

        return this;
    }

    // -------------------- Template: Camera Screen (usado na home3.html) --------------------
    // Mostra a foto "dentro da tela" do ícone assets/camera-screen.svg (irmão do
    // .morph-card dentro do mesmo .camera-frame), sem cabeçalho/rodapé visíveis
    // (modo minimalista — só a moldura da câmera ao redor da foto). A legenda já
    // fica pronta (escondida) no rodapé, pra morphToPolaroid() revelar depois,
    // sem precisar de nenhuma lógica extra lá.
    renderAsCameraScreen(data) {
        this.mode = 'camera';
        this.root.classList.remove('card-instagram', 'card-polaroid');
        this.root.classList.add('card-camera');
        this.root.style.borderRadius = '';
        this.root.style.padding = '';
        this.root.style.rotate = '';
        this.root.style.left = '';
        this.root.style.top = '';
        this.root.style.width = '';
        this.root.style.height = '';

        this._igPhotos = [{ src: data.photo, caption: data.caption || '' }];
        this._igIndex = 0;
        this._igLikes = data.likes || 0;
        this._igSubtexts = [''];
        this._igUsername = data.username || '';
        this.stopInstagramCarousel();

        this.header.className = 'morph-header';
        this.header.innerHTML = '';

        this.image.className = 'morph-image ig-photo-wrap';
        this.image.style.aspectRatio = '';
        this.image.style.borderRadius = '';
        this.image.innerHTML = `<img class="ig-photo-item" src="${data.photo}" alt="${data.caption || ''}" style="opacity: 1;">`;

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = `<p class="ig-caption"><span class="ig-caption-text"></span></p>`;

        return this;
    }

    // -------------------- Template: Instagram Profile (grid de fotos) --------------------
    // Cabeçalho de perfil (avatar, estatísticas, nome, bio, ações e destaques) +
    // grid de fotos em 3 colunas, no estilo da aba de perfil do Instagram.
    // data: { avatar, username, name, bio, bioLink, stats:{posts,followers,following},
    //         highlights:[{label, icon, img}], photos:[{src, caption}] }
    renderAsProfile(data) {
        this.mode = 'profile';
        this.root.classList.remove('card-instagram', 'card-polaroid', 'card-camera');
        this.root.classList.add('card-profile');
        this.root.style.borderRadius = '';
        this.root.style.padding = '';
        this.root.style.rotate = '';
        this.root.style.left = '';
        this.root.style.top = '';
        this.root.style.width = '';
        this.root.style.height = '';
        this.stopInstagramCarousel();

        const stats = Object.assign({ posts: 0, followers: 0, following: 0 }, data.stats || {});
        const highlights = data.highlights || [];
        const photos = data.photos || [];

        this.header.className = 'morph-header';
        this.header.innerHTML = `
            <div class="morph-profile-top">
                <span class="morph-profile-avatar-ring">
                    <img src="${data.avatar || ''}" alt="${data.username || data.name || ''}" class="morph-profile-avatar-img">
                </span>
                <div class="morph-profile-stats">
                    <div class="morph-profile-stat"><strong>${stats.posts}</strong><span>Posts</span></div>
                    <div class="morph-profile-stat"><strong>${stats.followers}</strong><span>Seguidores</span></div>
                    <div class="morph-profile-stat"><strong>${stats.following}</strong><span>Seguindo</span></div>
                </div>
            </div>
            <div class="morph-profile-info">
                <p class="morph-profile-name">${data.name || ''}</p>
                <p class="morph-profile-bio">${data.bio || ''}${data.bioLink ? ` <a href="#">${data.bioLink}</a>` : ''}</p>
            </div>
            <div class="morph-profile-actions">
                <button class="morph-profile-btn morph-profile-btn-primary" type="button">Seguir</button>
                <button class="morph-profile-btn morph-profile-btn-secondary" type="button">Mensagem</button>
                <button class="morph-profile-btn morph-profile-btn-icon" type="button" aria-label="E-mail"><i class="fa-regular fa-envelope"></i></button>
            </div>
            ${highlights.length ? `
            <div class="morph-profile-highlights">
                ${highlights.map((h) => `
                    <div class="morph-profile-highlight">
                        <span class="morph-profile-highlight-circle">${h.img ? `<img src="${h.img}" alt="${h.label || ''}">` : `<i class="fa-solid ${h.icon || 'fa-star'}"></i>`}</span>
                        <span class="morph-profile-highlight-label">${h.label || ''}</span>
                    </div>
                `).join('')}
            </div>` : ''}
            <div class="morph-profile-tabs">
                <span class="morph-profile-tab active"><i class="fa-solid fa-table-cells"></i></span>
                <span class="morph-profile-tab"><i class="fa-solid fa-clapperboard"></i></span>
                <span class="morph-profile-tab"><i class="fa-regular fa-bookmark"></i></span>
            </div>
        `;

        this.image.className = 'morph-image';
        this.image.style.aspectRatio = '';
        this.image.style.borderRadius = '';
        this.image.innerHTML = `
            <div class="morph-profile-grid">
                ${photos.map((p) => `<div class="morph-profile-grid-item"><img src="${p.src}" alt="${p.caption || ''}"></div>`).join('')}
            </div>
        `;

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = '';

        return this;
    }

    // -------------------- Carrossel de fotos (modo Instagram) --------------------
    getCurrentInstagramPhoto() {
        return this._igPhotos ? this._igPhotos[this._igIndex] : null;
    }

    _showInstagramPhoto(nextIndex) {
        if (typeof Motion === 'undefined' || !this._igPhotos) return;
        const { animate } = Motion;

        const photoItems = this.image.querySelectorAll('.ig-photo-item');
        const dots = this.image.querySelectorAll('.ig-dot');
        const prevImg = photoItems[this._igIndex];
        const nextImg = photoItems[nextIndex];
        if (!prevImg || !nextImg) return;

        // Crossfade das fotos (Motion)
        animate(prevImg, { opacity: [1, 0], scale: [1, 1.04] }, { duration: 0.6, easing: 'ease-in-out' });
        animate(nextImg, { opacity: [0, 1], scale: [1.04, 1] }, { duration: 0.7, easing: 'ease-in-out' });

        if (dots[this._igIndex]) dots[this._igIndex].classList.remove('active');
        if (dots[nextIndex]) dots[nextIndex].classList.add('active');

        const nextPhoto = this._igPhotos[nextIndex];
        const captionTextEl = this.footer.querySelector('.ig-caption-text');
        const subtextEl = this.header.querySelector('.ig-subtext');
        const avatarImg = this.header.querySelector('.ig-avatar-img');
        const likeIcon = this.getLikeIcon();

        // Legenda + subtexto (crossfade via Motion)
        if (captionTextEl) {
            animate(captionTextEl, { opacity: [1, 0] }, { duration: 0.25 }).finished.then(() => {
                captionTextEl.textContent = nextPhoto.caption || '';
                animate(captionTextEl, { opacity: [0, 1] }, { duration: 0.35 });
            });
        }
        if (subtextEl && this._igSubtexts.length > 1) {
            const nextSubtext = this._igSubtexts[nextIndex % this._igSubtexts.length];
            animate(subtextEl, { opacity: [1, 0] }, { duration: 0.25 }).finished.then(() => {
                subtextEl.textContent = nextSubtext;
                animate(subtextEl, { opacity: [0, 1] }, { duration: 0.35 });
            });
        }
        if (avatarImg) avatarImg.src = nextPhoto.src;

        // Reseta o coração para o próximo ciclo poder curtir de novo
        if (likeIcon) {
            likeIcon.classList.remove('fa-solid', 'liked');
            likeIcon.classList.add('fa-regular');
        }

        this._igIndex = nextIndex;
    }

    // Troca de foto automática (igual à home.html), com curtida ocasional
    startInstagramCarousel(options = {}) {
        if (!this._igPhotos || this._igPhotos.length < 2) return this;
        const opts = Object.assign({ intervalMs: 4200, likeChance: 0.65, likeDelayMs: 900 }, options);

        this.stopInstagramCarousel();
        this._igCarouselInterval = setInterval(() => {
            const nextIndex = (this._igIndex + 1) % this._igPhotos.length;
            this._showInstagramPhoto(nextIndex);

            if (Math.random() < opts.likeChance) {
                setTimeout(() => this.triggerLike(), opts.likeDelayMs);
            }
        }, opts.intervalMs);

        return this;
    }

    stopInstagramCarousel() {
        if (this._igCarouselInterval) {
            clearInterval(this._igCarouselInterval);
            this._igCarouselInterval = null;
        }
        return this;
    }

    // -------------------- Curtida: ícone, coração central, corações subindo, contador e badge --------------------
    triggerLike({ showBadge = true, badgeText = 'Nova curtida' } = {}) {
        const likeIcon = this.getLikeIcon();
        const heartBurst = this.getHeartBurst();
        const likesCountEl = this.getLikesCountEl();

        if (likeIcon) {
            likeIcon.classList.remove('fa-regular');
            likeIcon.classList.add('fa-solid', 'liked');
            if (typeof anime !== 'undefined') {
                anime({ targets: likeIcon, scale: [1, 1.4, 1], duration: 500, easing: 'easeOutElastic(1, .5)' });
            }
        }

        if (heartBurst && typeof anime !== 'undefined') {
            anime({ targets: heartBurst, opacity: [0, 1, 0], scale: [0.4, 1.15, 1.05], duration: 900, easing: 'easeOutCubic' });
        }

        this._spawnFloatingHearts();

        if (likesCountEl && typeof anime !== 'undefined') {
            const counterObj = { value: this._igLikes || 0 };
            const increment = Math.floor(Math.random() * 40) + 15;
            const target = (this._igLikes || 0) + increment;
            anime({
                targets: counterObj,
                value: target,
                round: 1,
                duration: 900,
                easing: 'easeOutExpo',
                update: () => { likesCountEl.textContent = Math.floor(counterObj.value).toLocaleString('pt-BR'); }
            });
            this._igLikes = target;
        }

        if (showBadge) {
            this.showBadge({ icon: 'fa-heart', text: badgeText, position: 'bottom-left' });
        }

        return this;
    }

    // Corações subindo a partir do botão de curtir (igual à home.html)
    _spawnFloatingHearts(count = 6) {
        if (typeof anime === 'undefined') return;
        for (let i = 0; i < count; i++) {
            const heart = document.createElement('i');
            heart.className = 'fa-solid fa-heart ig-floating-heart';
            const startX = 12 + Math.random() * 16; // próximo ao ícone de curtir
            heart.style.left = `${startX}px`;
            heart.style.bottom = '-6px';
            heart.style.opacity = '0';
            this.image.appendChild(heart);

            anime({
                targets: heart,
                translateY: [0, -(140 + Math.random() * 60)],
                translateX: [0, (Math.random() * 40) - 20],
                opacity: [0, 1, 0],
                scale: [0.5 + Math.random() * 0.4, 1],
                duration: 1600 + Math.random() * 900,
                delay: i * 90,
                easing: 'easeOutCubic',
                complete: () => heart.remove()
            });
        }
    }

    // -------------------- Template: Polaroid --------------------
    // options permite sobrescrever qualquer campo do MorphCard.POLAROID_SIZES[size]
    // (ex: width fixo em px, rotate diferente do padrão, frame de cor) — usado pelo
    // deck de polaroids flutuantes da index.html, que precisa de tamanhos/rotações
    // próprios por card em vez do alvo único usado na transição Instagram/Câmera → Polaroid.
    renderAsPolaroid(data, size = 'normal', options = {}) {
        const base = MorphCard.POLAROID_SIZES[size] || MorphCard.POLAROID_SIZES.normal;
        const cfg = Object.assign({}, base, options);

        this.mode = 'polaroid';
        this.root.classList.remove('card-instagram', 'card-camera', 'card-profile');
        this.root.classList.remove('frame-classic', 'frame-vintage', 'frame-pink', 'frame-dark', 'frame-floral');
        this.root.classList.add('card-polaroid');
        // Clean up previous polaroid size classes
        Array.from(this.root.classList).forEach(cls => {
            if (cls.startsWith('polaroid-') || cls.startsWith('trad-')) {
                this.root.classList.remove(cls);
            }
        });
        this.root.classList.add(`polaroid-${size}`);
        if (cfg.frame) this.root.classList.add(`frame-${cfg.frame}`);
        this.root.style.width = cfg.width ? `${cfg.width}px` : '';
        this.root.style.left = '';
        this.root.style.top = '';
        this.root.style.height = '';
        this.root.style.borderRadius = `${cfg.radius}px`;
        this.root.style.padding = `${cfg.paddingTop}px ${cfg.paddingSides}px ${cfg.paddingBottom}px`;
        this.root.style.rotate = `${cfg.rotate}deg`;

        this.header.className = 'morph-header';
        this.header.style.cssText = '';
        this.header.innerHTML = '';

        this.image.className = 'morph-image';
        this.image.style.aspectRatio = cfg.photoRatio;
        this.image.style.borderRadius = '0px';
        
        if (size === 'tirinha' || size === 'instax') {
            const isDefault = !data.photo || data.photo.includes('couple.jpg') || data.photo.includes('travel.jpg') || data.photo.includes('friends.jpg') || data.photo.includes('pet.jpg') || data.photo.includes('sunset.jpg');
            if (isDefault && window.photoPool && window.photoPool.length >= 3) {
                this.image.innerHTML = `
                    <img class="morph-image-photo" src="${window.photoPool[0].src}" alt="">
                    <img class="morph-image-photo" src="${window.photoPool[1].src}" alt="">
                    <img class="morph-image-photo" src="${window.photoPool[2].src}" alt="">
                `;
            } else {
                const photoSrc = data.photo || 'assets/couple.jpg';
                this.image.innerHTML = `
                    <img class="morph-image-photo" src="${photoSrc}" alt="">
                    <img class="morph-image-photo" src="${photoSrc}" alt="">
                    <img class="morph-image-photo" src="${photoSrc}" alt="">
                `;
            }
        } else {
            this.image.innerHTML = `<img class="morph-image-photo" src="${data.photo || 'assets/couple.jpg'}" alt="${data.caption || ''}">`;
        }

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = `<p class="morph-caption ig-caption-as-polaroid"><span class="morph-caption-text">${data.caption || ''}</span></p>`;

        // Legenda proporcional ao tamanho do card (nunca extrapola a largura —
        // quebra em até 2 linhas via CSS se não couber numa linha só)
        const captionEl = this.footer.querySelector('.morph-caption');
        if (captionEl) captionEl.style.fontSize = `${this._captionFontSizeForWidth(cfg.width).toFixed(1)}px`;

        return this;
    }

    // -------------------- Utilitário público: toca o efeito typewriter na legenda atual --------------------
    // Reaproveita _typewriteCaption() fora do fluxo de morphToPolaroid — útil para quem
    // renderizou uma polaroid "pronta" (renderAsPolaroid) e quer digitar a legenda depois,
    // como o deck de polaroids flutuantes da index.html.
    typewriteCaption(text, timing = {}) {
        const captionEl = this.getCaptionEl();
        const textEl = captionEl && captionEl.querySelector('.morph-caption-text, .ig-caption-text');
        if (!textEl) return Promise.resolve(this);
        const t = Object.assign({}, MorphCard.DEFAULT_MORPH_TIMING, timing);
        return this._typewriteCaption(textEl, text, t);
    }

    // -------------------- Utilitário público: reajusta a fonte da legenda pro tamanho atual --------------------
    // Útil quando o card é redimensionado manualmente depois de já renderizado
    // (ex: encolhida da polaroid principal na hero da home2.html, depois que a
    // legenda já apareceu) — sem "width", mede a largura atual do card.
    rescaleCaptionFont(width) {
        const captionEl = this.getCaptionEl();
        if (captionEl) captionEl.style.fontSize = `${this._captionFontSizeForWidth(width).toFixed(1)}px`;
        return this;
    }

    // -------------------- Utilitário: colapsa altura/padding/opacidade e resolve --------------------
    // Em vez de simplesmente sumir (opacidade -> remove), o elemento perde altura e
    // padding suavemente até desaparecer — evita o "salto" de layout dos vizinhos.
    _collapseElement(el, duration, easing) {
        if (!el || typeof Motion === 'undefined') return Promise.resolve();
        const { animate } = Motion;
        const cs = getComputedStyle(el);
        const fromHeight = el.offsetHeight;
        const fromPadTop = cs.paddingTop;
        const fromPadBottom = cs.paddingBottom;

        el.style.overflow = 'hidden';
        el.style.height = `${fromHeight}px`;
        el.style.paddingTop = fromPadTop;
        el.style.paddingBottom = fromPadBottom;

        return animate(el, {
            opacity: [1, 0],
            height: [`${fromHeight}px`, '0px'],
            paddingTop: [fromPadTop, '0px'],
            paddingBottom: [fromPadBottom, '0px']
        }, { duration, easing }).finished;
    }

    // -------------------- Utilitário: efeito typewriter no texto da legenda --------------------
    _typewriteCaption(el, text, timing) {
        return new Promise((resolve) => {
            el.textContent = '';
            let i = 0;
            const step = () => {
                if (!el.isConnected) { resolve(this); return; }
                if (i < text.length) {
                    el.textContent += text.charAt(i);
                    i++;
                    setTimeout(step, timing.typewriterMinDelay + Math.random() * timing.typewriterMaxDelay);
                } else {
                    resolve(this);
                }
            };
            step();
        });
    }

    // -------------------- Utilitário: efeito de revelação por letras (Anime.js) --------------------
    // Mesmo efeito usado no título da hero (#hero-heading): quebra o texto em
    // palavras/letras (spans) e anima cada letra com opacidade + translateY +
    // rotateX + blur, em cascata (anime.stagger).
    _revealCaptionLetters(el, text, timing) {
        if (typeof anime === 'undefined') {
            el.textContent = text;
            return Promise.resolve(this);
        }

        el.textContent = '';
        const parts = text.split(/(\s+)/);
        parts.forEach((part) => {
            if (part.trim() === '') {
                el.appendChild(document.createTextNode(part));
                return;
            }
            const wordSpan = document.createElement('span');
            wordSpan.className = 'word';
            for (let i = 0; i < part.length; i++) {
                const letterSpan = document.createElement('span');
                letterSpan.className = 'letter';
                letterSpan.textContent = part[i];
                wordSpan.appendChild(letterSpan);
            }
            el.appendChild(wordSpan);
        });

        const letters = el.querySelectorAll('.letter');
        if (!letters.length) return Promise.resolve(this);

        return new Promise((resolve) => {
            anime({
                targets: letters,
                opacity: [0, 1],
                translateY: [35, 0],
                rotateX: [-45, 0],
                filter: ['blur(12px)', 'blur(0px)'],
                delay: anime.stagger(timing.lettersStagger, { start: timing.lettersStartDelay }),
                duration: timing.lettersDuration,
                easing: 'easeOutExpo',
                complete: () => resolve(this)
            });
        });
    }

    // -------------------- Utilitário: mede a altura final da legenda antes de trocar o texto --------------------
    // Renderiza um clone invisível já com as classes/texto finais pra saber a altura
    // exata que o footer vai ocupar — assim dá pra animar até esse valor em vez de
    // deixar o container "pequeno" enquanto o typewriter ainda está digitando.
    _measureCaptionHeight(text, fontSize) {
        const probe = document.createElement('p');
        probe.className = 'morph-caption ig-caption-as-polaroid';
        probe.style.visibility = 'hidden';
        probe.style.position = 'absolute';
        probe.style.pointerEvents = 'none';
        probe.style.left = '-9999px';
        probe.style.width = `${this.footer.clientWidth}px`;
        if (fontSize) probe.style.fontSize = `${fontSize}px`;
        probe.innerHTML = `<span class="morph-caption-text">${text}</span>`;
        this.footer.appendChild(probe);
        const h = probe.offsetHeight;
        probe.remove();
        return h;
    }

    // -------------------- Utilitário: shimmer sobre a foto (durante a transformação) --------------------
    // Cria um brilho diagonal que varre a foto continuamente enquanto ela muda de
    // forma/proporção, e depois se desfaz. Baseado na técnica clássica de shimmer:
    // gradiente translúcido + sweep via transform, aplicado como overlay temporário.
    _playShimmerOnImage(duration) {
        if (typeof Motion === 'undefined') return Promise.resolve();
        const { animate } = Motion;

        const shimmer = document.createElement('div');
        shimmer.className = 'morph-image-shimmer';
        this.image.appendChild(shimmer);

        // Ativa a varredura contínua (CSS @keyframes) num frame seguinte, pra garantir a transição de opacidade
        requestAnimationFrame(() => shimmer.classList.add('is-active'));

        return new Promise((resolve) => {
            setTimeout(() => {
                animate(shimmer, { opacity: [1, 0] }, { duration: 0.4, easing: 'ease-out' })
                    .finished.then(() => { shimmer.remove(); resolve(this); });
            }, duration * 1000);
        });
    }

    // -------------------- Flash da câmera (efeito de "captura", tocado ao sair do modo câmera) --------------------
    _playCameraFlash(duration = 0.5) {
        if (typeof Motion === 'undefined') return Promise.resolve(this);
        const { animate } = Motion;

        const flash = document.createElement('div');
        flash.className = 'camera-flash-overlay';
        this.root.appendChild(flash);

        return animate(flash, { opacity: [0, 0.85, 0] }, { duration, easing: 'ease-out' })
            .finished.then(() => { flash.remove(); return this; });
    }

    // -------------------- Badge flutuante (ex: "Nova curtida"), reaproveitável em qualquer modo --------------------
    // position: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'
    showBadge({ icon = 'fa-heart', text = '', position = 'bottom-left', holdDuration = 1600, enterDuration = 0.45, exitDuration = 0.4, iconColor } = {}) {
        if (typeof Motion === 'undefined') return Promise.resolve(this);
        const { animate } = Motion;

        const badge = document.createElement('div');
        badge.className = `morph-badge morph-badge-${position}`;
        badge.innerHTML = `
            <span class="morph-badge-icon"${iconColor ? ` style="background:${iconColor};"` : ''}><i class="fa-solid ${icon}"></i></span>
            <span class="morph-badge-text">${text}</span>
        `;
        this.root.appendChild(badge);

        const enterY = position.startsWith('top') ? -16 : 16;
        const exitY = position.startsWith('top') ? -12 : 12;

        return animate(badge, { opacity: [0, 1], y: [enterY, 0], scale: [0.9, 1] }, { duration: enterDuration, easing: [0.22, 1, 0.36, 1] })
            .finished.then(() => new Promise((resolve) => {
                setTimeout(() => {
                    animate(badge, { opacity: [1, 0], y: [0, exitY], scale: [1, 0.95] }, { duration: exitDuration, easing: 'ease-in' })
                        .finished.then(() => { badge.remove(); resolve(this); });
                }, holdDuration);
            }));
    }

    // -------------------- Transição animada: Instagram -> Polaroid --------------------
    // Reaproveita o mesmo .morph-card (não troca por outro elemento). Colapsa o que
    // não existe numa polaroid e anima moldura + imagem + legenda até as
    // proporções parametrizadas em POLAROID_SIZES. Retorna uma Promise resolvida
    // quando a transição termina por completo (inclusive o typewriter da legenda).
    morphToPolaroid(data, size = 'normal', timing = {}) {
        // Para o carrossel de fotos (se houver) — a foto/legenda atuais viram a polaroid
        this.stopInstagramCarousel();
        const isCameraMode = this.mode === 'camera';
        const current = this.getCurrentInstagramPhoto();
        data = Object.assign({
            photo: current ? current.src : undefined,
            caption: current ? current.caption : ''
        }, data || {});

        const t = Object.assign({}, MorphCard.DEFAULT_MORPH_TIMING, timing);
        const cfg = MorphCard.POLAROID_SIZES[size] || MorphCard.POLAROID_SIZES.normal;

        if (typeof Motion === 'undefined') {
            this.renderAsPolaroid(data, size);
            return Promise.resolve(this);
        }
        const { animate } = Motion;

        // Flash rápido de "captura" (só faz sentido saindo do modo câmera)
        if (isCameraMode) {
            this._playCameraFlash(0.5);
        }

        const header = this.header;
        const actions = this.footer.querySelector('.ig-actions');
        const likesLine = this.footer.querySelector('.ig-likes');
        const commentsLine = this.footer.querySelector('.ig-comments');
        const captionLine = this.footer.querySelector('.ig-caption');
        const dotsEl = this.image.querySelector('.ig-dots');
        const heartBurstEl = this.image.querySelector('.ig-heart-burst');
        const otherPhotoItems = Array.from(this.image.querySelectorAll('.ig-photo-item')).filter((_, i) => i !== this._igIndex);

        // --- Pina os valores computados atuais como estilo inline explícito ANTES de
        //     trocar qualquer classe — evita o salto de padding/radius/proporção da foto
        //     que acontece quando a regra CSS de ".card-instagram"/".card-camera" some no meio da animação. ---
        const rootCs = getComputedStyle(this.root);
        const fromRadius = rootCs.borderRadius;
        const fromPadTop = rootCs.paddingTop;
        const fromPadLeft = rootCs.paddingLeft;
        const fromPadRight = rootCs.paddingRight;
        const fromPadBottom = rootCs.paddingBottom;
        const fromRotate = (rootCs.rotate && rootCs.rotate !== 'none') ? rootCs.rotate : '0deg';

        const imageCs = getComputedStyle(this.image);
        const fromImageRadius = imageCs.borderRadius;

        this.root.style.borderRadius = fromRadius;
        this.root.style.paddingTop = fromPadTop;
        this.root.style.paddingLeft = fromPadLeft;
        this.root.style.paddingRight = fromPadRight;
        this.root.style.paddingBottom = fromPadBottom;
        this.root.style.rotate = fromRotate;
        this.image.style.borderRadius = fromImageRadius;

        // --- Modo câmera: o .morph-card sai do retângulo (em %) da tela do ícone e
        //     precisa terminar centralizado, no tamanho de uma polaroid normal — pina
        //     a posição/tamanho atuais (px) e calcula o alvo a partir do .camera-frame. ---
        let fromLeft, fromTop, fromWidth, fromHeight, targetLeft, targetTop, targetWidth, targetHeight;
        let cameraIcon = null;
        if (isCameraMode) {
            fromLeft = rootCs.left;
            fromTop = rootCs.top;
            fromWidth = rootCs.width;
            fromHeight = rootCs.height;
            this.root.style.left = fromLeft;
            this.root.style.top = fromTop;
            this.root.style.width = fromWidth;
            this.root.style.height = fromHeight;

            const frameEl = this.root.parentElement;
            const frameRect = frameEl.getBoundingClientRect();
            const [ratioW, ratioH] = String(cfg.photoRatio).split('/').map((n) => parseFloat(n.trim()));
            targetWidth = frameRect.width;
            const photoWidth = targetWidth - (cfg.paddingSides * 2);
            const photoHeight = photoWidth * (ratioH / ratioW);
            targetHeight = cfg.paddingTop + photoHeight + cfg.paddingBottom;
            targetLeft = (frameRect.width - targetWidth) / 2;
            targetTop = (frameRect.height - targetHeight) / 2;

            cameraIcon = frameEl.querySelector('.camera-frame-icon');
        }

        // Agora sim é seguro trocar de modo (cor de fundo etc. mudam na hora, sem afetar layout)
        this.mode = 'polaroid';
        this.root.classList.remove('card-instagram', 'card-camera');
        this.root.classList.add('card-polaroid');
        // Clean up previous polaroid size classes
        Array.from(this.root.classList).forEach(cls => {
            if (cls.startsWith('polaroid-') || cls.startsWith('trad-')) {
                this.root.classList.remove(cls);
            }
        });
        this.root.classList.add(`polaroid-${size}`);

        // 1) Header colapsa (altura + padding + opacidade) em vez de simplesmente sumir
        if (header && header.children.length) {
            this._collapseElement(header, t.stripDuration, 'ease-in').then(() => {
                header.innerHTML = '';
                header.style.height = '';
                header.style.paddingTop = '';
                header.style.paddingBottom = '';
                header.style.overflow = '';
            });
        }

        // 2) O mesmo para ações e linhas de curtidas/comentários, em cascata
        const metaParts = [actions, likesLine, commentsLine].filter(Boolean);
        metaParts.forEach((el) => {
            setTimeout(() => {
                this._collapseElement(el, t.stripDuration, 'ease-in').then(() => el.remove());
            }, t.stripStagger * 1000);
        });

        // 2.1) Remove os dots do carrossel, o heart-burst e as demais fotos empilhadas
        //      (mantém só a foto que já estava em exibição, que passa a ser a foto da polaroid)
        const imageExtras = [dotsEl, heartBurstEl, ...otherPhotoItems].filter(Boolean);
        if (imageExtras.length) {
            animate(imageExtras, { opacity: [1, 0] }, { duration: t.stripDuration, easing: 'ease-in' })
                .finished.then(() => { imageExtras.forEach(el => el.remove()); });
        }

        // 2.2) Câmera: o ícone (moldura/lente/botões) se desfaz enquanto o "screen" vira polaroid
        if (cameraIcon) {
            const fromIconOpacity = parseFloat(getComputedStyle(cameraIcon).opacity) || 0.94;
            animate(cameraIcon, { opacity: [fromIconOpacity, 0] }, { duration: t.frameDuration * 0.6, easing: 'ease-in' })
                .finished.then(() => cameraIcon.remove());
        }

        // 3) Moldura: anima do valor pinado até a configuração do tamanho-alvo
        //    (no modo câmera, também sai da posição/tamanho do retângulo da tela até o
        //    tamanho/posição centralizados da polaroid, calculados a partir do .camera-frame)
        const frameAnimProps = {
            borderRadius: [fromRadius, `${cfg.radius}px`],
            paddingTop: [fromPadTop, `${cfg.paddingTop}px`],
            paddingLeft: [fromPadLeft, `${cfg.paddingSides}px`],
            paddingRight: [fromPadRight, `${cfg.paddingSides}px`],
            paddingBottom: [fromPadBottom, `${cfg.paddingBottom}px`],
            rotate: [fromRotate, `${cfg.rotate}deg`]
        };
        if (isCameraMode) {
            Object.assign(frameAnimProps, {
                left: [fromLeft, `${targetLeft}px`],
                top: [fromTop, `${targetTop}px`],
                width: [fromWidth, `${targetWidth}px`],
                height: [fromHeight, `${targetHeight}px`]
            });
        }
        animate(this.root, frameAnimProps, { duration: t.frameDuration, delay: t.frameDelay, easing: [0.22, 1, 0.36, 1] });

        // 4) Imagem: idem para o border-radius; a proporção troca junto (ambos já
        //    "pinados" antes da troca de classe, então não há salto visual)
        animate(this.image, {
            borderRadius: [fromImageRadius, '0px']
        }, { duration: t.frameDuration, delay: t.frameDelay, easing: [0.22, 1, 0.36, 1] });
        this.image.style.aspectRatio = cfg.photoRatio;

        // Shimmer na foto enquanto ela muda de forma/proporção
        this._playShimmerOnImage(t.frameDelay + t.frameDuration + 0.3);

        // 5) Legenda: some, vira legenda de polaroid (sem @usuário) e o texto
        //    reaparece com efeito typewriter (igual às legendas das outras polaroids).
        //    A altura do container já é animada até o tamanho final ANTES do texto
        //    começar a aparecer, pra não "pular" quando o typewriter começa a digitar.
        const morphDone = new Promise((resolve) => {
            if (!captionLine) { resolve(this); return; }
            const fullText = data.caption || (captionLine.querySelector('.ig-caption-text') || {}).textContent || '';

            setTimeout(() => {
                const fromCaptionHeight = captionLine.offsetHeight;
                // Tamanho de fonte proporcional à largura atual do card — medido antes
                // da troca de classe pra já entrar na medição da altura-alvo (senão a
                // altura animada não bateria com a legenda menor/quebrada em 2 linhas)
                const targetFontSize = this._captionFontSizeForWidth();
                const targetCaptionHeight = this._measureCaptionHeight(fullText, targetFontSize);

                animate(captionLine, {
                    opacity: [1, 0],
                    height: [`${fromCaptionHeight}px`, `${targetCaptionHeight}px`]
                }, { duration: t.captionOutDuration, easing: 'ease-in' })
                    .finished.then(() => {
                        captionLine.classList.remove('ig-caption');
                        captionLine.classList.add('morph-caption', 'ig-caption-as-polaroid');
                        captionLine.style.height = `${targetCaptionHeight}px`; // trava já no tamanho certo
                        captionLine.style.fontSize = `${targetFontSize.toFixed(1)}px`;
                        captionLine.innerHTML = '<span class="morph-caption-text"></span>';
                        const textEl = captionLine.querySelector('.morph-caption-text');

                        animate(captionLine, { opacity: [0, 1] }, { duration: t.captionInDuration, easing: [0.22, 1, 0.36, 1] })
                            .finished.then(() => {
                                const revealPromise = t.captionEffect === 'letters'
                                    ? this._revealCaptionLetters(textEl, fullText, t)
                                    : this._typewriteCaption(textEl, fullText, t);
                                revealPromise.then(() => {
                                    captionLine.style.height = ''; // libera pra ficar responsivo depois de pronto
                                    resolve(this);
                                });
                            });
                    });
            }, t.captionDelay * 1000);
        });

        return morphDone;
    }
}
