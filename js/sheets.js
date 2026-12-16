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
   * Construye URLs de alta resolución para el visor con zoom de zapatillas.
   * @param {string} rawUrl
   * @param {string} [cacheVersion='']
   * @returns {Array<string>}
   */
  const buildZoomImageUrls = (rawUrl, cacheVersion = '') => {
    const url = String(rawUrl || '').trim();
    if (!url) return [];

    const fileId = extractDriveFileId(url);
    if (!fileId) return [url];

    const vQuery = cacheVersion ? `?v=${encodeURIComponent(cacheVersion)}` : '';
    const vAmp = cacheVersion ? `&v=${encodeURIComponent(cacheVersion)}` : '';

    return [
      `https://lh3.googleusercontent.com/d/${fileId}=w1800${vQuery}`,
      `https://lh3.googleusercontent.com/d/${fileId}${vQuery}`,
      `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600${vAmp}`,
      `https://lh3.googleusercontent.com/d/${fileId}=w900${vQuery}`,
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
   * Genera un hash FNV-1a de 32 bits en hexadecimal (8 caracteres) para
   * identificar variantes de zapatillas de forma compacta y estable.
   * @param {string} input
   * @returns {string}
   */
  const hashKey = (input) => {
    let hash = 0x811c9dc5;
    const str = String(input || '');
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, '0');
  };

  /**
   * Determina si un campo opcional de texto representa verdadero ("SI", "TRUE", "1").
   * @param {string} value
   * @returns {boolean}
   */
  const isTruthyFlag = (value) =>
    ['si', 'true', '1', 's', 'yes', 'nuevo', 'nueva'].includes(normalizeKey(value));

  // Snapshot compacto del catálogo vigente en IMAGE_CACHE_VERSION = '4' (393 filas).
  // Al incrementar IMAGE_CACHE_VERSION a '5', permite marcar automáticamente como
  // "Nuevo ingreso" las 37 zapatillas nuevas incluso para visitantes sin historial previo.
  const CATALOG_VERSION_STORAGE_KEY = 'alkla_catalog_version_v3';
  const BUILT_IN_BASELINE_VERSION = '4';
  const BUILT_IN_BASELINE_HASHES =
    '5c378ec6,0755713b,f5e55cc4,21b02f88,9ef8331e,87f22428,5d3a62bb,680f6af9,4c5fc0f2,785af01a,5ba82d20,ef2c9427,adad6fb1,456f3e05,a75531f3,6cb57d23,3ef86a1d,e2a02f2f,1c925bc4,50653b01,17331a31,58b68aa4,de80b101,16c5c935,51cc931a,d408002f,b9ca1b85,59074a9c,87f573dc,307e7fef,0ce2c160,d718d850,59993e6b,ba4ac31a,05ef1ba4,c7fc106a,bd84023d,5d179c77,52582d2c,6377f18f,212b210f,85aacee3,fca2dae5,194c8bbd,193a97b1,5f882d7a,562aa60b,19c81b2c,ecf4575b,2bc0d670,02311724,c35b8a17,3f3da2c2,845716a2,64af05e7,33fce4c0,d31e5f5e,56076026,5d5524c5,71d147a2,16ab6947,d8ce9e17,46a11d05,92868af8,f7e3d4ce,f86c605d,f926d193,95e8a4ce,95867f92,27128f63,c9e5405f,c8783483,27dd47db,a8b935dc,5e3baafe,796ab355,95746288,8dc34d72,475cec52,4c7d059f,64f7b54c,142ab034,066b0556,48f2a358,e123466d,8c0c791d,8cedd99f,9fe7d1c4,90be5e93,f7fe96ee,8fd38b41,9b7107d9,e59052f4,01ce2513,4341401c,66b5c7a5,ba1eb961,235ce71f,7a71e6f1,dd975f4b,db4e89cf,f13d6625,8d9298d5,9992916a,ef0911c1,98ceb73f,993f973e,59311e37,599f5b9a,3f277d9e,d1803c4e,6f615bd5,d77feb96,68367914,23e597b1,cdd908a1,76a581c5,dc70d2cc,4bb10103,9bc08177,0af34bc5,6fa2c490,4555ea8e,a2d73ca0,da434a74,68e82f7d,f8b353e0,370408c7,4cdd926d,a551c42b,8ef6fa97,12e82591,88fbc980,a47a9a68,f6d494c7,edad2375,17618b8a,b96e66a5,fc3d2af9,ebcc7c05,e0cf3280,8ee6b24c,ac4eb723,af15c30f,9c2d7482,15f2391a,9407fa36,5189315c,1a497a02,1ed4b5d6,9da02d56,448a6ed9,5bea9890,3b443225,9d29dcb5,1af41d07,14f1e39a,818a4a8e,18c69617,77d4122c,3cfb3961,a3a8a34b,c9e9f3b1,2933eed1,ea4279df,cd7b8a78,537f50a5,75b57e72,7a3b077b,fb0719d4,7e7690f0,da71270b,2f098c6f,77725526,b9a1cb05,321b78b4,ac5efbeb,90aca0a6,05013f11,707ff507,c785cf66,b7bbe8dc,2b222495,5bb38d02,50fe9032,1952291d,068b9e2f,d08c2a5e,42cace28,d88f81e5,766de48f,a1937798,6cebad98,28ae30b7,8e508195,30dad8aa,c091c38b,edc4c660,53101953,45dc9e27,a8044bd7,e2f0aa34,e0129c19,db789a44,d803878d,cbba3473,34303b12,d2255b1f,0d55aba4,66a5ce41,d27c02d2,1dd1fbf6,3f906449,03293b7d,c8d8e3ec,7c880ba2,8b298a1a,0132a12c,4d4e9a40,e4316962,46e6a50a,6b85539d,a2a5faa0,75318840,3d2edaab,5c29436c,10cad3bd,89cffdcf,138d7333,cc5a4293,e358b5df,6bc18925,7298cd69,cdee8179,55ff1ffe,1d40910a,4e3ff43b,ee5ce02f,2a0aefa5,0f932e55,33737990,4528933e,cdaafee4,f43bc75e,f2916a69,8b728b4c,6aa76431,eeeb72f5,dac2a397,5cccc2e1,5ca8ca29,3e84b989,893496c8,35b96b7a,2b03c286,1d8fb778,4b3864da,96339f85,4b5e54b9,cfb62fb5,5ddc2e16,f941de55,f83f8303,49728bc9,93a1f0f9,25ea9faa,daa145f1,3b4f1e1b,9136aa6c,3b1f3932,467b007a,d56abb0c,ce8e418d,0a4ca7b0,f7d98a75,4b0b0444,5a48d56f,e3cb13f6,2ce1f6e4,6eb4f72b,8d22a96f,8a6815b7,6d406aa2,59c5c33e,195a066a,7cc2f456,074ab8ab,afc25fb0,b506f59c,8eed9f7e,df01b8ca,5f85a018,cf67d74a,b0f5359b,ee1e0b2c,9ec8aeb0,37f618f2,11f501ea,b668ecfe,d3402242,f47c9da5,4186aea7,25b64b74,f6004e91,cd6554ad,6e3b095a,96903990,5d489d19,6fcaa238,29dd033c,fc9ed5f3,90b571b2,b8eeb183,9e08393f,2d2434a0,8781530f,9399e137,4232b665,c6a66beb,d5361695,d04e5298,359b835e,98d04dd9,ec0c29d4,a3ef0dba,113c7827,d730d192,bceee981,330e80f8,df9ca6b2,2d615d05,77194dc7,edb9ac4a,f8da22f9,9676797a,a3043579,087ba98f,15c40dc1,18d5ffbc,3a494e6c,180941b8,a63bcc6f,9b4c3cd2,9e637035,15f25e06,aac69862,a8817962,fe09a749,a036d8ee,9f90be01,b17304b9,b0ed6f19,bc0d6fd0,8cfea367,9563c8c2,1b2953dc,590293c8,0cf9b3ce,e5219cc4,c012f2e6,d0143f00,28aa5e7a,48d17e29,fe920a83,e57a5d8c,0ca302f1,dd3daede,0480a4b9,0734dabf,03f60bad,cb973493,aade182b,1fa1d571,b31fb9f9,373ae4cc,e50312c4,6c8a63b2,c90db50d,03e9e3da,fd814daf,1a5367c7,cf08d738,098d2022,311b9b10,3cce3b47,266544ad,09f62260,d10a9e79,4214b0c6,63bc2151,09c3a5cc,3e9794e6,f0eec0fd'.split(',');

  /**
   * Extrae un número de precio a partir de una celda de texto o número.
   * Devuelve null si la celda no representa un monto numérico válido.
   * @param {string|number} rawPrice
   * @returns {number|null}
   */
  const parsePriceNumber = (rawPrice) => {
    const raw = String(rawPrice ?? '').trim();
    if (!raw || /[a-zA-Z€£]/.test(raw)) return null;

    let normalized = raw.replace(/[\$\s]/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(normalized)) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(normalized)) {
      normalized = normalized.replace(/,/g, '');
    } else {
      normalized = normalized.replace(',', '.');
    }

    const numeric = Number(normalized);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
  };

  const BRAND_PREFIX_RULES = [
    ['air jordan', 'Jordan'],
    ['jordan', 'Jordan'],
    ['new balance', 'New Balance'],
    ['louis vuitton', 'Louis Vuitton'],
    ['hugo boss', 'Hugo Boss'],
    ['off-white', 'Off-White'],
    ['off white', 'Off-White'],
    ['under armour', 'Under Armour'],
    ['alexander mcqueen', 'Alexander McQueen'],
    ['golden goose', 'Golden Goose'],
    ['dolce & gabbana', 'Dolce & Gabbana'],
    ['dolce gabbana', 'Dolce & Gabbana'],
    ['ralph lauren', 'Ralph Lauren'],
    ['calvin klein', 'Calvin Klein'],
    ['tommy hilfiger', 'Tommy Hilfiger'],
    ['on running', 'On Running'],
    ['nike', 'Nike'],
    ['adidas', 'Adidas'],
    ['lacoste', 'Lacoste'],
    ['amiri', 'Amiri'],
    ['diesel', 'Diesel'],
    ['osiris', 'Osiris'],
    ['puma', 'Puma'],
    ['reebok', 'Reebok'],
    ['vans', 'Vans'],
    ['converse', 'Converse'],
    ['asics', 'Asics'],
    ['salomon', 'Salomon'],
    ['balenciaga', 'Balenciaga'],
    ['gucci', 'Gucci'],
    ['prada', 'Prada'],
    ['dior', 'Dior'],
    ['fila', 'Fila'],
    ['mizuno', 'Mizuno'],
    ['saucony', 'Saucony'],
    ['hoka', 'Hoka'],
  ];

  /**
   * Detecta la marca de una zapatilla usando la columna opcional "marca" o
   * deduciéndola del nombre del modelo (incluye marcas compuestas y Air Jordan).
   * @param {string} modelName
   * @param {string} [explicitBrand='']
   * @returns {string}
   */
  const extractBrand = (modelName, explicitBrand = '') => {
    const manual = String(explicitBrand || '').trim();
    if (manual) return manual;

    const cleanModel = String(modelName || '').trim();
    if (!cleanModel) return 'Otras';

    const normModel = normalizeKey(cleanModel);
    for (let i = 0; i < BRAND_PREFIX_RULES.length; i += 1) {
      const [prefix, label] = BRAND_PREFIX_RULES[i];
      if (
        normModel === prefix ||
        normModel.startsWith(`${prefix} `) ||
        normModel.startsWith(`${prefix}-`)
      ) {
        return label;
      }
    }

    const firstWord = cleanModel.split(/\s+/)[0] || 'Otras';
    return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  };

  /**
   * Agrupa filas con exactamente el mismo "modelo" en una sola tarjeta con
   * múltiples variantes. Las filas con el mismo "modelo" y mismo "color" se
   * unifican en una sola entrada combinando sus talles sin duplicados.
   * @param {Array<Object>} rawRows
   * @param {string} [imageVersion='']
   * @returns {Array<Object>}
   */
  const groupRowsByModel = (rawRows, imageVersion = '') => {
    const modelMap = new Map();
    let productOrderCounter = 0;

    rawRows.forEach((row, rowIndex) => {
      const activeRaw = row.activo ?? row.active ?? '';
      if (!isRowActive(activeRaw)) return;

      const modelName = String(row.modelo ?? row.model ?? '').trim();
      if (!modelName) return;

      const brandName = extractBrand(modelName, row.marca ?? row.brand ?? '');
      const colorName = String(row.color ?? 'Único').trim() || 'Único';
      const rawPrice = row.precio ?? row.price ?? '';
      const priceLabel = formatPrice(rawPrice);
      const priceValue = parsePriceNumber(rawPrice);
      const sizes = parseSizes(row.talles ?? row.talle ?? row.sizes ?? '');
      const rawImage = row.imagen ?? row.foto ?? row.image ?? '';
      const driveId = extractDriveFileId(rawImage);
      const imageCandidates = buildImageCandidateUrls(rawImage, imageVersion);
      const imageUrl = imageCandidates[0] || '';
      const sheetVersion = String(row.version ?? row.lote ?? '').trim();
      const sheetNewFlag = isTruthyFlag(row.nuevo ?? row.new ?? '');

      // Huella estable por fila: usa el ID único de Drive o modelo|color
      const fingerprintSource = driveId || `${modelName.toLowerCase()}|${colorName.toLowerCase()}`;
      const fingerprint = hashKey(fingerprintSource);

      const modelKey = modelName; // Coincidencia exacta por modelo (recortado)

      if (!modelMap.has(modelKey)) {
        modelMap.set(modelKey, {
          id: slugify(modelName),
          model: modelName,
          brand: brandName,
          originalIndex: productOrderCounter,
          latestRowIndex: rowIndex,
          variants: [],
        });
        productOrderCounter += 1;
      }

      const product = modelMap.get(modelKey);
      if (rowIndex > product.latestRowIndex) {
        product.latestRowIndex = rowIndex;
      }

      const colorKey = normalizeKey(colorName);
      const existingVariant = product.variants.find(
        (v) => normalizeKey(v.color) === colorKey
      );

      if (existingVariant) {
        existingVariant.sizes = sortSizes([...new Set([...existingVariant.sizes, ...sizes])]);
        if (!existingVariant.image && imageUrl) {
          existingVariant.image = imageUrl;
          existingVariant.imageFallbacks = imageCandidates;
        }
        if (!existingVariant.price && priceLabel) {
          existingVariant.price = priceLabel;
          existingVariant.priceValue = priceValue;
        }
        if (fingerprint && !existingVariant.fingerprints.includes(fingerprint)) {
          existingVariant.fingerprints.push(fingerprint);
        }
        if (sheetVersion) {
          existingVariant.sheetVersions.push(sheetVersion);
        }
        if (sheetNewFlag) {
          existingVariant.sheetNewFlag = true;
        }
      } else {
        product.variants.push({
          color: colorName,
          baseColor: colorName,
          price: priceLabel,
          priceValue,
          sizes,
          image: imageUrl,
          imageFallbacks: imageCandidates,
          fingerprints: fingerprint ? [fingerprint] : [],
          sheetVersions: sheetVersion ? [sheetVersion] : [],
          sheetNewFlag,
          isNew: false,
        });
      }
    });

    // Enriquecer cada producto con totales de talles, colores y rangos de precio
    return Array.from(modelMap.values()).map((product) => {
      const sizeSet = new Set();
      const colorList = [];
      let minPrice = null;
      let maxPrice = null;

      product.variants.forEach((variant) => {
        colorList.push(variant.color);
        variant.sizes.forEach((s) => sizeSet.add(s));
        if (typeof variant.priceValue === 'number' && variant.priceValue > 0) {
          minPrice = minPrice === null ? variant.priceValue : Math.min(minPrice, variant.priceValue);
          maxPrice = maxPrice === null ? variant.priceValue : Math.max(maxPrice, variant.priceValue);
        }
      });

      return {
        ...product,
        allSizes: sortSizes(Array.from(sizeSet)),
        allColors: colorList,
        minPrice,
        maxPrice,
        isNew: false,
      };
    });
  };

  const readVersionState = () => {
    try {
      const raw = window.localStorage.getItem(CATALOG_VERSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeVersionState = (payload) => {
    try {
      window.localStorage.setItem(CATALOG_VERSION_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar errores de almacenamiento o navegación privada
    }
  };

  /**
   * Marca como "Nuevo ingreso" las zapatillas incorporadas a partir del cambio
   * de IMAGE_CACHE_VERSION (comparando contra el lote de la versión anterior o
   * contra la columna opcional "version"/"nuevo" de Google Sheets).
   * @param {Array<Object>} products
   * @param {string} currentVersion
   * @param {boolean} isDemo
   * @returns {Array<Object>}
   */
  const markNewArrivals = (products, currentVersion, isDemo) => {
    const version = String(currentVersion || '').trim();
    const allCurrentHashes = [];
    let hasAnySheetVersion = false;

    products.forEach((product) => {
      product.variants.forEach((variant) => {
        if (variant.sheetVersions && variant.sheetVersions.length > 0) {
          hasAnySheetVersion = true;
        }
        (variant.fingerprints || []).forEach((fp) => {
          if (!allCurrentHashes.includes(fp)) {
            allCurrentHashes.push(fp);
          }
        });
      });
    });

    // 1) Si la planilla incluye la columna opcional "version", se usa directamente
    //    comparando cada fila contra IMAGE_CACHE_VERSION.
    if (hasAnySheetVersion) {
      return products.map((product) => {
        const variants = product.variants.map((variant) => ({
          ...variant,
          isNew: Boolean(
            variant.sheetNewFlag ||
              (version && variant.sheetVersions && variant.sheetVersions.includes(version))
          ),
        }));
        return {
          ...product,
          variants,
          isNew: variants.some((v) => v.isNew),
        };
      });
    }

    // 2) Detección automática ligada al cambio de IMAGE_CACHE_VERSION
    let baselineHashes = allCurrentHashes;

    if (!isDemo && version) {
      const stored = readVersionState();
      const versionNum = Number(version);
      const builtInNum = Number(BUILT_IN_BASELINE_VERSION);
      const isBuiltInDirectBaseline =
        !Number.isNaN(versionNum) &&
        !Number.isNaN(builtInNum) &&
        versionNum === builtInNum + 1;

      if (isBuiltInDirectBaseline) {
        // La versión actual es la inmediatamente posterior a la línea base integrada
        // (ej. base v4 -> v5): usar siempre la base exacta del repo para evitar que
        // una vista previa antes de subir la versión contamine el localStorage.
        baselineHashes = BUILT_IN_BASELINE_HASHES;
        const frozenSnapshot =
          stored &&
          stored.version === version &&
          Array.isArray(stored.snapshotHashes) &&
          stored.snapshotHashes.length > 0
            ? stored.snapshotHashes
            : allCurrentHashes;
        writeVersionState({
          version,
          baselineHashes,
          snapshotHashes: frozenSnapshot,
        });
      } else if (stored && stored.version === version && Array.isArray(stored.baselineHashes)) {
        // Misma versión: mantener la línea base y el snapshot inicial congelados
        // para que futuras filas cargadas antes del próximo cambio de versión
        // se detecten limpiamente al pasar a la versión siguiente.
        baselineHashes = stored.baselineHashes;
        if (!Array.isArray(stored.snapshotHashes) || stored.snapshotHashes.length === 0) {
          writeVersionState({
            version,
            baselineHashes,
            snapshotHashes: allCurrentHashes,
          });
        }
      } else if (
        stored &&
        stored.version !== version &&
        Array.isArray(stored.snapshotHashes) &&
        stored.snapshotHashes.length > 0
      ) {
        // Cambió IMAGE_CACHE_VERSION en un visitante recurrente:
        // el snapshot congelado de la versión previa pasa a ser la línea base.
        baselineHashes = stored.snapshotHashes;
        writeVersionState({
          version,
          baselineHashes,
          snapshotHashes: allCurrentHashes,
        });
      } else if (version !== BUILT_IN_BASELINE_VERSION) {
        // Primera visita con una versión superior a la línea base integrada.
        baselineHashes = BUILT_IN_BASELINE_HASHES;
        writeVersionState({
          version,
          baselineHashes,
          snapshotHashes: allCurrentHashes,
        });
      } else {
        // Versión base inicial: guarda el catálogo actual como snapshot congelado.
        baselineHashes = allCurrentHashes;
        writeVersionState({
          version,
          baselineHashes,
          snapshotHashes: allCurrentHashes,
        });
      }
    }

    const baselineSet = new Set(baselineHashes);

    return products.map((product) => {
      const variants = product.variants.map((variant) => {
        const isNewByVersion = (variant.fingerprints || []).some(
          (fp) => !baselineSet.has(fp)
        );
        return {
          ...variant,
          isNew: Boolean(variant.sheetNewFlag || isNewByVersion),
        };
      });

      return {
        ...product,
        variants,
        isNew: variants.some((v) => v.isNew),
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
      const groupedMock = groupRowsByModel(config.MOCK_PRODUCTS || [], imageVersion);
      const products = markNewArrivals(groupedMock, imageVersion, true);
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
    const grouped = groupRowsByModel(parsedRows, imageVersion);
    const products = markNewArrivals(grouped, imageVersion, false);

    return { products, isDemo: false };
  };

  return {
    normalizeKey,
    hashKey,
    extractDriveFileId,
    normalizeDriveImageUrl,
    buildImageCandidateUrls,
    buildZoomImageUrls,
    formatPrice,
    parsePriceNumber,
    extractBrand,
    parseCSV,
    parseSizes,
    sortSizes,
    groupRowsByModel,
    markNewArrivals,
    isUsingMockData,
    loadCatalog,
  };
})();
