// ==========================================================================
// MORPH-CARD.JS
// Componente MorphCard, usado na hero da home2.html (transição
// Instagram -> Polaroid). Requer a lib "motion" (Motion One / Framer
// Motion vanilla) carregada globalmente antes deste arquivo.
// ==========================================================================

// ==========================================================================
// MorphCard — componente padronizado para cards que se transformam entre
// formatos (Instagram ⇄ Polaroid ⇄ futuros formatos), usado na hero.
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

    // Ritmo padrão da transição Instagram → Polaroid (parametrizável por chamada)
    static DEFAULT_MORPH_TIMING = {
        stripDuration: 0.7,      // s — sumiço do header e das linhas de curtidas/comentários
        stripStagger: 0.2,       // s — atraso entre o sumiço do header e o das linhas do footer
        frameDuration: 1.6,      // s — moldura e imagem perdendo o border-radius / ajustando o padding
        frameDelay: 0.15,        // s — pequeno atraso pra moldura começar a mudar após o strip iniciar
        captionDelay: 1.1,       // s — quando a legenda começa a trocar de estilo
        captionOutDuration: 0.4, // s — legenda sumindo antes de virar legenda de polaroid
        captionInDuration: 0.7   // s — legenda reaparecendo já com a fonte manuscrita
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
        this.header.innerHTML = '';

        this.image.className = 'morph-image';
        this.image.style.aspectRatio = cfg.photoRatio;
        this.image.style.borderRadius = '0px';
        this.image.innerHTML = `<img class="morph-image-photo" src="${data.photo}" alt="${data.caption}">`;

        this.footer.className = 'morph-footer';
        this.footer.innerHTML = `<p class="morph-caption">${data.caption}</p>`;

        return this;
    }

    // -------------------- Transição animada: Instagram → Polaroid --------------------
    // Reaproveita o mesmo .morph-card (não troca por outro elemento). Remove o que
    // não existe numa polaroid e anima moldura + imagem + legenda até as
    // proporções parametrizadas em POLAROID_SIZES.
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

        // 1) Header some (avatar, usuário, "···")...
        const headerParts = header && header.children.length ? [header] : [];
        if (headerParts.length) {
            animate(headerParts, { opacity: [1, 0] }, { duration: t.stripDuration, easing: 'ease-in' })
                .finished.then(() => { header.innerHTML = ''; });
        }

        // 2) ...o mesmo para ações e linhas de curtidas/comentários, com leve atraso (cascata)
        const metaParts = [actions, likesLine, commentsLine].filter(Boolean);
        if (metaParts.length) {
            animate(metaParts, { opacity: [1, 0] }, { duration: t.stripDuration, delay: t.stripStagger, easing: 'ease-in' })
                .finished.then(() => { metaParts.forEach(el => el.remove()); });
        }

        // 3) Moldura: remove o border-radius e ajusta o padding (área maior embaixo, pra legenda)
        animate(this.root, {
            borderRadius: `${cfg.radius}px`,
            paddingTop: `${cfg.paddingTop}px`,
            paddingLeft: `${cfg.paddingSides}px`,
            paddingRight: `${cfg.paddingSides}px`,
            paddingBottom: `${cfg.paddingBottom}px`,
            rotate: `${cfg.rotate}deg`
        }, { duration: t.frameDuration, delay: t.frameDelay, easing: [0.22, 1, 0.36, 1] });

        // 4) Imagem: remove o border-radius e ajusta a proporção para o formato-alvo
        animate(this.image, { borderRadius: '0px' }, { duration: t.frameDuration, delay: t.frameDelay, easing: [0.22, 1, 0.36, 1] });
        this.image.style.aspectRatio = cfg.photoRatio;

        // 5) Legenda: some, troca para o estilo manuscrito de polaroid (sem @usuário) e
        //    reaparece com uma leve subida — animação própria do texto da legenda
        const morphDone = new Promise((resolve) => {
            if (!captionLine) { resolve(this); return; }
            setTimeout(() => {
                animate(captionLine, { opacity: [1, 0], y: [0, 6] }, { duration: t.captionOutDuration, easing: 'ease-in' })
                    .finished.then(() => {
                        const userSpan = captionLine.querySelector('.ig-caption-user');
                        if (userSpan) userSpan.remove();
                        captionLine.classList.remove('ig-caption');
                        captionLine.classList.add('morph-caption', 'ig-caption-as-polaroid');
                        animate(captionLine, { opacity: [0, 1], y: [8, 0] }, { duration: t.captionInDuration, easing: [0.22, 1, 0.36, 1] })
                            .finished.then(() => resolve(this));
                    });
            }, t.captionDelay * 1000);
        });

        this.mode = 'polaroid';
        this.root.classList.remove('card-instagram');
        this.root.classList.add('card-polaroid');

        return morphDone;
    }
}
