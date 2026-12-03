# ALKLA | Urbano — Catálogo de Zapatillas

Catálogo web estático, minimalista y **mobile-first** para mostrar zapatillas urbanas conectadas directamente a **Google Sheets** y **Google Drive**, con consulta inmediata por **WhatsApp**.

---

## Estructura del proyecto

```text
alkla/
├── index.html         # Estructura semántica, header, filtros, grilla y modal de producto
├── css/
│   └── styles.css     # Diseño minimalista mobile-first (#FFFFFF / #0F0F0F / #C5A059)
├── js/
│   ├── config.js      # Configuración principal (URL de Google Sheets, WhatsApp y mock data)
│   ├── sheets.js      # Lector CSV, conversión automática de links de Google Drive y agrupación
│   └── app.js         # Buscador instantáneo, filtros, modal, validación de talle y WhatsApp
├── assets/
│   ├── logo.png           # Escudo oficial circular de ALKLA (header, footer y favicon)
│   ├── banner.jpg         # Banner principal editorial (Nike Shox TL negra)
│   └── banner-oferta.jpg  # Banner de Oferta Apertura 2x $210.000 (Shox TL + Shox R4)
└── README.md              # Esta guía
```

---

## Configuración rápida (2 pasos)

La web funciona de inmediato con **datos de prueba (mock data)**. Cuando quieras conectarla con tus propios productos y tu WhatsApp, abrí **`js/config.js`** y editá estas dos líneas:

```js
SHEET_CSV_URL: 'https://docs.google.com/spreadsheets/d/e/TU_ID/pub?output=csv',
WHATSAPP_NUMBER: '5491112345678',
INSTAGRAM_URL: 'https://www.instagram.com/tu_usuario/',
```

### 1. Cómo obtener tu `SHEET_CSV_URL` en Google Sheets

1. Creá una planilla de Google Sheets con las siguientes columnas exactas en la fila 1:

| modelo | color | precio | talles | imagen | activo |
| --- | --- | --- | --- | --- | --- |
| Nike Air Max TL 2.5 | Negro / Dorado | 189000 | 38, 39, 40, 41, 42 | https://drive.google.com/file/d/ID_IMAGEN/view?usp=sharing | SI |
| Nike Air Max TL 2.5 | Blanco / Plata | 189000 | 39, 40, 41, 43 | https://drive.google.com/file/d/ID_IMAGEN_2/view?usp=sharing | SI |
| Adidas Samba OG | Blanco / Negro | 149000 | 36, 37, 38, 39, 40 | https://drive.google.com/open?id=ID_IMAGEN_3 | NO |

- **Columna `precio` (opcional):** podés escribir solo el número (ej. `189000`, se formatea solo como `$ 189.000`) o texto con moneda (ej. `$189.000` o `USD 120`).
- **No hace falta borrar `MOCK_PRODUCTS`:** en cuanto pegues tu `SHEET_CSV_URL` real en `js/config.js`, la web ignora automáticamente los datos de prueba.

- **Agrupación inteligente:** si varias filas tienen exactamente el mismo `modelo` y distinto `color`, la web las agrupa en una sola tarjeta con selector de colores y cambio dinámico de foto.
- **Imágenes desde Google Drive:** compartí cada foto en Drive como *"Cualquier persona con el enlace (Lector)"* y pegá el link normal en la columna `imagen`. La web lo convierte automáticamente a `https://lh3.googleusercontent.com/d/{ID}`.
- **Columna `activo` (opcional):** usá `SI` para mostrar el producto o `NO` para ocultarlo sin borrarlo de la planilla.

2. Publicá la hoja como CSV:
   - Menú **Archivo → Compartir → Publicar en la web**.
   - Seleccioná la pestaña de productos y elegí el formato **Valores separados por comas (.csv)**.
   - Hacé clic en **Publicar** y copiá el enlace generado (`.../pub?output=csv`).
3. Pegá ese enlace en `SHEET_CSV_URL` dentro de `js/config.js`.

### 2. Cómo configurar tu `WHATSAPP_NUMBER`

En `js/config.js`, reemplazá `WHATSAPP_NUMBER` por tu número en formato internacional **sin `+`, sin espacios y sin guiones**:

- Argentina (ejemplo): `5491112345678`

Al presionar **CONSULTAR** con un talle elegido, se abrirá WhatsApp con el mensaje prearmado:

```text
Hola ALKLA! Te consulto por disponibilidad de esta zapatilla:
- Modelo: Nike Air Max TL 2.5
- Color: Negro / Dorado
- Talle: 41
```

---

## Cómo probarlo en tu PC (Windows)

Google Sheets bloquea por seguridad (CORS) la lectura del CSV si abrís `index.html` directamente como archivo local (`file://`). Para probar tu planilla en vivo en tu PC:

- Hacé doble clic en **`abrir-local.bat`** (abre la web automáticamente en `http://localhost:8080/` sin instalar nada).

---

## Despliegue gratuito

Al ser 100% estática (sin build ni backend), podés subirla en segundos:

- **GitHub Pages:** subí el repositorio a GitHub → *Settings → Pages* → Branch `main` / folder `/ (root)`.
- **Netlify:** arrastrá la carpeta del proyecto a [app.netlify.com/drop](https://app.netlify.com/drop) o conectá el repositorio de GitHub.
