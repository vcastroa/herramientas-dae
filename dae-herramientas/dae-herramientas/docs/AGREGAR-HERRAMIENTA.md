# Cómo agregar una herramienta

## Opción A: traer un HTML que ya existe (tipo `html`)

Es la forma más rápida. Sirve para cualquier herramienta que funcione como un solo archivo `.html`.

1. Crea la carpeta `herramientas/<categoría>/<id>/`, por ejemplo `herramientas/calculadoras/viaticos/`.
2. Copia ahí el HTML con el nombre `index.html`.
3. Crea `manifiesto.js` en la misma carpeta:

```js
export default {
  id: 'viaticos',                 // único, en minúsculas, sin espacios; se usa en la URL
  nombre: 'Calculadora de viáticos',
  descripcion: 'Una línea que explique para qué sirve.',
  categoria: 'calculadoras',      // reportes | presupuesto | marca | calculadoras
  icono: 'calculadora',           // ver lista de íconos en nucleo/ui.js
  etiquetas: ['viaje', 'gastos'], // palabras extra para el buscador
  estado: 'prototipo',            // opcional: aparece como insignia
  tipo: 'html',
  archivo: 'index.html',
  responsable: 'Nombre',
  actualizado: 'AAAA-MM-DD',
};
```

4. Agrega la ruta en `herramientas/registro.js`:

```js
export const HERRAMIENTAS = [
  ...
  'calculadoras/viaticos',
];
```

Con eso aparece en el menú, en el inicio y en el buscador.

**Tema claro u oscuro:** la carcasa le pone `data-theme="light"` o `data-theme="dark"` al `<html>` de la herramienta embebida. Si el HTML define sus colores con `:root[data-theme="dark"]`, sigue el tema del sitio solo.

## Opción B: herramienta nativa (tipo `modulo`)

Úsala cuando la herramienta deba reutilizar la marca, los controles o los exportadores comunes.

`manifiesto.js` queda igual, pero con `tipo: 'modulo'` y `modulo: 'herramienta.js'`.

`herramienta.js` exporta una función `montar`:

```js
import { el, grupo, segmentado, descargar } from '../../../nucleo/ui.js';

export function montar(raiz, ctx) {
  // ctx.marca        → contenido de marca/marca.json
  // ctx.archivo      → archivo soltado en el inicio (si la herramienta lo acepta), o null
  // ctx.recurso(r)   → URL de un recurso relativo a la raíz del sitio (ej. 'marca/logos/x.svg')
  // ctx.local(r)     → URL de un recurso dentro de la carpeta de la herramienta

  const trabajo = el('section', { class: 'herr-trabajo' }, 'Resultado aquí');
  const panel = el('aside', { class: 'herr-panel' }, grupo('Opciones', /* controles */));
  raiz.append(el('div', { class: 'herr' }, trabajo, panel));

  return () => { /* opcional: limpieza al salir de la herramienta */ };
}
```

Estilos propios: crea `estilos.css` en la carpeta y cárgalo al montar (los ejemplos de `marca/paletas` y `marca/logos` lo hacen así). Usa prefijos en las clases, por ejemplo `.pal-` o `.logo-`, para no chocar con otras herramientas.

## Herramientas que reciben archivos

Agrega al manifiesto `acepta: ['.xlsx']`. Cuando alguien suelte un archivo con esa extensión en el inicio, la carcasa abre la herramienta y se lo entrega en `ctx.archivo`. Si varias herramientas aceptan la misma extensión, le pregunta al usuario cuál abrir.

Recomendaciones para reportes desde Excel:

- Deja en la carpeta de la herramienta una **plantilla de ejemplo** descargable con el formato exacto que se espera.
- **Valida antes de procesar** y explica el error en lenguaje simple. Por ejemplo: «Falta la columna *Sede* en la hoja *Datos*».
- Saca a un `parametros.json` lo que cambia cada año (metas, sedes, montos, tramos), para no tener que tocar el código.

## Lista de verificación antes de publicar

- [ ] Se abre desde el menú y desde el buscador.
- [ ] Funciona en tema claro y oscuro.
- [ ] Funciona en una pantalla angosta.
- [ ] No envía datos a ningún servidor externo.
- [ ] El manifiesto tiene `responsable` y `actualizado`.
