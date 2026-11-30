// Carga marca/marca.json (única fuente de verdad de colores, logos y normas)
// La paleta de la interfaz del sitio es independiente y vive en estilos/base.css.

const VACIA = { nombre: '', colores: [], tipografias: [], entidades: [], logos: [], normas: [] };

export async function cargarMarca(url) {
  try {
    const r = await fetch(url, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return { ...VACIA, ...(await r.json()) };
  } catch (e) {
    console.error('No se pudo leer marca.json:', e);
    return { ...VACIA };
  }
}
