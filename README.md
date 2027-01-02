# Serena

[![CI](https://github.com/jmcastillo-82/serena-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/jmcastillo-82/serena-extension/actions/workflows/ci.yml)
[![Última release](https://img.shields.io/github/v/release/jmcastillo-82/serena-extension)](https://github.com/jmcastillo-82/serena-extension/releases)
[![Licencia](https://img.shields.io/github/license/jmcastillo-82/serena-extension)](LICENSE)
[![Último commit](https://img.shields.io/github/last-commit/jmcastillo-82/serena-extension/main)](https://github.com/jmcastillo-82/serena-extension/commits/main)

**Serena** es una extensión de navegador minimalista inspirada en Momentum, construida con una prioridad absoluta: **privacidad real (cero recopilación por el desarrollador), control total del usuario y cero bloatware**.

Al abrir una pestaña nueva sustituye la página predeterminada por un paisaje de naturaleza, la hora y un saludo. Nada más hasta que tú lo pides.

## Funcionalidades

- **Saludo personalizado** en español: *Buenos días* (06:00–13:59), *Buenas tardes* (14:00–20:59) y *Buenas noches* (21:00–05:59).
  - La primera vez te pregunta tu nombre una sola vez (con opción «Saludar sin nombre») para decirte por ejemplo *«Buenos días Juan Manuel»*.
  - Puedes cambiarlo o quitarlo cuando quieras desde el engranaje → **Tu nombre**.
- **Reloj grande** en formato 24 h y fecha en español.
- **Una foto de naturaleza por día** desde Unsplash, con 8 temáticas combinables (montañas, bosques, playas, lagos, atardeceres, nieve, praderas, ríos y cascadas). Usa una foto al día (caché local, fundido suave y degradado de reserva elegante).
- **Tiempo con Open-Meteo** (gratuito, sin clave API): temperatura actual, icono y máx/mín en la píldora superior derecha. Al hacer clic se despliega:
  - Tiempo de hoy **hora a hora** (con probabilidad de lluvia).
  - Previsión de los **5 días siguientes**.
  - Búsqueda por nombre de ciudad, geolocalización opcional (solo al pulsar el botón) y °C / °F.
- **Interfaz ultralimpia**: crédito del autor, botón de descarga y engranaje reducidos a lo mínimo, a 5px de las esquinas.
- **Ajustes sincronizados** con tu cuenta de navegador (`storage.sync`), cifradas por el servicio de sincronización.

## Privacidad y permisos (filosofía del proyecto)

- **El desarrollador no recoge, almacena ni tiene acceso a ningún dato.** No hay backend propio, analítica, telemetría, publicidad ni cookies.
- **Permisos mínimos**: únicamente `storage` y `chrome_url_overrides.newtab`, más acceso de red restringido a tres dominios (`api.unsplash.com`, `api.open-meteo.com`, `geocoding-api.open-meteo.com`). Sin `<all_urls>`, sin historial, sin marcadores, sin lectura de pestañas.
- **Comunicaciones directas**: las peticiones de clima van directas del navegador a Open-Meteo y las de fotos directas a Unsplash (con hotlinking a las URLs oficiales y atribución al autor). Las solicitudes de geolocalización precisa solo se piden si el usuario pulsa «Mi ubicación actual».
- **Tu nombre nunca sale hacia terceros**: solo se guarda localmente / en tu sincronización de navegador.

La política completa está en [`PRIVACY.md`](PRIVACY.md) y en formato web lista para GitHub Pages en [`docs/privacy.html`](docs/privacy.html).

## Estado por navegador

El código es **compartido** y se empaqueta por objetivo desde la misma base:

| Navegador | Objetivo de build | Estado |
| --- | --- | --- |
| Firefox (MV3) | `dist/firefox` / `.zip` (y `.xpi` firmado por AMO) | Estable. Publicación personal no listada en AMO; preparada para publicación abierta. |
| Chrome / Chromium (MV3) | `dist/chrome` / `.zip` | Variante implementada y probada en Chrome 159 (carga sin empaquetar, override de nueva pestaña, nombre y clima OK). De momento no se sube a Chrome Web Store. |
| Otros (Edge, Safari…) | Añadir `manifests/<objetivo>.json` | Estructura lista para incorporarlos con un overlay mínimo. |

## Instalación

### Firefox (usuario normal)
1. Descarga el `.zip` de la versión de Firefox desde [GitHub Releases](https://github.com/jmcastillo-82/serena-extension/releases) (o súbelo a tu propia cuenta de addons.mozilla.org en modo *auto-distribución / unlisted* para que Mozilla lo firme en un `.xpi` instalable permanentemente).
2. Para desarrollo local sin firma: `about:debugging` → **Este Firefox** → **Cargar complemento temporal…** y selecciona `dist/firefox/manifest.json`.

### Chrome / Chromium (desarrollo local, sin publicar)
1. Ejecuta `npm run build:chrome`.
2. Abre `chrome://extensions`, activa **Modo de desarrollador** (esquina superior derecha) y pulsa **Cargar descomprimida** (*Load unpacked*).
3. Selecciona la carpeta `dist/chrome` (o abre `chrome://newtab` tras conceder el permiso de reemplazar la página de nueva pestaña). También tienes el paquete `dist/serena-chrome-1.1.0.zip` listo para cuando en el futuro quieras publicarlo en Chrome Web Store.

### Configurar fotos de Unsplash
La API oficial de Unsplash (gratuita) requiere una clave propia del usuario:
1. Crea una aplicación gratuita en <https://unsplash.com/developers>.
2. Copia tu **Access Key** (plan demo: 50 peticiones/hora, de sobra para 1 foto al día).
3. Pégala en el engranaje → **Clave de Unsplash**. El tiempo funciona sin ninguna clave.

## Estructura del repositorio (multi-navegador)

```text
serena-extension/
├── src/                        # Código fuente común para todos los navegadores (sin paso de compilación)
│   ├── newtab.html             # Página de nueva pestaña y panel de ajustes
│   ├── css/newtab.css          # Estilos
│   ├── js/
│   │   ├── api.js              # Adaptador: globalThis.browser || globalThis.chrome
│   │   ├── newtab.js           # Controlador principal UI
│   │   ├── greeting.js         # Lógica pura de saludos, hora y temática diaria
│   │   ├── settings.js         # Lectura/escritura de ajustes y temáticas
│   │   ├── images.js           # Cliente de Unsplash y caché local
│   │   └── weather.js          # Cliente de Open-Meteo y etiquetas WMO
│   └── icons/icon.svg
├── manifests/
│   ├── base.json               # Campos de manifest.json comunes a todas las variantes (MV3)
│   ├── firefox.json            # Overlay específico de Firefox (gecko.id, data_collection_permissions…)
│   └── chrome.json             # Overlay específico de Chrome / Chromium
├── scripts/
│   ├── build.mjs               # Fusiona base + overlay, copia src/ sin comentarios a dist/ y genera los .zip
│   └── strip-comments.mjs      # Elimina comentarios de JS/CSS/HTML en build (sin minificar) (sin deps extra)
├── tests/                      # Tests unitarios con node --test (sin dependencias externas)
├── docs/
│   └── privacy.html            # Página estática lista para GitHub Pages (/docs)
├── .github/
│   ├── workflows/ci.yml        # CI en cada push/PR: tests + web-ext lint + build de paquetes
│   ├── workflows/release.yml   # Al subir tag v*: tests, build y GitHub Release automática con los .zip
│   ├── dependabot.yml          # Actualizaciones semanales de dependencias npm y acciones
│   └── ISSUE_TEMPLATE/         # Formularios de issues para fallos y propuestas
├── CHANGELOG.md
├── CONTRIBUTING.md
├── PRIVACY.md
└── LICENSE                     # MIT
```

### Añadir otro navegador
1. Crea `manifests/<objetivo>.json` con los campos que difieran de `manifests/base.json` (el script hace fusión superficial de primer nivel).
2. Añade `"<objetivo>"` a `DEFAULT_TARGETS` en `scripts/build.mjs`.
3. `npm run build` producirá `dist/<objetivo>/` y `dist/serena-<objetivo>-<version>.zip`.

## Desarrollo

Requisitos: **Node.js 22+** para desarrollo local (usa `node --test` integrado, sin frameworks de test); la CI de GitHub Actions y los workflows de Release ejecutan sobre **Node.js 24** con actions compiladas para Node 24.

```bash
npm ci                # Instala devDependencies (web-ext para lint oficial)
npm test              # Ejecuta tests unitarios
npm run lint          # Construye dist/firefox y lo valida con web-ext lint
npm run build         # Genera dist/firefox y dist/chrome y sus .zip
npm run build:firefox # Solo Firefox
npm run build:chrome  # Solo Chrome
```

## Flujo de trabajo (Trunk-Based) y releases automáticas

Trabajamos con **Trunk-Based Development**: `main` es la única rama larga y protegida, y cada cambio se hace en una **rama corta** (`feat/...`, `fix/...`, `refactor/...`, `docs/...`, `chore/...`) que entra por **Pull Request** cuando CI (`verify`) pasa, con *Squash and merge*. Las ramas se borran tras fusionarse.

Cada versión publicada lleva su **tag `vX.Y.Z`** sobre un commit de `main`, coincidiendo con `package.json`. Para publicar una versión respetando `main` protegida:

1. Crea la rama de release `chore/release-X.Y.Z`.
2. Sube la versión sin generar tag en la rama (`npm version X.Y.Z --no-git-tag-version`) y actualiza `CHANGELOG.md` con la fecha.
3. Abre PR a `main`, espera a que el check `verify` esté en verde y haz *Squash and merge*.
4. En tu `main` local actualizado (`git checkout main && git pull origin main`), crea y sube el tag anotado:
   ```bash
   git tag -a vX.Y.Z -m "Serena vX.Y.Z"
   git push origin vX.Y.Z
   ```
5. El workflow **Release** se dispara con el tag `v*`, verifica que la etiqueta coincide con `package.json`, ejecuta tests y linter, construye los `.zip` de Firefox y Chrome y crea la **GitHub Release** con los archivos adjuntos (el badge dinámico de «Última release» del README se actualiza solo).

### Protección de `main` (configuración en GitHub)

Se activa en **Settings → Rules → Rulesets → New branch ruleset** (`Active`, destino `main`):
- *Require a pull request before merging* (con **0** revisiones requeridas si el mantenedor es una sola persona para no bloquearse a sí mismo).
- *Require status checks to pass before merging* → añadir el check **`verify`**.
- Bloqueo de *force pushes* y de borrado de rama. En **Settings → General → Pull Requests**, recomendable dejar solo *Squash merging* y marcar *Automatically delete head branches*.

Consulta [`AGENTS.md`](AGENTS.md) para las reglas detalladas de arquitectura, privacidad y flujo de trabajo.

### Publicación abierta en AMO (Firefox)
Cuando se publique en el catálogo público de `addons.mozilla.org`:
- Mantener el mismo `browser_specific_settings.gecko.id` (evita romper actualizaciones y `storage.sync` de instalaciones previas; no cambies el slug salvo que crees ficha nueva).
- Subir `docs/privacy.html` a una URL pública mediante **GitHub Pages** (en GitHub: *Settings → Pages → Deploy from a branch* → rama `main`, carpeta `/docs`). La política quedará disponible en `https://jmcastillo-82.github.io/serena-extension/privacy.html` y esa URL se pega en la casilla de política de privacidad de AMO.
- La declaración `data_collection_permissions.required: ["locationInfo"]` declara únicamente que las coordenadas elegidas se envían a Open-Meteo (el desarrollador no recibe nada).
- Añadir capturas mostrando el saludo con foto, el crédito `Foto de … en Unsplash` y el panel de tiempo.

## Contribuir

Las contribuciones son bienvenidas siempre que respeten la filosofía de **cero rastreo, permisos mínimos y simplicidad**. Revisa [`CONTRIBUTING.md`](CONTRIBUTING.md) antes de abrir una PR.

## Licencia y créditos

- Código bajo licencia **[MIT](LICENSE)**.
- Fotografías de [Unsplash](https://unsplash.com) (sujetas a la [Licencia Unsplash](https://unsplash.com/license) y sus [directrices de API](https://help.unsplash.com/en/articles/2511245-unsplash-api-guidelines); cada foto enlaza a su autor).
- Datos meteorológicos de [Open-Meteo](https://open-meteo.com/) (licencia CC BY 4.0).

---

## English summary

**Serena** is a minimalist, privacy-first browser new-tab extension (inspired by Momentum): personalized greeting (asked once, editable anytime), large clock, one daily nature photo from Unsplash with multiple theme choices, and weather from Open-Meteo (hourly today + 5-day forecast on click).

- **Zero developer data collection**: no backend, analytics, trackers or ads. Narrow permissions (`storage`, new-tab override, and host permissions only for Unsplash/Open-Meteo).
- **Monorepo multi-browser layout**: shared source in `src/`, per-browser manifest overlays in `manifests/` (`base.json` + `firefox.json` / `chrome.json`), and dependency-free Node packaging via `scripts/build.mjs`.
- **Commands**: `npm ci && npm test`, `npm run lint` (Mozilla `web-ext lint`), `npm run build` (outputs `dist/` folders and `.zip` archives for Firefox and Chrome).
- **CI & Releases**: GitHub Actions CI runs on pushes/PRs; pushing a tag `vX.Y.Z` matching `package.json` automatically creates a GitHub Release with all `.zip` packages.
- Licensed under [MIT](LICENSE).
