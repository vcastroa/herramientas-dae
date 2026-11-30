# Historial de versiones

Cada actualización del sitio sube el número de versión (`SITIO.version` en `herramientas/registro.js`) y se anota aquí, de la más nueva a la más antigua. Se ve en el pie del menú lateral y en *Acerca de*.

## v0.03 · 30 nov 2026

**Generador de logos rediseñado**
- Una sola versión base por logo. La herramienta genera las versiones color, blanco y negro, y los fondos sin fondo, blanco, negro y verde Santo Tomás.
- Galería organizada en Institucionales (ST, UST, IP, CFT, IP-CFT, en vertical y horizontal), DAE y PBSM.
- Las combinaciones prohibidas o invisibles según el brandbook quedan bloqueadas, y se explica por qué.
- La versión blanca de los logos institucionales usa el isotipo calado oficial, como exige el brandbook.
- El área autónoma del manual se aplica siempre, sin opción de cambiarla.
- Descarga en PNG y JPG (500, 1000 o 2000 px), PDF vectorial a tamaño estándar para presentaciones (100 mm de alto en verticales, 150 mm de ancho en horizontales) y SVG.
- PBSM: solo a color, sin fondo o con fondo blanco. El PDF lleva la imagen, porque el logo no es vectorial.
- Las librerías de PDF (jsPDF y svg2pdf.js) se incluyen en `nucleo/vendor/`, así que no dependen de internet.

**Otros cambios**
- Se retira la herramienta *Guía de marca*.
- Se reemplazan los 30 logos anteriores por 22 archivos base en `marca/logos/`.
- La versión del sitio aparece en el pie del menú.
- Las opciones deshabilitadas se ven tachadas en todos los controles.

## v0.02

- Paleta propia de la interfaz (beige y marino) con tema claro y oscuro, y acentos de categoría en vino y oliva.
- Marca real del brandbook 2020: colores por institución, áreas y facultades.
- Logos oficiales en SVG, generador de logos y guía de marca.

## v0.01

- Carcasa del sitio: menú, buscador, inicio con zona de carga, registro modular de herramientas.
- Calculadora de días compensatorios de los TVV (prototipo), generador de paletas y logos provisionales.
