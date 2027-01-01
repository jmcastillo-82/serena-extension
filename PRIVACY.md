# Política de privacidad — Serena

Última actualización: enero de 2027.

**Principio rector: cero recopilación por el desarrollador.** Esta extensión no recopila, registra, vende ni comparte datos de sus usuarios. No contiene analítica, rastreadores, telemetría, publicidad ni cookies de seguimiento. El código es abierto y auditable en su totalidad.

## 1. Qué datos se guardan y dónde

Todos los ajustes se guardan localmente en tu perfil de Firefox mediante la API oficial `browser.storage`:

- **`browser.storage.sync`** (sincronización opcional de Firefox): temáticas de imagen elegidas, nombre introducido para el saludo (si lo configuras), ciudad/coordenadas para el tiempo, unidad de temperatura (°C/°F) y tu propia clave de API de Unsplash. Estos datos solo salen de tu equipo si tienes activada la sincronización de Firefox Sync en tu navegador; en ese caso viajan directamente entre tu navegador y los servidores de Firefox Sync cifrados de extremo a extremo (Mozilla no puede leerlos). Si no usas Firefox Sync, no salen de tu dispositivo.
- **`browser.storage.local`** (nunca sincronizado): la foto del día seleccionada y una caché temporal de la previsión meteorológica (15 minutos) para reducir llamadas de red.

Puedes borrar todos los datos guardados en cualquier momento desde el panel de ajustes de la extensión o al desinstalarla. El nombre para el saludo nunca se envía a servicios meteorológicos ni a Unsplash.

## 2. Qué comunicaciones de red realiza la extensión

Para ofrecer las funciones que tú activas, tu navegador se comunica directamente (conexión HTTPS directa desde tu dispositivo, sin servidores intermedios del desarrollador) con dos únicos proveedores:

1. **Open-Meteo** (`geocoding-api.open-meteo.com` y `api.open-meteo.com`):
   - El texto de búsqueda cuando escribes el nombre de una ciudad en el buscador.
   - Las coordenadas (latitud y longitud) de la ciudad que elijas (o de tu posición si pulsas expresamente «Usar mi ubicación actual») para pedir la previsión meteorológica.
2. **Unsplash** (`api.unsplash.com` e `images.unsplash.com`):
   - Las palabras clave genéricas de las temáticas elegidas (por ejemplo, `mountains landscape nature`) y tu clave de API de Unsplash para descargar los datos de la foto.
   - Cuando se muestra la foto, el navegador carga la imagen directamente desde los servidores CDN de Unsplash (`images.unsplash.com`) usando su URL oficial (hotlinking).
   - Si visitas el enlace del fotógrafo o el de Unsplash en el pie de foto, abres su página web directamente.

Puedes consultar las políticas de privacidad de Open-Meteo, Unsplash y Mozilla (Firefox Sync) en sus sitios oficiales. Como desarrollador de esta extensión **no recibo ni tengo acceso a ninguna de estas peticiones**.

## 3. Permisos solicitados en `manifest.json`

- `storage`: para guardar tus preferencias y la caché local.
- Acceso de red restringido únicamente a los dominios `api.unsplash.com`, `api.open-meteo.com` y `geocoding-api.open-meteo.com` (no hay permiso `<all_urls>`).
- Reemplazo de la página de nueva pestaña (`chrome_url_overrides.newtab`), que es la función principal de la extensión.
- Ubicación del navegador: solo se solicita si pulsas voluntariamente el botón «Mi ubicación actual».

## 4. Declaración de recogida de datos para Mozilla (AMO)

En `manifest.json` se declara `browser_specific_settings.gecko.data_collection_permissions` con `required: ["locationInfo"]` porque Mozilla exige declarar la transmisión de la ubicación elegida a un tercero (Open-Meteo) para obtener el tiempo. No implica que el desarrollador recoja ni almacene datos de ubicación.

---

## English summary (for add-on reviewers)

This extension collects **no user data** on behalf of its developer. It has no analytics, tracking, advertising, remote logging, or developer-operated backend servers.

- **Local & sync storage (`storage`)**: user preferences (nature themes, optional display name for the greeting, selected city coordinates, temperature unit, user's own Unsplash API key) are stored in `browser.storage.sync`, and photo/weather caches in `browser.storage.local`. Data only syncs if the user enables Mozilla Firefox Sync (end-to-end encrypted). The display name is never sent to Unsplash or Open-Meteo.
- **Network connections (direct from the browser only)**:
  - Open-Meteo receives the city search query typed by the user and the latitude/longitude of the chosen location to return weather forecasts.
  - Unsplash receives generic theme search keywords and the user's Unsplash API key to fetch photos; images are hotlinked directly from `images.unsplash.com`.
- **Permissions**: `storage`, `chrome_url_overrides.newtab`, and narrow `host_permissions` restricted to `api.unsplash.com`, `api.open-meteo.com`, and `geocoding-api.open-meteo.com`. Geolocation is requested only on explicit user click.
- **`data_collection_permissions`**: `locationInfo` is declared solely to disclose that user-chosen location coordinates are transmitted to Open-Meteo for weather. The developer collects nothing.
