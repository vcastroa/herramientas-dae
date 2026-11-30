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
  marca.js                 Lee marca/marca.json y aplica el color primario al sitio
marca/
  marca.json               ÚNICA fuente de colores, tipografías, logos y normas
  logos/                   Archivos de logo (SVG o PNG)
herramientas/
  registro.js              Lista de herramientas y categorías  ← se edita al agregar una
  <categoría>/<id>/        Una carpeta por herramienta, con su manifiesto.js
docs/
  AGREGAR-HERRAMIENTA.md   Guía paso a paso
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
| Cambiar colores o normas de marca | `marca/marca.json` |
| Agregar o reemplazar un logo | Copio el archivo a `marca/logos/` y lo agrego a `logos` en `marca/marca.json` |
| Agregar una herramienta | `herramientas/<categoría>/<id>/` + una línea en `herramientas/registro.js` |
| Destacar una herramienta en el inicio | `DESTACADAS` en `herramientas/registro.js` |
| Cambiar el contacto del sitio | `SITIO.contacto` en `herramientas/registro.js` |

Todo esto se puede editar desde la web de GitHub (ícono del lápiz), sin instalar nada. Pages publica los cambios en uno o dos minutos.
