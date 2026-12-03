/**
 * ============================================================================
 * ALKLA | URBANO — Lógica de Interfaz, Filtros, Modal y Redirección WhatsApp
 * ============================================================================
 */

window.AlklaApp = (() => {
  const config = window.ALKLA_CONFIG;
  const sheets = window.AlklaSheets;

  // Placeholder SVG elegante para imágenes faltantes o con error de carga
  const FALLBACK_IMAGE_URI = (() => {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="Imagen no disponible">
        <rect width="600" height="600" fill="#F3F3F1"/>
        <circle cx="300" cy="255" r="88" fill="#0F0F0F" stroke="#C5A059" stroke-width="5"/>
        <text x="300" y="264" text-anchor="middle" fill="#C5A059" font-family="Montserrat, Arial, sans-serif" font-size="30" font-weight="800" letter-spacing="5">ALKLA</text>
        <text x="300" y="290" text-anchor="middle" fill="#D7B97A" font-family="Montserrat, Arial, sans-serif" font-size="11" font-weight="600" letter-spacing="5">URBANO</text>
        <text x="300" y="392" text-anchor="middle" fill="#777777" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="500">Imagen próximamente</text>
      </svg>
    `.trim();
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  })();

  // Mapa de colores en español e inglés para las muestras visuales
  const COLOR_MAP = {
    negro: '#151515',
    negra: '#151515',
    black: '#151515',
    carbon: '#2F3136',
    blanco: '#FFFFFF',
    blanca: '#FFFFFF',
    white: '#FFFFFF',
    dorado: '#C5A059',
    dorada: '#C5A059',
    oro: '#C5A059',
    gold: '#C5A059',
    bronce: '#A87D3E',
    gris: '#8C9096',
    gray: '#8C9096',
    grey: '#8C9096',
    plata: '#C9CED6',
    plateado: '#C9CED6',
    silver: '#C9CED6',
    rojo: '#C62828',
    roja: '#C62828',
    red: '#C62828',
    bordo: '#6E1E2B',
    vino: '#6E1E2B',
    azul: '#234E8E',
    blue: '#234E8E',
    marino: '#1B2D4F',
    navy: '#1B2D4F',
    celeste: '#68A9DA',
    verde: '#2E5B43',
    green: '#2E5B43',
    oliva: '#626D44',
    arena: '#D5C2A5',
    beige: '#DDD0B8',
    crema: '#EFE8D8',
    hueso: '#ECE6DA',
    marfil: '#F4EFE4',
    goma: '#9E6E3E',
    suela: '#9E6E3E',
    caramelo: '#B87333',
    marron: '#6A472F',
    camel: '#B78854',
    cobre: '#B86B43',
    terracota: '#C45B3E',
    rosa: '#D98FA4',
    pink: '#D98FA4',
    fucsia: '#D81B60',
    turquesa: '#18A8A8',
    mostaza: '#C89B2B',
    naranja: '#DC6B27',
    orange: '#DC6B27',
    amarillo: '#E4B83E',
    yellow: '#E4B83E',
    violeta: '#694C89',
    lila: '#9E85BA',
  };

  // Estado de la aplicación
  const state = {
    products: [],
    filteredProducts: [],
    searchQuery: '',
    selectedSizeFilter: '',
    selectedColorFilter: '',
    isDemo: false,
    modal: {
      isOpen: false,
      product: null,
      variantIndex: 0,
      selectedSize: null,
      lastFocusedElement: null,
    },
  };

  // Referencias al DOM
  const dom = {
    brandReset: document.getElementById('brand-reset'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    filterSize: document.getElementById('filter-size'),
    filterColor: document.getElementById('filter-color'),
    clearFiltersBtn: document.getElementById('clear-filters'),
    resultsCounter: document.getElementById('results-counter'),
    demoBadge: document.getElementById('demo-badge'),
    catalogGrid: document.getElementById('catalog-grid'),
    emptyState: document.getElementById('empty-state'),
    emptyResetBtn: document.getElementById('empty-reset-btn'),
    errorState: document.getElementById('error-state'),
    errorMessage: document.getElementById('error-message'),
    retryBtn: document.getElementById('retry-btn'),
    footerWhatsapp: document.getElementById('footer-whatsapp'),
    footerInstagram: document.getElementById('footer-instagram'),
    footerYear: document.getElementById('footer-year'),
    // Modal
    modalBackdrop: document.getElementById('product-modal'),
    modalClose: document.getElementById('modal-close'),
    modalImage: document.getElementById('modal-image'),
    modalImageBadge: document.getElementById('modal-image-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalPrice: document.getElementById('modal-price'),
    modalSelectedColor: document.getElementById('modal-selected-color'),
    modalColors: document.getElementById('modal-colors'),
    modalSizesSection: document.getElementById('modal-sizes-section'),
    modalSelectedSize: document.getElementById('modal-selected-size'),
    modalSizes: document.getElementById('modal-sizes'),
    sizeErrorMsg: document.getElementById('size-error-msg'),
    modalConsultBtn: document.getElementById('modal-consult-btn'),
  };

  /**
   * Limpia el número de WhatsApp dejando solo dígitos.
   * @returns {string}
   */
  const getCleanWhatsappNumber = () =>
    String(config?.WHATSAPP_NUMBER || '').replace(/\D/g, '');

  /**
   * Formatea un talle agregando la aclaración EUR si aún no la incluye.
   * @param {string} size
   * @returns {string}
   */
  const formatSizeEur = (size) => {
    const clean = String(size || '').trim();
    if (!clean) return '';
    return /\beur\b/i.test(clean) ? clean : `${clean} EUR`;
  };

  /**
   * Construye el enlace de WhatsApp con el mensaje exacto requerido.
   * @param {string} model
   * @param {string} color
   * @param {string} size
   * @returns {string}
   */
  const buildWhatsappUrl = (model, color, size) => {
    const phone = getCleanWhatsappNumber();
    const message = [
      'Hola ALKLA! Te consulto por disponibilidad de esta zapatilla:',
      `- Modelo: ${model}`,
      `- Color: ${color}`,
      `- Talle: ${formatSizeEur(size)}`,
    ].join('\n');

    const encodedText = encodeURIComponent(message);
    return `https://wa.me/${phone}?text=${encodedText}`;
  };

  // Cola con concurrencia controlada para evitar HTTP 429 de Google Drive
  // al cargar muchas tarjetas de zapatillas simultáneamente.
  const MAX_CONCURRENT_IMAGES = 4;
  let activeImageLoads = 0;
  const imageLoadQueue = [];
  let imageLoadGeneration = 0;

  const pumpImageQueue = () => {
    while (activeImageLoads < MAX_CONCURRENT_IMAGES && imageLoadQueue.length > 0) {
      const task = imageLoadQueue.shift();
      if (!task || task.generation !== imageLoadGeneration || !task.imgEl.isConnected) {
        continue;
      }
      activeImageLoads += 1;
      task.start(() => {
        activeImageLoads = Math.max(0, activeImageLoads - 1);
        pumpImageQueue();
      });
    }
  };

  let lazyCardObserver = null;
  const getLazyCardObserver = () => {
    if (lazyCardObserver || typeof IntersectionObserver === 'undefined') {
      return lazyCardObserver;
    }
    lazyCardObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const imgEl = entry.target;
          lazyCardObserver.unobserve(imgEl);
          if (typeof imgEl._enqueueLoad === 'function') {
            imgEl._enqueueLoad();
          }
        });
      },
      { rootMargin: '320px 0px' }
    );
    return lazyCardObserver;
  };

  const resetCardImageQueue = () => {
    imageLoadGeneration += 1;
    imageLoadQueue.length = 0;
    if (lazyCardObserver) {
      lazyCardObserver.disconnect();
    }
  };

  /**
   * Aplica imagen de Google Drive con referrerPolicy="no-referrer", reintentos
   * con backoff ante límites temporales (HTTP 429), endpoints alternativos y
   * fallback SVG elegante como último recurso.
   * @param {HTMLImageElement} imgEl
   * @param {string|Array<string>} srcOrList
   * @param {string} alt
   * @param {{ priority?: boolean }} [options]
   */
  const applyImageWithFallback = (imgEl, srcOrList, alt, options = {}) => {
    const { priority = false } = options;
    const candidates = (Array.isArray(srcOrList) ? srcOrList : [srcOrList])
      .map((u) => String(u || '').trim())
      .filter(Boolean);

    // Invalidar cargas o timers previos sobre el mismo <img> (ej. cambio rápido de color en modal)
    const token = String((Number(imgEl.dataset.loadToken) || 0) + 1);
    imgEl.dataset.loadToken = token;
    imgEl.dataset.fallbackApplied = '';
    imgEl.alt = alt;
    imgEl.referrerPolicy = 'no-referrer';
    if (imgEl._retryTimer) {
      window.clearTimeout(imgEl._retryTimer);
      imgEl._retryTimer = null;
    }

    if (candidates.length === 0) {
      imgEl.dataset.fallbackApplied = '1';
      imgEl.src = FALLBACK_IMAGE_URI;
      return;
    }

    // Secuencia de intentos:
    // 1) URL principal (lh3 =w900?v=...)
    // 2) Reintento breve por si hubo 429 transitorio
    // 3) Endpoint alternativo (drive.google.com/thumbnail?sz=w900)
    // 4) Endpoint alternativo final (lh3 completo)
    const attempts = [
      { url: candidates[0], delay: 0 },
      { url: candidates[0], delay: 750, cacheBust: true },
      ...candidates.slice(1).map((url, idx) => ({ url, delay: 900 + idx * 600 })),
    ];

    const startLoad = (onSettled) => {
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          if (typeof onSettled === 'function') onSettled();
        }
      };

      const tryAttempt = (attemptIndex) => {
        if (imgEl.dataset.loadToken !== token) {
          finish();
          return;
        }
        if (attemptIndex >= attempts.length) {
          imgEl.dataset.fallbackApplied = '1';
          imgEl.onload = null;
          imgEl.onerror = null;
          imgEl.src = FALLBACK_IMAGE_URI;
          finish();
          return;
        }

        const { url, delay, cacheBust } = attempts[attemptIndex];
        const run = () => {
          if (imgEl.dataset.loadToken !== token) {
            finish();
            return;
          }
          const finalUrl = cacheBust
            ? `${url}${url.includes('?') ? '&' : '?'}r=${Date.now()}`
            : url;

          imgEl.onload = () => {
            if (imgEl.dataset.loadToken !== token) return;
            imgEl.onload = null;
            imgEl.onerror = null;
            finish();
          };
          imgEl.onerror = () => {
            if (imgEl.dataset.loadToken !== token) return;
            tryAttempt(attemptIndex + 1);
          };
          imgEl.src = finalUrl;
        };

        if (delay > 0) {
          imgEl._retryTimer = window.setTimeout(run, delay);
        } else {
          run();
        }
      };

      tryAttempt(0);
    };

    if (priority) {
      startLoad();
      return;
    }

    const gen = imageLoadGeneration;
    imgEl._enqueueLoad = () => {
      imgEl._enqueueLoad = null;
      imageLoadQueue.push({ imgEl, generation: gen, start: startLoad });
      pumpImageQueue();
    };

    const observer = getLazyCardObserver();
    if (observer) {
      observer.observe(imgEl);
    } else {
      imgEl._enqueueLoad();
    }
  };

  /**
   * Convierte un nombre de color (ej. "Negro / Dorado") en fondo CSS
   * para la muestra visual circular (soporta colores simples y combinados).
   * @param {string} colorLabel
   * @returns {string}
   */
  const getSwatchBackground = (colorLabel) => {
    const tokens = sheets
      .normalizeKey(colorLabel)
      .split(/[/\-+&|,()\s]+/)
      .filter(Boolean);

    const matchedHex = [];
    tokens.forEach((token) => {
      const hex = COLOR_MAP[token];
      if (hex && !matchedHex.includes(hex)) {
        matchedHex.push(hex);
      }
    });

    if (matchedHex.length >= 2) {
      return `linear-gradient(135deg, ${matchedHex[0]} 50%, ${matchedHex[1]} 50%)`;
    }
    if (matchedHex.length === 1) {
      return matchedHex[0];
    }
    return '#C5A059';
  };

  /**
   * Crea un elemento visual de muestra de color.
   * @param {string} colorName
   * @returns {HTMLSpanElement}
   */
  const createSwatchDot = (colorName) => {
    const dot = document.createElement('span');
    dot.className = 'swatch-dot';
    dot.style.background = getSwatchBackground(colorName);
    dot.setAttribute('aria-hidden', 'true');
    dot.title = colorName;
    return dot;
  };

  /**
   * Resume los talles de un producto de forma limpia para la tarjeta.
   * @param {Array<string>} sizes
   * @returns {string}
   */
  const formatSizesPreview = (sizes) => {
    if (!sizes || sizes.length === 0) return 'Consultar talles (EUR)';
    if (sizes.length === 1) return `Talle ${formatSizeEur(sizes[0])}`;
    if (sizes.length <= 4) return `Talles EUR: ${sizes.join(', ')}`;
    return `Talles EUR ${sizes[0]} al ${sizes[sizes.length - 1]}`;
  };

  /**
   * Renderiza los skeleton loaders minimalistas mientras se carga el catálogo.
   * @param {number} count
   */
  const renderSkeletons = (count = 8) => {
    dom.errorState.hidden = true;
    dom.emptyState.hidden = true;
    dom.catalogGrid.hidden = false;
    dom.catalogGrid.setAttribute('aria-busy', 'true');
    dom.catalogGrid.innerHTML = '';

    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const card = document.createElement('article');
      card.className = 'skeleton-card';
      card.setAttribute('aria-hidden', 'true');
      card.innerHTML = `
        <div class="skeleton-box skeleton-media"></div>
        <div class="skeleton-body">
          <div class="skeleton-box skeleton-line skeleton-line--title"></div>
          <div class="skeleton-box skeleton-line skeleton-line--sub"></div>
          <div class="skeleton-box skeleton-btn"></div>
        </div>
      `;
      fragment.appendChild(card);
    }
    dom.catalogGrid.appendChild(fragment);
  };

  /**
   * Pobla dinámicamente los selectores de Talle y Color con los datos reales.
   * @param {Array<Object>} products
   */
  const populateFilters = (products) => {
    const sizeSet = new Set();
    const colorMap = new Map();

    products.forEach((product) => {
      product.allSizes.forEach((s) => sizeSet.add(s));
      product.allColors.forEach((color) => {
        const key = sheets.normalizeKey(color);
        if (!colorMap.has(key)) {
          colorMap.set(key, color);
        }
      });
    });

    const sortedSizes = sheets.sortSizes(Array.from(sizeSet));
    const sortedColors = Array.from(colorMap.values()).sort((a, b) =>
      a.localeCompare(b, 'es')
    );

    // Poblar selector de Talles
    dom.filterSize.innerHTML = '<option value="">Todos los talles (EUR)</option>';
    sortedSizes.forEach((size) => {
      const option = document.createElement('option');
      option.value = size;
      option.textContent = `Talle ${formatSizeEur(size)}`;
      dom.filterSize.appendChild(option);
    });

    // Poblar selector de Colores
    dom.filterColor.innerHTML = '<option value="">Todos los colores</option>';
    sortedColors.forEach((color) => {
      const option = document.createElement('option');
      option.value = color;
      option.textContent = color;
      dom.filterColor.appendChild(option);
    });
  };

  /**
   * Elige qué variante mostrar por defecto en la tarjeta o modal según
   * los filtros activos del usuario.
   * @param {Object} product
   * @returns {number}
   */
  const getPreferredVariantIndex = (product) => {
    const targetColorKey = sheets.normalizeKey(state.selectedColorFilter);
    const targetSize = state.selectedSizeFilter;

    if (targetColorKey || targetSize) {
      const exactIdx = product.variants.findIndex((variant) => {
        const variantColorKey = sheets.normalizeKey(variant.baseColor || variant.color);
        const colorMatch = !targetColorKey || variantColorKey === targetColorKey;
        const sizeMatch = !targetSize || variant.sizes.includes(targetSize);
        return colorMatch && sizeMatch;
      });
      if (exactIdx !== -1) return exactIdx;
    }

    return 0;
  };

  /**
   * Aplica búsqueda instantánea y filtros de talle y color.
   */
  const applyFilters = () => {
    const query = sheets.normalizeKey(state.searchQuery);
    const sizeFilter = state.selectedSizeFilter;
    const colorFilterKey = sheets.normalizeKey(state.selectedColorFilter);

    state.filteredProducts = state.products.filter((product) => {
      // Búsqueda por modelo o por nombre de color
      if (query) {
        const modelMatch = sheets.normalizeKey(product.model).includes(query);
        const colorTextMatch = product.allColors.some((c) =>
          sheets.normalizeKey(c).includes(query)
        );
        if (!modelMatch && !colorTextMatch) return false;
      }

      // Filtro combinado por talle y/o color en al menos una variante coherente
      if (sizeFilter || colorFilterKey) {
        const hasMatchingVariant = product.variants.some((variant) => {
          const matchesSize = !sizeFilter || variant.sizes.includes(sizeFilter);
          const variantColorKey = sheets.normalizeKey(variant.baseColor || variant.color);
          const matchesColor = !colorFilterKey || variantColorKey === colorFilterKey;
          return matchesSize && matchesColor;
        });
        if (!hasMatchingVariant) return false;
      }

      return true;
    });

    const hasActiveFilters = Boolean(query || sizeFilter || colorFilterKey);
    dom.clearFiltersBtn.hidden = !hasActiveFilters;
    dom.searchClear.hidden = !state.searchQuery;

    updateResultsCounter(hasActiveFilters);
    renderCatalogGrid();
  };

  /**
   * Actualiza el contador visible de modelos mostrados.
   * @param {boolean} hasActiveFilters
   */
  const updateResultsCounter = (hasActiveFilters) => {
    const total = state.products.length;
    const visible = state.filteredProducts.length;

    if (total === 0) {
      dom.resultsCounter.textContent = '';
      return;
    }

    if (hasActiveFilters) {
      dom.resultsCounter.textContent = `Mostrando ${visible} de ${total} ${
        total === 1 ? 'modelo' : 'modelos'
      }`;
    } else {
      dom.resultsCounter.textContent = `${total} ${
        total === 1 ? 'modelo disponible' : 'modelos disponibles'
      }`;
    }
  };

  /**
   * Renderiza la grilla de tarjetas de zapatillas.
   */
  const renderCatalogGrid = () => {
    resetCardImageQueue();
    dom.catalogGrid.setAttribute('aria-busy', 'false');
    dom.catalogGrid.innerHTML = '';

    if (state.filteredProducts.length === 0) {
      dom.catalogGrid.hidden = true;
      dom.emptyState.hidden = false;
      return;
    }

    dom.emptyState.hidden = true;
    dom.catalogGrid.hidden = false;

    const fragment = document.createDocumentFragment();
    const pendingImages = [];

    state.filteredProducts.forEach((product) => {
      const preferredIdx = getPreferredVariantIndex(product);
      const coverVariant = product.variants[preferredIdx] || product.variants[0];

      const card = document.createElement('article');
      card.className = 'product-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `Ver ${product.model} y elegir talle`);

      // Imagen uniforme
      const media = document.createElement('div');
      media.className = 'card-media';

      const img = document.createElement('img');
      img.className = 'card-image';
      img.decoding = 'async';
      pendingImages.push({
        img,
        sources: coverVariant.imageFallbacks || coverVariant.image,
        alt: `${product.model} — ${coverVariant.color}`,
      });
      media.appendChild(img);

      if (product.variants.length > 1) {
        const badge = document.createElement('span');
        badge.className = 'card-badge';
        badge.textContent = `${product.variants.length} opciones`;
        media.appendChild(badge);
      }

      // Cuerpo de tarjeta
      const body = document.createElement('div');
      body.className = 'card-body';

      const title = document.createElement('h2');
      title.className = 'card-title';
      title.textContent = product.model;

      // Precio de la zapatilla (si está cargado en la planilla)
      const displayPrice =
        coverVariant.price ||
        product.variants.find((v) => v.price)?.price ||
        '';
      let priceEl = null;
      if (displayPrice) {
        priceEl = document.createElement('p');
        priceEl.className = 'card-price';
        priceEl.textContent = displayPrice;
      }

      // Muestras de color disponibles
      const variantsRow = document.createElement('div');
      variantsRow.className = 'card-variants-row';
      product.variants.slice(0, 5).forEach((variant) => {
        variantsRow.appendChild(createSwatchDot(variant.baseColor || variant.color));
      });

      const colorSummary = document.createElement('span');
      colorSummary.className = 'card-color-label';
      colorSummary.textContent =
        product.variants.length === 1
          ? coverVariant.color
          : product.allColors.join(' · ');
      variantsRow.appendChild(colorSummary);

      // Vista rápida de talles
      const sizesPreview = document.createElement('p');
      sizesPreview.className = 'card-sizes-preview';
      sizesPreview.textContent = formatSizesPreview(product.allSizes);

      // Botón visual de acción
      const cta = document.createElement('span');
      cta.className = 'card-cta';
      cta.textContent = 'Elegir talle';

      body.append(title);
      if (priceEl) body.append(priceEl);
      body.append(variantsRow, sizesPreview, cta);
      card.append(media, body);

      // Eventos de apertura del modal
      const openHandler = () => openProductModal(product, preferredIdx);
      card.addEventListener('click', openHandler);
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openHandler();
        }
      });

      fragment.appendChild(card);
    });

    dom.catalogGrid.appendChild(fragment);

    pendingImages.forEach(({ img, sources, alt }) => {
      applyImageWithFallback(img, sources, alt);
    });
  };

  /**
   * Limpia el aviso de error de selección de talle en el modal.
   */
  const clearSizeValidationError = () => {
    dom.modalSizesSection.classList.remove('has-error');
    dom.sizeErrorMsg.hidden = true;
  };

  /**
   * Resalta el selector de talles con un aviso claro cuando falta elegir talle.
   */
  const showSizeValidationError = () => {
    dom.modalSizesSection.classList.remove('has-error');
    // Forzar reflow para reiniciar la animación de sacudida si repite el clic
    void dom.modalSizesSection.offsetWidth;
    dom.modalSizesSection.classList.add('has-error');
    dom.sizeErrorMsg.hidden = false;
    dom.modalSizesSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  /**
   * Actualiza imagen, colores y talles dentro del modal según la variante activa.
   */
  const renderModalVariant = () => {
    const { product, variantIndex } = state.modal;
    if (!product) return;

    const variant = product.variants[variantIndex] || product.variants[0];

    // Imagen con transición suave y carga prioritaria
    dom.modalImage.classList.add('is-switching');
    applyImageWithFallback(
      dom.modalImage,
      variant.imageFallbacks || variant.image,
      `${product.model} — ${variant.color}`,
      { priority: true }
    );
    window.setTimeout(() => {
      dom.modalImage.classList.remove('is-switching');
    }, 140);

    dom.modalImageBadge.textContent = variant.color;
    dom.modalSelectedColor.textContent = variant.color;

    const variantPrice =
      variant.price || product.variants.find((v) => v.price)?.price || '';
    if (variantPrice) {
      dom.modalPrice.textContent = variantPrice;
      dom.modalPrice.hidden = false;
    } else {
      dom.modalPrice.textContent = '';
      dom.modalPrice.hidden = true;
    }

    // Botones de color
    dom.modalColors.innerHTML = '';
    product.variants.forEach((v, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `color-btn${idx === variantIndex ? ' is-active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(idx === variantIndex));

      btn.appendChild(createSwatchDot(v.baseColor || v.color));
      const label = document.createElement('span');
      label.textContent = v.color;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        if (state.modal.variantIndex === idx) return;
        state.modal.variantIndex = idx;
        // Conservar el talle elegido solo si existe en el nuevo color
        const nextVariant = product.variants[idx];
        if (
          state.modal.selectedSize &&
          !nextVariant.sizes.includes(state.modal.selectedSize)
        ) {
          state.modal.selectedSize = null;
        }
        clearSizeValidationError();
        renderModalVariant();
      });

      dom.modalColors.appendChild(btn);
    });

    // Cuadrícula de talles disponibles
    dom.modalSizes.innerHTML = '';
    if (!variant.sizes || variant.sizes.length === 0) {
      const emptyMsg = document.createElement('p');
      emptyMsg.className = 'size-empty';
      emptyMsg.textContent = 'Sin talles cargados para este color.';
      dom.modalSizes.appendChild(emptyMsg);
      dom.modalSelectedSize.textContent = 'Sin stock';
      dom.modalConsultBtn.disabled = true;
      return;
    }

    dom.modalConsultBtn.disabled = false;
    dom.modalSelectedSize.textContent = state.modal.selectedSize
      ? `Talle ${formatSizeEur(state.modal.selectedSize)}`
      : 'Seleccioná un talle EUR';

    variant.sizes.forEach((size) => {
      const isSelected = state.modal.selectedSize === size;
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = `size-pill${isSelected ? ' is-selected' : ''}`;
      pill.textContent = size;
      pill.setAttribute('role', 'radio');
      pill.setAttribute('aria-checked', String(isSelected));
      pill.setAttribute('aria-label', `Talle ${formatSizeEur(size)}`);

      pill.addEventListener('click', () => {
        state.modal.selectedSize = size;
        clearSizeValidationError();
        renderModalVariant();
      });

      dom.modalSizes.appendChild(pill);
    });
  };

  /**
   * Abre el modal de producto con el modelo y variante inicial.
   * @param {Object} product
   * @param {number} initialVariantIndex
   */
  const openProductModal = (product, initialVariantIndex = 0) => {
    state.modal.lastFocusedElement = document.activeElement;
    state.modal.isOpen = true;
    state.modal.product = product;
    state.modal.variantIndex = initialVariantIndex;

    // Si el usuario filtró por un talle específico y está disponible en la variante, pre-seleccionarlo
    const activeVariant = product.variants[initialVariantIndex] || product.variants[0];
    if (
      state.selectedSizeFilter &&
      activeVariant.sizes.includes(state.selectedSizeFilter)
    ) {
      state.modal.selectedSize = state.selectedSizeFilter;
    } else {
      state.modal.selectedSize = null;
    }

    dom.modalTitle.textContent = product.model;
    clearSizeValidationError();
    renderModalVariant();

    dom.modalBackdrop.hidden = false;
    document.body.classList.add('modal-open');
    dom.modalClose.focus();
  };

  /**
   * Cierra el modal de producto y restaura el foco.
   */
  const closeProductModal = () => {
    if (!state.modal.isOpen) return;
    state.modal.isOpen = false;
    state.modal.product = null;
    state.modal.selectedSize = null;
    clearSizeValidationError();

    dom.modalBackdrop.hidden = true;
    document.body.classList.remove('modal-open');

    if (
      state.modal.lastFocusedElement &&
      typeof state.modal.lastFocusedElement.focus === 'function'
    ) {
      state.modal.lastFocusedElement.focus();
    }
  };

  /**
   * Valida la selección y redirige a WhatsApp con el mensaje prearmado.
   */
  const handleConsultClick = () => {
    const { product, variantIndex, selectedSize } = state.modal;
    if (!product) return;

    if (!selectedSize) {
      showSizeValidationError();
      return;
    }

    const variant = product.variants[variantIndex] || product.variants[0];
    const whatsappUrl = buildWhatsappUrl(product.model, variant.color, selectedSize);
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  /**
   * Resetea búsqueda y filtros rápidos.
   */
  const resetAllFilters = () => {
    state.searchQuery = '';
    state.selectedSizeFilter = '';
    state.selectedColorFilter = '';
    dom.searchInput.value = '';
    dom.filterSize.value = '';
    dom.filterColor.value = '';
    applyFilters();
  };

  /**
   * Configura enlaces estáticos del footer.
   */
  const setupFooter = () => {
    if (dom.footerYear) {
      dom.footerYear.textContent = String(new Date().getFullYear());
    }
    if (dom.footerWhatsapp) {
      const phone = getCleanWhatsappNumber();
      const generalMsg = encodeURIComponent(
        'Hola ALKLA! Quiero consultar por el catálogo de zapatillas urbanas.'
      );
      dom.footerWhatsapp.href = `https://wa.me/${phone}?text=${generalMsg}`;
    }
    if (dom.footerInstagram) {
      const igUrl = String(config?.INSTAGRAM_URL || '').trim();
      dom.footerInstagram.href = igUrl || 'https://www.instagram.com/';
    }
  };

  /**
   * Registra todos los listeners de eventos de la aplicación.
   */
  const bindEvents = () => {
    dom.brandReset.addEventListener('click', (event) => {
      event.preventDefault();
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    dom.searchInput.addEventListener('input', (event) => {
      state.searchQuery = event.target.value;
      applyFilters();
    });

    dom.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.searchInput.focus();
      applyFilters();
    });

    dom.filterSize.addEventListener('change', (event) => {
      state.selectedSizeFilter = event.target.value;
      applyFilters();
    });

    dom.filterColor.addEventListener('change', (event) => {
      state.selectedColorFilter = event.target.value;
      applyFilters();
    });

    dom.clearFiltersBtn.addEventListener('click', resetAllFilters);
    dom.emptyResetBtn.addEventListener('click', resetAllFilters);
    dom.retryBtn.addEventListener('click', loadAndRenderCatalog);

    // Eventos del modal
    dom.modalClose.addEventListener('click', closeProductModal);
    dom.modalConsultBtn.addEventListener('click', handleConsultClick);

    dom.modalBackdrop.addEventListener('click', (event) => {
      if (event.target === dom.modalBackdrop) {
        closeProductModal();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && state.modal.isOpen) {
        closeProductModal();
      }
    });
  };

  /**
   * Carga el catálogo (Sheets o Mock Data) y renderiza la interfaz completa.
   */
  const loadAndRenderCatalog = async () => {
    renderSkeletons(8);

    try {
      const { products, isDemo } = await sheets.loadCatalog(config);
      state.products = products;
      state.isDemo = isDemo;
      dom.demoBadge.hidden = !isDemo;

      populateFilters(products);
      applyFilters();
    } catch (error) {
      dom.catalogGrid.hidden = true;
      dom.catalogGrid.setAttribute('aria-busy', 'false');
      dom.emptyState.hidden = true;
      dom.errorState.hidden = false;
      dom.errorMessage.textContent =
        error?.message ||
        'Verificá que la planilla esté publicada en la web como CSV en js/config.js.';
    }
  };

  /**
   * Inicializa la aplicación.
   */
  const init = () => {
    setupFooter();
    bindEvents();
    loadAndRenderCatalog();
  };

  document.addEventListener('DOMContentLoaded', init);

  return {
    init,
    buildWhatsappUrl,
    resetAllFilters,
  };
})();
