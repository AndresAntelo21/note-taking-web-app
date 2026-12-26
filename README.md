# Notes

Aplicación de notas de Frontend Mentor creada con Astro, Tailwind CSS y Motion. Usa Node 24 y npm.

Crea, edita y archiva notas, organízalas por etiquetas y busca por título, contenido o etiqueta. Incluye tres familias tipográficas, temas claro y oscuro y una opción que sigue la apariencia del sistema.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/notes-dark.png">
  <img src="docs/notes-light.png" alt="Vista de escritorio con navegación, lista de notas y editor de Notes">
</picture>

[Demo en Vercel](https://note-taking-web-app-eight-alpha.vercel.app/) · [Reto de Frontend Mentor](https://www.frontendmentor.io/challenges/note-taking-web-app-773r7bUfOG)

## Tecnologías

- Astro genera las páginas estáticas de acceso, registro y notas.
- Tailwind CSS y CSS Grid definen la distribución. Las variables CSS comparten colores entre los temas.
- JavaScript gestiona las notas y los perfiles locales. Motion anima los cambios de vista y respeta la preferencia de movimiento reducido.
- Playwright prueba los flujos principales en escritorio, tableta y móvil.

## Cómo probar la interfaz

- Crea un perfil de demostración con un correo ficticio y una contraseña de prueba. Si dejas campos vacíos o escribes menos de ocho caracteres, el formulario indica qué corregir.
- Usa Tab para recorrer los controles y Enter para activarlos. En el título, Enter lleva a las etiquetas. Escape cancela los diálogos. El contorno de foco y el cambio de fondo al pasar el puntero ayudan a identificar los controles.
- En escritorio, selecciona una nota junto al editor. En móvil, abre la nota y usa Go Back para volver a la lista. La lista se desplaza independientemente de la navegación.
- Busca una palabra que aparezca solo en el contenido de una nota y comprueba que aparece en los resultados. Archívala y restáurala desde Archived Notes.

## Desarrollo

Ejecuta `npm ci` y después `npm run dev`. Abre http://localhost:4321 y conserva el mismo origen para acceder a tus notas locales. Inicia sesión o crea una cuenta local para acceder a las notas de ejemplo de `src/lib/data.json`.

## Almacenamiento local

La página inicial permite iniciar sesión o registrarse. En Settings puedes cerrar la sesión o usar Change Password. Para cambiar la contraseña, introduce la actual y confirma la nueva. El identificador del cuaderno se mantiene al renovar la sal de la contraseña. Cada perfil guarda sus notas y preferencias por separado en localStorage. Las contraseñas se verifican con PBKDF2 y una sal aleatoria. Los perfiles locales no protegen los datos frente a quien tenga acceso al navegador. No hay sincronización ni recuperación por correo. Borrar los datos del sitio elimina cuentas y notas.

Si falla la lectura de un cuaderno, la aplicación muestra una advertencia y desactiva la escritura en ese cuaderno para conservar el original. Los cambios temporales se pierden al recargar.

## Arquitectura

Las rutas de Astro están en [src/pages](src/pages). El [controlador](src/lib/app.js) coordina la vista con los módulos de [almacenamiento](src/lib/storage.js), [filtrado](src/lib/selectors.js), [navegación](src/lib/navigation.js) y [presentación](src/lib/render.js). Los [estilos](src/styles) comparten variables de tema entre las páginas.

## Pruebas y despliegue

- `npm run format:check` verifica el formato de las páginas Astro, scripts, estilos y pruebas.
- `npx playwright test accessibility` ejecuta axe sobre inicio de sesión, registro, notas, confirmación de borrado, ajustes, cambio de contraseña y la vista móvil oscura. El análisis automático complementa las pruebas de teclado y requiere revisión manual con lectores de pantalla.

- `npm test` compila y ejecuta Playwright contra la versión estática. En Windows usa Edge. En otros sistemas instala Chromium con `npx playwright install chromium`.
- `npm run build` genera el sitio en `dist/`.
- `npm run preview` sirve la compilación para revisarla localmente.

En Vercel usa el preset Astro y las opciones de compilación predeterminadas. No se requieren variables de entorno ni servicios externos.

## Aprendizajes y decisiones

La primera versión dependía de un servidor de cuentas. Para que la demo funcionara como sitio estático sin configurar una base de datos, pasé a perfiles locales. Separar las claves por perfil evita mezclar cuadernos. PBKDF2 evita guardar la contraseña en texto plano, pero las notas siguen siendo legibles desde el navegador. Por eso la aplicación avisa de este límite antes del registro.

Al adaptar el diseño aprendí que copiar la altura de un marco de Figma puede dejar fuera de la pantalla las últimas notas. Ahora la lista ocupa el espacio disponible entre la cabecera y la navegación. Las pruebas comprueban que se puede llegar a la última nota incluso con poca altura.

## Próximos pasos

Añadir exportación e importación de cuadernos permitiría conservar una copia antes de borrar los datos del sitio. Para ofrecer cuentas privadas entre dispositivos harían falta sesiones y autorización en un servidor.