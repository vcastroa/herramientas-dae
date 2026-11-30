// Generador de logos (v0.03)
// Cada logo tiene UN archivo base; la herramienta deriva las versiones (color, blanco, negro)
// y los fondos (sin fondo, blanco, negro, verde ST), bloquea las combinaciones prohibidas por el
// brandbook, agrega el área autónoma del manual y exporta en PNG, JPG, PDF o SVG.
// Excepción del brandbook: la versión blanca de los logos institucionales usa el isotipo calado oficial.
import { el, icono, descargar, segmentado, grupo, toast } from '../../../nucleo/ui.js';

const VERSIONES = [
  { valor: 'color', etiqueta: 'Color' },
  { valor: 'blanco', etiqueta: 'Blanco' },
  { valor: 'negro', etiqueta: 'Negro' },
];
const FONDOS = [
  { valor: 'sin', etiqueta: 'Sin fondo' },
  { valor: 'blanco', etiqueta: 'Blanco' },
  { valor: 'negro', etiqueta: 'Negro' },
  { valor: 'verde', etiqueta: 'Verde ST' },
];
const FORMATOS = [
  { valor: 'png', etiqueta: 'PNG' },
  { valor: 'jpg', etiqueta: 'JPG' },
  { valor: 'pdf', etiqueta: 'PDF' },
  { valor: 'svg', etiqueta: 'SVG' },
];
const ANCHOS = [500, 1000, 2000];
const ORIENTACIONES = { vertical: 'Vertical', horizontal: 'Horizontal' };

// Por qué una combinación versión × fondo no se permite.
const MOTIVOS = {
  'color|negro': 'Prohibido por el brandbook: sobre fondos oscuros va la versión blanca',
  'color|verde': 'El logo a color no se ve sobre verde: usa la versión blanca',
  'blanco|blanco': 'Blanco sobre blanco no se ve',
  'negro|negro': 'Negro sobre negro no se ve',
  'negro|verde': 'Prohibido por el brandbook: sobre fondos de color va la versión blanca',
};

export function montar(raiz, ctx) {
  const estilos = el('link', { rel: 'stylesheet', href: ctx.local('estilos.css') });
  document.head.append(estilos);

  const conf = ctx.marca.logos || { grupos: [], lista: [] };
  const lista = conf.lista || [];
  const COLOR = conf.colores || { blanco: '#FFFFFF', negro: '#000000' };
  const FONDO = conf.fondos || { sin: null, blanco: '#FFFFFF', negro: '#000000', verde: '#284639' };
  const PERMITIDOS = conf.permitidos || { color: ['sin', 'blanco'], blanco: ['sin', 'negro', 'verde'], negro: ['sin', 'blanco'] };
  const PDF = conf.pdf || { verticalAltoMm: 100, horizontalAnchoMm: 150 };

  const s = { id: lista[0]?.id, ori: null, ver: 'color', fondo: 'sin', fmt: 'png', ancho: 1000 };

  // ------------------------------------------------ reglas
  const logo = () => lista.find((l) => l.id === s.id);
  const orientaciones = () => Object.keys(logo()?.orientaciones || {});
  const archivo = () => logo().orientaciones[s.ori];
  const esVector = () => logo().tipo !== 'imagen';

  const versionesOk = () => logo().versiones || VERSIONES.map((v) => v.valor);
  const fondosOk = () => (logo().fondos || FONDOS.map((f) => f.valor)).filter((f) => (PERMITIDOS[s.ver] || []).includes(f));
  const formatosOk = () => FORMATOS.map((f) => f.valor).filter((f) => !(f === 'jpg' && s.fondo === 'sin') && !(f === 'svg' && !esVector()));

  const motivoVersion = (v) => (versionesOk().includes(v) ? null : `${logo().sigla || logo().nombre} solo existe a color`);
  const motivoFondo = (f) => {
    if (fondosOk().includes(f)) return null;
    if (logo().fondos && !logo().fondos.includes(f)) return `${logo().sigla || logo().nombre} solo se usa sin fondo o sobre blanco`;
    return MOTIVOS[`${s.ver}|${f}`] || 'No disponible';
  };
  const motivoFormato = (f) => {
    if (formatosOk().includes(f)) return null;
    if (f === 'jpg') return 'JPG no admite transparencia: elige un fondo';
    return 'Este logo no es vectorial';
  };

  function normalizar() {
    if (!orientaciones().includes(s.ori)) s.ori = orientaciones()[0];
    if (!versionesOk().includes(s.ver)) s.ver = versionesOk()[0];
    if (!fondosOk().includes(s.fondo)) s.fondo = fondosOk()[0];
    if (!formatosOk().includes(s.fmt)) s.fmt = 'png';
  }

  // ------------------------------------------------ archivos
  const cache = new Map();
  const traer = (url, como) => {
    const clave = como + url;
    if (!cache.has(clave)) {
      cache.set(clave, fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${url}`);
        return como === 'texto' ? r.text() : r.blob();
      }));
    }
    return cache.get(clave);
  };
  const aDataUrl = (blob) => new Promise((ok, mal) => {
    const lector = new FileReader();
    lector.onload = () => ok(lector.result);
    lector.onerror = mal;
    lector.readAsDataURL(blob);
  });
  const medirImagen = (src) => new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => ok([img.naturalWidth, img.naturalHeight]);
    img.onerror = mal;
    img.src = src;
  });

  /** rgb(10%, 20%, 30%) → #1A334D. La librería de PDF no entiende colores en porcentaje. */
  function aHex(valor) {
    const m = /^rgb\(\s*([\d.]+)%\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*\)$/.exec(valor || '');
    if (!m) return valor;
    return '#' + [m[1], m[2], m[3]].map((p) => Math.round(Number(p) * 2.55).toString(16).padStart(2, '0')).join('');
  }
  function normalizarColores(svg) {
    svg.querySelectorAll('[fill], [stroke]').forEach((n) => {
      for (const atr of ['fill', 'stroke']) if (n.hasAttribute(atr)) n.setAttribute(atr, aHex(n.getAttribute(atr)));
    });
  }

  /** Pinta de un solo color todos los rellenos y trazos del SVG (salvo "none"). */
  function recolorear(svg, color) {
    svg.querySelectorAll('*').forEach((n) => {
      for (const atr of ['fill', 'stroke']) {
        const v = n.getAttribute(atr);
        if (v && v !== 'none') n.setAttribute(atr, color);
      }
      if (n.style?.fill && n.style.fill !== 'none') n.style.fill = color;
      if (n.style?.stroke && n.style.stroke !== 'none') n.style.stroke = color;
    });
  }

  /**
   * Arma el SVG final: fondo + logo en la versión pedida + área autónoma como margen.
   * Devuelve el texto del SVG y sus medidas (en unidades del archivo del logo).
   */
  async function componer() {
    const l = logo(), a = archivo();
    const fondo = FONDO[s.fondo];
    let vw, vh, aplicar, dataUrl;

    if (esVector()) {
      const fuente = s.ver === 'blanco' && a.calado ? a.calado : a.base;
      const doc = new DOMParser().parseFromString(await traer(ctx.recurso(fuente), 'texto'), 'image/svg+xml');
      const svg = doc.documentElement;
      [, , vw, vh] = svg.getAttribute('viewBox').split(/[\s,]+/).map(Number);
      if (s.ver !== 'color') recolorear(svg, COLOR[s.ver]);
      else normalizarColores(svg);
      aplicar = (pad) => {
        svg.setAttribute('x', pad.toFixed(3));
        svg.setAttribute('y', pad.toFixed(3));
        svg.setAttribute('width', vw);
        svg.setAttribute('height', vh);
        return new XMLSerializer().serializeToString(svg);
      };
    } else {
      const datos = await aDataUrl(await traer(ctx.recurso(a.base), 'blob'));
      [vw, vh] = await medirImagen(datos);
      aplicar = (pad) => `<image x="${pad.toFixed(3)}" y="${pad.toFixed(3)}" width="${vw}" height="${vh}" href="${datos}"/>`;
      dataUrl = datos;
    }
    const pad = (a.modulo || 0.15) * vh;
    const interior = aplicar(pad);
    const W = vw + pad * 2, H = vh + pad * 2;
    const texto = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(3)}" height="${H.toFixed(3)}" viewBox="0 0 ${W.toFixed(3)} ${H.toFixed(3)}">`
      + (fondo ? `<rect x="0" y="0" width="${W.toFixed(3)}" height="${H.toFixed(3)}" fill="${fondo}"/>` : '')
      + interior + '</svg>';
    return { texto, W, H, vw, vh, pad, dataUrl, logo: l };
  }

  /** Tamaño del PDF en mm: verticales a una altura fija, horizontales a un ancho fijo. */
  function medidasPdf(c) {
    const l = c.logo;
    const porAlto = l.pdf?.altoMm || (!l.pdf?.anchoMm && s.ori === 'vertical' ? PDF.verticalAltoMm : null);
    const escala = porAlto ? porAlto / c.vh : (l.pdf?.anchoMm || PDF.horizontalAnchoMm) / c.vw;
    return { escala, w: c.W * escala, h: c.H * escala };
  }

  // ------------------------------------------------ interfaz
  const galeria = el('nav', { class: 'lg-galeria', 'aria-label': 'Logos' });
  const lienzo = el('div', { class: 'lg-lienzo' });
  const medidas = el('div', { class: 'lg-medidas mono' });
  const notas = el('div', { class: 'lg-notas' });
  const panel = el('aside', { class: 'lg-panel' });

  raiz.append(el('div', { class: 'lg' },
    galeria,
    el('section', { class: 'lg-centro' },
      el('div', { class: 'lg-escenario' }, lienzo),
      medidas,
      notas),
    panel));

  function miniatura(l) {
    const a = l.orientaciones.vertical || Object.values(l.orientaciones)[0];
    return el('span', { class: 'lg-mini' }, el('img', { src: ctx.recurso(a.base), alt: '', loading: 'lazy' }));
  }

  function pintarGaleria() {
    galeria.replaceChildren(...(conf.grupos || []).map((g) => {
      const items = lista.filter((l) => l.grupo === g.id);
      if (!items.length) return null;
      return el('div', { class: 'lg-grupo' },
        el('div', { class: 'grupo-titulo' }, g.nombre),
        items.map((l) => el('button', {
          type: 'button', class: 'lg-item' + (l.id === s.id ? ' activo' : ''), 'aria-pressed': String(l.id === s.id),
          onclick: () => { s.id = l.id; pintar(); },
        }, miniatura(l), el('span', { class: 'lg-item-txt' }, el('b', {}, l.sigla || l.nombre), l.sigla ? el('small', {}, l.nombre) : null))));
    }).filter(Boolean));
  }

  /** Lista bajo un control con lo que no está disponible y por qué (útil en pantallas táctiles). */
  function noDisponibles(opciones, motivo) {
    const porMotivo = new Map();
    for (const o of opciones) {
      const m = motivo(o.valor);
      if (m) porMotivo.set(m, [...(porMotivo.get(m) || []), o.etiqueta]);
    }
    if (!porMotivo.size) return null;
    return el('ul', { class: 'lg-fuera' }, [...porMotivo].map(([m, nombres]) =>
      el('li', {}, el('b', {}, nombres.join(' y ') + ': '), m)));
  }

  function pintarPanel() {
    const oris = orientaciones();
    panel.replaceChildren(...[
      oris.length > 1
        ? grupo('Orientación', segmentado(oris.map((o) => ({ valor: o, etiqueta: ORIENTACIONES[o] || o })), s.ori,
            (v) => { s.ori = v; pintar(); }, { columnas: oris.length, etiqueta: 'Orientación' }))
        : null,
      grupo('Versión',
        segmentado(VERSIONES, s.ver, (v) => { s.ver = v; pintar(); }, { columnas: 3, etiqueta: 'Versión', deshabilitado: motivoVersion }),
        noDisponibles(VERSIONES, motivoVersion)),
      grupo('Fondo',
        segmentado(FONDOS, s.fondo, (v) => { s.fondo = v; pintar(); }, { columnas: 2, etiqueta: 'Fondo', deshabilitado: motivoFondo }),
        noDisponibles(FONDOS, motivoFondo)),
      grupo('Formato',
        segmentado(FORMATOS, s.fmt, (v) => { s.fmt = v; pintar(); }, { columnas: 4, etiqueta: 'Formato', deshabilitado: motivoFormato }),
        noDisponibles(FORMATOS, motivoFormato)),
      s.fmt === 'png' || s.fmt === 'jpg'
        ? grupo('Ancho del logo', segmentado(ANCHOS.map((a) => ({ valor: a, etiqueta: `${a} px` })), s.ancho,
            (v) => { s.ancho = v; pintarVista(); }, { columnas: 3, etiqueta: 'Ancho del logo' }))
        : el('p', { class: 'grupo-ayuda' }, s.fmt === 'pdf'
            ? (esVector() ? 'PDF vectorial a tamaño estándar para presentaciones.' : 'PDF con la imagen del logo (no es vectorial).')
            : 'SVG vectorial: para imprenta y diseñadores.'),
      el('button', { type: 'button', class: 'btn btn-primario lg-descargar', onclick: descargarActual }, icono('descargar', 16), `Descargar ${s.fmt.toUpperCase()}`),
    ].filter(Boolean));
  }

  let turno = 0;
  async function pintarVista() {
    const mio = ++turno;
    const l = logo();
    const textos = [];
    if (s.ver === 'blanco' && archivo()?.calado) textos.push('La versión blanca usa el isotipo calado oficial del brandbook.');
    if (l.grupo === 'institucionales' && s.ori === 'horizontal') textos.push('La horizontal es una versión especial: úsala solo cuando la vertical no funcione por espacio o producción.');
    if (l.nota) textos.push(l.nota);
    textos.push('Incluye el área autónoma definida por el manual alrededor del logo.');
    notas.replaceChildren(...textos.map((t) => el('p', {}, t)));

    lienzo.className = 'lg-lienzo' + (s.fondo === 'sin' ? ' cuadros' : '');
    try {
      const c = await componer();
      if (mio !== turno) return; // hubo otro cambio mientras se cargaba
      lienzo.innerHTML = c.texto;
      const svg = lienzo.firstElementChild;
      const ajuste = Math.min(560 / c.W, 360 / c.H);
      svg.setAttribute('width', Math.round(c.W * ajuste));
      svg.setAttribute('height', Math.round(c.H * ajuste));
      svg.classList.add('lg-svg');
      if (s.fmt === 'pdf') {
        const m = medidasPdf(c);
        medidas.textContent = `${nombreArchivo()} · ${m.w.toFixed(0)} × ${m.h.toFixed(0)} mm`;
      } else if (s.fmt === 'svg') {
        medidas.textContent = `${nombreArchivo()} · vectorial`;
      } else {
        const k = s.ancho / c.vw;
        medidas.textContent = `${nombreArchivo()} · ${Math.round(c.W * k)} × ${Math.round(c.H * k)} px`;
      }
    } catch (e) {
      console.error(e);
      if (mio === turno) lienzo.replaceChildren(el('div', { class: 'vacio' }, 'No se pudo cargar el archivo del logo.'));
    }
  }

  function pintar() {
    normalizar();
    pintarGaleria();
    pintarPanel();
    pintarVista();
  }

  // ------------------------------------------------ descargas
  function nombreArchivo() {
    const l = logo();
    return [
      l.id,
      orientaciones().length > 1 ? s.ori : null,
      s.ver,
      s.fondo === 'sin' ? 'transparente' : `fondo-${s.fondo}`,
      s.fmt === 'png' || s.fmt === 'jpg' ? `${s.ancho}px` : null,
    ].filter(Boolean).join('-') + '.' + s.fmt;
  }

  async function rasterizar(c, tipo) {
    const k = s.ancho / c.vw;
    const w = Math.round(c.W * k), h = Math.round(c.H * k);
    const texto = c.texto.replace(/width="[\d.]+" height="[\d.]+"/, `width="${w}" height="${h}"`);
    const url = URL.createObjectURL(new Blob([texto], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; });
      const lienzoR = document.createElement('canvas');
      lienzoR.width = w;
      lienzoR.height = h;
      const g = lienzoR.getContext('2d');
      if (tipo === 'image/jpeg') { g.fillStyle = FONDO[s.fondo] || '#ffffff'; g.fillRect(0, 0, w, h); }
      g.drawImage(img, 0, 0, w, h);
      return await new Promise((ok) => lienzoR.toBlob(ok, tipo, 0.95));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function crearPdf(c) {
    await cargarLibreriasPdf();
    const m = medidasPdf(c);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: [m.w, m.h], orientation: m.w > m.h ? 'landscape' : 'portrait', compress: true });
    if (esVector()) {
      const cont = el('div', { style: { position: 'absolute', left: '-99999px', top: '0' } });
      cont.innerHTML = c.texto;
      document.body.append(cont);
      try { await doc.svg(cont.firstElementChild, { x: 0, y: 0, width: m.w, height: m.h }); } finally { cont.remove(); }
    } else {
      if (FONDO[s.fondo]) { doc.setFillColor(FONDO[s.fondo]); doc.rect(0, 0, m.w, m.h, 'F'); }
      doc.addImage(c.dataUrl, 'PNG', c.pad * m.escala, c.pad * m.escala, c.vw * m.escala, c.vh * m.escala, undefined, 'SLOW');
    }
    doc.setProperties({ title: nombreArchivo().replace(/\.pdf$/, ''), creator: 'dae.bot' });
    return doc.output('blob');
  }

  async function descargarActual(e) {
    const boton = e.currentTarget;
    boton.disabled = true;
    try {
      const c = await componer();
      const nombre = nombreArchivo();
      if (s.fmt === 'svg') descargar(nombre, c.texto, 'image/svg+xml');
      else if (s.fmt === 'png') descargar(nombre, await rasterizar(c, 'image/png'));
      else if (s.fmt === 'jpg') descargar(nombre, await rasterizar(c, 'image/jpeg'));
      else descargar(nombre, await crearPdf(c));
    } catch (err) {
      console.error(err);
      toast('No se pudo generar el archivo');
    } finally {
      boton.disabled = false;
    }
  }

  let promesaPdf = null;
  function cargarLibreriasPdf() {
    if (window.jspdf?.jsPDF?.API?.svg) return Promise.resolve();
    const cargar = (src) => new Promise((ok, mal) => {
      const sc = el('script', { src });
      sc.onload = ok;
      sc.onerror = () => mal(new Error('No se pudo cargar ' + src));
      document.head.append(sc);
    });
    promesaPdf ??= cargar(ctx.recurso('nucleo/vendor/jspdf.umd.min.js'))
      .then(() => cargar(ctx.recurso('nucleo/vendor/svg2pdf.umd.min.js')));
    return promesaPdf;
  }

  if (!lista.length) {
    raiz.replaceChildren(el('div', { class: 'texto' }, el('div', { class: 'vacio' }, 'No hay logos en marca/marca.json.')));
    return () => estilos.remove();
  }
  pintar();
  return () => estilos.remove();
}
