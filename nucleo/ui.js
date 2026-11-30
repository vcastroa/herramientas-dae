// Ayudas de interfaz compartidas por la carcasa y las herramientas.

/** Crea un elemento. attrs: class, html, on<Evento>, y cualquier atributo. */
export function el(etiqueta, attrs = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') nodo.className = v;
    else if (k === 'html') nodo.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') {
      for (const [p, val] of Object.entries(v)) {
        if (p.startsWith('--')) nodo.style.setProperty(p, val); // variables CSS
        else nodo.style[p] = val;
      }
    }
    else if (k.startsWith('on') && typeof v === 'function') nodo.addEventListener(k.slice(2).toLowerCase(), v);
    else nodo.setAttribute(k, v === true ? '' : v);
  }
  agregar(nodo, hijos);
  return nodo;
}

function agregar(nodo, hijos) {
  for (const h of hijos.flat(Infinity)) {
    if (h === null || h === undefined || h === false) continue;
    nodo.append(h instanceof Node ? h : document.createTextNode(String(h)));
  }
}

export const $ = (sel, raiz = document) => raiz.querySelector(sel);

/** Texto en minúsculas y sin tildes, para búsquedas. */
export function normalizar(texto) {
  return String(texto || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

// Íconos de trazo (estilo Lucide, licencia ISC).
const ICONOS = {
  buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  inicio: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V13h6v9"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  luna: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  calendario: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  paleta: '<circle cx="13.5" cy="6.5" r="1.3"/><circle cx="17.5" cy="10.5" r="1.3"/><circle cx="8.5" cy="7.5" r="1.3"/><circle cx="6.5" cy="12.5" r="1.3"/><path d="M12 2a10 10 0 0 0 0 20c.9 0 1.6-.7 1.6-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.5-.7-.5-1.1 0-.9.8-1.7 1.7-1.7h2c3 0 5.6-2.5 5.6-5.5C22 6 17.5 2 12 2z"/>',
  imagen: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  archivo: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  subir: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  descargar: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  copiar: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  calculadora: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  billetera: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  grafico: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  externo: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  candado: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  estrella: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
};

export function icono(nombre, tam = 18) {
  const span = document.createElement('span');
  span.innerHTML = `<svg class="ico" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ICONOS.archivo}</svg>`;
  return span.firstChild;
}

/** Reemplaza los elementos con data-icono="nombre" por su ícono. */
export function pintarIconos(raiz = document) {
  raiz.querySelectorAll('[data-icono]').forEach((n) => {
    n.replaceChildren(icono(n.dataset.icono, Number(n.dataset.tam) || 18));
  });
}

let temporizador;
export function toast(mensaje) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = mensaje;
  t.classList.add('visible');
  clearTimeout(temporizador);
  temporizador = setTimeout(() => t.classList.remove('visible'), 1800);
}

export async function copiar(texto, aviso = 'Copiado') {
  try {
    await navigator.clipboard.writeText(texto);
  } catch {
    const ta = el('textarea', { style: { position: 'fixed', opacity: '0' } });
    ta.value = texto;
    document.body.append(ta);
    ta.select();
    try { document.execCommand('copy'); } catch { toast('No se pudo copiar'); ta.remove(); return; }
    ta.remove();
  }
  toast(aviso);
}

/** Descarga un Blob o texto como archivo. */
export function descargar(nombre, contenido, tipo = 'text/plain;charset=utf-8') {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Control segmentado (grupo de botones excluyentes).
 * opciones: [{ valor, etiqueta }], alCambiar(valor)
 */
export function segmentado(opciones, valorInicial, alCambiar, { columnas = 3, etiqueta = '', deshabilitado = null } = {}) {
  const cont = el('div', { class: 'seg', role: 'group', 'aria-label': etiqueta, style: { '--cols': Math.min(columnas, opciones.length) } });
  const botones = opciones.map((o) => {
    const motivo = deshabilitado ? deshabilitado(o.valor) : null; // texto que explica por qué no se puede
    return el('button', {
      type: 'button',
      disabled: !!motivo,
      title: motivo || null,
      'aria-pressed': String(o.valor === valorInicial),
      onclick: () => {
        botones.forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btnPorValor.get(o.valor).setAttribute('aria-pressed', 'true');
        alCambiar(o.valor);
      },
    }, o.etiqueta);
  });
  const btnPorValor = new Map(opciones.map((o, i) => [o.valor, botones[i]]));
  cont.append(...botones);
  return cont;
}

/** Selector numérico − n + */
export function pasoNumerico(valor, { min = 1, max = 10 } = {}, alCambiar) {
  const salida = el('output', {}, valor);
  const cambiar = (d) => {
    valor = Math.min(max, Math.max(min, valor + d));
    salida.textContent = valor;
    alCambiar(valor);
  };
  return el('div', { class: 'paso' },
    el('button', { type: 'button', 'aria-label': 'Menos', onclick: () => cambiar(-1) }, '−'),
    salida,
    el('button', { type: 'button', 'aria-label': 'Más', onclick: () => cambiar(1) }, '+'));
}

export function grupo(titulo, ...contenido) {
  return el('div', { class: 'grupo' }, el('div', { class: 'grupo-titulo' }, titulo), ...contenido);
}

/** Convierte un texto en un nombre apto para archivos o variables CSS. */
export function slug(texto) {
  return normalizar(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'color';
}
