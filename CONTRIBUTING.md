# Guía de contribución

Gracias por tu interés en contribuir a **Serena**. Para mantener el proyecto coherente, toda contribución debe respetar tres principios innegociables:

1. **Privacidad absoluta**: cero telemetría, analítica, rastreadores, servidores propios que reciban datos de usuarios, cookies de terceros ni permisos amplios innecesarios (`<all_urls>`, lectura de historial, etc.).
2. **Utilidad minimalista**: cada función debe aportar valor claro en la nueva pestaña sin convertirla en un escritorio recargado. Evitemos «feature creep».
3. **Sin dependencias de producción ni código remoto**: la extensión debe seguir siendo JavaScript/CSS/HTML directamente auditable por Mozilla AMO y por cualquier persona (`src/` se empaqueta tal cual, sin bundlers ni minificadores).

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

## Proceso de Pull Request

1. Crea una rama descriptiva desde `main` (`feat/...` o `fix/...`).
2. Asegúrate de que `npm test` y `npm run lint` pasan sin errores ni warnings.
3. Añade una entrada breve en `CHANGELOG.md` bajo la sección de cambios no publicados (o en la versión que corresponda).
4. Explica en la PR qué cambia y confirma que no se añaden peticiones externas a nuevos dominios (si fuera estrictamente necesario un nuevo dominio, explícalo claramente: requiere actualizar `host_permissions`, `data_collection_permissions` y la política de privacidad).

## Reportar fallos o proponer funciones

Usa las plantillas de issues del repositorio. No abras incidencias con datos personales sensibles (nunca compartas tu Access Key de Unsplash en capturas sin taparla).
