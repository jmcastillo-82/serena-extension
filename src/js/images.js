import { api } from "./api.js";
import { THEMES } from "./settings.js";
import { localDateKey, pickThemeForDate, hashString } from "./greeting.js";

const UTM = "utm_source=serena&utm_medium=referral";

export const FALLBACK_GRADIENTS = [
  "linear-gradient(160deg, #2c4a3e 0%, #6b8e78 48%, #d9b98a 100%)",
  "linear-gradient(165deg, #26384a 0%, #5d7f95 52%, #e3b587 100%)",
  "linear-gradient(160deg, #3b2f2f 0%, #8c5e46 50%, #e8c896 100%)",
  "linear-gradient(170deg, #1f3a36 0%, #49766c 55%, #a8c3a0 100%)"
];

export function fallbackGradientForDate(dateKey) {
  return FALLBACK_GRADIENTS[hashString(dateKey) % FALLBACK_GRADIENTS.length];
}

export async function getCachedImage() {
  const { dailyImage } = await api.storage.local.get("dailyImage");
  return dailyImage || null;
}

export async function fetchDailyImage(settings, { forceNew = false } = {}) {
  const today = localDateKey(new Date());
  const cached = await getCachedImage();
  if (!forceNew && cached && cached.date === today) {
    return { image: cached, stale: false };
  }
  if (!settings.unsplashKey) {
    return { image: cached, missingKey: true };
  }

  const themeId = forceNew
    ? settings.themes[Math.floor(Math.random() * settings.themes.length)]
    : pickThemeForDate(settings.themes, today);
  const theme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  try {
    const params = new URLSearchParams({
      query: theme.query,
      orientation: "landscape",
      content_filter: "high",
      per_page: "30"
    });
    const res = await fetch(`https://api.unsplash.com/search/photos?${params}`, {
      headers: { Authorization: `Client-ID ${settings.unsplashKey}` }
    });

    if (!res.ok) {
      return { image: cached, error: `Unsplash respondió ${res.status}` };
    }

    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results.filter((p) => p.width >= p.height) : [];
    const pool = results.length > 0 ? results : (data.results || []);
    if (pool.length === 0) {
      return { image: cached, error: "No se encontraron fotos para esa temática" };
    }

    const candidates = pool.filter((p) => !cached || p.id !== cached.id);
    const chosen = (candidates.length > 0 ? candidates : pool)[
      Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : pool.length))
    ];

    const photo = {
      date: today,
      themeId: theme.id,
      themeLabel: theme.label,
      url: chosen.urls.regular,
      fullUrl: chosen.urls.full,
      pageUrl: `${chosen.links.html}?${UTM}`,
      author: chosen.user.name,
      authorUrl: `${chosen.user.links.html}?${UTM}`,
      downloadLocation: chosen.links.download_location,
      downloadUrl: chosen.urls.full
    };

    await api.storage.local.set({ dailyImage: photo });
    return { image: photo, stale: false };
  } catch (err) {
    return { image: cached, error: "No se pudo conectar con Unsplash. Se muestra la última foto guardada." };
  }
}

export function triggerDownloadTracking(downloadLocation, apiKey) {
  if (!downloadLocation || !apiKey) return;
  fetch(downloadLocation, {
    headers: { Authorization: `Client-ID ${apiKey}` }
  }).catch(() => {});
}
