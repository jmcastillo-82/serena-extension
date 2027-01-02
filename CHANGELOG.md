# Changelog

Todos los cambios relevantes de **Serena** se documentan en este archivo.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el versionado es [SemVer](https://semver.org/lang/es/) (`MAYOR.MENOR.PARCHE`).

Formato: los cambios ya publicados quedan bajo su versión y tag correspondiente (`vX.Y.Z`).

## [1.1.1] - 2027-01-02

### Cambiado
- El build elimina todos los comentarios de JS, CSS y HTML de `dist/` y de los `.zip` publicados (sin minificar ni compilar), y la norma del proyecto pasa a prohibir comentarios en el código fuente.

## [1.1.0] - 2027-01-01

### Añadido
- **Saludo personalizado con nombre**: la extensión pregunta el nombre una única vez en la primera ejecución (modal centrado con opción «Saludar sin nombre») y saluda en formato `Buenos días Juan Manuel` (sin coma).
- Campo **Tu nombre** en la parte superior del panel de ajustes para cambiarlo o borrarlo en cualquier momento; se guarda en `storage.sync` y nunca se transmite a Unsplash ni a Open-Meteo.
- Nueva estructura de repositorio **multi-navegador** (`src/` compartido, overlays en `manifests/`, documentación web en `docs/`), script `scripts/build.mjs` con empaquetado `.zip` nativo sin dependencias externas y variante `chrome` empaquetable **implementada y probada en Chrome 159** (override de nueva pestaña, nombre personalizado y panel de tiempo verificados).
- Configuración de GitHub: CI con tests + `web-ext lint` + artefactos sobre **Node 24**, workflow automático de GitHub Releases por etiquetas `v*`, Dependabot semanal y plantillas de issues. Workflows compatibles con repositorio en formato Git `sha256` (descarga por tarball).
- Fichero **`AGENTS.md`** con reglas de arquitectura, privacidad, flujo trunk-based y versionado, y badges dinámicos en el README.
- Licencia MIT, política de privacidad bilingüe (`PRIVACY.md` y `docs/privacy.html` lista para GitHub Pages) y `CONTRIBUTING.md`.

### Cambiado
- Nombre de la extensión de **Momenton** a **Serena** (manifest, marca visible en esquina superior izquierda, `utm_source=serena` y documentación) para diferenciarse de Momentum. El `gecko.id` interno se mantiene sin cambios para preservar la auto-actualización en AMO y los ajustes en `storage.sync`.
- Capa de acceso a `storage` unificada mediante `src/js/api.js` (`globalThis.browser || globalThis.chrome`) para compatibilidad multi-navegador.

## [1.0.2] - 2027-01-01

### Añadido
- **Panel de previsión al hacer clic en el tiempo**: muestra las horas restantes del día en tarjetas desplazables (con probabilidad de lluvia) y la previsión de los **5 días siguientes** (día, icono, condición y mín/máx). Incluye botón directo para abrir ajustes de ciudad/unidades y se cierra con clic fuera, `Esc` o pulsando la píldora.
- Cliente de Open-Meteo actualizado con datos horarios y diarios (`forecast_days=6`) y nueva clave de caché para invalidar formatos anteriores.

### Cambiado
- Crédito de Unsplash, botón de descarga y engranaje movidos a **5px exactos** de las esquinas inferior izquierda y derecha.
- Botones de descarga y engranaje reducidos a **solo icono**, sin círculos de fondo ni bordes, con opacidad sutil.
- Ajustes del panel reorganizados en dos columnas en pantallas anchas para evitar scroll innecesario.

### Corregido
- Iconos SVG meteorológicos insertados con su namespace `xmlns` correcto (antes se parseaban como XML sin namespace y no se pintaban).

## [1.0.1] - 2027-01-01

### Cambiado
- Revisión del comportamiento de atribución y descargas de Unsplash: se mantiene hotlinking desde `urls.regular`, enlaces UTM y registro de descarga únicamente al pulsar el botón de descargar.
- Incorporado `browser_specific_settings.gecko.data_collection_permissions` (`locationInfo`) y `gecko_android.strict_min_version` para cumplir los requisitos actuales de AMO.

## [1.0.0] - 2027-01-01

### Añadido
- Primera versión funcional (Manifest V3) de nueva pestaña tipo Momentum:
  - Saludo en español según la hora, reloj 24 h en grande y fecha local.
  - Foto diaria de naturaleza desde Unsplash con temáticas múltiples configurables y caché diaria local.
  - Tiempo actual desde Open-Meteo con búsqueda de ciudad, geolocalización opcional y °C/°F.
  - Ajustes guardados en `storage.sync` y panel de configuración mediante engranaje inferior derecho.
