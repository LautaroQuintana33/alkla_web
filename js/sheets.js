/**
 * ============================================================================
 * ALKLA | URBANO — Módulo de Google Sheets, CSV y Google Drive
 * ============================================================================
 * - Lee una hoja publicada en CSV desde Google Sheets.
 * - Convierte automáticamente enlaces compartidos de Google Drive en URLs
 *   directas de imagen (https://lh3.googleusercontent.com/d/{ID}).
 * - Filtra filas inactivas (columna "activo") y agrupa variantes de color
 *   que comparten exactamente el mismo "modelo".
 */

window.AlklaSheets = (() => {
  /**
   * Normaliza texto para comparaciones sin distinción de acentos ni mayúsculas.
   * @param {string} value
   * @returns {string}
   */
  const normalizeKey = (value) =>
    String(value || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  /**
   * Genera un identificador URL-friendly a partir del nombre del modelo.
   * @param {string} text
   * @returns {string}
   */
  const slugify = (text) =>
    normalizeKey(text)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'modelo';

  /**
   * Extrae el ID de archivo de cualquier enlace conocido de Google Drive o lh3.
   * @param {string} rawUrl
   * @returns {string}
   */
  const extractDriveFileId = (rawUrl) => {
    const url = String(rawUrl || '').trim();
    if (!url) return '';

    const lhMatch = url.match(/lh\d+\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/i);
    if (lhMatch && lhMatch[1]) return lhMatch[1];

    const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    if (fileMatch && fileMatch[1]) return fileMatch[1];

    const queryMatch = url.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/i);
    if (queryMatch && queryMatch[1]) return queryMatch[1];

    return '';
  };

  /**
   * Detecta links estándar de Google Drive y los convierte en URL directa
   * optimizada (=w900) con soporte de cache-busting (?v=...) apta para <img>.
   * Soporta:
   *  - https://drive.google.com/file/d/{ID}/view?usp=sharing
   *  - https://drive.google.com/open?id={ID}
   *  - https://drive.google.com/uc?id={ID}&export=view
   *  - https://drive.google.com/thumbnail?id={ID}
   * @param {string} rawUrl
   * @param {string} [cacheVersion='']
   * @returns {string}
   */
  const normalizeDriveImageUrl = (rawUrl, cacheVersion = '') => {
    const url = String(rawUrl || '').trim();
    if (!url) return '';

    const fileId = extractDriveFileId(url);
    if (fileId) {
      const versionParam = cacheVersion ? `?v=${encodeURIComponent(cacheVersion)}` : '';
      return `https://lh3.googleusercontent.com/d/${fileId}=w900${versionParam}`;
    }

    return url;
  };

  /**
   * Construye la cadena de URLs candidatas para una imagen (útil ante límites
   * temporales HTTP 429 o bloqueos de un endpoint de Google Drive).
   * @param {string} rawUrl
   * @param {string} [cacheVersion='']
   * @returns {Array<string>}
   */
  const buildImageCandidateUrls = (rawUrl, cacheVersion = '') => {
    const url = String(rawUrl || '').trim();
    if (!url) return [];

    const fileId = extractDriveFileId(url);
    if (!fileId) return [url];

    const vQuery = cacheVersion ? `?v=${encodeURIComponent(cacheVersion)}` : '';
    const vAmp = cacheVersion ? `&v=${encodeURIComponent(cacheVersion)}` : '';

    return [
      `https://lh3.googleusercontent.com/d/${fileId}=w900${vQuery}`,
      `https://drive.google.com/thumbnail?id=${fileId}&sz=w900${vAmp}`,
      `https://lh3.googleusercontent.com/d/${fileId}${vQuery}`,
    ];
  };

  /**
   * Detecta si el CSV usa punto y coma como delimitador en lugar de coma.
   * @param {string} csvText
   * @returns {string}
   */
  const detectDelimiter = (csvText) => {
    const firstLine = (csvText.split(/\r?\n/)[0] || '').replace(/"[^"]*"/g, '');
    const commas = (firstLine.match(/,/g) || []).length;
    const semicolons = (firstLine.match(/;/g) || []).length;
    return semicolons > commas ? ';' : ',';
  };

  /**
   * Parser CSV robusto compatible con RFC-4180 (comillas, comas internas,
   * saltos de línea y BOM UTF-8).
   * @param {string} csvText
   * @returns {Array<Object>}
   */
  const parseCSV = (csvText) => {
    const cleanText = String(csvText || '').replace(/^\uFEFF/, '').trim();
    if (!cleanText) return [];

    const delimiter = detectDelimiter(cleanText);
    const rows = [];
    let currentRow = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < cleanText.length; i += 1) {
      const char = cleanText[i];
      const nextChar = cleanText[i + 1];

      if (inQuotes) {
        if (char === '"' && nextChar === '"') {
          currentField += '"';
          i += 1;
        } else if (char === '"') {
          inQuotes = false;
        } else {
          currentField += char;
        }
      } else if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i += 1;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }

    // Último campo y fila
    if (currentField.length > 0 || currentRow.length > 0) {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
    }

    if (rows.length < 2) return [];

    const rawHeaders = rows[0].map((header) => normalizeKey(header));
    const records = [];

    for (let r = 1; r < rows.length; r += 1) {
      const values = rows[r];
      if (!values || values.every((cell) => !cell)) continue;

      const record = {};
      rawHeaders.forEach((header, idx) => {
        if (header) {
          record[header] = values[idx] !== undefined ? values[idx].trim() : '';
        }
      });
      records.push(record);
    }

    return records;
  };

  /**
   * Determina si una fila debe mostrarse según la columna opcional "activo".
   * Si la columna está vacía o no existe, se considera activa por defecto.
   * @param {string} activeValue
   * @returns {boolean}
   */
  const isRowActive = (activeValue) => {
    const val = normalizeKey(activeValue);
    if (!val) return true;
    return !['no', 'false', '0', 'n', 'inactivo', 'oculto'].includes(val);
  };

  /**
   * Ordena talles de forma natural (numérica primero, luego alfabética).
   * @param {Array<string>} sizes
   * @returns {Array<string>}
   */
  const sortSizes = (sizes) =>
    [...sizes].sort((a, b) => {
      const numA = parseFloat(String(a).replace(',', '.'));
      const numB = parseFloat(String(b).replace(',', '.'));
      const bothNumeric = !Number.isNaN(numA) && !Number.isNaN(numB);
      if (bothNumeric && numA !== numB) {
        return numA - numB;
      }
      return String(a).localeCompare(String(b), 'es', { numeric: true });
    });

  /**
   * Convierte la celda "talles" (ej. "38, 39, 40, 41") en una lista limpia y ordenada.
   * @param {string|Array<string>} rawSizes
   * @returns {Array<string>}
   */
  const parseSizes = (rawSizes) => {
    if (Array.isArray(rawSizes)) {
      return sortSizes([...new Set(rawSizes.map((s) => String(s).trim()).filter(Boolean))]);
    }
    const tokens = String(rawSizes || '')
      .split(/[,;/|]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    return sortSizes([...new Set(tokens)]);
  };

  /**
   * Formatea un precio proveniente de la planilla.
   * - Si es numérico puro (ej. "185000" o "185.000"), devuelve "$ 185.000".
   * - Si ya incluye símbolo o texto (ej. "$185.000", "USD 120"), lo conserva.
   * - Si está vacío, devuelve cadena vacía.
   * @param {string|number} rawPrice
   * @returns {string}
   */
  const formatPrice = (rawPrice) => {
    const raw = String(rawPrice ?? '').trim();
    if (!raw) return '';

    // Si ya tiene letras o signo de moneda (ej. "$", "USD", "Consultar"), respetarlo
    if (/[$€£a-zA-Z]/.test(raw)) {
      return raw;
    }

    // Normalizar separadores de miles/decimales comunes (ej. 185000, 185.000, 185.000,50)
    let normalized = raw.replace(/\s+/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(normalized)) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(normalized)) {
      normalized = normalized.replace(/,/g, '');
    } else {
      normalized = normalized.replace(',', '.');
    }

    const numeric = Number(normalized);
    if (Number.isNaN(numeric) || numeric <= 0) {
      return raw;
    }

    const hasDecimals = !Number.isInteger(numeric);
    const formatted = new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(numeric);

    return `$ ${formatted}`;
  };

  /**
   * Agrupa filas con exactamente el mismo "modelo" en una sola tarjeta con
   * múltiples variantes. Si dos filas tienen el mismo modelo y color pero
   * distinta imagen, se conservan ambas variantes para no ocultar fotos.
   * @param {Array<Object>} rawRows
   * @param {string} [imageVersion='']
   * @returns {Array<Object>}
   */
  const groupRowsByModel = (rawRows, imageVersion = '') => {
    const modelMap = new Map();

    rawRows.forEach((row) => {
      const activeRaw = row.activo ?? row.active ?? '';
      if (!isRowActive(activeRaw)) return;

      const modelName = String(row.modelo ?? row.model ?? '').trim();
      if (!modelName) return;

      const baseColorName = String(row.color ?? 'Único').trim() || 'Único';
      const priceLabel = formatPrice(row.precio ?? row.price ?? '');
      const sizes = parseSizes(row.talles ?? row.talle ?? row.sizes ?? '');
      const rawImage = row.imagen ?? row.foto ?? row.image ?? '';
      const imageCandidates = buildImageCandidateUrls(rawImage, imageVersion);
      const imageUrl = imageCandidates[0] || '';

      const modelKey = modelName; // Coincidencia exacta por modelo (recortado)

      if (!modelMap.has(modelKey)) {
        modelMap.set(modelKey, {
          id: slugify(modelName),
          model: modelName,
          variants: [],
        });
      }

      const product = modelMap.get(modelKey);
      const colorKey = normalizeKey(baseColorName);
      const sameColorVariants = product.variants.filter(
        (v) => normalizeKey(v.baseColor || v.color) === colorKey
      );
      const sameImageVariant = sameColorVariants.find(
        (v) => !imageUrl || !v.image || v.image === imageUrl
      );

      if (sameImageVariant) {
        sameImageVariant.sizes = sortSizes([...new Set([...sameImageVariant.sizes, ...sizes])]);
        if (!sameImageVariant.image && imageUrl) {
          sameImageVariant.image = imageUrl;
          sameImageVariant.imageFallbacks = imageCandidates;
        }
        if (!sameImageVariant.price && priceLabel) {
          sameImageVariant.price = priceLabel;
        }
      } else {
        const displayColor =
          sameColorVariants.length > 0
            ? `${baseColorName} (${sameColorVariants.length + 1})`
            : baseColorName;

        product.variants.push({
          color: displayColor,
          baseColor: baseColorName,
          price: priceLabel,
          sizes,
          image: imageUrl,
          imageFallbacks: imageCandidates,
        });
      }
    });

    // Enriquecer cada producto con totales de talles y colores para filtrado veloz
    return Array.from(modelMap.values()).map((product) => {
      const sizeSet = new Set();
      const colorMap = new Map();

      product.variants.forEach((variant) => {
        const filterColor = variant.baseColor || variant.color;
        const filterColorKey = normalizeKey(filterColor);
        if (!colorMap.has(filterColorKey)) {
          colorMap.set(filterColorKey, filterColor);
        }
        variant.sizes.forEach((s) => sizeSet.add(s));
      });

      return {
        ...product,
        allSizes: sortSizes(Array.from(sizeSet)),
        allColors: Array.from(colorMap.values()),
      };
    });
  };

  const DEFAULT_PLACEHOLDER_URL = 'PEGAR_AQUI_TU_LINK_CSV_DE_GOOGLE_SHEETS';

  /**
   * Indica si la aplicación debe usar el dataset de prueba (mock data).
   * @param {Object} config
   * @returns {boolean}
   */
  const isUsingMockData = (config) => {
    const url = String(config?.SHEET_CSV_URL || '').trim();
    return (
      !url ||
      url === DEFAULT_PLACEHOLDER_URL ||
      !/^https?:\/\//i.test(url)
    );
  };

  /**
   * Carga el catálogo desde Google Sheets (CSV) o desde el mock data si aún no
   * se configuró el enlace en js/config.js.
   * @param {Object} config
   * @returns {Promise<{ products: Array<Object>, isDemo: boolean }>}
   */
  const loadCatalog = async (config) => {
    const imageVersion = String(config?.IMAGE_CACHE_VERSION ?? '').trim();

    if (isUsingMockData(config)) {
      // Breve pausa para lucir la transición limpia del skeleton loader
      await new Promise((resolve) => setTimeout(resolve, 220));
      const products = groupRowsByModel(config.MOCK_PRODUCTS || [], imageVersion);
      return { products, isDemo: true };
    }

    const csvUrl = config.SHEET_CSV_URL.trim();
    const separator = csvUrl.includes('?') ? '&' : '?';
    const fetchUrl = `${csvUrl}${separator}_t=${Date.now()}`;

    let response;
    try {
      // Petición GET simple sin headers extra para evitar preflight OPTIONS (CORS)
      response = await fetch(fetchUrl);
    } catch (networkError) {
      if (window.location.protocol === 'file:') {
        throw new Error(
          'Google Sheets bloquea la lectura al abrir index.html directamente desde el disco (file://). Hacé doble clic en "abrir-local.bat" (o abrí la web en Live Server / Netlify / GitHub Pages) para ver tu planilla en vivo.'
        );
      }
      throw new Error(
        'No se pudo conectar con Google Sheets. Verificá tu conexión a internet y que la hoja esté publicada en la web como CSV.'
      );
    }

    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status} al leer la planilla de Google Sheets.`);
    }

    const csvText = await response.text();
    const parsedRows = parseCSV(csvText);
    const products = groupRowsByModel(parsedRows, imageVersion);

    return { products, isDemo: false };
  };

  return {
    normalizeKey,
    extractDriveFileId,
    normalizeDriveImageUrl,
    buildImageCandidateUrls,
    formatPrice,
    parseCSV,
    parseSizes,
    sortSizes,
    groupRowsByModel,
    isUsingMockData,
    loadCatalog,
  };
})();
