export function getGreeting(hour, name = "") {
  let base;
  if (hour >= 6 && hour < 14) base = "Buenos días";
  else if (hour >= 14 && hour < 21) base = "Buenas tardes";
  else base = "Buenas noches";
  const clean = typeof name === "string" ? name.trim() : "";
  return clean ? `${base} ${clean}` : base;
}

export function formatTime(date) {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function localDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function pickThemeForDate(themeIds, dateKey) {
  if (!themeIds || themeIds.length === 0) return "mountains";
  return themeIds[hashString(dateKey) % themeIds.length];
}
