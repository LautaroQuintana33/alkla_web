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

  // Clave de persistencia local del carrito de consultas
  const CART_STORAGE_KEY = 'alkla_consult_cart_v1';

  // Estado de la aplicación
  const state = {
    products: [],
    filteredProducts: [],
    searchQuery: '',
    selectedSizeFilter: '',
    selectedBrandFilter: '',
    selectedSort: 'relevante',
    isDemo: false,
    cart: [],
    cartOpen: false,
    cartLastFocusedElement: null,
    sizeGuideOpen: false,
    sizeGuideLastFocusedElement: null,
    toastTimer: null,
    searchScrollTimer: null,
    historyStack: [],
    pendingHistoryBacks: 0,
    slider: {
      currentIndex: 0,
      totalSlides: 0,
      timerId: null,
      isPaused: false,
      touchStartX: null,
    },
    modal: {
      isOpen: false,
      product: null,
      variantIndex: 0,
      selectedSize: null,
      lastFocusedElement: null,
    },
    zoom: {
      isOpen: false,
      scale: 1,
      minScale: 1,
      maxScale: 4,
      x: 0,
      y: 0,
      isDragging: false,
      dragMoved: false,
      dragStartX: 0,
      dragStartY: 0,
      originX: 0,
      originY: 0,
      pinchStartDist: 0,
      pinchStartScale: 1,
      pinchLastMidX: 0,
      pinchLastMidY: 0,
      lastTapTime: 0,
      lastFocusedElement: null,
    },
  };

  // Referencias al DOM
  const dom = {
    siteHeader: document.getElementById('site-header'),
    catalogSection: document.getElementById('catalogo'),
    brandReset: document.getElementById('brand-reset'),
    searchInput: document.getElementById('search-input'),
    searchClear: document.getElementById('search-clear'),
    filterSize: document.getElementById('filter-size'),
    filterBrand: document.getElementById('filter-brand'),
    filterSort: document.getElementById('filter-sort'),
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
    floatingWhatsapp: document.getElementById('floating-whatsapp'),
    floatingInstagram: document.getElementById('floating-instagram'),
    footerYear: document.getElementById('footer-year'),
    // Carrusel de banners
    heroSlider: document.getElementById('hero-slider'),
    heroSliderTrack: document.getElementById('hero-slider-track'),
    heroPrev: document.getElementById('hero-prev'),
    heroNext: document.getElementById('hero-next'),
    heroDots: document.getElementById('hero-dots'),
    // Modal de producto
    modalBackdrop: document.getElementById('product-modal'),
    modalClose: document.getElementById('modal-close'),
    modalImageFrame: document.getElementById('modal-image-frame'),
    modalImage: document.getElementById('modal-image'),
    modalImageBadge: document.getElementById('modal-image-badge'),
    modalZoomBtn: document.getElementById('modal-zoom-btn'),
    modalTitle: document.getElementById('modal-title'),
    modalPrice: document.getElementById('modal-price'),
    modalSelectedColor: document.getElementById('modal-selected-color'),
    modalColors: document.getElementById('modal-colors'),
    modalSizesSection: document.getElementById('modal-sizes-section'),
    modalSelectedSize: document.getElementById('modal-selected-size'),
    modalSizes: document.getElementById('modal-sizes'),
    sizeErrorMsg: document.getElementById('size-error-msg'),
    modalAddCartBtn: document.getElementById('modal-add-cart-btn'),
    modalConsultBtn: document.getElementById('modal-consult-btn'),
    // Carrito de consultas
    cartOpenBtn: document.getElementById('cart-open-btn'),
    cartBadge: document.getElementById('cart-badge'),
    cartDrawer: document.getElementById('cart-drawer'),
    cartClose: document.getElementById('cart-close'),
    cartCountSubtitle: document.getElementById('cart-count-subtitle'),
    cartEmpty: document.getElementById('cart-empty'),
    cartEmptyCta: document.getElementById('cart-empty-cta'),
    cartItems: document.getElementById('cart-items'),
    cartFooter: document.getElementById('cart-footer'),
    cartPromoNote: document.getElementById('cart-promo-note'),
    cartTotalPairs: document.getElementById('cart-total-pairs'),
    cartSubtotalRow: document.getElementById('cart-subtotal-row'),
    cartSubtotal: document.getElementById('cart-subtotal'),
    cartConsultBtn: document.getElementById('cart-consult-btn'),
    cartClearBtn: document.getElementById('cart-clear-btn'),
    // Toast
    cartToast: document.getElementById('cart-toast'),
    cartToastText: document.getElementById('cart-toast-text'),
    cartToastAction: document.getElementById('cart-toast-action'),
    // Tabla de talles
    sizeGuideOpenBtn: document.getElementById('size-guide-open-btn'),
    modalSizeGuideBtn: document.getElementById('modal-size-guide-btn'),
    policySizeGuideBtn: document.getElementById('policy-size-guide-btn'),
    sizeGuideModal: document.getElementById('size-guide-modal'),
    sizeGuideClose: document.getElementById('size-guide-close'),
    // Visor con Zoom
    zoomModal: document.getElementById('image-zoom-modal'),
    zoomClose: document.getElementById('zoom-close'),
    zoomTitle: document.getElementById('zoom-title'),
    zoomSubtitle: document.getElementById('zoom-subtitle'),
    zoomStage: document.getElementById('zoom-stage'),
    zoomImage: document.getElementById('zoom-image'),
    zoomOutBtn: document.getElementById('zoom-out-btn'),
    zoomInBtn: document.getElementById('zoom-in-btn'),
    zoomLevelBtn: document.getElementById('zoom-level'),
    zoomResetBtn: document.getElementById('zoom-reset-btn'),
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

  /**
   * Construye el enlace de WhatsApp para consultar por todos los modelos
   * acumulados en el carrito de consultas.
   * @param {Array<Object>} items
   * @returns {string}
   */
  const buildCartWhatsappUrl = (items) => {
    const phone = getCleanWhatsappNumber();
    const totalPairs = items.reduce((sum, item) => sum + (item.qty || 1), 0);

    if (items.length === 1 && totalPairs === 1) {
      const only = items[0];
      return buildWhatsappUrl(only.model, only.color, only.size);
    }

    const lines = [
      'Hola ALKLA! Te consulto por disponibilidad de estas zapatillas:',
      '',
    ];

    items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.model}`);
      lines.push(`   - Color: ${item.color}`);
      lines.push(`   - Talle: ${formatSizeEur(item.size)}`);
      if ((item.qty || 1) > 1) {
        lines.push(`   - Cantidad: ${item.qty}`);
      }
      lines.push('');
    });

    lines.push(`Total: ${totalPairs} ${totalPairs === 1 ? 'par' : 'pares'}`);

    return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  /**
   * Extrae un valor numérico de un precio formateado (ej. "$ 110.000" -> 110000).
   * Devuelve null si no es numérico puro en pesos.
   * @param {string} priceLabel
   * @returns {number|null}
   */
  const parseNumericPrice = (priceLabel) => {
    const raw = String(priceLabel || '').trim();
    if (!raw || /[a-zA-Z€£]/.test(raw)) return null;
    let cleaned = raw.replace(/[\$\s]/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(cleaned)) {
      cleaned = cleaned.replace(/,/g, '');
    } else {
      cleaned = cleaned.replace(',', '.');
    }
    const num = Number(cleaned);
    return Number.isFinite(num) && num > 0 ? num : null;
  };

  /**
   * Sincroniza la clase body.modal-open según haya algún modal/drawer abierto.
   */
  const syncBodyScrollLock = () => {
    const shouldLock =
      state.modal.isOpen || state.cartOpen || state.sizeGuideOpen || state.zoom.isOpen;
    document.body.classList.toggle('modal-open', shouldLock);
  };

  // ==========================================================================
  // Gestión del botón "Atrás" en móviles (Android / iPhone) para modales
  // ==========================================================================

  const pushOverlayHistory = (overlayName) => {
    if (!window.history || typeof window.history.pushState !== 'function') return;
    state.historyStack.push(overlayName);
    try {
      window.history.pushState(
        { alklaOverlay: overlayName, depth: state.historyStack.length },
        ''
      );
    } catch {
      state.historyStack.pop();
    }
  };

  const replaceOverlayHistory = (overlayName) => {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    if (state.historyStack.length > 0) {
      state.historyStack[state.historyStack.length - 1] = overlayName;
      try {
        window.history.replaceState(
          { alklaOverlay: overlayName, depth: state.historyStack.length },
          ''
        );
      } catch {
        // Ignorar en entornos sin soporte de history
      }
    } else {
      pushOverlayHistory(overlayName);
    }
  };

  const popOverlayHistory = (overlayName, { fromPopstate = false, keepHistoryEntry = false } = {}) => {
    if (keepHistoryEntry) return;
    const idx = state.historyStack.lastIndexOf(overlayName);
    if (idx === -1) return;
    state.historyStack.splice(idx, 1);

    if (fromPopstate) return;
    if (window.history && typeof window.history.back === 'function') {
      state.pendingHistoryBacks += 1;
      window.history.back();
    }
  };

  const handlePopstate = () => {
    if (state.pendingHistoryBacks > 0) {
      state.pendingHistoryBacks -= 1;
      return;
    }

    // Cerrar el overlay superior al presionar "Atrás" en el celular
    if (state.zoom.isOpen) {
      closeImageZoom({ fromPopstate: true });
    } else if (state.sizeGuideOpen) {
      closeSizeGuideModal({ fromPopstate: true });
    } else if (state.cartOpen) {
      closeCartDrawer({ fromPopstate: true });
    } else if (state.modal.isOpen) {
      closeProductModal({ fromPopstate: true });
    }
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
   * Pobla dinámicamente los selectores de Talle y Marca con los datos reales.
   * @param {Array<Object>} products
   */
  const populateFilters = (products) => {
    const sizeSet = new Set();
    const brandMap = new Map();

    products.forEach((product) => {
      product.allSizes.forEach((s) => sizeSet.add(s));
      const brand = String(product.brand || '').trim();
      if (brand) {
        const key = sheets.normalizeKey(brand);
        if (!brandMap.has(key)) {
          brandMap.set(key, brand);
        }
      }
    });

    const sortedSizes = sheets.sortSizes(Array.from(sizeSet));
    const sortedBrands = Array.from(brandMap.values()).sort((a, b) =>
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

    // Poblar selector de Marcas
    if (dom.filterBrand) {
      dom.filterBrand.innerHTML = '<option value="">Todas las marcas</option>';
      sortedBrands.forEach((brand) => {
        const option = document.createElement('option');
        option.value = brand;
        option.textContent = brand;
        dom.filterBrand.appendChild(option);
      });
    }
  };

  /**
   * Elige qué variante mostrar por defecto en la tarjeta o modal según
   * los filtros activos del usuario.
   * @param {Object} product
   * @returns {number}
   */
  const getPreferredVariantIndex = (product) => {
    const targetSize = state.selectedSizeFilter;

    if (targetSize) {
      // Si hay filtro de talle y además una variante nueva con ese talle, priorizarla
      if (product.isNew) {
        const newSizeIdx = product.variants.findIndex(
          (variant) => variant.isNew && variant.sizes.includes(targetSize)
        );
        if (newSizeIdx !== -1) return newSizeIdx;
      }
      const exactIdx = product.variants.findIndex((variant) =>
        variant.sizes.includes(targetSize)
      );
      if (exactIdx !== -1) return exactIdx;
    }

    // Si el modelo tiene una variante marcada como "Nuevo ingreso", mostrarla primero
    if (product.isNew) {
      const newIdx = product.variants.findIndex((variant) => variant.isNew);
      if (newIdx !== -1) return newIdx;
    }

    return 0;
  };

  /**
   * Ordena la lista filtrada según el criterio seleccionado en #filter-sort:
   * - relevante: orden natural del catálogo
   * - nuevo: primero los marcados como "Nuevo ingreso", de más reciente a más antiguo
   * - precio-asc: precio de menor a mayor
   * - precio-desc: precio de mayor a menor
   * @param {Array<Object>} list
   * @param {string} sortBy
   * @returns {Array<Object>}
   */
  const sortFilteredProducts = (list, sortBy) => {
    const sorted = [...list];

    if (sortBy === 'nuevo') {
      sorted.sort((a, b) => {
        const newDiff = (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
        if (newDiff !== 0) return newDiff;
        const latestDiff = (b.latestRowIndex ?? 0) - (a.latestRowIndex ?? 0);
        if (latestDiff !== 0) return latestDiff;
        return (a.originalIndex ?? 0) - (b.originalIndex ?? 0);
      });
      return sorted;
    }

    if (sortBy === 'precio-asc') {
      sorted.sort((a, b) => {
        const priceA = typeof a.minPrice === 'number' ? a.minPrice : Number.POSITIVE_INFINITY;
        const priceB = typeof b.minPrice === 'number' ? b.minPrice : Number.POSITIVE_INFINITY;
        if (priceA !== priceB) return priceA - priceB;
        return (a.originalIndex ?? 0) - (b.originalIndex ?? 0);
      });
      return sorted;
    }

    if (sortBy === 'precio-desc') {
      sorted.sort((a, b) => {
        const priceA = typeof a.maxPrice === 'number' ? a.maxPrice : -1;
        const priceB = typeof b.maxPrice === 'number' ? b.maxPrice : -1;
        if (priceA !== priceB) return priceB - priceA;
        return (a.originalIndex ?? 0) - (b.originalIndex ?? 0);
      });
      return sorted;
    }

    // Por defecto: Relevante
    sorted.sort((a, b) => (a.originalIndex ?? 0) - (b.originalIndex ?? 0));
    return sorted;
  };

  /**
   * Aplica búsqueda instantánea, filtros de talle/marca y ordenamiento.
   */
  const applyFilters = () => {
    const query = sheets.normalizeKey(state.searchQuery);
    const sizeFilter = state.selectedSizeFilter;
    const brandFilterKey = sheets.normalizeKey(state.selectedBrandFilter);
    const sortBy = state.selectedSort || 'relevante';

    const matched = state.products.filter((product) => {
      // Búsqueda por modelo, marca o nombre de color
      if (query) {
        const modelMatch = sheets.normalizeKey(product.model).includes(query);
        const brandMatch = sheets.normalizeKey(product.brand).includes(query);
        const colorTextMatch = product.allColors.some((c) =>
          sheets.normalizeKey(c).includes(query)
        );
        if (!modelMatch && !brandMatch && !colorTextMatch) return false;
      }

      // Filtro por marca
      if (brandFilterKey && sheets.normalizeKey(product.brand) !== brandFilterKey) {
        return false;
      }

      // Filtro por talle disponible en al menos una variante
      if (sizeFilter) {
        const hasMatchingSize = product.variants.some((variant) =>
          variant.sizes.includes(sizeFilter)
        );
        if (!hasMatchingSize) return false;
      }

      return true;
    });

    state.filteredProducts = sortFilteredProducts(matched, sortBy);

    const hasActiveFilters = Boolean(
      query || sizeFilter || brandFilterKey || sortBy !== 'relevante'
    );
    dom.clearFiltersBtn.hidden = !hasActiveFilters;
    dom.searchClear.hidden = !state.searchQuery;

    updateResultsCounter(Boolean(query || sizeFilter || brandFilterKey));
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
      dom.resultsCounter.textContent = `Mostrando ${visible} de ${total} ${total === 1 ? 'modelo' : 'modelos'
        }`;
    } else {
      dom.resultsCounter.textContent = `${total} ${total === 1 ? 'modelo disponible' : 'modelos disponibles'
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
        badge.textContent = `${product.variants.length} colores`;
        media.appendChild(badge);
      }

      if (product.isNew) {
        const newBadge = document.createElement('span');
        newBadge.className = 'card-badge card-badge--new';
        newBadge.textContent = 'Nuevo ingreso';
        media.appendChild(newBadge);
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

      // Botón rápido para ver tabla de talles sin abrir el detalle del producto
      const sizeGuideBtn = document.createElement('button');
      sizeGuideBtn.type = 'button';
      sizeGuideBtn.className = 'card-size-guide-btn';
      sizeGuideBtn.innerHTML = `
        <svg class="ruler-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"></path>
          <path d="m14.5 12.5 2-2"></path>
          <path d="m11.5 9.5 2-2"></path>
          <path d="m8.5 6.5 2-2"></path>
          <path d="m17.5 15.5 2-2"></path>
        </svg>
        <span>Tabla de talles</span>
      `;
      sizeGuideBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        openSizeGuideModal();
      });
      sizeGuideBtn.addEventListener('keydown', (event) => {
        event.stopPropagation();
      });

      // Botón visual de acción
      const cta = document.createElement('span');
      cta.className = 'card-cta';
      cta.textContent = 'Elegir talle';

      body.append(title);
      if (priceEl) body.append(priceEl);
      body.append(variantsRow, sizesPreview, sizeGuideBtn, cta);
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

      if (v.isNew) {
        const newTag = document.createElement('span');
        newTag.className = 'color-new-tag';
        newTag.textContent = 'Nuevo';
        btn.appendChild(newTag);
      }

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
      if (dom.modalAddCartBtn) dom.modalAddCartBtn.disabled = true;
      return;
    }

    dom.modalConsultBtn.disabled = false;
    if (dom.modalAddCartBtn) dom.modalAddCartBtn.disabled = false;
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
    syncBodyScrollLock();
    pushOverlayHistory('product');
    dom.modalClose.focus();
  };

  /**
   * Cierra el modal de producto y restaura el foco.
   * @param {{ fromPopstate?: boolean, keepHistoryEntry?: boolean }} [options]
   */
  const closeProductModal = (options = {}) => {
    if (!state.modal.isOpen) return;
    state.modal.isOpen = false;
    state.modal.product = null;
    state.modal.selectedSize = null;
    clearSizeValidationError();

    dom.modalBackdrop.hidden = true;
    syncBodyScrollLock();
    popOverlayHistory('product', options);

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
   * Valida la selección actual del modal y agrega el par al carrito de consultas.
   */
  const handleAddToCartClick = () => {
    const { product, variantIndex, selectedSize } = state.modal;
    if (!product) return;

    if (!selectedSize) {
      showSizeValidationError();
      return;
    }

    const variant = product.variants[variantIndex] || product.variants[0];
    const displayPrice =
      variant.price || product.variants.find((v) => v.price)?.price || '';

    addCartItem({
      model: product.model,
      color: variant.color,
      baseColor: variant.baseColor || variant.color,
      size: selectedSize,
      price: displayPrice,
      image: variant.image || '',
      imageFallbacks: variant.imageFallbacks || (variant.image ? [variant.image] : []),
    });
  };

  // ==========================================================================
  // Carrito de Consultas (Persistencia, Render y WhatsApp múltiple)
  // ==========================================================================

  const loadCartFromStorage = () => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((i) => i && i.model && i.size) : [];
    } catch {
      return [];
    }
  };

  const saveCartToStorage = () => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignorar errores de cuota o modo privado
    }
  };

  const getCartTotalPairs = () =>
    state.cart.reduce((total, item) => total + (Number(item.qty) || 1), 0);

  const showCartToast = (message) => {
    if (!dom.cartToast || !dom.cartToastText) return;
    dom.cartToastText.textContent = message;
    dom.cartToast.hidden = false;

    if (state.toastTimer) {
      window.clearTimeout(state.toastTimer);
    }
    state.toastTimer = window.setTimeout(() => {
      dom.cartToast.hidden = true;
      state.toastTimer = null;
    }, 3600);
  };

  const updateCartBadge = (animate = false) => {
    if (!dom.cartBadge) return;
    const total = getCartTotalPairs();
    dom.cartBadge.textContent = String(total);
    dom.cartBadge.hidden = total === 0;

    if (animate && total > 0) {
      dom.cartBadge.classList.remove('is-bumped');
      void dom.cartBadge.offsetWidth;
      dom.cartBadge.classList.add('is-bumped');
    }
  };

  const renderCartDrawer = () => {
    if (!dom.cartItems) return;
    const totalPairs = getCartTotalPairs();

    if (dom.cartCountSubtitle) {
      dom.cartCountSubtitle.textContent = `${totalPairs} ${totalPairs === 1 ? 'par seleccionado' : 'pares seleccionados'
        }`;
    }

    dom.cartItems.innerHTML = '';

    if (state.cart.length === 0) {
      if (dom.cartEmpty) dom.cartEmpty.hidden = false;
      if (dom.cartFooter) dom.cartFooter.hidden = true;
      return;
    }

    if (dom.cartEmpty) dom.cartEmpty.hidden = true;
    if (dom.cartFooter) dom.cartFooter.hidden = false;

    const fragment = document.createDocumentFragment();
    let numericSubtotal = 0;
    let allHaveNumericPrices = true;

    state.cart.forEach((item) => {
      const qty = Number(item.qty) || 1;
      const unitNum = parseNumericPrice(item.price);
      if (unitNum !== null) {
        numericSubtotal += unitNum * qty;
      } else {
        allHaveNumericPrices = false;
      }

      const li = document.createElement('li');
      li.className = 'cart-item';

      const thumbWrap = document.createElement('div');
      thumbWrap.className = 'cart-item-thumb-wrap';
      const thumbImg = document.createElement('img');
      thumbImg.className = 'cart-item-thumb';
      thumbImg.decoding = 'async';
      applyImageWithFallback(
        thumbImg,
        item.imageFallbacks && item.imageFallbacks.length > 0
          ? item.imageFallbacks
          : item.image,
        `${item.model} — ${item.color}`,
        { priority: true }
      );
      thumbWrap.appendChild(thumbImg);

      const info = document.createElement('div');
      info.className = 'cart-item-info';

      const topRow = document.createElement('div');
      topRow.className = 'cart-item-top';

      const modelEl = document.createElement('h3');
      modelEl.className = 'cart-item-model';
      modelEl.textContent = item.model;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'cart-item-remove';
      removeBtn.setAttribute('aria-label', `Quitar ${item.model} del carrito`);
      removeBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      `;
      removeBtn.addEventListener('click', () => removeCartItem(item.key));

      topRow.append(modelEl, removeBtn);

      const meta = document.createElement('div');
      meta.className = 'cart-item-meta';
      meta.appendChild(createSwatchDot(item.baseColor || item.color));
      const metaText = document.createElement('span');
      metaText.textContent = `${item.color} · Talle ${formatSizeEur(item.size)}`;
      meta.appendChild(metaText);

      const bottomRow = document.createElement('div');
      bottomRow.className = 'cart-item-bottom';

      const priceEl = document.createElement('span');
      priceEl.className = 'cart-item-price';
      priceEl.textContent = item.price || '';

      const qtyControl = document.createElement('div');
      qtyControl.className = 'cart-qty';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'cart-qty-btn';
      minusBtn.textContent = '−';
      minusBtn.setAttribute('aria-label', `Disminuir cantidad de ${item.model}`);
      minusBtn.addEventListener('click', () => updateCartItemQty(item.key, -1));

      const qtyVal = document.createElement('span');
      qtyVal.className = 'cart-qty-val';
      qtyVal.textContent = String(qty);

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'cart-qty-btn';
      plusBtn.textContent = '+';
      plusBtn.setAttribute('aria-label', `Aumentar cantidad de ${item.model}`);
      plusBtn.addEventListener('click', () => updateCartItemQty(item.key, 1));

      qtyControl.append(minusBtn, qtyVal, plusBtn);
      bottomRow.append(priceEl, qtyControl);

      info.append(topRow, meta, bottomRow);
      li.append(thumbWrap, info);
      fragment.appendChild(li);
    });

    dom.cartItems.appendChild(fragment);

    if (dom.cartTotalPairs) {
      dom.cartTotalPairs.textContent = `${totalPairs} ${totalPairs === 1 ? 'par' : 'pares'}`;
    }

    if (dom.cartPromoNote) {
      dom.cartPromoNote.textContent =
        totalPairs === 1
          ? 'Tip: sumá 1 par más para aprovechar la Oferta Apertura 2x $215.000 hasta el 15/01.'
          : '¡Genial! Tu selección aplica a la Oferta Apertura 2x $215.000 hasta el 15/01.';
    }

    if (dom.cartSubtotalRow && dom.cartSubtotal) {
      if (allHaveNumericPrices && numericSubtotal > 0) {
        dom.cartSubtotal.textContent = sheets.formatPrice(numericSubtotal);
        dom.cartSubtotalRow.hidden = false;
      } else {
        dom.cartSubtotalRow.hidden = true;
      }
    }
  };

  const addCartItem = (newItem) => {
    const key = [
      sheets.normalizeKey(newItem.model),
      sheets.normalizeKey(newItem.color),
      sheets.normalizeKey(newItem.size),
    ].join('|');

    const existing = state.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty = Math.min((Number(existing.qty) || 1) + 1, 20);
    } else {
      state.cart.push({
        ...newItem,
        key,
        qty: 1,
      });
    }

    saveCartToStorage();
    updateCartBadge(true);
    renderCartDrawer();
    showCartToast(`${newItem.model} (${formatSizeEur(newItem.size)}) en el carrito`);
  };

  const updateCartItemQty = (key, delta) => {
    const index = state.cart.findIndex((item) => item.key === key);
    if (index === -1) return;

    const nextQty = (Number(state.cart[index].qty) || 1) + delta;
    if (nextQty <= 0) {
      state.cart.splice(index, 1);
    } else {
      state.cart[index].qty = Math.min(nextQty, 20);
    }

    saveCartToStorage();
    updateCartBadge(false);
    renderCartDrawer();
  };

  const removeCartItem = (key) => {
    state.cart = state.cart.filter((item) => item.key !== key);
    saveCartToStorage();
    updateCartBadge(false);
    renderCartDrawer();
  };

  const clearCart = () => {
    state.cart = [];
    saveCartToStorage();
    updateCartBadge(false);
    renderCartDrawer();
  };

  const openCartDrawer = () => {
    if (!dom.cartDrawer || state.cartOpen) return;
    const switchedFromProduct = state.modal.isOpen;
    if (switchedFromProduct) {
      closeProductModal({ keepHistoryEntry: true });
    }
    if (dom.cartToast) {
      dom.cartToast.hidden = true;
    }

    state.cartLastFocusedElement = document.activeElement;
    state.cartOpen = true;
    renderCartDrawer();
    dom.cartDrawer.hidden = false;
    syncBodyScrollLock();
    if (switchedFromProduct) {
      replaceOverlayHistory('cart');
    } else {
      pushOverlayHistory('cart');
    }
    if (dom.cartClose) dom.cartClose.focus();
  };

  const closeCartDrawer = (options = {}) => {
    if (!dom.cartDrawer || !state.cartOpen) return;
    state.cartOpen = false;
    dom.cartDrawer.hidden = true;
    syncBodyScrollLock();
    popOverlayHistory('cart', options);

    if (
      state.cartLastFocusedElement &&
      typeof state.cartLastFocusedElement.focus === 'function'
    ) {
      state.cartLastFocusedElement.focus();
    }
  };

  const handleCartConsultClick = () => {
    if (state.cart.length === 0) return;
    const whatsappUrl = buildCartWhatsappUrl(state.cart);
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  // ==========================================================================
  // Modal / Tabla de Talles (Dama y Caballero)
  // ==========================================================================

  const openSizeGuideModal = () => {
    if (!dom.sizeGuideModal || state.sizeGuideOpen) return;
    state.sizeGuideLastFocusedElement = document.activeElement;
    state.sizeGuideOpen = true;
    dom.sizeGuideModal.hidden = false;
    syncBodyScrollLock();
    pushOverlayHistory('size-guide');
    if (dom.sizeGuideClose) dom.sizeGuideClose.focus();
  };

  const closeSizeGuideModal = (options = {}) => {
    if (!dom.sizeGuideModal || !state.sizeGuideOpen) return;
    state.sizeGuideOpen = false;
    dom.sizeGuideModal.hidden = true;
    syncBodyScrollLock();
    popOverlayHistory('size-guide', options);

    if (
      state.sizeGuideLastFocusedElement &&
      typeof state.sizeGuideLastFocusedElement.focus === 'function'
    ) {
      state.sizeGuideLastFocusedElement.focus();
    }
  };

  // ==========================================================================
  // Visor Interactivo con Zoom (PC: rueda/arrastre/doble clic · Móvil: pellizco)
  // ==========================================================================

  const clampZoomOffsets = (x, y, scale) => {
    if (scale <= 1.001 || !dom.zoomStage || !dom.zoomImage) {
      return { x: 0, y: 0 };
    }
    const stageRect = dom.zoomStage.getBoundingClientRect();
    const baseW = dom.zoomImage.offsetWidth || stageRect.width;
    const baseH = dom.zoomImage.offsetHeight || stageRect.height;

    const maxX = Math.max(0, (baseW * scale - stageRect.width) / 2);
    const maxY = Math.max(0, (baseH * scale - stageRect.height) / 2);

    return {
      x: Math.min(maxX, Math.max(-maxX, x)),
      y: Math.min(maxY, Math.max(-maxY, y)),
    };
  };

  const applyZoomTransform = () => {
    if (!dom.zoomImage || !dom.zoomStage) return;
    const { scale, x, y, minScale, maxScale } = state.zoom;

    dom.zoomImage.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    dom.zoomStage.classList.toggle('is-zoomed', scale > 1.01);

    if (dom.zoomLevelBtn) {
      dom.zoomLevelBtn.textContent = `${Math.round(scale * 100)}%`;
    }
    if (dom.zoomOutBtn) {
      dom.zoomOutBtn.disabled = scale <= minScale + 0.01;
    }
    if (dom.zoomInBtn) {
      dom.zoomInBtn.disabled = scale >= maxScale - 0.01;
    }
    if (dom.zoomResetBtn) {
      dom.zoomResetBtn.disabled = scale <= minScale + 0.01;
    }
  };

  const setZoomScale = (targetScale, anchorClientX = null, anchorClientY = null) => {
    const z = state.zoom;
    const prevScale = z.scale;
    const nextScale = Math.min(z.maxScale, Math.max(z.minScale, targetScale));

    let nextX = z.x;
    let nextY = z.y;

    if (
      anchorClientX !== null &&
      anchorClientY !== null &&
      dom.zoomStage &&
      prevScale > 0
    ) {
      const rect = dom.zoomStage.getBoundingClientRect();
      const px = anchorClientX - (rect.left + rect.width / 2);
      const py = anchorClientY - (rect.top + rect.height / 2);
      const ratio = nextScale / prevScale;
      nextX = px - (px - z.x) * ratio;
      nextY = py - (py - z.y) * ratio;
    }

    const clamped = clampZoomOffsets(nextX, nextY, nextScale);
    z.scale = nextScale;
    z.x = clamped.x;
    z.y = clamped.y;
    applyZoomTransform();
  };

  const resetZoomTransform = () => {
    state.zoom.scale = 1;
    state.zoom.x = 0;
    state.zoom.y = 0;
    state.zoom.isDragging = false;
    state.zoom.dragMoved = false;
    if (dom.zoomStage) {
      dom.zoomStage.classList.remove('is-dragging', 'is-pinching');
    }
    applyZoomTransform();
  };

  const openImageZoom = () => {
    if (!dom.zoomModal || state.zoom.isOpen) return;
    const { product, variantIndex } = state.modal;
    if (!product) return;

    const variant = product.variants[variantIndex] || product.variants[0];
    const imageVersion = String(config?.IMAGE_CACHE_VERSION ?? '').trim();
    const highResSources =
      typeof sheets.buildZoomImageUrls === 'function'
        ? sheets.buildZoomImageUrls(variant.image, imageVersion)
        : variant.imageFallbacks || variant.image;

    state.zoom.lastFocusedElement = document.activeElement;
    state.zoom.isOpen = true;
    resetZoomTransform();

    if (dom.zoomTitle) dom.zoomTitle.textContent = product.model;
    if (dom.zoomSubtitle) dom.zoomSubtitle.textContent = variant.color;

    applyImageWithFallback(
      dom.zoomImage,
      highResSources.length > 0 ? highResSources : variant.imageFallbacks || variant.image,
      `${product.model} — ${variant.color} (ampliada)`,
      { priority: true }
    );

    dom.zoomModal.hidden = false;
    syncBodyScrollLock();
    pushOverlayHistory('image-zoom');
    if (dom.zoomClose) dom.zoomClose.focus();
  };

  const closeImageZoom = (options = {}) => {
    if (!dom.zoomModal || !state.zoom.isOpen) return;
    state.zoom.isOpen = false;
    resetZoomTransform();
    dom.zoomModal.hidden = true;
    syncBodyScrollLock();
    popOverlayHistory('image-zoom', options);

    if (
      state.zoom.lastFocusedElement &&
      typeof state.zoom.lastFocusedElement.focus === 'function'
    ) {
      state.zoom.lastFocusedElement.focus();
    }
  };

  const getTouchDistance = (t1, t2) =>
    Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const bindZoomInteractions = () => {
    if (!dom.zoomStage || !dom.zoomImage) return;

    // Rueda del mouse en PC
    dom.zoomStage.addEventListener(
      'wheel',
      (event) => {
        if (!state.zoom.isOpen) return;
        event.preventDefault();
        const factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
        setZoomScale(state.zoom.scale * factor, event.clientX, event.clientY);
      },
      { passive: false }
    );

    // Doble clic en PC para alternar zoom rápido
    dom.zoomImage.addEventListener('dblclick', (event) => {
      if (!state.zoom.isOpen) return;
      event.preventDefault();
      if (state.zoom.scale > 1.05) {
        resetZoomTransform();
      } else {
        setZoomScale(2.4, event.clientX, event.clientY);
      }
    });

    // Arrastre con mouse (paneo cuando hay zoom)
    dom.zoomStage.addEventListener('mousedown', (event) => {
      if (!state.zoom.isOpen || event.button !== 0 || state.zoom.scale <= 1.01) return;
      event.preventDefault();
      state.zoom.isDragging = true;
      state.zoom.dragMoved = false;
      state.zoom.dragStartX = event.clientX;
      state.zoom.dragStartY = event.clientY;
      state.zoom.originX = state.zoom.x;
      state.zoom.originY = state.zoom.y;
      dom.zoomStage.classList.add('is-dragging');
    });

    window.addEventListener('mousemove', (event) => {
      if (!state.zoom.isDragging) return;
      const dx = event.clientX - state.zoom.dragStartX;
      const dy = event.clientY - state.zoom.dragStartY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        state.zoom.dragMoved = true;
      }
      const clamped = clampZoomOffsets(
        state.zoom.originX + dx,
        state.zoom.originY + dy,
        state.zoom.scale
      );
      state.zoom.x = clamped.x;
      state.zoom.y = clamped.y;
      applyZoomTransform();
    });

    window.addEventListener('mouseup', () => {
      if (!state.zoom.isDragging) return;
      state.zoom.isDragging = false;
      dom.zoomStage.classList.remove('is-dragging');
    });

    // Clic en el fondo oscuro (sin zoom ni arrastre) cierra el visor
    dom.zoomStage.addEventListener('click', (event) => {
      if (state.zoom.dragMoved) {
        state.zoom.dragMoved = false;
        return;
      }
      if (event.target === dom.zoomStage && state.zoom.scale <= 1.01) {
        closeImageZoom();
      }
    });

    // Gestos táctiles en celular: pellizco (2 dedos), arrastre (1 dedo) y doble toque
    dom.zoomStage.addEventListener(
      'touchstart',
      (event) => {
        if (!state.zoom.isOpen) return;

        if (event.touches.length === 2) {
          event.preventDefault();
          const [t1, t2] = event.touches;
          state.zoom.isDragging = false;
          state.zoom.pinchStartDist = getTouchDistance(t1, t2);
          state.zoom.pinchStartScale = state.zoom.scale;
          state.zoom.pinchLastMidX = (t1.clientX + t2.clientX) / 2;
          state.zoom.pinchLastMidY = (t1.clientY + t2.clientY) / 2;
          dom.zoomStage.classList.add('is-pinching');
          return;
        }

        if (event.touches.length === 1) {
          const touch = event.touches[0];
          const now = Date.now();
          if (now - state.zoom.lastTapTime < 280) {
            event.preventDefault();
            state.zoom.lastTapTime = 0;
            if (state.zoom.scale > 1.05) {
              resetZoomTransform();
            } else {
              setZoomScale(2.4, touch.clientX, touch.clientY);
            }
            return;
          }
          state.zoom.lastTapTime = now;

          if (state.zoom.scale > 1.01) {
            state.zoom.isDragging = true;
            state.zoom.dragMoved = false;
            state.zoom.dragStartX = touch.clientX;
            state.zoom.dragStartY = touch.clientY;
            state.zoom.originX = state.zoom.x;
            state.zoom.originY = state.zoom.y;
            dom.zoomStage.classList.add('is-dragging');
          }
        }
      },
      { passive: false }
    );

    dom.zoomStage.addEventListener(
      'touchmove',
      (event) => {
        if (!state.zoom.isOpen) return;

        if (event.touches.length === 2 && state.zoom.pinchStartDist > 0) {
          event.preventDefault();
          const [t1, t2] = event.touches;
          const dist = getTouchDistance(t1, t2);
          const midX = (t1.clientX + t2.clientX) / 2;
          const midY = (t1.clientY + t2.clientY) / 2;
          const targetScale = state.zoom.pinchStartScale * (dist / state.zoom.pinchStartDist);

          // Sumar el desplazamiento del punto medio de los dedos
          state.zoom.x += midX - state.zoom.pinchLastMidX;
          state.zoom.y += midY - state.zoom.pinchLastMidY;
          state.zoom.pinchLastMidX = midX;
          state.zoom.pinchLastMidY = midY;

          setZoomScale(targetScale, midX, midY);
          return;
        }

        if (event.touches.length === 1 && state.zoom.isDragging) {
          event.preventDefault();
          const touch = event.touches[0];
          const dx = touch.clientX - state.zoom.dragStartX;
          const dy = touch.clientY - state.zoom.dragStartY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            state.zoom.dragMoved = true;
          }
          const clamped = clampZoomOffsets(
            state.zoom.originX + dx,
            state.zoom.originY + dy,
            state.zoom.scale
          );
          state.zoom.x = clamped.x;
          state.zoom.y = clamped.y;
          applyZoomTransform();
        }
      },
      { passive: false }
    );

    dom.zoomStage.addEventListener('touchend', (event) => {
      if (event.touches.length < 2) {
        state.zoom.pinchStartDist = 0;
        dom.zoomStage.classList.remove('is-pinching');
      }
      if (event.touches.length === 0) {
        state.zoom.isDragging = false;
        dom.zoomStage.classList.remove('is-dragging');
      } else if (event.touches.length === 1 && state.zoom.scale > 1.01) {
        // Transición suave de 2 dedos a 1 dedo sin salto
        const touch = event.touches[0];
        state.zoom.isDragging = true;
        state.zoom.dragStartX = touch.clientX;
        state.zoom.dragStartY = touch.clientY;
        state.zoom.originX = state.zoom.x;
        state.zoom.originY = state.zoom.y;
      }
    });

    window.addEventListener('resize', () => {
      if (!state.zoom.isOpen) return;
      const clamped = clampZoomOffsets(state.zoom.x, state.zoom.y, state.zoom.scale);
      state.zoom.x = clamped.x;
      state.zoom.y = clamped.y;
      applyZoomTransform();
    });
  };

  // ==========================================================================
  // Carrusel de Banners Editoriales
  // ==========================================================================

  const goToSlide = (targetIndex) => {
    if (!dom.heroSliderTrack || state.slider.totalSlides <= 1) return;
    const total = state.slider.totalSlides;
    const normalized = ((targetIndex % total) + total) % total;
    state.slider.currentIndex = normalized;
    dom.heroSliderTrack.style.transform = `translate3d(-${normalized * 100}%, 0, 0)`;

    if (dom.heroDots) {
      const dots = dom.heroDots.querySelectorAll('.hero-dot');
      dots.forEach((dot, idx) => {
        const active = idx === normalized;
        dot.classList.toggle('is-active', active);
        dot.setAttribute('aria-selected', String(active));
      });
    }
  };

  const stopSliderAutoplay = () => {
    if (state.slider.timerId) {
      window.clearInterval(state.slider.timerId);
      state.slider.timerId = null;
    }
  };

  const startSliderAutoplay = () => {
    stopSliderAutoplay();
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || state.slider.totalSlides <= 1) return;

    state.slider.timerId = window.setInterval(() => {
      if (
        !state.slider.isPaused &&
        !state.modal.isOpen &&
        !state.cartOpen &&
        !state.sizeGuideOpen &&
        !state.zoom.isOpen
      ) {
        goToSlide(state.slider.currentIndex + 1);
      }
    }, 6500);
  };

  const initHeroSlider = () => {
    if (!dom.heroSlider || !dom.heroSliderTrack) return;
    const slides = dom.heroSliderTrack.querySelectorAll('.hero-banner');
    state.slider.totalSlides = slides.length;
    if (slides.length <= 1) return;

    if (dom.heroPrev) {
      dom.heroPrev.addEventListener('click', () => {
        goToSlide(state.slider.currentIndex - 1);
        startSliderAutoplay();
      });
    }

    if (dom.heroNext) {
      dom.heroNext.addEventListener('click', () => {
        goToSlide(state.slider.currentIndex + 1);
        startSliderAutoplay();
      });
    }

    if (dom.heroDots) {
      dom.heroDots.addEventListener('click', (event) => {
        const dot = event.target.closest('.hero-dot');
        if (!dot) return;
        const slideIdx = Number(dot.dataset.slide);
        if (!Number.isNaN(slideIdx)) {
          goToSlide(slideIdx);
          startSliderAutoplay();
        }
      });
    }

    dom.heroSlider.addEventListener('mouseenter', () => {
      state.slider.isPaused = true;
    });
    dom.heroSlider.addEventListener('mouseleave', () => {
      state.slider.isPaused = false;
    });

    dom.heroSlider.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches && event.touches.length === 1) {
          state.slider.touchStartX = event.touches[0].clientX;
        }
      },
      { passive: true }
    );

    dom.heroSlider.addEventListener(
      'touchend',
      (event) => {
        if (state.slider.touchStartX === null || !event.changedTouches) return;
        const deltaX = event.changedTouches[0].clientX - state.slider.touchStartX;
        state.slider.touchStartX = null;
        if (Math.abs(deltaX) > 45) {
          goToSlide(state.slider.currentIndex + (deltaX < 0 ? 1 : -1));
          startSliderAutoplay();
        }
      },
      { passive: true }
    );

    goToSlide(0);
    startSliderAutoplay();
  };

  /**
   * Desplaza suavemente el scroll al inicio del catálogo respetando la altura
   * real del header sticky (tanto en móvil como en escritorio).
   * @param {{ force?: boolean }} [options]
   */
  const scrollToCatalog = (options = {}) => {
    const { force = false } = options;
    if (!dom.catalogSection) return;

    const headerHeight = dom.siteHeader
      ? dom.siteHeader.getBoundingClientRect().height
      : 0;
    const targetTop = Math.max(
      0,
      Math.round(dom.catalogSection.getBoundingClientRect().top + window.scrollY - headerHeight - 8)
    );

    if (!force && Math.abs(window.scrollY - targetTop) <= 36) {
      return;
    }

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: targetTop,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  };

  /**
   * Programa el scroll al catálogo tras escribir en el buscador para evitar
   * saltos bruscos entre tecla y tecla.
   */
  const scheduleSearchScroll = () => {
    if (state.searchScrollTimer) {
      window.clearTimeout(state.searchScrollTimer);
    }
    state.searchScrollTimer = window.setTimeout(() => {
      state.searchScrollTimer = null;
      scrollToCatalog();
    }, 220);
  };

  /**
   * Resetea búsqueda y filtros rápidos.
   * @param {{ scrollToResults?: boolean }} [options]
   */
  const resetAllFilters = (options = {}) => {
    const { scrollToResults = false } = options;
    state.searchQuery = '';
    state.selectedSizeFilter = '';
    state.selectedBrandFilter = '';
    state.selectedSort = 'relevante';
    dom.searchInput.value = '';
    dom.filterSize.value = '';
    if (dom.filterBrand) dom.filterBrand.value = '';
    if (dom.filterSort) dom.filterSort.value = 'relevante';
    applyFilters();
    if (scrollToResults) {
      scrollToCatalog();
    }
  };

  /**
   * Configura enlaces estáticos del footer y botones flotantes de contacto.
   */
  const setupFooter = () => {
    if (dom.footerYear) {
      dom.footerYear.textContent = String(new Date().getFullYear());
    }

    const phone = getCleanWhatsappNumber();
    const generalMsg = encodeURIComponent(
      'Hola ALKLA! Quiero consultar por el catálogo de zapatillas urbanas.'
    );
    const waHref = `https://wa.me/${phone}?text=${generalMsg}`;
    const igUrl = String(config?.INSTAGRAM_URL || '').trim() || 'https://www.instagram.com/';

    [dom.footerWhatsapp, dom.floatingWhatsapp].forEach((link) => {
      if (link) link.href = waHref;
    });

    [dom.footerInstagram, dom.floatingInstagram].forEach((link) => {
      if (link) link.href = igUrl;
    });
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
      if (state.searchQuery.trim().length > 0) {
        scheduleSearchScroll();
      }
    });

    dom.searchInput.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      if (state.searchScrollTimer) {
        window.clearTimeout(state.searchScrollTimer);
        state.searchScrollTimer = null;
      }
      scrollToCatalog({ force: true });
      dom.searchInput.blur();
    });

    dom.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.searchInput.focus();
      applyFilters();
      scrollToCatalog();
    });

    dom.filterSize.addEventListener('change', (event) => {
      state.selectedSizeFilter = event.target.value;
      applyFilters();
      scrollToCatalog();
    });

    if (dom.filterBrand) {
      dom.filterBrand.addEventListener('change', (event) => {
        state.selectedBrandFilter = event.target.value;
        applyFilters();
        scrollToCatalog();
      });
    }

    if (dom.filterSort) {
      dom.filterSort.addEventListener('change', (event) => {
        state.selectedSort = event.target.value || 'relevante';
        applyFilters();
        scrollToCatalog();
      });
    }

    dom.clearFiltersBtn.addEventListener('click', () =>
      resetAllFilters({ scrollToResults: true })
    );
    dom.emptyResetBtn.addEventListener('click', () =>
      resetAllFilters({ scrollToResults: true })
    );
    dom.retryBtn.addEventListener('click', loadAndRenderCatalog);

    // Eventos del modal
    dom.modalClose.addEventListener('click', closeProductModal);
    dom.modalConsultBtn.addEventListener('click', handleConsultClick);
    if (dom.modalAddCartBtn) {
      dom.modalAddCartBtn.addEventListener('click', handleAddToCartClick);
    }
    if (dom.modalZoomBtn) {
      dom.modalZoomBtn.addEventListener('click', openImageZoom);
    }
    if (dom.modalImageFrame) {
      dom.modalImageFrame.addEventListener('click', openImageZoom);
      dom.modalImageFrame.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openImageZoom();
        }
      });
    }

    // Eventos del visor de Zoom
    if (dom.zoomClose) {
      dom.zoomClose.addEventListener('click', closeImageZoom);
    }
    if (dom.zoomInBtn) {
      dom.zoomInBtn.addEventListener('click', () => setZoomScale(state.zoom.scale + 0.6));
    }
    if (dom.zoomOutBtn) {
      dom.zoomOutBtn.addEventListener('click', () => setZoomScale(state.zoom.scale - 0.6));
    }
    if (dom.zoomLevelBtn) {
      dom.zoomLevelBtn.addEventListener('click', resetZoomTransform);
    }
    if (dom.zoomResetBtn) {
      dom.zoomResetBtn.addEventListener('click', resetZoomTransform);
    }
    bindZoomInteractions();

    dom.modalBackdrop.addEventListener('click', (event) => {
      if (event.target === dom.modalBackdrop) {
        closeProductModal();
      }
    });

    // Eventos del carrito de consultas
    if (dom.cartOpenBtn) {
      dom.cartOpenBtn.addEventListener('click', openCartDrawer);
    }
    if (dom.cartClose) {
      dom.cartClose.addEventListener('click', closeCartDrawer);
    }
    if (dom.cartEmptyCta) {
      dom.cartEmptyCta.addEventListener('click', () => {
        closeCartDrawer();
        scrollToCatalog({ force: true });
      });
    }
    if (dom.cartDrawer) {
      dom.cartDrawer.addEventListener('click', (event) => {
        if (event.target === dom.cartDrawer) {
          closeCartDrawer();
        }
      });
    }
    if (dom.cartConsultBtn) {
      dom.cartConsultBtn.addEventListener('click', handleCartConsultClick);
    }
    if (dom.cartClearBtn) {
      dom.cartClearBtn.addEventListener('click', clearCart);
    }
    if (dom.cartToastAction) {
      dom.cartToastAction.addEventListener('click', openCartDrawer);
    }

    // Eventos de tabla de talles
    if (dom.sizeGuideOpenBtn) {
      dom.sizeGuideOpenBtn.addEventListener('click', openSizeGuideModal);
    }
    if (dom.modalSizeGuideBtn) {
      dom.modalSizeGuideBtn.addEventListener('click', openSizeGuideModal);
    }
    if (dom.policySizeGuideBtn) {
      dom.policySizeGuideBtn.addEventListener('click', openSizeGuideModal);
    }
    if (dom.sizeGuideClose) {
      dom.sizeGuideClose.addEventListener('click', closeSizeGuideModal);
    }
    if (dom.sizeGuideModal) {
      dom.sizeGuideModal.addEventListener('click', (event) => {
        if (event.target === dom.sizeGuideModal) {
          closeSizeGuideModal();
        }
      });
    }

    window.addEventListener('popstate', handlePopstate);

    document.addEventListener('keydown', (event) => {
      if (state.zoom.isOpen) {
        if (event.key === 'Escape') {
          closeImageZoom();
        } else if (event.key === '+' || event.key === '=') {
          event.preventDefault();
          setZoomScale(state.zoom.scale + 0.6);
        } else if (event.key === '-') {
          event.preventDefault();
          setZoomScale(state.zoom.scale - 0.6);
        } else if (event.key === '0') {
          event.preventDefault();
          resetZoomTransform();
        }
        return;
      }

      if (event.key !== 'Escape') return;
      if (state.sizeGuideOpen) {
        closeSizeGuideModal();
      } else if (state.cartOpen) {
        closeCartDrawer();
      } else if (state.modal.isOpen) {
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
    state.cart = loadCartFromStorage();
    updateCartBadge(false);
    renderCartDrawer();
    initHeroSlider();
    setupFooter();
    bindEvents();
    loadAndRenderCatalog();
  };

  document.addEventListener('DOMContentLoaded', init);

  return {
    init,
    buildWhatsappUrl,
    buildCartWhatsappUrl,
    resetAllFilters,
  };
})();
