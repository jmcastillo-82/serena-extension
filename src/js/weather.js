import { api } from "./api.js";
const WMO_LABELS = {
  0: "Despejado",
  1: "Casi despejado",
  2: "Parcialmente nublado",
  3: "Nublado",
  45: "Niebla",
  48: "Niebla helada",
  51: "Llovizna ligera",
  53: "Llovizna",
  55: "Llovizna intensa",
  56: "Llovizna helada",
  57: "Llovizna helada",
  61: "Lluvia ligera",
  63: "Lluvia",
  65: "Lluvia fuerte",
  66: "Lluvia helada",
  67: "Lluvia helada fuerte",
  71: "Nieve ligera",
  73: "Nieve",
  75: "Nevada fuerte",
  77: "Granizo menudo",
  80: "Chubascos ligeros",
  81: "Chubascos",
  82: "Chubascos fuertes",
  85: "Chubascos de nieve",
  86: "Chubascos de nieve fuertes",
  95: "Tormenta",
  96: "Tormenta con granizo",
  99: "Tormenta fuerte con granizo"
};

export function weatherCodeInfo(code) {
  const label = WMO_LABELS[code] || "Condición variable";
  let icon = "partly";
  if (code === 0 || code === 1) icon = "sun";
  else if (code === 3) icon = "cloud";
  else if (code === 45 || code === 48) icon = "fog";
  else if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) icon = "rain";
  else if ([71, 73, 75, 77, 85, 86].includes(code)) icon = "snow";
  else if ([95, 96, 99].includes(code)) icon = "storm";
  return { label, icon };
}

export async function searchCities(query) {
  const params = new URLSearchParams({
    name: query,
    count: "6",
    language: "es",
    format: "json"
  });
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
  if (!res.ok) throw new Error("Error buscando localidades");
  const data = await res.json();
  return (data.results || []).map((r) => ({
    name: r.name,
    admin1: r.admin1 || "",
    country: r.country || "",
    lat: r.latitude,
    lon: r.longitude,
    label: [r.name, r.admin1, r.country].filter(Boolean).join(", ")
  }));
}

export async function fetchWeather(location, unit, force = false) {
  const cacheKey = `v2:${location.lat.toFixed(3)},${location.lon.toFixed(3)},${unit}`;
  const { weatherCache } = await api.storage.local.get("weatherCache");
  const now = Date.now();
  if (!force && weatherCache && weatherCache.key === cacheKey && now - weatherCache.fetchedAt < 15 * 60 * 1000) {
    return weatherCache.data;
  }

  const params = new URLSearchParams({
    latitude: String(location.lat),
    longitude: String(location.lon),
    current: "temperature_2m,weather_code",
    hourly: "temperature_2m,weather_code,precipitation_probability",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    temperature_unit: unit,
    timezone: "auto",
    forecast_days: "6"
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error("No se pudo obtener el tiempo");
  const json = await res.json();

  const currentTime = json.current.time || "";
  const todayStr = currentTime.slice(0, 10);
  const currentHour = Number(currentTime.slice(11, 13) || 0);

  const hours = [];
  const h = json.hourly || {};
  (h.time || []).forEach((t, i) => {
    const datePart = t.slice(0, 10);
    const hourNum = Number(t.slice(11, 13));
    if (datePart === todayStr && hourNum >= currentHour) {
      hours.push({
        label: t.slice(11, 16),
        temp: Math.round(h.temperature_2m[i]),
        code: h.weather_code[i],
        precip: h.precipitation_probability ? (h.precipitation_probability[i] || 0) : 0
      });
    }
  });

  const days = [];
  const d = json.daily || {};
  for (let i = 1; i <= 5; i++) {
    if (!d.time || !d.time[i]) break;
    days.push({
      date: d.time[i],
      code: d.weather_code[i],
      max: Math.round(d.temperature_2m_max[i]),
      min: Math.round(d.temperature_2m_min[i])
    });
  }

  const data = {
    temperature: Math.round(json.current.temperature_2m),
    code: json.current.weather_code,
    max: Math.round(json.daily.temperature_2m_max[0]),
    min: Math.round(json.daily.temperature_2m_min[0]),
    unitSymbol: unit === "fahrenheit" ? "°F" : "°C",
    hours,
    days
  };
  await api.storage.local.set({ weatherCache: { key: cacheKey, fetchedAt: now, data } });
  return data;
}
