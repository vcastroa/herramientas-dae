// ============================================================================
// REGISTRO DE HERRAMIENTAS
// Para agregar una herramienta: crea su carpeta con un manifiesto.js y
// añade la ruta a HERRAMIENTAS. La carcasa arma el menú y el inicio sola.
// Guía completa: docs/AGREGAR-HERRAMIENTA.md
// ============================================================================

export const SITIO = {
  nombre: 'dae.bot',
  version: '0.04', // subir en cada actualización y anotar el cambio en CHANGELOG.md
  titulo: 'Herramientas de la DAE',
  bajada: 'Reportes, presupuesto, marca y calculadoras para el trabajo diario del equipo. Sin instalar nada.',
  equipo: 'DAE Nacional · Santo Tomás',
  contacto: '', // correo de la persona a cargo del sitio, por ejemplo: 'nombre@santotomas.cl'
};

// Orden en que aparecen las categorías en el menú y en el inicio.
// color: 1 = acento principal (marino), 2 = acento 2 (vino), 3 = acento 3 (oliva).
export const CATEGORIAS = [
  { id: 'reportes', color: 1, nombre: 'Reportes', icono: 'grafico', descripcion: 'Sube un Excel con formato estándar y descarga el reporte.' },
  { id: 'presupuesto', color: 3, nombre: 'Presupuesto', icono: 'billetera', descripcion: 'Distribución y planillas presupuestarias.' },
  { id: 'marca', color: 2, nombre: 'Marca y diseño', icono: 'paleta', descripcion: 'Colores, logos y piezas según el manual de marca.' },
  { id: 'calculadoras', color: 1, nombre: 'Calculadoras', icono: 'calculadora', descripcion: 'Cálculos puntuales con criterios explícitos.' },
];

// Rutas (relativas a esta carpeta) de cada herramienta. El orden define el menú.
export const HERRAMIENTAS = [
  'marca/logos',
  'marca/paletas',
  'calculadoras/dias-compensatorios',
];

// Ids que aparecen como destacadas en el inicio.
export const DESTACADAS = ['logos', 'paletas', 'dias-compensatorios'];
