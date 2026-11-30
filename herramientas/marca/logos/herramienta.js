// Generador de logos: compone el logo oficial sobre el fondo elegido, con la versión
// que exige el brandbook y el área autónoma como margen. Exporta PNG (al ancho pedido) o SVG.
import { el, icono, descargar, segmentado, grupo, toast } from '../../../nucleo/ui.js';
import { normalizarHex, luminancia } from '../../../nucleo/color.js';
import { institucion } from '../../../nucleo/marca.js';

const PRESETS = [300, 600, 1000, 2000];
const PPP_IMPRESION = 300;

export function montar(raiz, ctx) {
  const estilos = el('link', { rel: 'stylesheet', href: ctx.local('estilos.css') });
  document.head.append(estilos);

  const marca = ctx.marca;
  const logos = marca.logos || [];
  const minimo = marca.tamanoMinimo || { mm: 22, px: 83 };
  const verde = normalizarHex(institucion(marca, 'st')?.corporativos?.[0]?.hex) || '#284639';

  const s = {
    inst: 'st', sub: 'institucional', ori: 'vertical', tinta: 'color',
    fondo: 'transparente', propio: '#6f7a73', margen: 1, ancho: 1000, guias: true,
  };

  const FONDOS = {
    transparente: { etiqueta: 'Transparente', hex: null },
    blanco: { etiqueta: 'Blanco', hex: '#ffffff' },
    verde: { etiqueta: 'Verde', hex: verde },
    negro: { etiqueta: 'Negro', hex: '#000000' },
    propio: { etiqueta: 'Otro color', hex: null },
  };
  const hexFondo = () => (s.fondo === 'propio' ? s.propio : FONDOS[s.fondo].hex);
  const fondoOscuro = () => { const h = hexFondo(); return !!h && luminancia(h) < 0.35; };

  // ------------------------------------------------ reglas del brandbook
  function resolver() {
    const avisos = [];
    const razones = [];
    const delGrupo = logos.filter((l) => l.institucion === s.inst && l.submarca === s.sub);
    if (s.sub === 'dae' && s.ori !== 'horizontal') s.ori = 'horizontal';
    const oscuro = fondoOscuro();
    let version;
    if (oscuro) {
      version = 'calado';
      razones.push('Sobre fondos oscuros o de color se usa siempre la versión calada en blanco, que tiene un isotipo propio.');
    } else {
      version = s.tinta;
      razones.push(version === 'negro'
        ? 'Versión a una tinta: solo para cuando no se puede imprimir en verde corporativo, sobre fondo blanco o claro.'
        : 'Versión oficial a color, para fondos blancos o claros.');
    }
    let logo = delGrupo.find((l) => l.orientacion === s.ori && l.version === version);
    if (!logo && version === 'negro') {
      logo = delGrupo.find((l) => l.orientacion === s.ori && l.version === 'color');
      avisos.push('Esta orientación no tiene versión a una tinta en los archivos oficiales: se muestra a color.');
    }
    if (!logo && s.sub === 'dae' && oscuro) {
      avisos.push('La submarca DAE no tiene versión calada. Úsala sobre fondo blanco o claro, o pide la versión calada a Marketing.');
    }
    if (s.ori === 'horizontal' && s.sub === 'institucional') {
      razones.push('La horizontal es una versión especial: úsala solo cuando la vertical no funcione por espacio o producción.');
    }
    if (s.fondo === 'propio') {
      avisos.push('El brandbook solo autoriza cuadros en verde corporativo, negro o blanco. Usa otro color solo si Marketing lo aprobó.');
    }
    if (s.fondo !== 'transparente' && s.margen === 0) s.margen = 1;
    if (s.ancho < minimo.px) avisos.push(`El logo queda bajo el tamaño mínimo digital (${minimo.px} px de ancho).`);
    return { logo, version, razones, avisos };
  }

  // ------------------------------------------------ composición SVG
  const cache = new Map();
  async function textoSvg(url) {
    if (!cache.has(url)) cache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); }));
    return cache.get(url);
  }

  /** Devuelve el SVG compuesto (texto) y sus medidas en unidades del logo. */
  async function componer(logo, { conFondo = true } = {}) {
    const doc = new DOMParser().parseFromString(await textoSvg(ctx.recurso(logo.archivo)), 'image/svg+xml');
    const svg = doc.documentElement;
    const [, , vw, vh] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
    const modulo = (logo.modulo || 0.15) * vh;
    const pad = modulo * s.margen;
    const W = vw + pad * 2, H = vh + pad * 2;
    svg.setAttribute('x', pad.toFixed(2));
    svg.setAttribute('y', pad.toFixed(2));
    svg.setAttribute('width', vw);
    svg.setAttribute('height', vh);
    const fondo = conFondo ? hexFondo() : null;
    const interior = new XMLSerializer().serializeToString(svg);
    const texto = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(2)}" height="${H.toFixed(2)}" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}">`
      + (fondo ? `<rect width="100%" height="100%" fill="${fondo}"/>` : '')
      + interior + '</svg>';
    return { texto, W, H, vw, vh, pad, modulo };
  }

  // ------------------------------------------------ interfaz
  const escenario = el('div', { class: 'lg-escenario' });
  const lienzo = el('div', { class: 'lg-lienzo' });
  const medidas = el('div', { class: 'lg-medidas mono' });
  const explicacion = el('div', { class: 'lg-explicacion' });
  const panel = el('aside', { class: 'herr-panel' });
  escenario.append(lienzo);

  const trabajo = el('section', { class: 'herr-trabajo' },
    escenario,
    el('div', { class: 'lg-pie' }, medidas,
      el('label', { class: 'lg-guias' },
        el('input', { type: 'checkbox', checked: s.guias, onchange: (e) => { s.guias = e.target.checked; pintarVista(); } }),
        'Mostrar área autónoma')),
    explicacion);

  raiz.append(el('div', { class: 'herr' }, trabajo, panel));

  function pintarPanel() {
    const instituciones = marca.instituciones || [];
    const hayDae = logos.some((l) => l.institucion === s.inst && l.submarca === 'dae');
    if (s.sub === 'dae' && !hayDae) s.sub = 'institucional';
    if (s.sub === 'dae') s.ori = 'horizontal';
    if (s.fondo !== 'transparente' && s.margen === 0) s.margen = 1;
    const oscuro = fondoOscuro();

    const entradaAncho = el('input', {
      type: 'number', class: 'campo mono', min: 20, max: 8000, step: 10, value: s.ancho, 'aria-label': 'Ancho del logo en píxeles',
    });
    entradaAncho.addEventListener('change', () => {
      s.ancho = Math.round(Math.min(8000, Math.max(20, Number(entradaAncho.value) || 1000)));
      pintar();
    });

    const selectorPropio = el('input', { type: 'color', class: 'campo', value: s.propio, 'aria-label': 'Color de fondo' });
    selectorPropio.addEventListener('input', () => { s.propio = selectorPropio.value; pintarVista(); });
    selectorPropio.addEventListener('change', () => { s.propio = selectorPropio.value; pintar(); });

    panel.replaceChildren(...[
      grupo('Institución', segmentado(
        instituciones.map((i) => ({ valor: i.id, etiqueta: i.sigla || i.nombre })),
        s.inst, (v) => { s.inst = v; pintar(); }, { columnas: 3, etiqueta: 'Institución' })),
      grupo('Submarca', segmentado([
        { valor: 'institucional', etiqueta: 'Institucional' },
        { valor: 'dae', etiqueta: 'DAE' },
      ], s.sub, (v) => { s.sub = v; pintar(); }, { columnas: 2, etiqueta: 'Submarca' }),
      s.sub === 'dae' ? el('p', { class: 'grupo-ayuda' }, 'Dirección de Asuntos Estudiantiles. Existe solo en horizontal y a color.') : null),
      s.sub === 'institucional'
        ? grupo('Orientación', segmentado([
            { valor: 'vertical', etiqueta: 'Vertical (oficial)' },
            { valor: 'horizontal', etiqueta: 'Horizontal' },
          ], s.ori, (v) => { s.ori = v; pintar(); }, { columnas: 2, etiqueta: 'Orientación' }))
        : null,
      grupo('Fondo', segmentado(
        Object.entries(FONDOS).map(([valor, f]) => ({ valor, etiqueta: f.etiqueta })),
        s.fondo, (v) => { s.fondo = v; pintar(); }, { columnas: 3, etiqueta: 'Fondo' }),
      s.fondo === 'propio' ? el('div', { class: 'fila' }, selectorPropio, el('span', { class: 'mono grupo-ayuda' }, s.propio.toUpperCase())) : null),
      grupo('Versión',
        oscuro
          ? el('p', { class: 'lg-fija' }, icono('candado', 14), 'Calado blanco (obligatoria sobre este fondo)')
          : s.sub === 'dae'
            ? el('p', { class: 'lg-fija' }, icono('candado', 14), 'Color (única versión de la submarca)')
            : segmentado([
                { valor: 'color', etiqueta: 'Color' },
                { valor: 'negro', etiqueta: 'Una tinta (negro)' },
              ], s.tinta, (v) => { s.tinta = v; pintar(); }, { columnas: 2, etiqueta: 'Versión' })),
      grupo('Margen',
        segmentado([
          ...(s.fondo === 'transparente' ? [{ valor: 0, etiqueta: 'Sin margen' }] : []),
          { valor: 1, etiqueta: 'Área autónoma' },
          { valor: 2, etiqueta: 'Doble' },
        ], s.margen, (v) => { s.margen = v; pintar(); }, { columnas: s.fondo === 'transparente' ? 3 : 2, etiqueta: 'Margen' }),
        el('p', { class: 'grupo-ayuda' }, s.fondo === 'transparente'
          ? 'Sin margen sirve para insertar el logo en otra pieza: igual debes dejar libre el área autónoma alrededor.'
          : 'Sobre un cuadro de color, el margen mínimo es el área autónoma.')),
      grupo('Ancho del logo',
        el('div', { class: 'lg-anchos' },
          PRESETS.map((p) => el('button', {
            type: 'button', class: 'btn btn-chico' + (s.ancho === p ? ' activo' : ''),
            onclick: () => { s.ancho = p; pintar(); },
          }, `${p}`)),
          entradaAncho),
        el('p', { class: 'grupo-ayuda' }, `Mínimo: ${minimo.px} px en pantalla y ${minimo.mm} mm impreso.`)),
      grupo('Descargar',
        el('div', { class: 'fila' },
          el('button', { type: 'button', class: 'btn btn-primario', style: { flex: '1' }, onclick: bajarPng }, icono('descargar', 16), 'PNG'),
          el('button', { type: 'button', class: 'btn', style: { flex: '1' }, onclick: bajarSvg }, icono('descargar', 16), 'SVG')),
        el('p', { class: 'grupo-ayuda' }, 'SVG para imprenta o diseño (vectorial). PNG para documentos, presentaciones y web.')),
      el('p', { class: 'lg-fuente' }, marca.fuente || '')].filter(Boolean));
  }

  let ultimo = null;

  async function pintarVista() {
    const r = resolver();
    ultimo = r;
    explicacion.replaceChildren(
      ...r.avisos.map((a) => el('p', { class: 'lg-aviso' }, a)),
      ...r.razones.map((t) => el('p', {}, t)),
      el('p', {}, el('a', { href: '#/h/guia-marca' }, 'Ver todas las normas en la guía de marca')));

    lienzo.className = 'lg-lienzo' + (hexFondo() ? '' : ' cuadros');
    if (!r.logo) {
      lienzo.replaceChildren(el('div', { class: 'vacio' }, 'No hay un logo oficial para esta combinación.'));
      medidas.textContent = '';
      return;
    }
    try {
      const c = await componer(r.logo);
      if (ultimo !== r) return; // llegó otro cambio mientras se cargaba
      lienzo.innerHTML = c.texto;
      const svg = lienzo.firstElementChild;
      const ajuste = Math.min(620 / c.W, 380 / c.H);
      svg.setAttribute('width', Math.round(c.W * ajuste));
      svg.setAttribute('height', Math.round(c.H * ajuste));
      svg.classList.add('lg-svg');
      if (s.guias && c.pad > 0) {
        const ns = 'http://www.w3.org/2000/svg';
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('class', 'lg-guia');
        const tono = fondoOscuro() ? '#ffffff' : '#0a2a4a';
        g.innerHTML = `<rect x="${c.pad}" y="${c.pad}" width="${c.vw}" height="${c.vh}" fill="none" stroke="${tono}" stroke-width="${c.vh / 260}" stroke-dasharray="${c.vh / 60} ${c.vh / 90}" opacity=".7"/>`
          + `<rect x="0" y="0" width="${c.W}" height="${c.H}" fill="none" stroke="${tono}" stroke-width="${c.vh / 260}" opacity=".35"/>`
          + `<text x="${c.pad / 2}" y="${c.H / 2}" fill="${tono}" opacity=".75" font-family="Arial" font-size="${Math.min(c.pad * 0.5, c.vh / 10)}" text-anchor="middle" dominant-baseline="middle">${s.margen === 2 ? '2x' : 'x'}</text>`;
        svg.append(g);
      }
      const escala = s.ancho / c.vw;
      const total = [Math.round(c.W * escala), Math.round(c.H * escala)];
      const mm = (s.ancho / PPP_IMPRESION) * 25.4;
      medidas.replaceChildren(
        el('span', {}, `Archivo: ${total[0]} × ${total[1]} px`),
        el('span', { class: mm < minimo.mm ? 'lg-bajo' : '' }, `Logo a ${PPP_IMPRESION} ppp: ${mm.toFixed(0)} mm de ancho`));
    } catch (e) {
      console.error(e);
      lienzo.replaceChildren(el('div', { class: 'vacio' }, 'No se pudo cargar el archivo del logo.'));
    }
  }

  function pintar() { pintarPanel(); pintarVista(); }

  // ------------------------------------------------ descargas
  const nombreArchivo = (ext) => {
    const r = ultimo;
    const partes = [s.sub === 'dae' ? 'dae' : null, s.inst, r.logo.orientacion, r.logo.version, s.fondo === 'propio' ? s.propio.slice(1) : s.fondo];
    return partes.filter(Boolean).join('-') + (ext === 'png' ? `-${s.ancho}px` : '') + '.' + ext;
  };

  async function bajarSvg() {
    if (!ultimo?.logo) return;
    const c = await componer(ultimo.logo);
    descargar(nombreArchivo('svg'), c.texto, 'image/svg+xml');
  }

  async function bajarPng() {
    if (!ultimo?.logo) return;
    try {
      const c = await componer(ultimo.logo);
      const escala = s.ancho / c.vw;
      const w = Math.round(c.W * escala), h = Math.round(c.H * escala);
      const texto = c.texto.replace(/width="[\d.]+" height="[\d.]+"/, `width="${w}" height="${h}"`);
      const url = URL.createObjectURL(new Blob([texto], { type: 'image/svg+xml' }));
      try {
        const img = new Image();
        await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; });
        const lienzoPng = document.createElement('canvas');
        lienzoPng.width = w;
        lienzoPng.height = h;
        lienzoPng.getContext('2d').drawImage(img, 0, 0, w, h);
        const blob = await new Promise((ok) => lienzoPng.toBlob(ok, 'image/png'));
        descargar(nombreArchivo('png'), blob);
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      console.error(e);
      toast('No se pudo generar el PNG');
    }
  }

  pintar();
  return () => estilos.remove();
}
