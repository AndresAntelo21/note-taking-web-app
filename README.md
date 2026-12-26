# Notes

Aplicación de notas de Frontend Mentor en Astro, con Motion, Better Auth y SQLite. Usa Node 24 y npm.

Crea, edita y archiva notas, organízalas por etiquetas y busca por título, contenido o etiqueta. Incluye tres familias tipográficas, temas claro y oscuro y una opción que sigue la apariencia del sistema.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/notes-dark.png">
  <img src="docs/notes-light.png" alt="Vista de escritorio con navegación, lista de notas y editor de Notes">
</picture>

## Desarrollo

Ejecuta `npm ci` y después `npm run dev`. Abre http://localhost:4321 y conserva el mismo origen para acceder a tus notas locales. En la primera visita, el modo invitado usa las notas de ejemplo de `src/data.json`. Los cambios del invitado se guardan en el navegador en `notes-v1`.

En Settings puedes crear una cuenta o iniciar sesión. Cada cuenta empieza con un cuaderno vacío. El registro no copia ni elimina las notas del invitado. Al cerrar sesión, vuelve a la portada mediante el logotipo para abrir el modo invitado.

## Almacenamiento

La aplicación guarda las cuentas, las sesiones y los cuadernos de usuarios en SQLite. La carpeta predeterminada es `~/.notes-astro`. Puedes cambiarla con `NOTES_DATA_DIR`. Conserva esta carpeta fuera del proyecto y del acceso web. Contiene también la clave privada de sesiones. Para una copia de seguridad, detén el servidor antes de copiar la carpeta completa.

En caso de conflicto entre pestañas, copia los cambios sin guardar y recarga la página antes de editar de nuevo.

## Servicios opcionales

Define las variables en el entorno del proceso antes de iniciar Node. En PowerShell usa `$env:BETTER_AUTH_URL = "http://localhost:4321"` para fijar el origen. Sin esta variable se permiten localhost y 127.0.0.1 en el puerto 4321.

- Para Google configura `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`. Registra la ruta de retorno `/api/auth/callback/google` en el origen de la aplicación.
- Para enviar enlaces de recuperación configura `BETTER_AUTH_URL`, `SMTP_URL` y `MAIL_FROM`.
- En producción usa el origen HTTPS de tu aplicación y un directorio persistente privado para los datos. Esta versión necesita un servidor Node con almacenamiento local.

## Pruebas y compilación

`npm test` compila y ejecuta Playwright en un servidor temporal aislado. En Windows usa Edge. En otros sistemas instala Chromium con `npx playwright install chromium`. Las pruebas usan una base de datos temporal y el puerto 4398.

`npm run build` genera la aplicación. `npm start` inicia la compilación de producción.

Las animaciones respetan la opción del sistema de reducir movimiento. Las pruebas cubren notas, temas, sesiones, contraseñas, protección de ediciones y medidas de referencia del diseño.
## Despliegue en Vercel

Usa el preset Astro, el directorio raíz del repositorio y las opciones predeterminadas de compilación y salida. El adaptador de Vercel se selecciona con `VERCEL=1`. La ejecución local mantiene el adaptador de Node.

Sin base de datos, Vercel ofrece el modo invitado. Las notas se guardan en el navegador y no se sincronizan entre dispositivos. Para habilitar las cuentas configura una base PostgreSQL dedicada mediante `DATABASE_URL` o `POSTGRES_URL`, un secreto aleatorio de al menos 32 bytes en `BETTER_AUTH_SECRET` y el origen HTTPS en `BETTER_AUTH_URL`. Vuelve a desplegar para aplicar los cambios. El usuario de PostgreSQL necesita permisos para crear las tablas durante la inicialización. La base SQLite local no se transfiere a Vercel.
