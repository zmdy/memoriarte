document.addEventListener('DOMContentLoaded', () => {
    // ==========================================================================
    // 1. LINEUP SIMULATOR INTERCEPTOR (#details-size-morph-card on index/home pages)
    // ==========================================================================
    const detailsSizeMorphCardEl = document.getElementById('details-size-morph-card');
    if (detailsSizeMorphCardEl) {
        let previousSize = 'normal';

        // Monitor style attribute changes (which are triggered by renderAsPolaroid in common.js)
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    // Temporarily disconnect observer to avoid infinite loops
                    observer.disconnect();
                    
                    // 1. Get the current active size key from the lineup carousel
                    const activeItem = document.querySelector('.lineup-item.active');
                    if (activeItem) {
                        const size = activeItem.dataset.size || 'normal'; // e.g. normal, instax, instax-square, horizontal, mini
                        
                        // Toggle slow transition speed for transitions to/from tirinha (instax)
                        if (size === 'instax' || previousSize === 'instax') {
                            detailsSizeMorphCardEl.classList.add('slow-morph');
                        } else {
                            detailsSizeMorphCardEl.classList.remove('slow-morph');
                        }
                        previousSize = size;

                        // 2. Remove any old size classes
                        const sizeClasses = ['polaroid-normal', 'polaroid-instax', 'polaroid-instax-square', 'polaroid-horizontal', 'polaroid-mini', 'polaroid-7x10', 'polaroid-10x7', 'polaroid-7x7', 'polaroid-5x7', 'polaroid-tirinha'];
                        sizeClasses.forEach(cls => detailsSizeMorphCardEl.classList.remove(cls));
                        
                        // 3. Add the corresponding new size class
                        detailsSizeMorphCardEl.classList.add(`polaroid-${size}`);
                        
                        // 4. If it's tirinha (instax), inject 3 photos
                        const isTirinha = (size === 'instax');
                        if (isTirinha) {
                            const morphImage = detailsSizeMorphCardEl.querySelector('.morph-image');
                            if (morphImage) {
                                const photoPool = window.photoPool || [
                                    { src: 'assets/couple.jpg' },
                                    { src: 'assets/sunset.jpg' },
                                    { src: 'assets/friends.jpg' }
                                ];
                                const src1 = photoPool[0] ? photoPool[0].src : 'assets/couple.jpg';
                                const src2 = photoPool[1] ? photoPool[1].src : 'assets/sunset.jpg';
                                const src3 = photoPool[2] ? photoPool[2].src : 'assets/friends.jpg';
                                
                                morphImage.innerHTML = `
                                    <img class="morph-image-photo" src="${src1}" alt="" style="width: 100% !important; height: calc((100% - 16.2px) / 3) !important; object-fit: cover !important; border-radius: 2px !important; margin: 0 !important; padding: 0 !important;">
                                    <img class="morph-image-photo" src="${src2}" alt="" style="width: 100% !important; height: calc((100% - 16.2px) / 3) !important; object-fit: cover !important; border-radius: 2px !important; margin: 0 !important; padding: 0 !important;">
                                    <img class="morph-image-photo" src="${src3}" alt="" style="width: 100% !important; height: calc((100% - 16.2px) / 3) !important; object-fit: cover !important; border-radius: 2px !important; margin: 0 !important; padding: 0 !important;">
                                `;
                            }
                        }
                    }
                    
                    // Re-observe
                    observer.observe(detailsSizeMorphCardEl, { attributes: true, attributeFilter: ['style'] });
                }
            });
        });
        
        // Start observing style attributes only
        observer.observe(detailsSizeMorphCardEl, { attributes: true, attributeFilter: ['style'] });
        
        // Also run once initially to apply the starting normal size
        detailsSizeMorphCardEl.classList.add('polaroid-normal');
    }

    // ==========================================================================
    // 2. PRODUCT CUSTOMIZER (criar.html only)
    // ==========================================================================
    const sizeSelector = document.getElementById('polaroid-size-selector');
    if (sizeSelector) {
        // Re-render size list in HTML to include traditional sizes
        sizeSelector.innerHTML = `
            <div class="selector-option active" data-size="7x10" data-price="0.89">
                Polaroid 7x10<br><span style="font-size: 9px; font-weight: normal;">R$ 0,89/un</span>
            </div>
            <div class="selector-option" data-size="7x7" data-price="1.09">
                Polaroid 7x7<br><span style="font-size: 9px; font-weight: normal;">R$ 1,09/un</span>
            </div>
            <div class="selector-option" data-size="5x7" data-price="0.79">
                Mini Polaroid 5x7<br><span style="font-size: 9px; font-weight: normal;">R$ 0,79/un</span>
            </div>
            <div class="selector-option" data-size="10x7" data-price="1.19">
                Polaroid 10x7<br><span style="font-size: 9px; font-weight: normal;">R$ 1,19/un</span>
            </div>
            <div class="selector-option" data-size="tirinha" data-price="1.50">
                Tirinha 5x15<br><span style="font-size: 9px; font-weight: normal;">R$ 1,50/un</span>
            </div>
            <div class="selector-option" data-size="trad-7x10" data-price="0.89">
                Foto Trad. 7x10<br><span style="font-size: 9px; font-weight: normal;">R$ 0,89/un</span>
            </div>
            <div class="selector-option" data-size="trad-10x7" data-price="1.10">
                Foto Trad. 10x7<br><span style="font-size: 9px; font-weight: normal;">R$ 1,10/un</span>
            </div>
            <div class="selector-option" data-size="trad-5x7" data-price="0.79">
                Foto Trad. 5x7<br><span style="font-size: 9px; font-weight: normal;">R$ 0,79/un</span>
            </div>
            <div class="selector-option" data-size="trad-7x5" data-price="1.00">
                Foto Trad. 7x5<br><span style="font-size: 9px; font-weight: normal;">R$ 1,00/un</span>
            </div>
            <div class="selector-option" data-size="trad-7x7" data-price="0.89">
                Foto Trad. 7x7<br><span style="font-size: 9px; font-weight: normal;">R$ 0,89/un</span>
            </div>
        `;

        // Inject the Traditional Border control group right above the Legenda group
        const captionGroup = document.getElementById('polaroid-caption-input').closest('.control-group');
        captionGroup.id = 'polaroid-caption-group';
        
        const borderGroup = document.createElement('div');
        borderGroup.className = 'control-group';
        borderGroup.id = 'traditional-border-group';
        borderGroup.style.display = 'none';
        borderGroup.innerHTML = `
            <span class="control-label">Moldura / Borda</span>
            <div class="selector-grid" id="traditional-border-selector">
                <div class="selector-option" data-border="sem">Sem Borda</div>
                <div class="selector-option active" data-border="com">Borda Branca (3mm)</div>
            </div>
        `;
        captionGroup.parentNode.insertBefore(borderGroup, captionGroup);

        // Clone selectors and buttons to strip previous listeners attached by common.js
        const cleanSizeSelector = sizeSelector.cloneNode(true);
        sizeSelector.parentNode.replaceChild(cleanSizeSelector, sizeSelector);

        const borderSelector = document.getElementById('traditional-border-selector');

        const btnAdd = document.getElementById('btn-add-polaroid-to-cart');
        const cleanBtnAdd = btnAdd.cloneNode(true);
        btnAdd.parentNode.replaceChild(cleanBtnAdd, btnAdd);

        // Local state parameters mapped to window.state.polaroidCustomizer
        const customizerState = window.state ? window.state.polaroidCustomizer : {
            imageSrc: 'assets/couple.jpg',
            size: '7x10',
            frame: 'classic',
            caption: 'Love is in the air',
            quantity: 1,
            unitPrice: 0.89
        };

        let currentTradBorder = 'com';
        
        // Initial setup for preview card
        const polaroidLiveCard = document.getElementById('polaroid-live-card');
        const polaroidUnitPriceEl = document.getElementById('polaroid-unit-price');
        const polaroidQtyValEl = document.getElementById('polaroid-customizer-qty');

        // Apply dynamic initial values
        customizerState.size = '7x10';
        customizerState.unitPrice = 0.89;
        if (polaroidLiveCard) {
            polaroidLiveCard.className = `polaroid-card polaroid-7x10 live-polaroid-preview frame-classic`;
        }

        // Add border options toggle listeners
        const borderOptions = borderSelector.querySelectorAll('.selector-option');
        borderOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                borderOptions.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
                currentTradBorder = opt.dataset.border;
                updateBorderClasses();
            });
        });

        function updateBorderClasses() {
            if (!polaroidLiveCard) return;
            const isTrad = customizerState.size && customizerState.size.startsWith('trad-');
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

        // Size click listeners
        const sizeOptions = cleanSizeSelector.querySelectorAll('.selector-option');
        sizeOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                sizeOptions.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');

                const size = opt.dataset.size;
                const price = parseFloat(opt.dataset.price);

                customizerState.size = size;
                customizerState.unitPrice = price;
                
                if (polaroidUnitPriceEl) polaroidUnitPriceEl.textContent = `R$ ${price.toFixed(2)}`;

                // Update size and border classnames on preview card
                if (polaroidLiveCard) {
                    polaroidLiveCard.className = `polaroid-card polaroid-${size} live-polaroid-preview frame-${customizerState.frame}`;
                }

                // Show/hide borders or caption inputs
                const isTrad = size.startsWith('trad-');
                const tradGroup = document.getElementById('traditional-border-group');
                const captionGroup = document.getElementById('polaroid-caption-group');
                
                if (isTrad) {
                    if (tradGroup) tradGroup.style.display = 'block';
                    if (captionGroup) captionGroup.style.display = 'none';
                    updateBorderClasses();
                } else {
                    if (tradGroup) tradGroup.style.display = 'none';
                    if (captionGroup) captionGroup.style.display = 'block';
                    if (polaroidLiveCard) polaroidLiveCard.classList.remove('com-borda', 'sem-borda');
                }

                // Tirinha 3-photo rendering logic
                const photoContainer = polaroidLiveCard ? polaroidLiveCard.querySelector('.photo-container') : null;
                if (photoContainer) {
                    const currentImgSrc = customizerState.imageSrc || 'assets/couple.jpg';
                    const uploadTipStyle = customizerState.imageSrc ? 'display: none' : 'display: block';
                    
                    if (size === 'tirinha') {
                        photoContainer.innerHTML = `
                            <img src="${currentImgSrc}" alt="Foto para prévia" class="polaroid-preview-img">
                            <img src="${currentImgSrc}" alt="Foto para prévia" class="polaroid-preview-img">
                            <img src="${currentImgSrc}" alt="Foto para prévia" class="polaroid-preview-img">
                            <div class="placeholder-msg" id="polaroid-upload-tip" style="${uploadTipStyle}">Arraste uma foto ou use padrão</div>
                        `;
                    } else {
                        photoContainer.innerHTML = `
                            <img src="${currentImgSrc}" alt="Foto para prévia" id="polaroid-preview-img">
                            <div class="placeholder-msg" id="polaroid-upload-tip" style="${uploadTipStyle}">Arraste uma foto ou use padrão</div>
                        `;
                    }
                }
            });
        });

        // Intercept File Upload changes to duplicate in tirinhas
        const fileInput = document.getElementById('polaroid-file-input');
        if (fileInput) {
            fileInput.addEventListener('change', function(e) {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(evt) {
                        customizerState.imageSrc = evt.target.result;
                        const uploadTip = document.getElementById('polaroid-upload-tip');
                        if (uploadTip) uploadTip.style.display = 'none';

                        const imgs = polaroidLiveCard.querySelectorAll('.photo-container img');
                        imgs.forEach(img => {
                            img.src = evt.target.result;
                        });
                    };
                    reader.readAsDataURL(file);
                }
            });
        }

        // Add to Cart handler
        cleanBtnAdd.addEventListener('click', () => {
            const size = customizerState.size || '7x10';
            const isTrad = size.startsWith('trad-');
            const detailsText = isTrad
                ? `Tipo: Foto Tradicional | Borda: ${currentTradBorder === 'com' ? 'Com Borda (3mm)' : 'Sem Borda'}`
                : `Borda: ${customizerState.frame} | Legenda: "${customizerState.caption || ''}"`;

            const item = {
                id: 'polaroid_' + Date.now(),
                type: isTrad ? 'Foto Tradicional' : 'Polaroid',
                title: isTrad
                    ? `Foto Tradicional (${size.replace('trad-', '').toUpperCase()})`
                    : `Polaroid (${size.toUpperCase()})`,
                details: detailsText,
                imageSrc: customizerState.imageSrc,
                quantity: customizerState.quantity,
                price: customizerState.unitPrice
            };

            if (window.addToCart && window.openCartDrawer) {
                window.addToCart(item);
                window.openCartDrawer();
            }
        });

        // ==========================================================================
        // STEPPER — navegação entre os 4 passos do estúdio
        // (1 Fotos > 2 Tamanho > 3 Legenda > 4 Fundo)
        // ==========================================================================
        const stepperSteps = document.querySelectorAll('#studio-stepper-steps .stepper-step');
        const stepperConnectors = document.querySelectorAll('#studio-stepper-steps .stepper-connector');
        const stepPanels = document.querySelectorAll('.step-panel');

        function goToStep(step) {
            stepPanels.forEach(panel => {
                panel.classList.toggle('active', parseInt(panel.dataset.stepPanel, 10) === step);
            });
            stepperSteps.forEach(el => {
                const n = parseInt(el.dataset.step, 10);
                el.classList.remove('active', 'completed');
                if (n === step) el.classList.add('active');
                else if (n < step) el.classList.add('completed');
            });
            stepperConnectors.forEach((el, idx) => {
                // O conector de índice idx fica entre os passos (idx+1) e (idx+2)
                el.classList.toggle('completed', (idx + 2) <= step);
            });
        }

        document.querySelectorAll('.btn-step-next, .btn-step-back').forEach(btn => {
            btn.addEventListener('click', () => {
                const gotoStep = parseInt(btn.dataset.goto, 10);
                if (gotoStep) goToStep(gotoStep);
            });
        });

        // ==========================================================================
        // FONTE DA LEGENDA — seleção placeholder (mais fontes chegam depois)
        // ==========================================================================
        const FONT_MAP = {
            handwritten: "'Caveat', cursive",
            elegant: "'Playfair Display', serif",
            bold: "'Poppins', sans-serif",
            typewriter: "'Courier Prime', monospace",
            clean: "'Outfit', sans-serif"
        };
        const fontOptions = document.querySelectorAll('#polaroid-font-selector .font-option');
        const previewCaptionEl = document.getElementById('polaroid-preview-caption');
        fontOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                fontOptions.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
                customizerState.captionFont = opt.dataset.font;
                if (previewCaptionEl) {
                    previewCaptionEl.style.fontFamily = FONT_MAP[opt.dataset.font] || '';
                }
            });
        });
    }
});
