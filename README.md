# Notes

Aplicación de notas de Frontend Mentor creada con Astro y Motion. Usa Node 24 y npm.

Crea, edita y archiva notas, organízalas por etiquetas y busca por título, contenido o etiqueta. Incluye tres familias tipográficas, temas claro y oscuro y una opción que sigue la apariencia del sistema.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/notes-dark.png">
  <img src="docs/notes-light.png" alt="Vista de escritorio con navegación, lista de notas y editor de Notes">
</picture>

## Desarrollo

Ejecuta `npm ci` y después `npm run dev`. Abre http://localhost:4321 y conserva el mismo origen para acceder a tus notas locales. En la primera visita, el modo invitado usa las notas de ejemplo de `src/data.json`. Los cambios del invitado se guardan en el navegador en `notes-v1`.

## Almacenamiento local

Las notas, etiquetas y preferencias se guardan exclusivamente en localStorage con la clave `notes-v1`. Cada navegador y origen mantiene sus propios datos. Borrar los datos del sitio elimina las notas. No hay registro, cuentas ni sincronización entre dispositivos.

## Pruebas y despliegue

- `npm test` compila y ejecuta Playwright contra la versión estática. En Windows usa Edge. En otros sistemas instala Chromium con `npx playwright install chromium`.
- `npm run build` genera el sitio en `dist/`.
- `npm run preview` sirve la compilación para revisarla localmente.

En Vercel usa el preset Astro y las opciones de compilación predeterminadas. No se requieren variables de entorno ni servicios externos.
