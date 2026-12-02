# AGENTS.md — ALKLA | Catálogo Estático de Zapatillas (WhatsApp + Google Sheets)

## 1. Reglas de Ejecución y Autonomía Total
- **Modo Desatendido:** Ejecuta todos los pasos de creación de archivos, estructura de carpetas, pruebas locales y operaciones de Git de forma continua. **NO solicites confirmación ni esperes aprobación entre tareas.**
- **Flujo de Git:** Trabaja directamente en el repositorio actual. Realiza commits atómicos y claros en español a medida que completas cada parte (`feat: estructura html y branding ALKLA`, `feat: conexion con google sheets y parser drive`, `feat: selector de talles y redireccion whatsapp`).
- **Toma de Decisiones:** Ante cualquier detalle menor de diseño o implementación, elige la alternativa más limpia, rápida y moderna sin detener la ejecución.  

---

## 2. Identidad de Marca (Branding)
- **Nombre de la tienda:** **ALKLA** (bajada opcional: *Urbano*).
- **Logo oficial:** Ubicado en `assets/logo.png` (escudo circular negro y dorado).
  - Mostrar el logo en el `<header>` junto al nombre **ALKLA**.
  - Configurar `assets/logo.png` también como `<link rel="icon">` (favicon) de la página.
- **Paleta de colores:** Inspirada en la estructura limpia y minimalista de `https://www.milrahperfumes.com/`, combinada con la identidad del logo:
  - Fondo principal claro/limpio (`#FFFFFF` / `#F8F8F8`) para que destaquen las fotos de las zapatillas.
  - Header, botones principales (`CONSULTAR`) y acentos en **negro profundo (`#0F0F0F`)** con detalles/bordes sutiles en **dorado/bronce (`#C5A059`)** haciendo juego con el escudo.

---

## 3. Stack Tecnológico
- **Arquitectura:** Web estática 100% client-side, sin backend ni procesos de build complejos, lista para desplegar en Netlify o GitHub Pages.
- **Lenguajes:** HTML5 semántico, CSS3 moderno (Grid, Flexbox, Variables CSS) y JavaScript Vanilla (ES6+ modular).

---

## 4. Diseño Visual y UX/UI
- **Referencia estética:** Estructura visual, tipografía moderna, espaciado y grilla de productos limpia inspirada en `https://www.milrahperfumes.com/`.
- **Mobile-First:** Optimizado principalmente para celulares (donde el cliente abrirá WhatsApp), manteniendo una grilla impecable en escritorio.
- **Componentes principales:**
  1. **Header:** Logo circular (`assets/logo.png`) + nombre **ALKLA**, barra de búsqueda instantánea por modelo y selector rápido para filtrar por **Talle** o **Color**.
  2. **Grilla de Zapatillas:** Tarjetas limpias con imagen cuadrada/vertical uniforme, nombre del modelo, variantes de color disponibles y botón para ver detalles / elegir talle.
  3. **Modal / Vista de Producto:** Al hacer clic en una zapatilla:
     - Muestra la imagen ampliada (cambiando dinámicamente si el usuario selecciona otro color del mismo modelo).
     - Selector de **Color** (botones o muestras visuales).
     - Selector de **Talle** (cuadrícula de botones tipo píldora; solo los talles cargados en la planilla son seleccionables).
     - Botón principal de acción: **`CONSULTAR`**.
     - Validación: Si presiona `CONSULTAR` sin elegir un talle, resaltar el selector de talles con un aviso claro.

---

## 5. Conexión con Google Sheets y Google Drive
- **Fuente de datos:** La web leerá una Hoja de Cálculo de Google publicada en la web en formato CSV (`.../pub?output=csv`).
- **Columnas de la planilla:**
  - `modelo` (ej. `Nike Air Max TL 2.5`)
  - `color` (ej. `Negro / Dorado`)
  - `talles` (ej. `38, 39, 40, 41, 42`)
  - `imagen` (link de Google Drive o URL directa de imagen)
  - `activo` (opcional: `SI` / `NO` para mostrar u ocultar productos)
- **Conversión automática de imágenes de Drive:** Implementar una función helper que detecte si el enlace en `imagen` es un link estándar de compartir de Google Drive (`drive.google.com/file/d/ID/...` o `open?id=ID`) y lo transforme automáticamente a `https://lh3.googleusercontent.com/d/{ID}` para que renderice directo en etiquetas `<img>`.
- **Agrupación inteligente:** Si varias filas tienen exactamente el mismo `modelo` pero distinto `color`, agruparlas en una sola tarjeta que permita alternar entre sus colores y fotos dentro del modal.
- **Fallback y Estados:**
  - Incluir un dataset de prueba (4-6 zapatillas reales de ejemplo) que se cargue automáticamente si `SHEET_CSV_URL` en `js/config.js` todavía tiene el valor por defecto.
  - Mostrar un skeleton loader minimalista mientras se descarga el CSV.
  - Agregar `onerror` en las etiquetas `<img>` con un fallback elegante por si falla la carga de alguna foto.

---

## 6. Integración con WhatsApp
Al hacer clic en **`CONSULTAR`** con modelo, color y talle elegidos:
1. Generar el texto codificado con `encodeURIComponent()`:
   ```text
   Hola ALKLA! Te consulto por disponibilidad de esta zapatilla:
   - Modelo: {MODELO}
   - Color: {COLOR}
   - Talle: {TALLE}