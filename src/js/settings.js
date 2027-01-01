import { api } from "./api.js";
export const THEMES = [
  { id: "mountains", label: "Montañas", query: "mountains landscape nature" },
  { id: "forest", label: "Bosques", query: "misty forest trees nature" },
  { id: "beach", label: "Playas", query: "secluded beach ocean coast" },
  { id: "lakes", label: "Lagos", query: "calm lake mountains reflection" },
  { id: "sunset", label: "Atardeceres", query: "sunset landscape golden hour" },
  { id: "snow", label: "Nieve", query: "snowy mountains winter landscape" },
  { id: "meadows", label: "Praderas", query: "green meadow hills wildflowers" },
  { id: "rivers", label: "Ríos y cascadas", query: "mountain river waterfall forest" }
];

export const DEFAULT_SETTINGS = {
  themes: ["mountains", "forest", "lakes"],
  unsplashKey: "",
  location: null,
  unit: "celsius",
  userName: "",
  namePrompted: false
};

export async function loadSettings() {
  const stored = await api.storage.sync.get(Object.keys(DEFAULT_SETTINGS));
  const merged = { ...DEFAULT_SETTINGS, ...stored };
  merged.themes = Array.isArray(merged.themes) && merged.themes.length > 0
    ? merged.themes.filter((id) => THEMES.some((t) => t.id === id))
    : DEFAULT_SETTINGS.themes;
  if (merged.themes.length === 0) merged.themes = [...DEFAULT_SETTINGS.themes];
  merged.unsplashKey = typeof merged.unsplashKey === "string" ? merged.unsplashKey.trim() : "";
  merged.unit = merged.unit === "fahrenheit" ? "fahrenheit" : "celsius";
  merged.userName = typeof merged.userName === "string" ? merged.userName.trim().slice(0, 60) : "";
  merged.namePrompted = Boolean(merged.namePrompted);
  return merged;
}

export async function saveSettings(patch) {
  await api.storage.sync.set(patch);
}
