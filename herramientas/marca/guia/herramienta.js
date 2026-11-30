// Guía de marca: versión consultable del brandbook (colores, áreas, tipografías y normas).
// Todo el contenido sale de marca/marca.json.
import { el, icono, copiar, segmentado, grupo } from '../../../nucleo/ui.js';
import { tintaSobre } from '../../../nucleo/color.js';
import { institucion } from '../../../nucleo/marca.js';

const SECCIONES = [
  { valor: 'colores', etiqueta: 'Colores' },
  { valor: 'areas', etiqueta: 'Áreas' },
  { valor: 'tipografias', etiqueta: 'Tipografías' },
  { valor: 'normas', etiqueta: 'Normas' },
];

export function montar(raiz, ctx) {
  const estilos = el('link', { rel: 'stylesheet', href: ctx.local('estilos.css') });
  document.head.append(estilos);

  const marca = ctx.marca;
  const s = { seccion: 'colores', inst: 'st' };

  const trabajo = el('section', { class: 'herr-trabajo' });
  const panel = el('aside', { class: 'herr-panel' });
  raiz.append(el('div', { class: 'herr' }, trabajo, panel));

  function pintarPanel() {
    const usaInst = s.seccion === 'colores' || s.seccion === 'areas';
    panel.replaceChildren(...[
      grupo('Sección', segmentado(SECCIONES, s.seccion, (v) => { s.seccion = v; pintar(); }, { columnas: 2, etiqueta: 'Sección' })),
      usaInst
        ? grupo('Institución', segmentado(
            (marca.instituciones || []).map((i) => ({ valor: i.id, etiqueta: i.sigla || i.nombre })),
            s.inst, (v) => { s.inst = v; pintar(); }, { columnas: 3, etiqueta: 'Institución' }))
        : null,
      grupo('Atajos',
        el('a', { class: 'btn', href: '#/h/logos' }, icono('imagen', 16), 'Generar un logo'),
        el('a', { class: 'btn', href: '#/h/paletas' }, icono('paleta', 16), 'Crear una paleta'),
        marca.brandbook ? el('a', { class: 'btn', href: ctx.recurso(marca.brandbook), target: '_blank', rel: 'noopener' }, icono('externo', 16), 'Brandbook completo (PDF)') : null),
      el('p', { class: 'gm-fuente' }, marca.fuente || '')].filter(Boolean));
  }

  function pintar() {
    pintarPanel();
    const vistas = { colores: vistaColores, areas: vistaAreas, tipografias: vistaTipografias, normas: vistaNormas };
    trabajo.replaceChildren(...[].concat(vistas[s.seccion]()).filter(Boolean));
  }

  // ------------------------------------------------ colores
  function filaDato(etiqueta, valor) {
    return el('button', { type: 'button', class: 'gm-dato', onclick: () => copiar(valor, `${etiqueta} copiado`), title: 'Copiar' },
      el('span', {}, etiqueta), el('b', { class: 'mono' }, valor), icono('copiar', 13));
  }

  function tarjetaColor(c, rol) {
    const t = tintaSobre(c.hex);
    return el('article', { class: 'gm-color' + (rol === 'Corporativo' ? ' grande' : '') },
      el('div', { class: 'gm-muestra', style: { background: c.hex, color: t } },
        el('span', { class: 'gm-rol' }, rol),
        el('strong', {}, c.nombre),
        el('span', { class: 'mono' }, `Pantone ${c.pantone}`)),
      el('div', { class: 'gm-datos' },
        filaDato('HEX', c.hex.toUpperCase()),
        filaDato('RGB', c.rgb.join(', ')),
        filaDato('CMYK', c.cmyk.join('/')),
        filaDato('Pantone', c.pantone)),
      c.nota ? el('p', { class: 'gm-nota' }, c.nota) : null);
  }

  function vistaColores() {
    const ins = institucion(marca, s.inst);
    if (!ins) return el('div', { class: 'vacio' }, 'Sin datos.');
    return [
      el('div', { class: 'gm-cab' }, el('h2', {}, ins.nombre),
        el('p', {}, 'Los colores corporativos son obligatorios en toda representación de la marca. Los complementarios enriquecen las piezas y diferencian a cada institución. Imprenta: Pantone primero, CMYK si no se puede. Pantalla: RGB o HEX.')),
      el('div', { class: 'gm-colores' },
        ins.corporativos.map((c) => tarjetaColor(c, 'Corporativo')),
        ins.complementarios.map((c) => tarjetaColor(c, 'Complementario'))),
    ];
  }

  // ------------------------------------------------ áreas
  function vistaAreas() {
    const ins = institucion(marca, s.inst);
    if (!ins?.areas?.length) {
      return el('div', { class: 'vacio' }, `${ins?.nombre || 'Esta institución'} no define colores por área. Revisa UST (facultades), IP, CFT o IP-CFT.`);
    }
    return [
      el('div', { class: 'gm-cab' }, el('h2', {}, `${ins.areasTitulo} · ${ins.sigla || ins.nombre}`),
        el('p', {}, 'Complementan la folletería y las piezas de cada área o facultad. Haz clic en un color para copiar su HEX.')),
      el('div', { class: 'gm-areas' }, ins.areas.map((a) => el('button', {
        type: 'button', class: 'gm-area', style: { background: a.hex, color: tintaSobre(a.hex) },
        onclick: () => copiar(a.hex, `${a.hex} copiado`),
      }, el('strong', {}, a.nombre), el('span', { class: 'mono' }, a.hex), el('span', { class: 'mono' }, `CMYK ${a.cmyk.join('/')}`)))),
      ins.notaAreas ? el('p', { class: 'gm-nota' }, ins.notaAreas) : null,
    ];
  }

  // ------------------------------------------------ tipografías
  function vistaTipografias() {
    return [
      el('div', { class: 'gm-cab' }, el('h2', {}, 'Tipografías'),
        el('p', {}, 'Cada familia tiene un uso definido. En documentos internos y piezas digitales, solo Arial.')),
      el('div', { class: 'gm-tipos' }, (marca.tipografias || []).map((t) => el('article', { class: 'gm-tipo' },
        el('div', { class: 'gm-tipo-cab' }, el('span', { class: 'insignia' }, t.uso)),
        el('p', { class: 'gm-especimen', style: { fontFamily: t.css } }, 'Aa Bb Ññ 0123'),
        el('h3', {}, t.familia),
        el('p', {}, t.detalle),
        el('p', { class: 'gm-pesos' }, t.pesos.join(' · ')),
        t.disponible ? null : el('p', { class: 'gm-nota' }, 'Tipografía con licencia: el muestrario se ve bien solo si está instalada en tu equipo. Pídela a Marketing.')))),
    ];
  }

  // ------------------------------------------------ normas
  function ejemploArea() {
    const logo = (marca.logos || []).find((l) => l.id === 'st-vertical-color');
    if (!logo) return null;
    const alto = 130;
    return el('div', { class: 'gm-ej-area', style: { padding: `${Math.round(logo.modulo * alto)}px` } },
      el('img', { src: ctx.recurso(logo.archivo), alt: 'Logo Santo Tomás con su área autónoma', style: { height: alto + 'px' } }));
  }

  function ejemplosIncorrectos() {
    const logo = (marca.logos || []).find((l) => l.id === 'st-horizontal-color');
    if (!logo) return null;
    const casos = [
      { t: 'Deformar', st: { transform: 'scaleX(1.45)' } },
      { t: 'Condensar', st: { transform: 'scaleX(.6)' } },
      { t: 'Torcer', st: { transform: 'rotate(-14deg)' } },
      { t: 'Cambiar el color', st: { filter: 'hue-rotate(150deg) saturate(3)' } },
      { t: 'Fondo con ruido', fondo: 'ruido' },
      { t: 'Color sobre fondo oscuro', fondo: 'oscuro' },
    ];
    return el('div', { class: 'gm-incorrectos' }, casos.map((c) =>
      el('figure', { class: 'gm-mal' },
        el('div', { class: 'gm-mal-vista' + (c.fondo ? ' ' + c.fondo : '') },
          el('img', { src: ctx.recurso(logo.archivo), alt: '', style: c.st || {} }),
          el('span', { class: 'gm-x', 'aria-hidden': 'true' })),
        el('figcaption', {}, c.t))));
  }

  function vistaNormas() {
    const normas = marca.normas || [];
    const min = marca.tamanoMinimo || { mm: 22, px: 83 };
    return [
      el('div', { class: 'gm-cab' }, el('h2', {}, 'Normas del logo'),
        el('p', {}, 'Reproduce siempre la marca desde un archivo original: el generador de logos ya entrega la versión y el margen correctos.')),
      el('div', { class: 'gm-destacadas' },
        el('article', { class: 'gm-norma ancha' },
          el('div', {}, el('h3', {}, normas.find((n) => n.id === 'area')?.titulo || 'Área autónoma'),
            el('p', {}, normas.find((n) => n.id === 'area')?.texto || '')),
          ejemploArea()),
        el('article', { class: 'gm-norma gm-minimo' },
          el('h3', {}, 'Tamaño mínimo'),
          el('div', { class: 'gm-cifras' },
            el('div', {}, el('b', { class: 'mono' }, `${min.px} px`), el('span', {}, 'pantalla')),
            el('div', {}, el('b', { class: 'mono' }, `${min.mm} mm`), el('span', {}, 'impreso'))),
          el('p', {}, 'Ancho mínimo del logo. No hay límite máximo.'))),
      el('div', { class: 'gm-normas' }, normas.filter((n) => !['area', 'minimo'].includes(n.id)).map((n) =>
        el('article', { class: 'gm-norma' }, el('h3', {}, n.titulo), el('p', {}, n.texto)))),
      el('div', { class: 'gm-cab' }, el('h2', {}, 'Usos incorrectos'),
        el('p', {}, 'Los únicos usos correctos son los del brandbook. Cualquier alteración es incorrecta, por ejemplo:')),
      ejemplosIncorrectos(),
      el('ul', { class: 'gm-lista' }, (marca.usosIncorrectos || []).map((u) => el('li', {}, u))),
    ];
  }

  pintar();
  return () => estilos.remove();
}
