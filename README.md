# dae.bot · Herramientas DAE

Vitrina web de herramientas de la DAE Nacional (Santo Tomás): reportes desde Excel, presupuesto, marca y calculadoras.
Es un sitio estático: no necesita servidor, base de datos ni instalación. **Todo se procesa en el navegador de quien lo usa**, así que ningún archivo sale de su computador.

## Cómo está armado

```
index.html                 Carcasa: menú, buscador, inicio
estilos/base.css           Estilos compartidos (colores, botones, diseño de herramienta)
nucleo/
  app.js                   Enrutador, menú, búsqueda, carga de herramientas
  ui.js                    Ayudas de interfaz: el(), íconos, copiar, descargar, controles
  color.js                 Conversión de color (OKLCH) y contraste WCAG
  marca.js                 Lee marca/marca.json
  vendor/                  Librerías externas incluidas (jsPDF, svg2pdf.js) para generar PDF
marca/
  marca.json               Colores institucionales (brandbook 2020) y configuración de logos
  logos/                   Un archivo base por logo (SVG vectorial; PBSM en PNG) + calados oficiales
herramientas/
  registro.js              Lista de herramientas y categorías  ← se edita al agregar una
  <categoría>/<id>/        Una carpeta por herramienta, con su manifiesto.js
CHANGELOG.md               Historial de versiones del sitio
docs/
  AGREGAR-HERRAMIENTA.md   Guía paso a paso para sumar herramientas
  ACTUALIZAR-EN-GITHUB.md  Cómo subir versiones nuevas o hacer cambios chicos
```

Hay dos tipos de herramienta:

- **`html`**: un archivo HTML autocontenido que se muestra embebido. Sirve para traer rápido una herramienta que ya existe (la calculadora de días compensatorios es así).
- **`modulo`**: un módulo JavaScript que usa el núcleo compartido (marca, controles, exportadores) y sigue el diseño estándar de la carcasa, con el área de trabajo a la izquierda y el panel de opciones a la derecha.

## Probar en local

Los módulos JavaScript no funcionan abriendo `index.html` con doble clic. Hay que levantar un servidor local desde la carpeta del proyecto:

```
python -m http.server 8000
```

y abrir <http://localhost:8000>.

## Publicar en GitHub Pages

1. Crear el repositorio, idealmente en una cuenta u organización **institucional** y no personal, y subir estos archivos.
2. En *Settings → Pages*, elegir *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
3. El sitio queda en `https://<cuenta>.github.io/<repositorio>/`.

El sitio lleva `noindex` para que no aparezca en buscadores, pero cualquiera con el enlace puede verlo. No subas al repositorio planillas con datos personales.

## Tareas de mantención frecuentes

| Quiero… | Edito… |
|---|---|
| Cambiar los colores de la interfaz del sitio | `estilos/base.css` (bloques `data-tema="claro"` y `"oscuro"`) |
| Corregir un color institucional, de área o de facultad | `marca/marca.json` → `instituciones` |
| Agregar o reemplazar un logo | Copio el archivo base a `marca/logos/` y lo agrego a `logos.lista` en `marca/marca.json` |
| Publicar una versión nueva | Subo `SITIO.version` en `herramientas/registro.js` y anoto los cambios en `CHANGELOG.md` |
| Agregar una herramienta | `herramientas/<categoría>/<id>/` + una línea en `herramientas/registro.js` |
| Destacar una herramienta en el inicio | `DESTACADAS` en `herramientas/registro.js` |
| Cambiar el color de una categoría | `color` (1, 2 o 3) en `CATEGORIAS` de `herramientas/registro.js` |

Cómo publicar estos cambios: `docs/ACTUALIZAR-EN-GITHUB.md`.

### Formato de un logo en `marca.json`

Los logos viven en `logos.lista`. Cada uno tiene **un archivo base** por orientación, y la herramienta genera el resto:

```json
{ "id": "ust", "grupo": "institucionales", "nombre": "Universidad Santo Tomás", "sigla": "UST", "tipo": "vector",
  "orientaciones": {
    "vertical":   { "base": "marca/logos/ust-vertical.svg",   "calado": "marca/logos/ust-vertical-calado.svg",   "modulo": 0.17 },
    "horizontal": { "base": "marca/logos/ust-horizontal.svg", "calado": "marca/logos/ust-horizontal-calado.svg", "modulo": 0.30 } } }
```

- `grupo`: `institucionales`, `dae` o `pbsm` (los grupos se definen en `logos.grupos`).
- `tipo`: `vector` (SVG; permite blanco, negro, PDF vectorial y SVG) o `imagen` (PNG; solo lo que indiquen `versiones` y `fondos`).
- `calado`: opcional. Si existe, la versión blanca usa ese archivo. Los institucionales lo necesitan porque el brandbook exige un isotipo calado propio. Si no existe, el blanco se obtiene recoloreando la base, como en el DAE.
- `modulo`: área autónoma como fracción de la altura del logo (altura aproximada de la S del logotipo).
- Las combinaciones permitidas de versión y fondo están en `logos.permitidos`, y el tamaño del PDF en `logos.pdf`.

Los SVG se obtuvieron de los PDF vectoriales oficiales (*Logos base*): no fueron redibujados.
