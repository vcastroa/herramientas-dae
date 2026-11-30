// Carcasa de dae.bot: carga el registro, arma menú e inicio, enruta y monta herramientas.
import { SITIO, CATEGORIAS, HERRAMIENTAS, DESTACADAS } from '../herramientas/registro.js';
import { cargarMarca } from './marca.js';
import { el, $, icono, pintarIconos, normalizar, toast } from './ui.js';

const RAIZ = new URL('../', import.meta.url);
const CARPETA_HERRAMIENTAS = new URL('../herramientas/', import.meta.url);
const CLAVE_TEMA = 'daebot-tema';

const estado = {
  herramientas: [],
  marca: null,
  desmontar: null,
  archivo: null, // archivo soltado en el inicio, para entregarlo a la herramienta
  turno: 0,
};

// ---------------------------------------------------------------- arranque
async function iniciar() {
  pintarIconos();
  iniciarTema();
  estado.marca = await cargarMarca(new URL('marca/marca.json', RAIZ));
  await cargarHerramientas();
  construirNav();
  conectarBusqueda();
  conectarMenuMovil();
  window.addEventListener('hashchange', enrutar);
  enrutar();
}

async function cargarHerramientas() {
  const resultados = await Promise.allSettled(
    HERRAMIENTAS.map(async (ruta) => {
      const base = new URL(ruta.replace(/\/?$/, '/'), CARPETA_HERRAMIENTAS);
      const m = (await import(new URL('manifiesto.js', base).href)).default;
      if (!m?.id || !m?.nombre) throw new Error('Manifiesto sin id o nombre');
      return { tipo: 'modulo', acepta: [], etiquetas: [], ...m, base, ruta };
    })
  );
  resultados.forEach((r, i) => {
    if (r.status === 'fulfilled') estado.herramientas.push(r.value);
    else console.error(`No se pudo cargar la herramienta "${HERRAMIENTAS[i]}":`, r.reason);
  });
}

const textoBusqueda = (h) => normalizar([h.nombre, h.descripcion, ...(h.etiquetas || [])].join(' '));
const claseCat = (idCat) => 'cat-' + (CATEGORIAS.find((c) => c.id === idCat)?.color || 1);
const iconoDe = (h) => h.icono || CATEGORIAS.find((c) => c.id === h.categoria)?.icono || 'archivo';

// ---------------------------------------------------------------- tema
const temaActual = () => document.documentElement.dataset.tema || 'claro';

function iniciarTema() {
  const btn = $('#btn-tema');
  const pintar = () => {
    const oscuro = temaActual() === 'oscuro';
    btn.replaceChildren(icono(oscuro ? 'sol' : 'luna'));
    btn.setAttribute('aria-label', oscuro ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
  };
  btn.addEventListener('click', () => {
    const nuevo = temaActual() === 'oscuro' ? 'claro' : 'oscuro';
    document.documentElement.dataset.tema = nuevo;
    try { localStorage.setItem(CLAVE_TEMA, nuevo); } catch {}
    pintar();
    sincronizarMarcos();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    let guardado = null;
    try { guardado = localStorage.getItem(CLAVE_TEMA); } catch {}
    if (guardado) return;
    document.documentElement.dataset.tema = e.matches ? 'oscuro' : 'claro';
    pintar();
    sincronizarMarcos();
  });
  pintar();
}

/** Las herramientas HTML embebidas reciben el tema vía data-theme (si lo soportan). */
function sincronizarMarcos() {
  document.querySelectorAll('iframe.marco').forEach((f) => {
    try {
      f.contentDocument.documentElement.setAttribute('data-theme', temaActual() === 'oscuro' ? 'dark' : 'light');
    } catch { /* otro origen: no se puede */ }
  });
}

// ---------------------------------------------------------------- menú lateral
function construirNav() {
  const nav = $('#nav');
  nav.replaceChildren(
    el('a', { href: '#/', class: 'nav-item', 'data-ruta': 'inicio' }, icono('inicio', 16), 'Inicio')
  );
  for (const cat of CATEGORIAS) {
    const lista = estado.herramientas.filter((h) => h.categoria === cat.id);
    if (!lista.length) continue;
    nav.append(
      el('div', { class: 'nav-grupo' },
        el('div', { class: 'nav-titulo ' + claseCat(cat.id) }, el('span', { class: 'marca-cat' }), cat.nombre),
        lista.map((h) =>
          el('a', { href: '#/h/' + h.id, class: 'nav-item ' + claseCat(h.categoria), 'data-ruta': h.id, 'data-busqueda': textoBusqueda(h) },
            icono(iconoDe(h), 16), el('span', {}, h.nombre))))
    );
  }
  nav.append(el('p', { class: 'nav-vacio', id: 'nav-sin-resultados', hidden: true }, 'Sin resultados.'));
  const pie = $('.lateral-pie');
  if (pie && SITIO.version && !$('.version', pie)) pie.append(el('span', { class: 'version mono' }, 'v' + SITIO.version));
}

function marcarActivo(ruta) {
  document.querySelectorAll('.nav-item').forEach((a) => a.classList.toggle('activo', a.dataset.ruta === ruta));
}

// ---------------------------------------------------------------- búsqueda
function filtrar(consulta) {
  const q = normalizar(consulta).trim();
  let visibles = 0;
  document.querySelectorAll('#nav .nav-grupo').forEach((g) => {
    let n = 0;
    g.querySelectorAll('.nav-item').forEach((a) => {
      const ok = !q || a.dataset.busqueda.includes(q);
      a.hidden = !ok;
      if (ok) n++;
    });
    g.hidden = n === 0;
    visibles += n;
  });
  $('#nav-sin-resultados').hidden = !q || visibles > 0;

  // En el inicio, también filtra las tarjetas.
  document.querySelectorAll('.inicio [data-busqueda]').forEach((t) => { t.hidden = !!q && !t.dataset.busqueda.includes(q); });
  document.querySelectorAll('.inicio .seccion[data-categoria]').forEach((s) => {
    s.hidden = !!q && !s.querySelector('[data-busqueda]:not([hidden])');
  });
  const dest = $('.inicio .destacadas');
  if (dest) dest.hidden = !!q;
}

function primerResultado() {
  return [...document.querySelectorAll('#nav .nav-grupo .nav-item')].find((a) => !a.hidden && !a.closest('[hidden]'));
}

function conectarBusqueda() {
  const input = $('#buscar');
  input.addEventListener('input', () => {
    filtrar(input.value);
    const z = $('#zona-buscar');
    if (z) z.value = input.value;
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const a = primerResultado(); if (a) { location.hash = a.getAttribute('href'); limpiarBusqueda(); } }
    if (e.key === 'Escape') { limpiarBusqueda(); input.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      abrirMenuMovil();
      input.focus();
      input.select();
    }
  });
}

function limpiarBusqueda() {
  $('#buscar').value = '';
  const z = $('#zona-buscar');
  if (z) z.value = '';
  filtrar('');
}

// ---------------------------------------------------------------- menú móvil
function abrirMenuMovil() {
  if (!matchMedia('(max-width: 860px)').matches) return;
  $('#lateral').classList.add('abierta');
  $('#velo').classList.add('visible');
}
function cerrarMenuMovil() {
  $('#lateral').classList.remove('abierta');
  $('#velo').classList.remove('visible');
}
function conectarMenuMovil() {
  $('#btn-menu').addEventListener('click', abrirMenuMovil);
  $('#velo').addEventListener('click', cerrarMenuMovil);
}

// ---------------------------------------------------------------- enrutador
async function enrutar() {
  const turno = ++estado.turno; // si llega otra navegación mientras esta carga, gana la última
  if (estado.desmontar) {
    try { estado.desmontar(); } catch (e) { console.error(e); }
    estado.desmontar = null;
  }
  const vista = $('#vista');
  vista.replaceChildren();
  vista.className = 'vista';
  $('#barra-acciones').replaceChildren();
  cerrarMenuMovil();
  window.scrollTo(0, 0);

  // La ruta puede traer parámetros: #/h/paletas?m=ust&c=284639,B7BF10
  const [ruta, consulta = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [seccion, id] = ruta.split('/');
  const parametros = new URLSearchParams(consulta);
  if (seccion === 'h') {
    marcarActivo(id);
    const h = estado.herramientas.find((x) => x.id === id);
    return h ? mostrarHerramienta(h, parametros, turno) : mostrarNoEncontrada();
  }
  if (seccion === 'acerca') { marcarActivo('acerca'); return mostrarAcerca(); }
  marcarActivo('inicio');
  mostrarInicio();
}

function ponerTitulo(...contenido) {
  $('#barra-titulo').replaceChildren(...contenido);
}

// ---------------------------------------------------------------- vista: herramienta
async function mostrarHerramienta(h, parametros = new URLSearchParams(), turno = estado.turno) {
  const cat = CATEGORIAS.find((c) => c.id === h.categoria);
  document.title = `${h.nombre} · ${SITIO.nombre}`;
  ponerTitulo(
    el('div', { class: 'barra-linea' },
      cat ? el('span', { class: 'miga ' + claseCat(cat.id) }, el('span', { class: 'marca-cat' }), cat.nombre) : null,
      el('h1', {}, h.nombre),
      h.estado ? el('span', { class: 'insignia insignia-acento ' + claseCat(h.categoria) }, h.estado) : null),
    h.descripcion ? el('p', { class: 'barra-desc' }, h.descripcion) : null
  );
  const vista = $('#vista');

  try {
    if (h.tipo === 'html') {
      // Herramienta autocontenida en un solo HTML: se muestra embebida.
      const src = new URL(h.archivo || 'index.html', h.base).href;
      $('#barra-acciones').append(
        el('a', { class: 'btn btn-chico', href: src, target: '_blank', rel: 'noopener' }, icono('externo', 15), 'Abrir aparte'));
      const marco = el('iframe', { class: 'marco', src, title: h.nombre });
      marco.addEventListener('load', sincronizarMarcos);
      vista.classList.add('vista-marco');
      vista.append(marco);
      return;
    }
    // Herramienta nativa: módulo con función montar(contenedor, ctx).
    const mod = await import(new URL(h.modulo || 'herramienta.js', h.base).href);
    if (turno !== estado.turno) return; // el usuario ya navegó a otra parte
    const contenedor = el('div', { class: 'herr-raiz' });
    vista.append(contenedor);
    const ctx = {
      marca: estado.marca,
      herramienta: h,
      archivo: estado.archivo,
      parametros, // parámetros de la URL (para enlaces compartibles)
      enlace: (params) => `${location.href.split('#')[0]}#/h/${h.id}${params ? '?' + params : ''}`,
      recurso: (ruta) => new URL(ruta, RAIZ).href, // ruta relativa a la raíz del sitio
      local: (ruta) => new URL(ruta, h.base).href, // ruta relativa a la carpeta de la herramienta
    };
    estado.archivo = null;
    const salida = await mod.montar(contenedor, ctx);
    if (typeof salida === 'function') estado.desmontar = salida;
  } catch (e) {
    console.error(e);
    vista.replaceChildren(el('div', { class: 'texto' },
      el('div', { class: 'error-caja' },
        el('strong', {}, 'No se pudo abrir esta herramienta. '),
        'Revisa la consola del navegador para ver el detalle.')));
  }
}

function mostrarNoEncontrada() {
  ponerTitulo(el('h1', {}, 'No encontrada'));
  $('#vista').append(el('div', { class: 'texto' },
    el('h2', {}, 'Esta herramienta no existe'),
    el('p', {}, 'Puede que haya cambiado de nombre o se haya retirado.'),
    el('p', {}, el('a', { href: '#/' }, 'Volver al inicio'))));
}

// ---------------------------------------------------------------- vista: inicio
function tarjeta(h) {
  return el('a', { class: 'tarjeta ' + claseCat(h.categoria), href: '#/h/' + h.id, 'data-busqueda': textoBusqueda(h) },
    el('div', { class: 'tarjeta-cab' },
      el('span', { class: 'tarjeta-icono' }, icono(iconoDe(h), 18)),
      h.estado ? el('span', { class: 'insignia' }, h.estado) : null),
    el('h3', {}, h.nombre),
    el('p', {}, h.descripcion || ''));
}

function mostrarInicio() {
  document.title = `${SITIO.nombre} · ${SITIO.titulo}`;
  ponerTitulo(el('h1', {}, 'Inicio'));

  const destacadas = DESTACADAS.map((id) => estado.herramientas.find((h) => h.id === id)).filter(Boolean);

  const raiz = el('div', { class: 'inicio' },
    el('section', { class: 'hero' },
      el('h2', { class: 'hero-titulo' }, SITIO.titulo),
      el('p', { class: 'hero-lead' }, SITIO.bajada),
      zonaDeCarga(),
      el('p', { class: 'hero-nota' }, icono('candado', 14), 'Todo se procesa en tu navegador: ningún archivo sale de tu computador.')),
    destacadas.length
      ? el('section', { class: 'seccion destacadas' },
          el('div', { class: 'seccion-cab' }, el('h2', {}, 'Destacadas')),
          el('div', { class: 'tarjetas' }, destacadas.map(tarjeta)))
      : null,
    CATEGORIAS.map((cat) => {
      const lista = estado.herramientas.filter((h) => h.categoria === cat.id);
      return el('section', { class: 'seccion', 'data-categoria': cat.id },
        el('div', { class: 'seccion-cab ' + claseCat(cat.id) }, el('span', { class: 'marca-cat' }), el('h2', {}, cat.nombre), el('p', {}, cat.descripcion)),
        lista.length
          ? el('div', { class: 'tarjetas' }, lista.map(tarjeta))
          : el('div', { class: 'tarjeta-vacia' }, 'Próximamente.'));
    })
  );
  $('#vista').append(raiz);
}

function zonaDeCarga() {
  const entrada = el('input', {
    id: 'zona-buscar', type: 'search', autocomplete: 'off',
    placeholder: 'Busca una herramienta o suelta un archivo aquí',
    'aria-label': 'Buscar herramientas',
  });
  const archivo = el('input', { type: 'file', hidden: true });
  const mensaje = el('div', { class: 'zona-msg', hidden: true });
  const zona = el('div', { class: 'zona' },
    el('label', { class: 'zona-entrada' }, icono('buscar', 20), entrada),
    el('div', { class: 'zona-pie' },
      el('button', { type: 'button', onclick: () => archivo.click() }, icono('subir', 16), 'Elegir archivo'),
      el('button', { type: 'button', onclick: () => irAlAzar() }, icono('estrella', 16), 'Sorpréndeme')),
    mensaje, archivo);

  entrada.addEventListener('input', () => { $('#buscar').value = entrada.value; filtrar(entrada.value); });
  entrada.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const a = primerResultado(); if (a) { location.hash = a.getAttribute('href'); limpiarBusqueda(); } }
  });
  archivo.addEventListener('change', () => archivo.files[0] && recibirArchivo(archivo.files[0], mensaje));

  ['dragenter', 'dragover'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add('arrastrando'); }));
  ['dragleave', 'drop'].forEach((ev) => zona.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.remove('arrastrando'); }));
  zona.addEventListener('drop', (e) => { const f = e.dataTransfer?.files?.[0]; if (f) recibirArchivo(f, mensaje); });
  return zona;
}

function irAlAzar() {
  const lista = estado.herramientas;
  if (lista.length) location.hash = '#/h/' + lista[Math.floor(Math.random() * lista.length)].id;
}

/** Busca qué herramientas aceptan la extensión del archivo y lo entrega a la elegida. */
function recibirArchivo(f, mensaje) {
  const ext = '.' + (f.name.split('.').pop() || '').toLowerCase();
  const candidatas = estado.herramientas.filter((h) => (h.acepta || []).map((x) => x.toLowerCase()).includes(ext));
  mensaje.hidden = false;
  if (candidatas.length === 1) {
    estado.archivo = f;
    location.hash = '#/h/' + candidatas[0].id;
    return;
  }
  if (!candidatas.length) {
    mensaje.replaceChildren(el('span', {}, `Todavía ninguna herramienta recibe archivos ${ext}.`));
    return;
  }
  mensaje.replaceChildren(
    el('span', {}, `Varias herramientas pueden usar "${f.name}". ¿Cuál quieres abrir?`),
    el('div', { class: 'fila', style: { flexWrap: 'wrap' } },
      candidatas.map((h) => el('button', {
        type: 'button', class: 'btn btn-chico',
        onclick: () => { estado.archivo = f; location.hash = '#/h/' + h.id; },
      }, h.nombre))));
}

// ---------------------------------------------------------------- vista: acerca
function mostrarAcerca() {
  document.title = `Acerca de · ${SITIO.nombre}`;
  ponerTitulo(el('h1', {}, 'Acerca de'));
  $('#vista').append(el('div', { class: 'texto' },
    el('h2', {}, `Qué es ${SITIO.nombre}`),
    el('p', {}, 'Una colección de herramientas pequeñas para automatizar reportes, planillas, cálculos y piezas de marca del equipo. Cada herramienta funciona por separado y se puede reemplazar sin afectar a las demás.'),
    el('h3', {}, 'Privacidad'),
    el('ul', {},
      el('li', {}, 'Todo se procesa en tu navegador. Los archivos que subes no se envían a ningún servidor.'),
      el('li', {}, 'No hay cuentas, registros ni seguimiento.'),
      el('li', {}, 'La página es accesible con el enlace: no publiques en ella datos personales.')),
    el('h3', {}, 'Mantención'),
    el('ul', {},
      el('li', {}, 'Los colores institucionales y los logos viven en marca/marca.json y marca/logos/.'),
      el('li', {}, 'Cada herramienta es una carpeta dentro de herramientas/, con su manifiesto.js.'),
      el('li', {}, 'La guía para agregar herramientas está en docs/AGREGAR-HERRAMIENTA.md del repositorio.')),
    el('p', {}, SITIO.equipo + (SITIO.contacto ? ' · ' + SITIO.contacto : '')),
    el('p', { class: 'mono', style: { fontSize: '.8rem' } }, `Versión ${SITIO.version || '—'} · ${estado.herramientas.length} herramientas cargadas`)));
}

iniciar().catch((e) => {
  console.error(e);
  toast('Error al iniciar el sitio');
});
