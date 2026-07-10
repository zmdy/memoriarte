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
        normal:          { photoRatio: '1 / 1', radius: 3, paddingTop: 16, paddingSides: 16, paddingBottom: 56, rotate: -2 },
        instax:          { photoRatio: '3 / 4', radius: 3, paddingTop: 14, paddingSides: 14, paddingBottom: 64, rotate: -2 },
        'instax-square': { photoRatio: '1 / 1', radius: 3, paddingTop: 14, paddingSides: 14, paddingBottom: 48, rotate: -2 },
        horizontal:      { photoRatio: '4 / 3', radius: 3, paddingTop: 14, paddingSides: 14, paddingBottom: 48, rotate: -2 },
        mini:            { photoRatio: '3 / 4', radius: 3, paddingTop: 10, paddingSides: 10, paddingBottom: 40, rotate: -2 }
    };

    // Ritmo padrão da transição Instagram -> Polaroid (parametrizável por chamada)
    static DEFAULT_MORPH_TIMING = {
        stripDuration: 0.7,      // s — colapso do header e das linhas de ações/curtidas/comentários
        stripStagger: 0.2,       // s — atraso entre o colapso do header e o das linhas do footer
        frameDuration: 1.6,      // s — moldura e imagem perdendo o border-radius / ajustando o padding
        frameDelay: 0.15,        // s — pequeno atraso pra moldura começar a mudar após o strip iniciar
        captionDelay: 1.1,       // s — quando a legenda começa a trocar de estilo
        captionOutDuration: 0.4, // s — legenda sumindo antes de virar legenda de polaroid
        captionInDuration: 0.5,  // s — recipiente da legenda reaparecendo (antes do typewriter)
        typewriterMinDelay: 55,  // ms — atraso mínimo entre caracteres do efeito typewriter
        typewriterMaxDelay: 40   // ms — variação aleatória adicional por caractere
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

    // -------------------- Template: Instagram --------------------
    renderAsInstagram(data) {
        this.mode = 'instagram';
        this.root.classList.remove('card-polaroid');
        this.root.classList.add('card-instagram');
        this.root.style.borderRadius = '';
        this.root.style.padding = '';
        this.root.style.rotate = '';

        this.header.className = 'morph-header ig-header';
        this.header.style.cssText = '';
        this.header.innerHTML = `
            <span class="ig-avatar-ring">
                <img src="${data.avatar}" alt="${data.username}" class="ig-avatar-img">
            </span>
            <div class="ig-header-text">
                <p class="ig-username">${data.username}</p>
                <p class="ig-subtext">${data.subtext || ''}</p>
            </div>
            <i class="fa-solid fa-ellipsis ig-more"></i>
        `;

        this.image.className = 'morph-image ig-photo-wrap';
        this.image.style.aspectRatio = '';
        this.image.style.borderRadius = '';
        this.image.innerHTML = `
            <img class="ig-photo-item" src="${data.photo}" alt="${data.caption}" style="opacity: 1;">
            <div class="ig-heart-burst"><i class="fa-solid fa-heart"></i></div>
        `;

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = `
            <div class="ig-actions">
                <i class="fa-regular fa-heart ig-icon ig-icon-like"></i>
                <i class="fa-regular fa-comment ig-icon"></i>
                <i class="fa-regular fa-paper-plane ig-icon"></i>
                <i class="fa-regular fa-bookmark ig-icon ig-icon-save"></i>
            </div>
            <div class="ig-meta">
                <p class="ig-likes"><span class="ig-likes-count">${data.likes}</span> curtidas</p>
                <p class="ig-caption"><span class="ig-caption-user">${data.username}</span> <span class="ig-caption-text">${data.caption}</span></p>
                <p class="ig-comments">Ver todos os comentários</p>
            </div>
        `;

        return this;
    }

    // -------------------- Template: Polaroid --------------------
    renderAsPolaroid(data, size = 'normal') {
        const cfg = MorphCard.POLAROID_SIZES[size] || MorphCard.POLAROID_SIZES.normal;

        this.mode = 'polaroid';
        this.root.classList.remove('card-instagram');
        this.root.classList.add('card-polaroid');
        this.root.style.borderRadius = `${cfg.radius}px`;
        this.root.style.padding = `${cfg.paddingTop}px ${cfg.paddingSides}px ${cfg.paddingBottom}px`;
        this.root.style.rotate = `${cfg.rotate}deg`;

        this.header.className = 'morph-header';
        this.header.style.cssText = '';
        this.header.innerHTML = '';

        this.image.className = 'morph-image';
        this.image.style.aspectRatio = cfg.photoRatio;
        this.image.style.borderRadius = '0px';
        this.image.innerHTML = `<img class="morph-image-photo" src="${data.photo}" alt="${data.caption}">`;

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = `<p class="morph-caption ig-caption-as-polaroid"><span class="morph-caption-text">${data.caption}</span></p>`;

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

    // -------------------- Utilitário: mede a altura final da legenda antes de trocar o texto --------------------
    // Renderiza um clone invisível já com as classes/texto finais pra saber a altura
    // exata que o footer vai ocupar — assim dá pra animar até esse valor em vez de
    // deixar o container "pequeno" enquanto o typewriter ainda está digitando.
    _measureCaptionHeight(text) {
        const probe = document.createElement('p');
        probe.className = 'morph-caption ig-caption-as-polaroid';
        probe.style.visibility = 'hidden';
        probe.style.position = 'absolute';
        probe.style.pointerEvents = 'none';
        probe.style.left = '-9999px';
        probe.style.width = `${this.footer.clientWidth}px`;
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
        const t = Object.assign({}, MorphCard.DEFAULT_MORPH_TIMING, timing);
        const cfg = MorphCard.POLAROID_SIZES[size] || MorphCard.POLAROID_SIZES.normal;

        if (typeof Motion === 'undefined') {
            this.renderAsPolaroid(data, size);
            return Promise.resolve(this);
        }
        const { animate } = Motion;

        const header = this.header;
        const actions = this.footer.querySelector('.ig-actions');
        const likesLine = this.footer.querySelector('.ig-likes');
        const commentsLine = this.footer.querySelector('.ig-comments');
        const captionLine = this.footer.querySelector('.ig-caption');

        // --- Pina os valores computados atuais como estilo inline explícito ANTES de
        //     trocar qualquer classe — evita o salto de padding/radius/proporção da foto
        //     que acontece quando a regra CSS de ".card-instagram" some no meio da animação. ---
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

        // Agora sim é seguro trocar de modo (cor de fundo etc. mudam na hora, sem afetar layout)
        this.mode = 'polaroid';
        this.root.classList.remove('card-instagram');
        this.root.classList.add('card-polaroid');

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

        // 3) Moldura: anima do valor pinado até a configuração do tamanho-alvo
        animate(this.root, {
            borderRadius: [fromRadius, `${cfg.radius}px`],
            paddingTop: [fromPadTop, `${cfg.paddingTop}px`],
            paddingLeft: [fromPadLeft, `${cfg.paddingSides}px`],
            paddingRight: [fromPadRight, `${cfg.paddingSides}px`],
            paddingBottom: [fromPadBottom, `${cfg.paddingBottom}px`],
            rotate: [fromRotate, `${cfg.rotate}deg`]
        }, { duration: t.frameDuration, delay: t.frameDelay, easing: [0.22, 1, 0.36, 1] });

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
                const targetCaptionHeight = this._measureCaptionHeight(fullText);

                animate(captionLine, {
                    opacity: [1, 0],
                    height: [`${fromCaptionHeight}px`, `${targetCaptionHeight}px`]
                }, { duration: t.captionOutDuration, easing: 'ease-in' })
                    .finished.then(() => {
                        captionLine.classList.remove('ig-caption');
                        captionLine.classList.add('morph-caption', 'ig-caption-as-polaroid');
                        captionLine.style.height = `${targetCaptionHeight}px`; // trava já no tamanho certo
                        captionLine.innerHTML = '<span class="morph-caption-text"></span>';
                        const textEl = captionLine.querySelector('.morph-caption-text');

                        animate(captionLine, { opacity: [0, 1] }, { duration: t.captionInDuration, easing: [0.22, 1, 0.36, 1] })
                            .finished.then(() => {
                                this._typewriteCaption(textEl, fullText, t).then(() => {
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
