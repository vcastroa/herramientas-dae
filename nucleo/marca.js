// Carga marca/marca.json: única fuente de verdad de colores, logos, tipografías y normas.
// La paleta de la interfaz del sitio es independiente y vive en estilos/base.css.
import { slug } from './ui.js';

const VACIA = { nombre: '', instituciones: [], colores: [], tipografias: [], logos: [], normas: [], usosIncorrectos: [] };

export async function cargarMarca(url) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const marca = { ...VACIA, ...(await r.json()) };
    if (!marca.colores.length) marca.colores = coloresDeInstituciones(marca.instituciones);
    return marca;
  } catch (e) {
    console.error('No se pudo leer marca.json:', e);
    return { ...VACIA };
  }
}

/** Lista única de colores corporativos y complementarios (para el generador de paletas). */
function coloresDeInstituciones(instituciones = []) {
  const porHex = new Map();
  for (const ins of instituciones) {
    for (const c of [...(ins.corporativos || []), ...(ins.complementarios || [])]) {
      const clave = c.hex.toLowerCase();
      if (porHex.has(clave)) {
        porHex.get(clave).instituciones.push(ins.sigla || ins.nombre);
        continue;
      }
      porHex.set(clave, {
        id: slug(c.nombre),
        nombre: c.nombre,
        hex: c.hex,
        pantone: c.pantone,
        instituciones: [ins.sigla || ins.nombre],
      });
    }
  }
  return [...porHex.values()].map((c) => ({ ...c, uso: `Pantone ${c.pantone} · ${c.instituciones.join(', ')}` }));
}

/** Institución por id. */
export function institucion(marca, id) {
  return (marca.instituciones || []).find((i) => i.id === id);
}
