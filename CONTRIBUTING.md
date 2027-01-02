# Guía de contribución

Gracias por tu interés en contribuir a **Serena**. Para mantener el proyecto coherente, toda contribución debe respetar tres principios innegociables:

1. **Privacidad absoluta**: cero telemetría, analítica, rastreadores, servidores propios que reciban datos de usuarios, cookies de terceros ni permisos amplios innecesarios (`<all_urls>`, lectura de historial, etc.).
2. **Utilidad minimalista**: cada función debe aportar valor claro en la nueva pestaña sin convertirla en un escritorio recargado. Evitemos «feature creep».
3. **Sin dependencias de producción ni código remoto**: la extensión debe seguir siendo JavaScript/CSS/HTML directamente auditable por Mozilla AMO y por cualquier persona (`src/` se empaqueta sin bundlers ni minificadores, únicamente eliminando los comentarios en el build). No se incluyen comentarios en el código fuente: el código debe ser explícito y autoexplicativo.

## Puesta en marcha

- Node.js **22 o superior** y npm.
- Clona tu fork y entra en la carpeta:
  ```bash
  git clone https://github.com/TU_USUARIO/serena-extension.git
  cd serena-extension
  npm ci
  npm run check
  ```
  (`npm run check` ejecuta los tests unitarios y `web-ext lint` sobre la build de Firefox).

## Estructura del código

- `src/`: único código fuente compartido. Si cambias algo aquí, asegúrate de que funciona tanto con el objeto `browser` (Firefox) como con `chrome` (Chrome) a través del helper `src/js/api.js`.
- `manifests/`: `base.json` contiene los permisos, `chrome_url_overrides` y campos comunes. Los overlays por navegador (`firefox.json`, `chrome.json`) solo deben incluir lo específico de cada plataforma.
- `tests/`: tests unitarios con `node --test`. Añade tests para cualquier nueva lógica pura (fechas, formato, clientes con mocks, manifests). No añadimos frameworks de test pesados si se puede resolver con Node integrado.
- `docs/privacy.html`: si cambias los datos que se guardan o se envían, **actualiza también `PRIVACY.md` y `docs/privacy.html`** en el mismo PR.

## Proceso de Pull Request (Trunk-Based Development)

Trabajamos con **Trunk-Based Development**: solo existe la rama larga `main` (protegida). Nunca trabajes directamente sobre `main` local esperando hacer push.

1. Crea una **rama corta** desde `main` recién actualizado (`feat/...`, `fix/...`, `refactor/...`, `docs/...` o `chore/...`) y haz cambios pequeños y acotados. Usa `refactor/...` para reorganización interna sin cambio de comportamiento (con tests existentes en verde). La rama debe durar lo mínimo posible (horas o un par de días como máximo).
2. Asegúrate de que **`npm run check`** pasa (tests y `web-ext lint` sin errores ni warnings).
3. Añade una entrada breve en `CHANGELOG.md` (en `[Unreleased]` o en la versión correspondiente).
4. Abre **Pull Request** hacia `main` desde GitHub. El check de CI **`verify`** debe terminar en `success`.
5. Fusiona con **Squash and merge** y borra la rama. Evita ramas de larga duración (no ramas `develop`, `release/x` eternas ni integración acumulada fuera de `main`).
6. Las versiones se etiquetan en `main` tras el merge con el tag `vX.Y.Z` (detalles en la sección de releases del `README.md` y en `AGENTS.md`). No subas tags desde una rama que aún no se haya fusionado.

Al describir la PR explica qué cambia y confirma que no se añaden peticiones externas a nuevos dominios (si fuera estrictamente necesario un nuevo dominio, explícalo claramente: requiere actualizar `host_permissions`, `data_collection_permissions` y la política de privacidad).

## Reportar fallos o proponer funciones

Usa las plantillas de issues del repositorio. No abras incidencias con datos personales sensibles (nunca compartas tu Access Key de Unsplash en capturas sin taparla).
