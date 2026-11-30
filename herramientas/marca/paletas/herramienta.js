// Generador de paletas v2 (v0.04)
// Cinco marcas (ST paraguas, UST, IP, CFT, Experiencia Tomasina) × cuatro tipos de paleta:
//   estricta  → solo colores oficiales
//   libre     → colores oficiales con variaciones de luz y saturación (el tono se mantiene)
//   inspirada → tonos nuevos con reglas de armonía, con la luz y saturación promedio de la marca
//   continua  → transición entre dos colores oficiales
// Con candados, origen de cada color, historial, vista previa 60-20-15-5, revisión de daltonismo,
// enlace compartible y exportación. Todos los datos salen de marca/marca.json.
import {
  hexAOklch, oklchAHex, hexAOklab, oklabAHex, contraste, tintaSobre, normalizarHex, rgbTexto,
  distancia, simularDaltonismo, luminancia,
} from '../../../nucleo/color.js';
import { el, icono, copiar, descargar, segmentado, pasoNumerico, grupo, slug, toast } from '../../../nucleo/ui.js';

const TIPOS = [
  { valor: 'estricta', etiqueta: 'Estricta', desc: 'Solo colores oficiales del manual, sin modificar.' },
  { valor: 'libre', etiqueta: 'Libre', desc: 'Colores del manual con variaciones de luz y saturación. El tono se mantiene.' },
  { valor: 'inspirada', etiqueta: 'Inspirada', desc: 'Suma tonos nuevos con reglas de armonía, con la luz y saturación promedio de la marca.' },
  { valor: 'continua', etiqueta: 'Continua', desc: 'Transición entre dos colores oficiales.' },
];
const INTENSIDAD = { suave: 0.07, media: 0.14, amplia: 0.24 };
const REGLAS = {
  oro: { etiqueta: 'Ángulo de oro', giro: (i) => i * 137.508 },
  complementaria: { etiqueta: 'Complementaria', giro: (i) => (i % 2 ? 180 : 0) },
  analoga: { etiqueta: 'Análoga', giro: (i) => [-30, 0, 30, -60, 60][i % 5] },
  triadica: { etiqueta: 'Triádica', giro: (i) => [0, 120, 240][i % 3] },
};
const VARIANTES = [
  { valor: 'ab', etiqueta: 'A → B' },
  { valor: 'claro', etiqueta: 'A → claro' },
  { valor: 'oscuro', etiqueta: 'A → oscuro' },
  { valor: 'divergente', etiqueta: 'Divergente A → neutro → B' },
];
const MIN = 3, MAX = 10, HISTORIAL = 10;

export function montar(raiz, ctx) {
  const estilos = el('link', { rel: 'stylesheet', href: ctx.local('estilos.css') });
  document.head.append(estilos);

  const marca = ctx.marca;
  const conf = marca.paletas || { marcas: [] };
  const ANCLA = normalizarHex(conf.ancla) || '#284639';
  const PROP = conf.proporciones || { 4: [60, 20, 15, 5], 3: [60, 30, 10] };

  // ------------------------------------------------ colores por marca
  const unicos = (lista) => {
    const m = new Map();
    lista.forEach((c) => { const h = normalizarHex(c.hex); if (h && !m.has(h)) m.set(h, { ...c, hex: h }); });
    return [...m.values()];
  };
  const MARCAS = Object.fromEntries((conf.marcas || []).map((m) => {
    const ins = m.instituciones.map((id) => marca.instituciones.find((i) => i.id === id)).filter(Boolean);
    return [m.id, {
      ...m,
      base: unicos(ins.flatMap((i) => [...(i.corporativos || []), ...(i.complementarios || [])])),
      extra: unicos(ins.flatMap((i) => i.areas || [])),
    }];
  }));
  if (!Object.keys(MARCAS).length) {
    raiz.append(el('div', { class: 'texto' }, el('div', { class: 'vacio' }, 'No hay paletas configuradas en marca/marca.json.')));
    return () => estilos.remove();
  }

  // ------------------------------------------------ estado (con lo que traiga el enlace)
  const p = ctx.parametros || new URLSearchParams();
  const s = {
    marca: MARCAS[p.get('m')] ? p.get('m') : 'ust',
    tipo: TIPOS.some((t) => t.valor === p.get('t')) ? p.get('t') : 'estricta',
    n: 5, extra: p.get('x') === '1', intensidad: 'media', regla: 'oro',
    a: 0, b: 1, variante: 'ab',
    cols: [], historial: [], comp: 'bauhaus', giro: 0,
  };
  const M = () => MARCAS[s.marca];
  const pool = () => (s.extra ? unicos([...M().base, ...M().extra]) : M().base);
  const maximo = () => (s.tipo === 'estricta' ? Math.min(MAX, pool().length) : MAX);

  // ------------------------------------------------ origen de cada color
  const oficial = (c) => ({
    hex: c.hex, origen: c.muestreado ? 'muestreado' : 'oficial',
    detalle: c.muestreado ? 'Muestreado del manual' : c.pantone ? `Oficial · Pantone ${c.pantone}` : `Oficial · ${c.nombre}`,
    nombre: c.nombre,
  });
  const buscar = (hex) => unicos([...M().base, ...M().extra]).find((c) => c.hex === hex);
  const desdeHex = (hex) => { const c = buscar(hex); return c ? oficial(c) : { hex, origen: 'compartido', detalle: 'De un enlace compartido' }; };

  // ------------------------------------------------ generación
  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const mezclar = (lista) => [...lista].sort(() => Math.random() - 0.5);
  const separado = (hex, lista, min) => lista.every((c) => distancia(hex, c.hex) >= min);

  function generar() {
    s.n = Math.min(Math.max(s.n, MIN), maximo());
    let cols;
    if (s.tipo === 'continua') cols = continua();
    else {
      cols = s.cols.filter((c) => c.fijo).slice(0, s.n);
      if (s.tipo === 'estricta') estricta(cols);
      else if (s.tipo === 'libre') libre(cols);
      else inspirada(cols);
    }
    s.cols = cols;
    s.historial = [cols.map((c) => ({ ...c })), ...s.historial].slice(0, HISTORIAL);
    pintar();
  }

  function estricta(cols) {
    const resto = mezclar(pool().filter((c) => !cols.some((x) => x.hex === c.hex)));
    while (cols.length < s.n && resto.length) cols.push(oficial(resto.pop()));
  }

  function libre(cols) {
    const amp = INTENSIDAD[s.intensidad];
    for (let intento = 0; cols.length < s.n && intento < 600; intento++) {
      const base = azar(pool());
      const { l, c, h } = hexAOklch(base.hex);
      const hex = oklchAHex(l + (Math.random() * 2 - 1) * amp, c * (1 + (Math.random() * 2 - 1) * amp * 2.5), h);
      if (separado(hex, cols, intento < 400 ? 0.07 : 0.04)) {
        cols.push({ hex, origen: 'variacion', detalle: `Variación de ${base.pantone ? base.pantone : base.nombre}` });
      }
    }
  }

  function inspirada(cols) {
    const base = pool().map((c) => hexAOklch(c.hex));
    const mL = base.reduce((a, x) => a + x.l, 0) / base.length;
    const mC = Math.max(base.reduce((a, x) => a + x.c, 0) / base.length, 0.06);
    const conTono = pool().filter((c) => hexAOklch(c.hex).c > 0.04);
    const h0 = hexAOklch(azar(conTono.length ? conTono : pool()).hex).h;
    const regla = REGLAS[s.regla];
    for (let i = 1, intento = 0; cols.length < s.n && intento < 500; intento++, i++) {
      const hex = oklchAHex(mL + (Math.random() * 2 - 1) * 0.1, mC * (0.8 + Math.random() * 0.45), h0 + regla.giro(i) + (Math.random() * 2 - 1) * 6);
      if (separado(hex, cols, intento < 350 ? 0.08 : 0.05)) {
        cols.push({ hex, origen: 'generado', detalle: `Generado · ${regla.etiqueta.toLowerCase()}` });
      }
    }
  }

  function continua(sortear = false) {
    const B = M().base;
    if (sortear && B.length > 1) {
      s.a = Math.floor(Math.random() * B.length);
      do { s.b = Math.floor(Math.random() * B.length); } while (s.b === s.a);
    }
    s.a = Math.min(s.a, B.length - 1);
    s.b = Math.min(s.b, B.length - 1);
    const A = hexAOklab(B[s.a].hex);
    let fin = hexAOklab(B[s.b].hex);
    if (s.variante === 'claro') fin = hexAOklab('#F4F2EC');
    if (s.variante === 'oscuro') { const c = hexAOklch(B[s.a].hex); fin = hexAOklab(oklchAHex(0.2, c.c * 0.5, c.h)); }
    const tramos = s.variante === 'divergente' ? [A, hexAOklab('#ECEAE4'), fin] : [A, fin];
    const cols = [];
    for (let k = 0; k < s.n; k++) {
      const t = k / (s.n - 1);
      let x, y, u;
      if (tramos.length === 3) { [x, y, u] = t <= 0.5 ? [tramos[0], tramos[1], t * 2] : [tramos[1], tramos[2], (t - 0.5) * 2]; }
      else { [x, y, u] = [tramos[0], tramos[1], t]; }
      const hex = oklabAHex(...x.map((v, j) => v + (y[j] - v) * u));
      const extremoA = k === 0, extremoB = k === s.n - 1 && (s.variante === 'ab' || s.variante === 'divergente');
      cols.push(extremoA ? oficial(B[s.a]) : extremoB ? oficial(B[s.b]) : { hex, origen: 'transicion', detalle: 'Transición' });
    }
    return cols;
  }

  // ------------------------------------------------ interfaz
  /** replaceChildren que ignora nulos y aplana listas. */
  const poner = (nodo, ...hijos) => nodo.replaceChildren(...hijos.flat(Infinity).filter((h) => h !== null && h !== undefined && h !== false));
  const cabecera = el('div', { class: 'pv-cab' });
  const franja = el('div', { class: 'pv-franja' });
  const controles = el('div', { class: 'pv-controles' });
  const historial = el('div', { class: 'pv-historial' });
  const muestra = el('div', { class: 'pv-muestra' });
  const accesible = el('div', { class: 'pv-accesible' });
  const panel = el('aside', { class: 'herr-panel' });

  raiz.append(el('div', { class: 'herr' },
    el('section', { class: 'herr-trabajo' }, cabecera, franja, controles, historial,
      el('div', { class: 'grupo' }, el('div', { class: 'grupo-titulo' }, 'Vista previa'), muestra),
      accesible),
    panel));

  function pintarCabecera() {
    poner(cabecera,
      el('div', { class: 'pv-selectores' },
        segmentado(Object.values(MARCAS).map((m) => ({ valor: m.id, etiqueta: m.nombre })), s.marca,
          (v) => { s.marca = v; s.cols = []; s.a = 0; s.b = 1; arrancar(); }, { columnas: 5, etiqueta: 'Marca' }),
        segmentado(TIPOS, s.tipo, (v) => {
          const venia = s.tipo;
          s.tipo = v;
          // Al salir de una continua no quedan candados: se vuelve a partir con el ancla.
          if (venia === 'continua' || v === 'continua') arrancar(); else generar();
        }, { columnas: 4, etiqueta: 'Tipo de paleta' })),
      el('p', { class: 'pv-desc' },
        TIPOS.find((t) => t.valor === s.tipo).desc,
        M().descripcion ? ` ${M().descripcion}.` : '',
        el('span', { class: 'mono' }, ` · ${pool().length} colores disponibles`)));
  }

  function insigniaContraste(hex, fondo, etiqueta) {
    const r = contraste(hex, fondo);
    return el('span', { class: 'pv-ct' + (r >= 4.5 ? ' ok' : ''), title: `Texto ${etiqueta.toLowerCase()} sobre este color: ${r.toFixed(2)}:1` },
      el('i', { style: { background: fondo } }), r.toFixed(1).replace('.', ','), r >= 4.5 ? ' AA' : '');
  }

  function pintarFranja() {
    franja.style.setProperty('--n', s.cols.length);
    franja.replaceChildren(...s.cols.map((c, i) =>
      el('div', { class: 'pv-color' + (c.fijo ? ' fijo' : '') },
        el('button', {
          type: 'button', class: 'pv-relleno', style: { background: c.hex, color: tintaSobre(c.hex) },
          'aria-label': `Copiar ${c.hex}`, title: 'Copiar HEX', onclick: () => copiar(c.hex, `${c.hex} copiado`),
        }, el('span', { class: 'mono pv-num' }, String(i + 1))),
        s.tipo !== 'continua'
          ? el('button', {
              type: 'button', class: 'pv-candado', 'aria-pressed': String(!!c.fijo),
              title: c.fijo ? 'Fijo: no cambia al generar' : 'Fijar este color',
              onclick: () => { c.fijo = !c.fijo; pintarFranja(); },
            }, c.fijo ? icono('candado', 14) : el('span', { class: 'pv-abierto' }))
          : null,
        el('div', { class: 'pv-info' },
          el('b', { class: 'mono' }, c.hex.toUpperCase()),
          el('span', { class: 'mono pv-rgb' }, rgbTexto(c.hex)),
          el('span', { class: `pv-origen ${c.origen}`, title: c.detalle }, c.detalle),
          el('span', { class: 'pv-cts' }, insigniaContraste(c.hex, '#ffffff', 'Blanco'), insigniaContraste(c.hex, '#111111', 'Negro'))))));
  }

  function pintarControles() {
    const max = maximo();
    const lleno = s.tipo === 'estricta' && s.n >= pool().length;
    poner(controles,
      el('button', { type: 'button', class: 'btn btn-primario pv-generar', onclick: () => (s.tipo === 'continua' ? generarContinua(true) : generar()) },
        icono('estrella', 16), 'Generar'),
      el('span', { class: 'grupo-ayuda' }, 'o barra espaciadora'),
      el('span', { class: 'pv-espacio' }),
      el('span', { class: 'grupo-titulo' }, 'Colores'),
      pasoNumerico(s.n, { min: MIN, max }, (v) => { s.n = v; generar(); }),
      lleno ? el('p', { class: 'pv-aviso' },
        `Máximo ${pool().length} colores oficiales en ${M().nombre}.`,
        !s.extra && M().extra.length ? ` Activa “Incluir ${M().extra.length ? conf.marcas.find((m) => m.id === s.marca).extra : ''}” para sumar más.` : '') : null);
  }

  function generarContinua(sortear) {
    s.cols = continua(sortear);
    s.historial = [s.cols.map((c) => ({ ...c })), ...s.historial].slice(0, HISTORIAL);
    pintar();
  }

  function pintarHistorial() {
    poner(historial,
      el('span', { class: 'grupo-titulo' }, 'Historial'),
      ...s.historial.map((pal, i) => el('button', {
        type: 'button', class: 'pv-miniatura', title: 'Volver a esta paleta',
        onclick: () => { s.cols = pal.map((c) => ({ ...c })); pintar(); },
      }, pal.map((c) => el('i', { style: { background: c.hex } })))),
      s.historial.length ? null : el('span', { class: 'grupo-ayuda' }, 'Aquí aparecen tus últimas paletas.'));
  }

  // ------------------------------------------------ vista previa
  /** Composición con 3 o 4 colores en proporción armónica (60-20-15-5 o 60-30-10). */
  function composicion() {
    const cuenta = Math.min(s.cols.length >= 4 ? 4 : 3, s.cols.length);
    if (cuenta < 3) return null;
    // Orden por rol: el color más neutro domina (60 %) y el más vivo queda de acento (5 %).
    // "Rotar colores" desplaza esa asignación.
    const elegidos = [...s.cols].sort((x, y) => hexAOklch(x.hex).c - hexAOklch(y.hex).c);
    const base = [elegidos[0], ...elegidos.slice(1, -1).slice(-(cuenta - 2)), elegidos[elegidos.length - 1]];
    const orden = base.map((_, i) => base[(i + s.giro) % base.length]);
    const props = PROP[cuenta] || (cuenta === 4 ? [60, 20, 15, 5] : [60, 30, 10]);
    const L = 240, A = L * L;
    const c = orden.map((x) => x.hex);
    let formas;
    if (s.comp === 'bauhaus') {
      const r1 = Math.sqrt((props[1] / 100) * A * 4 / Math.PI); // cuarto de círculo
      const wr = cuenta === 4 ? 150 : 160, hr = (props[2] / 100) * A / wr; // rectángulo
      formas = `<rect width="${L}" height="${L}" fill="${c[0]}"/>`
        + `<path d="M${L} 0 L${L - r1} 0 A${r1} ${r1} 0 0 0 ${L} ${r1} Z" fill="${c[1]}"/>`
        + `<rect x="0" y="${L - hr}" width="${wr}" height="${hr}" fill="${c[2]}"/>`;
      if (cuenta === 4) formas += `<circle cx="68" cy="92" r="${Math.sqrt((props[3] / 100) * A / Math.PI)}" fill="${c[3]}"/>`;
    } else {
      const g = 3, ancho0 = L * props[0] / 100;
      const resto = props.slice(1), sum = resto.reduce((a, b) => a + b, 0);
      let y = 0;
      formas = `<rect width="${L}" height="${L}" style="fill: var(--superficie)"/><rect width="${ancho0 - g / 2}" height="${L}" fill="${c[0]}"/>`
        + `<text x="${(ancho0 - g / 2) / 2}" y="${L / 2}" fill="${tintaSobre(c[0])}" font-family="IBM Plex Mono, monospace" font-size="13" text-anchor="middle" dominant-baseline="middle">${props[0]}%</text>`;
      resto.forEach((pr, k) => {
        const h = (L - g * (resto.length - 1)) * pr / sum;
        formas += `<rect x="${ancho0 + g / 2}" y="${y}" width="${L - ancho0 - g / 2}" height="${h}" fill="${c[k + 1]}"/>`;
        if (h > 18) formas += `<text x="${ancho0 + g / 2 + (L - ancho0 - g / 2) / 2}" y="${y + h / 2}" fill="${tintaSobre(c[k + 1])}" font-family="IBM Plex Mono, monospace" font-size="12" text-anchor="middle" dominant-baseline="middle">${pr}%</text>`;
        y += h + g;
      });
    }
    const svg = el('div', { class: 'pv-comp', html: `<svg viewBox="0 0 ${L} ${L}" role="img" aria-label="Composición con la paleta en proporción ${props.join('-')}">${formas}</svg>` });
    const leyenda = el('ul', { class: 'pv-leyenda' }, orden.map((x, k) =>
      el('li', {}, el('i', { style: { background: x.hex } }), el('span', { class: 'mono' }, x.hex.toUpperCase()), el('b', { class: 'mono' }, `${props[k]}%`))));
    return el('div', { class: 'pv-tarjeta' },
      el('div', { class: 'pv-tarjeta-cab' },
        segmentado([{ valor: 'bauhaus', etiqueta: 'Bauhaus' }, { valor: 'mosaico', etiqueta: 'Mosaico' }], s.comp,
          (v) => { s.comp = v; pintarMuestra(); }, { columnas: 2, etiqueta: 'Composición' }),
        el('button', { type: 'button', class: 'btn btn-chico', onclick: () => { s.giro = (s.giro + 1) % 4; pintarMuestra(); } }, 'Rotar colores')),
      svg,
      el('p', { class: 'grupo-ayuda' }, `Proporción ${props.join(' · ')}: dominante, secundario, de apoyo${cuenta === 4 ? ' y acento' : ''}.`),
      leyenda);
  }

  function barras() {
    const valores = s.cols.map((_, i) => 38 + ((i * 41) % 58));
    return el('div', { class: 'pv-tarjeta' },
      el('div', { class: 'pv-barras' }, s.cols.map((c, i) => el('div', { class: 'pv-barra' },
        el('i', { style: { height: valores[i] + '%', background: c.hex } }),
        el('span', { class: 'mono' }, String(i + 1))))),
      el('p', { class: 'grupo-ayuda' }, 'Todos los colores de la paleta como series de un gráfico.'));
  }

  function pintarMuestra() {
    poner(muestra, composicion(), barras());
  }

  /** Avisa si dos colores se confunden para personas con protanopia o deuteranopia. */
  function pintarAccesible() {
    if (s.cols.length < 2) { accesible.replaceChildren(); return; }
    const problemas = [];
    for (const tipo of ['protanopia', 'deuteranopia']) {
      const sim = s.cols.map((c) => simularDaltonismo(c.hex, tipo));
      for (let i = 0; i < sim.length; i++) for (let j = i + 1; j < sim.length; j++) {
        if (s.tipo === 'continua' && j === i + 1) continue; // en una transición los vecinos se parecen a propósito
        if (distancia(sim[i], sim[j]) < 0.05 && distancia(s.cols[i].hex, s.cols[j].hex) >= 0.05) problemas.push([i + 1, j + 1, tipo]);
      }
    }
    accesible.className = 'pv-accesible' + (problemas.length ? ' alerta' : '');
    accesible.replaceChildren(problemas.length
      ? el('p', {}, el('b', {}, 'Daltonismo: '), 'pueden confundirse los colores ',
          [...new Set(problemas.map(([a, b]) => `${a} y ${b}`))].join(', '),
          ` (${[...new Set(problemas.map((p) => p[2]))].join(' y ')}). En gráficos, sepáralos o agrega etiquetas.`)
      : el('p', {}, el('b', {}, 'Daltonismo: '), 'todos los colores se distinguen con protanopia y deuteranopia.'));
  }

  function pintarPanel() {
    const conf_m = conf.marcas.find((m) => m.id === s.marca);
    const B = M().base;
    const opciones = [];
    if (s.tipo !== 'continua' && M().extra.length) {
      opciones.push(el('label', { class: 'pv-interruptor' },
        el('input', { type: 'checkbox', checked: s.extra, onchange: (e) => { s.extra = e.target.checked; generar(); } }),
        `Incluir ${conf_m.extra} (${M().extra.length})`));
    }
    if (s.tipo === 'libre') {
      opciones.push(grupo('Variación', segmentado(
        Object.keys(INTENSIDAD).map((k) => ({ valor: k, etiqueta: k[0].toUpperCase() + k.slice(1) })), s.intensidad,
        (v) => { s.intensidad = v; generar(); }, { columnas: 3, etiqueta: 'Variación' })));
    }
    if (s.tipo === 'inspirada') {
      opciones.push(grupo('Regla de armonía', segmentado(
        Object.entries(REGLAS).map(([k, r]) => ({ valor: k, etiqueta: r.etiqueta })), s.regla,
        (v) => { s.regla = v; generar(); }, { columnas: 2, etiqueta: 'Regla de armonía' }),
        el('p', { class: 'grupo-ayuda' }, s.regla === 'oro'
          ? 'Gira el círculo de tonos en pasos de 137,5°: los tonos nunca se repiten y quedan bien repartidos, ideal para gráficos con muchas categorías.'
          : 'Los tonos nuevos se ubican según la armonía elegida, a partir de un color oficial.')));
    }
    if (s.tipo === 'continua') {
      const selector = (valor, alCambiar, etiqueta) => {
        const sel = el('select', { class: 'campo', 'aria-label': etiqueta },
          B.map((c, i) => el('option', { value: i, selected: i === valor }, `${c.nombre}${c.pantone ? ` (${c.pantone})` : ''}`)));
        sel.addEventListener('change', () => alCambiar(Number(sel.value)));
        return sel;
      };
      opciones.push(grupo('Color A', selector(s.a, (v) => { s.a = v; generarContinua(false); }, 'Color A')));
      if (s.variante === 'ab' || s.variante === 'divergente') {
        opciones.push(grupo('Color B', selector(s.b, (v) => { s.b = v; generarContinua(false); }, 'Color B')));
      }
      opciones.push(grupo('Variante', segmentado(VARIANTES, s.variante, (v) => { s.variante = v; generarContinua(false); }, { columnas: 1, etiqueta: 'Variante' })));
      opciones.push(el('p', { class: 'grupo-ayuda' }, 'Generar sortea un nuevo par de colores.'));
    }
    if (s.tipo !== 'continua') {
      opciones.push(el('p', { class: 'grupo-ayuda' }, 'Candado: el color queda fijo al generar. El verde corporativo parte fijo como ancla y se puede soltar.'));
    }
    poner(panel,
      grupo(`Opciones · ${TIPOS.find((t) => t.valor === s.tipo).etiqueta}`, ...opciones),
      grupo('Exportar',
        el('div', { class: 'pv-exportar' },
          el('button', { type: 'button', class: 'btn btn-chico', onclick: () => copiar(s.cols.map((c) => c.hex.toUpperCase()).join('\n'), 'Códigos HEX copiados') }, icono('copiar', 14), 'HEX'),
          el('button', { type: 'button', class: 'btn btn-chico', onclick: () => copiar(s.cols.map((c, i) => `${i + 1}: ${rgbTexto(c.hex)}`).join('\n'), 'Valores RGB copiados') }, icono('copiar', 14), 'RGB'),
          el('button', { type: 'button', class: 'btn btn-chico', onclick: () => copiar(css(), 'Variables CSS copiadas') }, icono('copiar', 14), 'CSS'),
          el('button', { type: 'button', class: 'btn btn-chico', onclick: () => descargar(`${nombre()}.json`, json(), 'application/json') }, icono('descargar', 14), 'JSON'),
          el('button', { type: 'button', class: 'btn btn-chico', onclick: descargarPng }, icono('descargar', 14), 'PNG'),
          el('button', { type: 'button', class: 'btn btn-chico btn-primario', onclick: () => copiar(enlace(), 'Enlace copiado') }, icono('externo', 14), 'Enlace')),
        el('p', { class: 'grupo-ayuda' }, 'RGB sirve para PowerPoint: Más colores → Personalizado. El enlace abre esta misma paleta.')),
      el('p', { class: 'pv-fuente' }, marca.fuente || ''));
  }

  function pintar() {
    pintarCabecera();
    pintarFranja();
    pintarControles();
    pintarHistorial();
    pintarMuestra();
    pintarAccesible();
    pintarPanel();
  }

  // ------------------------------------------------ exportar
  const nombre = () => `paleta-${s.marca}-${s.tipo}`;
  const css = () => `:root {\n${s.cols.map((c, i) => `  --${nombre()}-${i + 1}: ${c.hex.toUpperCase()}; /* ${c.detalle} */`).join('\n')}\n}\n`;
  const json = () => JSON.stringify({
    marca: M().nombre, tipo: s.tipo,
    colores: s.cols.map((c, i) => ({ orden: i + 1, hex: c.hex.toUpperCase(), rgb: rgbTexto(c.hex), origen: c.detalle })),
  }, null, 2);
  const enlace = () => ctx.enlace(new URLSearchParams({
    m: s.marca, t: s.tipo, ...(s.extra ? { x: '1' } : {}), c: s.cols.map((c) => c.hex.slice(1).toUpperCase()).join(','),
  }).toString());

  async function descargarPng() {
    await document.fonts?.ready;
    const ancho = 170, alto = 220, pie = 82, margen = 24, escala = 2;
    const lienzo = document.createElement('canvas');
    lienzo.width = (margen * 2 + ancho * s.cols.length) * escala;
    lienzo.height = (margen * 2 + alto + pie) * escala;
    const g = lienzo.getContext('2d');
    g.scale(escala, escala);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, lienzo.width, lienzo.height);
    s.cols.forEach((c, i) => {
      const x = margen + i * ancho;
      g.fillStyle = c.hex;
      g.fillRect(x, margen, ancho, alto);
      g.fillStyle = '#1a2125';
      g.font = '500 15px "IBM Plex Mono", Consolas, monospace';
      g.fillText(c.hex.toUpperCase(), x + 2, margen + alto + 24);
      g.fillStyle = '#5d686c';
      g.font = '12px "IBM Plex Mono", Consolas, monospace';
      g.fillText(rgbTexto(c.hex), x + 2, margen + alto + 42);
      g.font = '11px "IBM Plex Sans", Arial, sans-serif';
      g.fillText(c.detalle.length > 26 ? c.detalle.slice(0, 25) + '…' : c.detalle, x + 2, margen + alto + 60);
    });
    lienzo.toBlob((b) => descargar(`${nombre()}.png`, b), 'image/png');
  }

  // ------------------------------------------------ arranque
  function arrancar() {
    if (s.tipo === 'continua') { generarContinua(false); return; }
    const ancla = M().base.find((c) => c.hex === ANCLA);
    s.cols = ancla ? [{ ...oficial(ancla), fijo: true }] : [];
    generar();
  }

  const alPulsar = (e) => {
    if (e.code !== 'Space' || e.repeat) return;
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (!raiz.isConnected) return;
    e.preventDefault();
    s.tipo === 'continua' ? generarContinua(true) : generar();
  };
  document.addEventListener('keydown', alPulsar);

  const compartidos = (p.get('c') || '').split(',').map((h) => normalizarHex(h)).filter(Boolean);
  if (compartidos.length >= MIN) {
    s.n = Math.min(compartidos.length, MAX);
    s.cols = compartidos.slice(0, MAX).map(desdeHex);
    s.historial = [s.cols.map((c) => ({ ...c }))];
    pintar();
  } else {
    arrancar();
  }

  return () => { estilos.remove(); document.removeEventListener('keydown', alPulsar); };
}
