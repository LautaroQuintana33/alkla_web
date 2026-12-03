/**
 * ============================================================================
 * ALKLA | URBANO — Configuración Principal
 * ============================================================================
 * Editá únicamente las constantes marcadas abajo para conectar tu catálogo
 * con tu propia hoja de Google Sheets, tu WhatsApp y tu Instagram.
 */

window.ALKLA_CONFIG = (() => ({
  // ------------------------------------------------------------------------
  // 1) ENLACE CSV DE GOOGLE SHEETS
  //    En Google Sheets: Archivo -> Compartir -> Publicar en la web
  //    Elegí la pestaña de productos, formato "Valores separados por comas (.csv)"
  //    y pegá el enlace aquí (termina en .../pub?output=csv).
  //    Si lo dejás vacío, la web muestra los datos de prueba (MOCK_PRODUCTS).
  // ------------------------------------------------------------------------
  SHEET_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vT2x9ir2248BqyIEoJOu7x6iX9eSM08dbduTUXv3e4ewNVTkOgORJCTbFtp_01uh4-m7UbKaOD4-T6g/pub?output=csv',

  // Versión de caché para imágenes de Google Drive.
  // Si editás o reemplazás fotos manteniendo el mismo enlace de Drive,
  // incrementá este valor (ej. '2' -> '3') para forzar su recarga inmediata.
  IMAGE_CACHE_VERSION: '3',

  // ------------------------------------------------------------------------
  // 2) NÚMERO DE WHATSAPP DE LA TIENDA
  //    Formato internacional SIN signo "+", SIN espacios y SIN guiones.
  //    Ejemplo Argentina: 5491112345678
  // ------------------------------------------------------------------------
  WHATSAPP_NUMBER: '5491100000000',

  // ------------------------------------------------------------------------
  // 3) ENLACE DE INSTAGRAM DE LA TIENDA
  //    Pegá aquí la URL completa de tu perfil de Instagram.
  // ------------------------------------------------------------------------
  INSTAGRAM_URL: 'https://www.instagram.com/alkla.urbano/',

  // Datos internos y de marca
  STORE_NAME: 'ALKLA',
  STORE_SUBTITLE: 'Urbano',

    // ------------------------------------------------------------------------
    // DATOS DE PRUEBA (MOCK DATA)
    // Misma estructura exacta que la planilla de Google Sheets:
    // modelo | color | precio | talles | imagen | activo
    // Las filas con el mismo "modelo" y distinto "color" se agrupan solas.
    // NOTA: No hace falta borrar MOCK_PRODUCTS al pegar tu SHEET_CSV_URL;
    // la web lo ignora automáticamente cuando detecta tu enlace real.
    // ------------------------------------------------------------------------
    MOCK_PRODUCTS: [
      {
        modelo: 'Nike Air Max TL 2.5',
        color: 'Negro / Dorado',
        precio: '189000',
        talles: '38, 39, 40, 41, 42',
        imagen: 'https://images.unsplash.com/photo-1605348532760-6753d2c43329?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Nike Air Max TL 2.5',
        color: 'Rojo / Blanco',
        precio: '189000',
        talles: '39, 40, 41, 43',
        imagen: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Nike Dunk Low Retro',
        color: 'Blanco / Negro',
        precio: '165000',
        talles: '37, 38, 39, 40, 41, 42',
        imagen: 'https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Nike Dunk Low Retro',
        color: 'Arena / Crema',
        precio: '169000',
        talles: '38, 40, 41, 42, 43',
        imagen: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Adidas Campus 00s',
        color: 'Gris / Blanco',
        precio: '154000',
        talles: '36, 37, 38, 39, 40, 41',
        imagen: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Adidas Campus 00s',
        color: 'Negro / Goma',
        precio: '154000',
        talles: '38, 39, 41, 42, 43',
        imagen: 'https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Adidas Samba OG',
        color: 'Blanco / Negro',
        precio: '149000',
        talles: '36, 37, 38, 39, 40, 42',
        imagen: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Adidas Samba OG',
        color: 'Verde / Blanco',
        precio: '149000',
        talles: '38, 39, 40, 41',
        imagen: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'New Balance 9060',
        color: 'Gris / Hueso',
        precio: '215000',
        talles: '39, 40, 41, 42, 43, 44',
        imagen: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'New Balance 9060',
        color: 'Azul / Plata',
        precio: '215000',
        talles: '40, 41, 42, 43',
        imagen: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Nike Air Force 1 \'07',
        color: 'Blanco / Oro',
        precio: '159000',
        talles: '37, 38, 39, 40, 41, 42, 43',
        imagen: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
      {
        modelo: 'Nike Air Force 1 \'07',
        color: 'Negro / Carbón',
        precio: '159000',
        talles: '39, 40, 41, 42, 44',
        imagen: 'https://images.unsplash.com/photo-1514989940723-e8e51635b782?auto=format&fit=crop&w=900&q=80',
        activo: 'SI',
      },
    ],
}))();
