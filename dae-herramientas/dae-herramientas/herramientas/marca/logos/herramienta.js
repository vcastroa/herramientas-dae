// Logos institucionales: catálogo filtrable desde marca/marca.json, vista sobre fondos
// y descarga en SVG o PNG (rasterizado en el navegador al ancho elegido).
import { el, icono, descargar, segmentado, grupo, toast, slug } from '../../../nucleo/ui.js';
import { normalizarHex } from '../../../nucleo/color.js';

const VERSIONES = [
  { valor: 'todas', etiqueta: 'Todas' },
  { valor: 'color', etiqueta: 'Color' },
  { valor: 'negativo', etiqueta: 'Negativo' },
  { valor: 'monocromo', etiqueta: 'Monocromo' },
];
const ANCHOS = [500, 1000, 2000];

export function montar(raiz, ctx) {
  const estilos = el('link', { rel: 'stylesheet', href: ctx.local('estilos.css') });
  document.head.append(estilos);

  const marca = ctx.marca;
  const logos = marca.logos || [];
  const primario = normalizarHex((marca.colores || []).find((c) => c.id === 'primario')?.hex) || '#1f6f78';
  const FONDOS = {
    claro: { etiqueta: 'Claro', css: '#ffffff', tipo: 'claro' },
    oscuro: { etiqueta: 'Oscuro', css: '#1a2125', tipo: 'oscuro' },
    marca: { etiqueta: 'Marca', css: primario, tipo: 'oscuro' },
    transparente: { etiqueta: 'Transp.', css: null, tipo: 'claro' },
  };
  const s = { entidad: 'todas', version: 'todas', fondo: 'claro', ancho: 1000 };

  const grilla = el('div', { class: 'logo-grilla' });
  const contador = el('p', { class: 'grupo-ayuda' });

  const panel = el('aside', { class: 'herr-panel' },
    grupo('Entidad', segmentado(
      [{ valor: 'todas', etiqueta: 'Todas' }, ...(marca.entidades || []).map((e) => ({ valor: e, etiqueta: e }))],
      s.entidad, (v) => { s.entidad = v; pintar(); }, { columnas: 3, etiqueta: 'Entidad' })),
    grupo('Versión', segmentado(VERSIONES, s.version, (v) => { s.version = v; pintar(); }, { columnas: 2, etiqueta: 'Versión' })),
    grupo('Fondo de prueba', segmentado(
      Object.entries(FONDOS).map(([valor, f]) => ({ valor, etiqueta: f.etiqueta })),
      s.fondo, (v) => { s.fondo = v; pintar(); }, { columnas: 4, etiqueta: 'Fondo de prueba' })),
    grupo('Ancho del PNG', segmentado(
      ANCHOS.map((a) => ({ valor: a, etiqueta: `${a} px` })),
      s.ancho, (v) => { s.ancho = v; }, { columnas: 3, etiqueta: 'Ancho del PNG' }),
      el('p', { class: 'grupo-ayuda' }, 'El PNG se descarga con fondo transparente.')),
    (marca.normas || []).length
      ? grupo('Normas de uso', el('ul', { class: 'logo-normas' }, marca.normas.map((n) => el('li', {}, n))))
      : null,
    marca.nota ? el('p', { class: 'logo-nota' }, marca.nota) : null);

  raiz.append(el('div', { class: 'herr' }, el('section', { class: 'herr-trabajo' }, contador, grilla), panel));

  function pintar() {
    const fondo = FONDOS[s.fondo];
    const lista = logos.filter((l) =>
      (s.entidad === 'todas' || l.entidad === s.entidad) && (s.version === 'todas' || l.version === s.version));
    contador.textContent = `${lista.length} de ${logos.length} logos`;
    if (!lista.length) {
      grilla.replaceChildren(el('div', { class: 'vacio' }, logos.length ? 'No hay logos con esos filtros.' : 'Aún no hay logos en marca/marca.json.'));
      return;
    }
    grilla.replaceChildren(...lista.map((l) => {
      const url = ctx.recurso(l.archivo);
      const esSvg = /\.svg$/i.test(l.archivo);
      const choca = l.fondo && l.fondo !== fondo.tipo;
      return el('article', { class: 'logo-tarjeta' },
        el('div', { class: 'logo-vista' + (fondo.css ? '' : ' cuadros'), style: fondo.css ? { background: fondo.css } : {} },
          el('img', { src: url, alt: l.nombre, loading: 'lazy' })),
        el('div', { class: 'logo-info' },
          el('h3', {}, l.nombre),
          el('div', { class: 'logo-meta' },
            el('span', { class: 'insignia' }, l.entidad),
            el('span', { class: 'insignia' }, l.version),
            l.orientacion ? el('span', { class: 'insignia' }, l.orientacion) : null),
          choca ? el('p', { class: 'logo-aviso' }, `Pensado para fondo ${l.fondo}.`) : null,
          el('div', { class: 'fila' },
            esSvg ? el('button', { type: 'button', class: 'btn btn-chico', onclick: () => bajarOriginal(l, url) }, icono('descargar', 14), 'SVG') : null,
            el('button', { type: 'button', class: 'btn btn-chico btn-primario', onclick: (e) => bajarPng(l, url, esSvg, e.currentTarget) }, icono('descargar', 14), 'PNG'))));
    }));
  }

  const nombreArchivo = (l, ext) => `${slug(l.id || l.nombre)}.${ext}`;

  async function bajarOriginal(l, url) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status);
      descargar(nombreArchivo(l, 'svg'), await r.blob());
    } catch (e) {
      console.error(e);
      toast('No se pudo descargar el archivo');
    }
  }

  async function bajarPng(l, url, esSvg, boton) {
    boton.disabled = true;
    try {
      if (!esSvg) { // ya es imagen rasterizada: se descarga tal cual
        const r = await fetch(url);
        descargar(l.archivo.split('/').pop(), await r.blob());
        return;
      }
      descargar(nombreArchivo(l, `${s.ancho}px.png`), await svgAPng(url, s.ancho));
    } catch (e) {
      console.error(e);
      toast('No se pudo generar el PNG');
    } finally {
      boton.disabled = false;
    }
  }

  pintar();
  return () => estilos.remove();
}

/** Rasteriza un SVG al ancho indicado, conservando la proporción. */
async function svgAPng(url, ancho) {
  const texto = await (await fetch(url)).text();
  const doc = new DOMParser().parseFromString(texto, 'image/svg+xml');
  const svg = doc.documentElement;
  let w = parseFloat(svg.getAttribute('width'));
  let h = parseFloat(svg.getAttribute('height'));
  const vb = (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  if ((!w || !h) && vb.length === 4) { w = vb[2]; h = vb[3]; }
  if (!w || !h) { w = 1000; h = 1000; }
  const alto = Math.round((ancho * h) / w);
  svg.setAttribute('width', ancho);
  svg.setAttribute('height', alto);
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
  const temporal = URL.createObjectURL(blob);
  try {
    const img = new Image();
    await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = temporal; });
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    lienzo.getContext('2d').drawImage(img, 0, 0, ancho, alto);
    return await new Promise((ok) => lienzo.toBlob(ok, 'image/png'));
  } finally {
    URL.revokeObjectURL(temporal);
  }
}
