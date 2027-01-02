# AGENTS.md — Instrucciones para agentes de código

Este archivo recoge las reglas base del proyecto **Serena** (`https://github.com/jmcastillo-82/serena-extension`) para cualquier persona o agente que trabaje en el código. Léelo antes de modificar archivos.

## 1. Qué es Serena y sus principios innegociables

Extensión de nueva pestaña minimalista inspirada en Momentum. Pilares:

1. **Privacidad absoluta (cero recogida por el desarrollador)**
   - Nunca añadir telemetría, analítica, rastreadores, cookies, publicidad ni servidores del desarrollador que reciban datos de usuarios.
   - Permisos mínimos: `storage`, `chrome_url_overrides.newtab` y `host_permissions` **solo** para `api.unsplash.com`, `api.open-meteo.com` y `geocoding-api.open-meteo.com`. Prohibido `<all_urls>`, permiso `tabs`, historial, marcadores o permisos de almacenamiento adicionales sin justificación explícita del usuario.
   - Nunca incrustar claves API ni tokens en el código. La `Access Key` de Unsplash la introduce el usuario en ajustes y solo se guarda en `storage`.
   - Si una modificación cambia qué datos se guardan o qué se transmite, actualizar en el **mismo PR** `PRIVACY.md` y `docs/privacy.html`.
   - No cambiar `browser_specific_settings.gecko.data_collection_permissions` salvo que cambien los datos enviados a terceros (actualmente `required: ["locationInfo"]` porque las coordenadas elegidas van a Open-Meteo). Mantener `strict_min_version` compatible con `data_collection_permissions` (`140.0` desktop / `142.0` Android).

2. **Utilidad minimalista**
   - Pocos elementos y sin ruido: interfaz limpia (iconos de las esquinas sin fondo a 5px, panel de ajustes y de tiempo despejados). No añadir widgets, noticias, barra de búsqueda, listas de tareas ni notificaciones salvo petición explícita del usuario.

3. **Cero dependencias de producción y cero bundler**
   - `src/` contiene JavaScript ES modules, HTML y CSS directos y auditables. `scripts/build.mjs` copia `src/` eliminando los comentarios (sin minificar ni compilar) y fusiona el manifiesto; **no introducir webpack, Vite, Rollup, TypeScript compilado, minificadores ni código remoto** (Mozilla AMO los complica y rompen la trazabilidad directa).
   - Los tests usan únicamente `node --test` y `node:assert` integrados en Node. DevDependency única: `web-ext` para validación oficial.

## 2. Estructura del monorepo multi-navegador

- `src/`: código fuente **compartido** entre navegadores. No poner aquí lógica condicionada a Firefox salvo vía capacidades/compatibilidad.
- `src/js/api.js`: acceso al almacenamiento mediante `api.storage` (`globalThis.browser || globalThis.chrome`). En módulos compartidos usar siempre `api.storage`, no `browser.storage` ni `chrome.storage` directos, salvo en el propio adaptador o en código exclusivamente de una plataforma.
- `manifests/base.json`: campos comunes de `manifest.json` (sin `version`: la versión sale de `package.json`).
- `manifests/<navegador>.json`: overlays por objetivo (`firefox.json`, `chrome.json`). El merge en `scripts/build.mjs` es superficial por clave de primer nivel. Para añadir un navegador: crear overlay, añadir su nombre a `DEFAULT_TARGETS` en `scripts/build.mjs` y documentarlo en `README.md`.
- `scripts/build.mjs`: genera `dist/<navegador>/` y `dist/serena-<navegador>-<version>.zip` sin dependencias externas de zip, eliminando previamente los comentarios de JS, CSS y HTML (mediante `scripts/strip-comments.mjs`) sin tocar `src/`. `dist/` está ignorada por git (no se commitea).
- `docs/privacy.html`: política web bilingüe para GitHub Pages (`/docs`). Nunca incluirla en el paquete de la extensión.
- Nunca subir a git capturas sueltas de la raíz ni claves personales (las `*.png` de la raíz están ignoradas con `/*.png` en `.gitignore`).

## 3. Comandos y estándar de verificación

- Node.js **22+** en local (la CI corre en **Node 24**).
- Antes de dar por cerrado cualquier cambio: ejecutar **`npm run check`** (`npm test` + build de Firefox + `web-ext lint --source-dir dist/firefox`). Debe dar **0 errores y 0 warnings** de `web-ext lint`.
- Comandos útiles:
  - `npm test` — tests unitarios con `node --test`.
  - `npm run lint` — build Firefox y validación oficial Mozilla.
  - `npm run build` — genera carpetas y `.zip` de Firefox y Chrome en `dist/`.
- **Cero comentarios en el código fuente**: jamás incluir comentarios (`//`, `/* */`, JSDoc, `<!-- -->` en HTML, `/* */` en CSS) en `src/` ni en scripts/tests del proyecto, especialmente en frontend. Los comentarios no hacen falta: el código debe ser suficientemente explícito y autoexplicativo (nombres claros, funciones pequeñas); las explicaciones o decisiones van en la documentación (`README.md`, `AGENTS.md`, etc.), nunca en comentarios. Como garantía adicional, `scripts/build.mjs` elimina en fase build todos los comentarios de los artefactos en `dist/` y en los `.zip` publicados, sin minificar ni compilar para no romper la auditoría directa en AMO. No dejar scripts de depuración ni código muerto.
- Lógica pura nueva (formatos, cálculos, selección) en funciones pequeñas testeables desde `node --test` (ver ejemplos en `src/js/greeting.js` y `tests/`).

## 4. Reglas funcionales específicas ya acordadas (no regresionar sin pedirlo)

- **Reloj y saludo**: saludo en español por franjas (06:00–13:59 días, 14:00–20:59 tardes, resto noches). Si hay `userName` configurado, formato `${base} ${userName}` **sin coma** (p. ej. `Buenos días Juan Manuel`). El modal de nombre solo se muestra cuando `namePrompted` es `false` y jamás reaparece tras responder u omitir.
- **Unsplash (decisión del propietario)**:
  - Hotlinking a `urls.regular` conservando su `ixid` y enlaces con UTM `utm_source=serena&utm_medium=referral`.
  - Crédito en español: `Foto de <autor> en Unsplash` (el usuario decidió mantener este formato y descartó cambios de "cumplimiento" posteriores; no los vuelvas a aplicar por iniciativa propia).
  - El endpoint `download_location` (`triggerDownloadTracking`) solo se llama al pulsar el botón de descargar; **no** al elegir la foto de fondo ni al abrir pestañas desde caché.
- **Geolocalización del clima**: solo bajo clic explícito del usuario (`Mi ubicación actual`). Caché meteorológica de 15 minutos en `storage.local` (si cambias la forma de `data`, versiona la `cacheKey`).

## 5. Flujo de trabajo: Trunk-Based Development (TBD)

En este proyecto se trabaja con **trunk-based development** con ramas de vida muy corta:

- **`main` es la única rama larga y estable.** Está protegida en GitHub: no hacer commits ni pushes directos a `main` una vez activada la protección.
- Para cada `feat`, `fix`, `refactor`, `docs` o `chore` se abre una rama corta desde `main` actualizado:
  - `feat/<nombre-corto>` (funcionalidad nueva), `fix/<nombre-corto>` (corrección de bug), `refactor/<nombre-corto>` (reorganización/calidad del código sin cambiar el comportamiento externo ni los ajustes), `docs/<nombre-corto>` (solo documentación) o `chore/<nombre-corto>` (herramientas, dependencias, CI).
  - En un `refactor/` la interfaz, los ajustes guardados en `storage` y la red deben comportarse igual, y los tests existentes deben seguir pasando.
  - La rama debe vivir poco (horas, como mucho pocos días), con cambios pequeños y enfocados. Si surge un rebase necesario con `main`, se actualiza la rama antes de mergear.
- Cada cambio entra a `main` mediante **Pull Request en GitHub** y solo cuando:
  - `npm run check` pasa en local y el check de CI **`verify`** está en verde en GitHub.
  - No hay archivos generados (`dist/`), secretos, claves ni capturas `.png` añadidas al staging.
- **Merge recomendado**: *Squash and merge* (un commit limpio en `main`), y borrar la rama tras mergear (GitHub puede hacerlo automáticamente con *Automatically delete head branches*).

## 6. Versionado, tags y releases (obligatorio etiquetar cada versión)

- Usamos **SemVer** (`MAYOR.MENOR.PARCHE`):
  - `patch`: correcciones sin cambio de interfaz ni permisos.
  - `minor`: nueva funcionalidad compatible (p. ej. nombre del saludo o nueva previsión horaria).
  - `major`: cambios incompatibles de formato de ajustes sin migración, eliminación de funciones o cambios de permisos relevantes.
- **Cada versión publicada tiene su tag `vX.Y.Z`** y el tag debe apuntar a un commit que ya está en `main` (idealmente al merge commit de la PR de release). Las PR que solo tocan documentación o tooling interno (`docs/`, `chore/` que no afecta al paquete) no requieren subir versión ni crear tag nuevo; los `refactor/` que cambian el código empaquetado en `src/` sí deben entrar en la siguiente release etiquetada que se publique (con entrada en `CHANGELOG.md`). El `vX.Y.Z` (sin la `v`) **debe coincidir exactamente** con `"version"` de `package.json` (el workflow de Release lo comprueba y falla si no coincide).
- Proceso estándar de release (respeta `main` protegida):
  1. Crear rama corta `chore/release-X.Y.Z` desde `main`.
  2. Subir `"version"` en `package.json` (y `package-lock.json` ejecutando `npm install --package-lock-only --ignore-scripts` o `npm version X.Y.Z --no-git-tag-version` dentro de la rama) y actualizar `CHANGELOG.md` moviendo la entrada `[Unreleased]` a la versión correspondiente con la fecha del día.
  3. Abrir PR a `main`, esperar CI en verde y mergear (*Squash and merge*).
  4. En local, en `main` actualizado (`git checkout main && git pull origin main`), crear el tag de forma anotada sobre ese commit y subirlo:
     ```bash
     git tag -a vX.Y.Z -m "Serena vX.Y.Z"
     git push origin vX.Y.Z
     ```
  5. Al subir el tag `v*` se ejecuta `.github/workflows/release.yml`: verifica versión/tag, corre tests y lint, construye los `.zip` de Firefox y Chrome y crea la **GitHub Release** adjuntándolos automáticamente.

## 7. Particularidades técnicas del repositorio GitHub (importantes)

- **Formato de objetos Git `sha256`**: este repositorio se creó en GitHub en formato SHA-256. El remoto SSH es `git@github.com:jmcastillo-82/serena-extension.git`. No intentes re-inicializar `.git` en `sha1` localmente (el `git push` será rechazado con *"el destino no soporta el algoritmo de hash"*).
- **Por la misma razón, los workflows NO usan `actions/checkout`**: descargan el snapshot mediante `curl -fsSL https://codeload.github.com/<repo>/tar.gz/<sha> | tar -xz --strip-components=1`. No vuelvas a poner `actions/checkout` sin migrar antes el repositorio a SHA-1, porque romperá la CI en el primer paso. (Dependabot puede proponer PRs de `actions/checkout`: cerrarlas o ignorarlas mientras usemos tarball.)
- **Actions con runtime `node24`**: usar `actions/setup-node@v7` (o superior basado en `node24`) y `actions/upload-artifact@v7`, y `node-version: "24"` en `setup-node`. Evita versiones basadas en Node 20 para que GitHub no emita warnings de deprecación.
- `permissions` del token `GITHUB_TOKEN`: mantener `contents: read` en CI y `contents: write` solo en el workflow de Release.

## 8. Checklist rápido antes de entregar trabajo

- [ ] `npm run check` en verde (tests + `web-ext lint` sin errores ni warnings).
- [ ] No se han añadido permisos, dominios externos ni dependencias de producción no aprobadas.
- [ ] `PRIVACY.md` / `docs/privacy.html` actualizados si toca datos o red; `README.md` y `CHANGELOG.md` coherentes si toca comportamiento.
- [ ] Rama corta (no trabajo directo sobre `main` protegida) y PR lista para CI `verify`.
