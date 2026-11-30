// Generador de paletas: escala tonal, armonías y paleta categórica para gráficos.
// Trabaja en OKLCH para que los pasos se vean parejos; el color de marca se conserva exacto.
import { hexAOklch, oklchAHex, contraste, tintaSobre, normalizarHex, rgbTexto } from '../../../nucleo/color.js';
import { el, icono, copiar, descargar, segmentado, pasoNumerico, grupo, slug } from '../../../nucleo/ui.js';

const PASOS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LUZ = [0.975, 0.94, 0.88, 0.8, 0.71, 0.62, 0.53, 0.45, 0.37, 0.29, 0.22];
const CROMA = [0.12, 0.25, 0.5, 0.75, 0.92, 1, 0.95, 0.85, 0.72, 0.6, 0.5];

const ARMONIAS = {
  complementaria: { nombre: 'Complementaria', giros: [0, 180] },
  analoga: { nombre: 'Análoga', giros: [-30, 0, 30] },
  triadica: { nombre: 'Triádica', giros: [0, 120, 240] },
  dividida: { nombre: 'Dividida', giros: [0, 150, 210] },
  tetradica: { nombre: 'Tetrádica', giros: [0, 90, 180, 270] },
};

export function montar(raiz, ctx) {
  const estilos = el('link', { rel: 'stylesheet', href: ctx.local('estilos.css') });
  document.head.append(estilos);

  const colores = (ctx.marca.colores || []).filter((c) => normalizarHex(c.hex));
  const s = {
    hex: normalizarHex(colores[0]?.hex) || '#1f6f78',
    nombre: colores[0]?.id || 'primario',
    modo: 'escala',
    armonia: 'complementaria',
    n: 6,
  };

  // ------------------------------------------------ generación
  function generar() {
    const { l, c, h } = hexAOklch(s.hex);
    const base = slug(s.nombre);
    if (s.modo === 'escala') {
      let cercano = 0;
      LUZ.forEach((L, i) => { if (Math.abs(L - l) < Math.abs(LUZ[cercano] - l)) cercano = i; });
      return PASOS.map((p, i) => ({
        nombre: `${base}-${p}`,
        etiqueta: String(p),
        hex: i === cercano ? s.hex : oklchAHex(LUZ[i], c * CROMA[i], h),
        esBase: i === cercano,
      }));
    }
    if (s.modo === 'armonia') {
      return ARMONIAS[s.armonia].giros.map((g) => ({
        nombre: g === 0 ? base : `${base}-${g < 0 ? 'm' : ''}${Math.abs(g)}`,
        etiqueta: g === 0 ? 'base' : `${g > 0 ? '+' : '−'}${Math.abs(g)}°`,
        hex: g === 0 ? s.hex : oklchAHex(l, c, h + g),
        esBase: g === 0,
      }));
    }
    // Categórica para gráficos: luz y croma parejos, tonos repartidos desde el color de marca.
    const L = Math.min(Math.max(l, 0.52), 0.68);
    const C = Math.max(Math.min(c, 0.15), 0.09);
    return Array.from({ length: s.n }, (_, i) => ({
      nombre: `${base}-graf-${i + 1}`,
      etiqueta: `serie ${i + 1}`,
      hex: i === 0 ? s.hex : oklchAHex(L, C, h + (360 / s.n) * i),
      esBase: i === 0,
    }));
  }

  // ------------------------------------------------ interfaz
  const muestras = el('div', { class: 'pal-muestras' });
  const vistaPrevia = el('div', { class: 'pal-previa' });
  const opcionesModo = el('div', { class: 'columna' });
  const entradaColor = el('input', { type: 'color', class: 'campo', value: s.hex, 'aria-label': 'Elegir color' });
  const entradaHex = el('input', { type: 'text', class: 'campo mono', value: s.hex, maxlength: 7, 'aria-label': 'Código HEX', spellcheck: 'false' });
  const entradaNombre = el('input', { type: 'text', class: 'campo', value: s.nombre, 'aria-label': 'Nombre de la paleta' });

  const chips = el('div', { class: 'pal-chips' },
    colores.map((col) => el('button', {
      type: 'button', class: 'pal-chip', title: col.uso || col.nombre,
      onclick: () => { fijarColor(col.hex, col.id); },
    }, el('i', { style: { background: col.hex } }), col.nombre)));

  function fijarColor(hex, nombre) {
    const v = normalizarHex(hex);
    if (!v) return;
    s.hex = v;
    entradaColor.value = v;
    entradaHex.value = v;
    if (nombre) { s.nombre = nombre; entradaNombre.value = nombre; }
    pintar();
  }
  entradaColor.addEventListener('input', () => fijarColor(entradaColor.value));
  entradaHex.addEventListener('input', () => { if (normalizarHex(entradaHex.value)) fijarColor(entradaHex.value); });
  entradaHex.addEventListener('blur', () => { entradaHex.value = s.hex; });
  entradaNombre.addEventListener('input', () => { s.nombre = entradaNombre.value || 'color'; pintar(); });

  function pintarOpcionesModo() {
    opcionesModo.replaceChildren();
    if (s.modo === 'armonia') {
      opcionesModo.append(segmentado(
        Object.entries(ARMONIAS).map(([valor, a]) => ({ valor, etiqueta: a.nombre })),
        s.armonia, (v) => { s.armonia = v; pintar(); }, { columnas: 2, etiqueta: 'Tipo de armonía' }));
    } else if (s.modo === 'graficos') {
      opcionesModo.append(
        el('div', { class: 'grupo-ayuda' }, 'Cantidad de series'),
        pasoNumerico(s.n, { min: 2, max: 10 }, (v) => { s.n = v; pintar(); }));
    } else {
      opcionesModo.append(el('p', { class: 'grupo-ayuda' }, 'Once tonos de claro a oscuro. El color elegido queda exacto en el paso más cercano a su luminosidad.'));
    }
  }

  const panel = el('aside', { class: 'herr-panel' },
    grupo('Color base',
      colores.length ? chips : null,
      el('div', { class: 'fila' }, entradaColor, entradaHex),
      el('label', { class: 'columna' }, el('span', { class: 'grupo-ayuda' }, 'Nombre (para variables y archivos)'), entradaNombre)),
    grupo('Tipo de paleta',
      segmentado([
        { valor: 'escala', etiqueta: 'Escala' },
        { valor: 'armonia', etiqueta: 'Armonía' },
        { valor: 'graficos', etiqueta: 'Gráficos' },
      ], s.modo, (v) => { s.modo = v; pintarOpcionesModo(); pintar(); }, { etiqueta: 'Tipo de paleta' }),
      opcionesModo),
    grupo('Exportar',
      el('div', { class: 'pal-exportar' },
        el('button', { type: 'button', class: 'btn btn-chico', onclick: () => copiar(lista().map((c) => c.hex).join('\n'), 'Códigos HEX copiados') }, icono('copiar', 14), 'HEX'),
        el('button', { type: 'button', class: 'btn btn-chico', onclick: () => copiar(lista().map((c) => `${c.nombre}: ${rgbTexto(c.hex)}`).join('\n'), 'Valores RGB copiados') }, icono('copiar', 14), 'RGB'),
        el('button', { type: 'button', class: 'btn btn-chico', onclick: () => copiar(css(), 'Variables CSS copiadas') }, icono('copiar', 14), 'CSS'),
        el('button', { type: 'button', class: 'btn btn-chico', onclick: () => descargar(`paleta-${slug(s.nombre)}.json`, json(), 'application/json') }, icono('descargar', 14), 'JSON'),
        el('button', { type: 'button', class: 'btn btn-chico btn-primario', onclick: descargarPng }, icono('descargar', 14), 'PNG')),
      el('p', { class: 'grupo-ayuda' }, 'RGB sirve para PowerPoint: Más colores → Personalizado.')),
    ctx.marca.nota ? el('p', { class: 'pal-nota' }, ctx.marca.nota) : null);

  const trabajo = el('section', { class: 'herr-trabajo' },
    el('p', { class: 'grupo-ayuda' }, 'Haz clic en un color para copiar su código.'),
    muestras,
    el('div', { class: 'grupo' }, el('div', { class: 'grupo-titulo' }, 'Vista previa'), vistaPrevia));

  raiz.append(el('div', { class: 'herr' }, trabajo, panel));

  // ------------------------------------------------ pintar
  let actual = [];
  const lista = () => actual;

  function insigniaContraste(hex, fondo, etiqueta) {
    const r = contraste(hex, fondo);
    const nivel = r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'AA+' : '—';
    return el('span', { class: 'pal-ct' + (r >= 4.5 ? ' ok' : ''), title: `Contraste con ${etiqueta.toLowerCase()}: ${r.toFixed(2)}:1 (AA+ = solo texto grande)` },
      el('i', { style: { background: fondo } }), r.toFixed(1).replace('.', ','), el('b', {}, nivel));
  }

  function pintar() {
    actual = generar();
    muestras.dataset.modo = s.modo;
    muestras.replaceChildren(...actual.map((c) =>
      el('button', {
        type: 'button', class: 'pal-muestra' + (c.esBase ? ' base' : ''),
        style: { '--c': c.hex, '--t': tintaSobre(c.hex) },
        onclick: () => copiar(c.hex, `${c.hex} copiado`),
        'aria-label': `${c.nombre} ${c.hex}, copiar`,
      },
      el('span', { class: 'pal-color' },
        el('span', { class: 'pal-etiqueta' }, c.etiqueta),
        c.esBase ? el('span', { class: 'pal-base' }, 'base') : null),
      el('span', { class: 'pal-info' },
        el('span', { class: 'mono pal-hex' }, c.hex.toUpperCase()),
        el('span', { class: 'mono pal-rgb' }, rgbTexto(c.hex)),
        el('span', { class: 'pal-cts' }, insigniaContraste(c.hex, '#ffffff', 'Blanco'), insigniaContraste(c.hex, '#111111', 'Negro'))))));
    pintarVistaPrevia();
  }

  function pintarVistaPrevia() {
    vistaPrevia.replaceChildren();
    if (s.modo === 'escala') {
      const k = (p) => actual[PASOS.indexOf(p)].hex;
      vistaPrevia.append(el('div', { class: 'pal-demo', style: { background: k(50), color: k(900), borderColor: k(200) } },
        el('span', { class: 'pal-demo-insignia', style: { background: k(100), color: k(700) } }, 'Convocatoria abierta'),
        el('strong', { style: { color: k(800) } }, 'Trabajos Voluntarios de Verano'),
        el('span', { style: { color: k(700) } }, 'Así se ven fondos, textos y botones con esta escala.'),
        el('span', { class: 'pal-demo-boton', style: { background: k(600), color: tintaSobre(k(600)) } }, 'Inscribirme')));
    } else if (s.modo === 'graficos') {
      const valores = actual.map((_, i) => 40 + ((i * 37) % 55));
      vistaPrevia.append(el('div', { class: 'pal-barras' },
        actual.map((c, i) => el('div', { class: 'pal-barra' },
          el('i', { style: { height: valores[i] + '%', background: c.hex } }),
          el('span', { class: 'mono' }, `S${i + 1}`)))));
    } else {
      vistaPrevia.append(el('div', { class: 'pal-bloques' },
        actual.map((c, i) => el('div', { style: { background: c.hex, color: tintaSobre(c.hex), flex: i === 0 ? 3 : 2 } }, c.etiqueta))));
    }
  }

  // ------------------------------------------------ exportar
  const css = () => `:root {\n${actual.map((c) => `  --${c.nombre}: ${c.hex};`).join('\n')}\n}\n`;
  const json = () => JSON.stringify(actual.map((c) => {
    const o = hexAOklch(c.hex);
    return { nombre: c.nombre, hex: c.hex, rgb: rgbTexto(c.hex), oklch: [+o.l.toFixed(3), +o.c.toFixed(3), +o.h.toFixed(1)] };
  }), null, 2);

  async function descargarPng() {
    await document.fonts?.ready;
    const ancho = 170, alto = 230, pie = 70, margen = 24;
    const lienzo = document.createElement('canvas');
    const escala = 2;
    lienzo.width = (margen * 2 + ancho * actual.length) * escala;
    lienzo.height = (margen * 2 + alto + pie) * escala;
    const g = lienzo.getContext('2d');
    g.scale(escala, escala);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, lienzo.width, lienzo.height);
    actual.forEach((c, i) => {
      const x = margen + i * ancho;
      g.fillStyle = c.hex;
      g.fillRect(x, margen, ancho, alto);
      g.fillStyle = tintaSobre(c.hex);
      g.font = '500 14px "IBM Plex Sans", "Segoe UI", sans-serif';
      g.fillText(c.etiqueta, x + 12, margen + 24);
      g.fillStyle = '#1a2125';
      g.font = '500 15px "IBM Plex Mono", Consolas, monospace';
      g.fillText(c.hex.toUpperCase(), x + 2, margen + alto + 26);
      g.fillStyle = '#5d686c';
      g.font = '12px "IBM Plex Mono", Consolas, monospace';
      g.fillText(rgbTexto(c.hex), x + 2, margen + alto + 46);
    });
    lienzo.toBlob((b) => descargar(`paleta-${slug(s.nombre)}.png`, b), 'image/png');
  }

  pintarOpcionesModo();
  pintar();
  return () => estilos.remove();
}
