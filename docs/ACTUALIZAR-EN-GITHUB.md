# Cómo actualizar el sitio en GitHub

Hay dos caminos. **GitHub Desktop** es el recomendado para reemplazar muchos archivos de una vez. **La web de GitHub** sirve para cambios chicos, como editar un texto o cambiar un color.

---

## A. Con GitHub Desktop (recomendado para versiones nuevas)

### Una sola vez: instalar y clonar

1. Descarga e instala GitHub Desktop desde <https://desktop.github.com> e inicia sesión con tu cuenta de GitHub.
2. *File → Clone repository…* → pestaña *GitHub.com* → elige el repositorio del sitio → *Local path*: elige una carpeta fácil de encontrar, por ejemplo `Documentos\GitHub\` → *Clone*.
3. Queda una carpeta local con el sitio, por ejemplo `Documentos\GitHub\dae-herramientas`. Esa carpeta es tu copia de trabajo.

### Cada vez que recibas una versión nueva (un .zip)

1. En GitHub Desktop, presiona **Fetch origin** (arriba) para traer lo último, por si alguien cambió algo desde la web.
2. Descomprime el .zip en otra parte, por ejemplo en el Escritorio.
3. Abre la carpeta local del repositorio (*Repository → Show in Explorer*).
4. **Borra todo lo que hay dentro, menos la carpeta oculta `.git`.**
   - En Windows, para ver la carpeta oculta: Explorador → *Vista* → *Mostrar* → *Elementos ocultos*. No la borres: ahí vive el historial.
5. Copia **el contenido** de la carpeta descomprimida (index.html, estilos, nucleo, herramientas, marca, docs…) dentro de la carpeta del repositorio.
6. Vuelve a GitHub Desktop: a la izquierda aparecen todos los archivos nuevos, modificados y eliminados. Revisa que tenga sentido.
7. Abajo a la izquierda, escribe un nombre en *Summary* y el detalle en *Description*, siguiendo el formato `v0.0X: qué cambió` (ver *Nombres de versión*, más abajo). Luego presiona **Commit to main**.
8. Presiona **Push origin** (arriba).
9. Espera uno o dos minutos y recarga el sitio con **Ctrl + F5**, para que el navegador no muestre la versión guardada.

Si algo sale mal, cada commit queda en la pestaña *History* y se puede revertir: clic derecho → *Revert changes in commit*.

---

## B. Desde la web de GitHub (cambios chicos)

**Editar un archivo** (por ejemplo, un color en `marca/marca.json`):

1. Abre el archivo en github.com y presiona el ícono del lápiz (*Edit this file*).
2. Haz el cambio.
3. *Commit changes…* → escribe qué cambiaste → *Commit changes*.

**Subir o reemplazar archivos** (por ejemplo, un logo nuevo):

1. Entra a la carpeta donde va el archivo (por ejemplo `marca/logos`).
2. *Add file → Upload files* y arrastra los archivos. Si ya existe uno con el mismo nombre, se reemplaza.
3. *Commit changes*.

**Borrar un archivo:** ábrelo → menú *…* (arriba a la derecha) → *Delete file* → *Commit changes*. Desde la web se borra de a uno, por eso para versiones grandes conviene GitHub Desktop.

---

## Para revisar después de publicar

- Pestaña **Actions** del repositorio: el último despliegue (*pages build and deployment*) debe aparecer con un check verde.
- Si el sitio se ve en blanco, abre la consola del navegador (F12 → *Console*): suele indicar qué archivo falta o tiene un error.
- `marca/marca.json` debe seguir siendo JSON válido. Si se edita a mano, revisa que no falten comas ni comillas, por ejemplo pegándolo en <https://jsonlint.com>.

---

## Nombres de versión

- Cada actualización sube la versión: v0.03, v0.04… El número está en `SITIO.version` (`herramientas/registro.js`) y el detalle en `CHANGELOG.md`.
- **Summary** (título del commit): `v0.03: Generador de logos rediseñado`. Corto, con el número primero.
- **Description**: los cambios en viñetas, que es lo mismo que se anota en el CHANGELOG.
