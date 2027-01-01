import { api } from "./api.js";
import { getGreeting, formatTime, localDateKey } from "./greeting.js";
import { THEMES, loadSettings, saveSettings } from "./settings.js";
import { fetchDailyImage, fallbackGradientForDate, triggerDownloadTracking } from "./images.js";
import { fetchWeather, searchCities, weatherCodeInfo } from "./weather.js";

const ICONS = {
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`,
  partly: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v1.5M5.6 5.6l1.1 1.1M3 12h1.5"/><path d="M16 18H8a4 4 0 1 1 1.2-7.8A5 5 0 0 1 19 12a3 3 0 0 1-3 6Z"/></svg>`,
  cloud: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 18H7a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 19 12a3 3 0 0 1-2 6Z"/></svg>`,
  fog: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 10h16M3 14h18M6 18h12"/></svg>`,
  rain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14H7a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 19 8a3 3 0 0 1-2 6Z"/><path d="M8 17v3m4-3v4m4-4v3"/></svg>`,
  snow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14H7a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 19 8a3 3 0 0 1-2 6Z"/><path d="M8 18h.01M12 20h.01M16 18h.01"/></svg>`,
  storm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 13H7a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 19 7a3 3 0 0 1-2 6Z"/><path d="m13 14-3 4h4l-2 4"/></svg>`
};

const els = {
  bgBase: document.getElementById("bg-base"),
  bgNext: document.getElementById("bg-next"),
  clock: document.getElementById("clock"),
  greeting: document.getElementById("greeting"),
  dateLine: document.getElementById("date-line"),
  weatherPill: document.getElementById("weather-pill"),
  weatherIcon: document.getElementById("weather-icon"),
  weatherTemp: document.getElementById("weather-temp"),
  weatherDesc: document.getElementById("weather-desc"),
  weatherSub: document.getElementById("weather-sub"),
  weatherPanel: document.getElementById("weather-panel"),
  weatherPanelCity: document.getElementById("weather-panel-city"),
  weatherPanelSummary: document.getElementById("weather-panel-summary"),
  weatherSettingsBtn: document.getElementById("weather-settings-btn"),
  weatherPanelEmpty: document.getElementById("weather-panel-empty"),
  weatherPanelContent: document.getElementById("weather-panel-content"),
  hourlyList: document.getElementById("hourly-list"),
  dailyList: document.getElementById("daily-list"),
  photoCredit: document.getElementById("photo-credit"),
  authorLink: document.getElementById("author-link"),
  photoNotice: document.getElementById("photo-notice"),
  downloadPhoto: document.getElementById("download-photo"),
  openSettings: document.getElementById("open-settings"),
  modalBackdrop: document.getElementById("modal-backdrop"),
  closeSettings: document.getElementById("close-settings"),
  themeGrid: document.getElementById("theme-grid"),
  themeStatus: document.getElementById("theme-status"),
  shufflePhoto: document.getElementById("shuffle-photo"),
  unsplashKey: document.getElementById("unsplash-key"),
  nameBackdrop: document.getElementById("name-backdrop"),
  nameForm: document.getElementById("name-form"),
  nameInput: document.getElementById("name-input"),
  skipName: document.getElementById("skip-name"),
  userNameInput: document.getElementById("user-name-input"),
  nameStatus: document.getElementById("name-status"),
  showKey: document.getElementById("show-key"),
  keyStatus: document.getElementById("key-status"),
  locationCurrent: document.getElementById("location-current"),
  locationName: document.getElementById("location-name"),
  clearLocation: document.getElementById("clear-location"),
  citySearch: document.getElementById("city-search"),
  cityResults: document.getElementById("city-results"),
  useGeolocation: document.getElementById("use-geolocation"),
  weatherStatus: document.getElementById("weather-status")
};

let settings = null;
let activeLayerIsBase = true;
let lastBgUrl = null;
let debounceTimer = null;
let citySearchTimer = null;
let citySearchSeq = 0;
let lastWeatherData = null;

function setIcon(container, svgMarkup) {
  const markup = (svgMarkup || ICONS.partly).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  container.replaceChildren(document.importNode(doc.documentElement, true));
}

function updateClock() {
  const now = new Date();
  els.clock.textContent = formatTime(now);
  const greeting = getGreeting(now.getHours(), settings ? settings.userName : "");
  els.greeting.textContent = greeting;
  els.dateLine.textContent = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long"
  }).format(now);
  document.title = `${formatTime(now)} — ${greeting}`;
}

function scheduleClock() {
  updateClock();
  const now = new Date();
  const msToNextSecond = 1000 - now.getMilliseconds();
  setTimeout(scheduleClock, msToNextSecond);
}

function applyBackground(photo) {
  if (photo && photo.url && photo.url !== lastBgUrl) {
    const incoming = activeLayerIsBase ? els.bgNext : els.bgBase;
    const outgoing = activeLayerIsBase ? els.bgBase : els.bgNext;
    const img = new Image();
    img.onload = () => {
      incoming.style.backgroundImage = `url("${photo.url}")`;
      incoming.classList.add("visible");
      outgoing.classList.remove("visible");
      activeLayerIsBase = !activeLayerIsBase;
      lastBgUrl = photo.url;
    };
    img.src = photo.url;
  }

  if (!photo || !photo.url) {
    els.bgBase.style.backgroundImage = fallbackGradientForDate(localDateKey(new Date()));
    els.bgBase.classList.add("visible");
  }

  if (photo) {
    els.photoCredit.hidden = false;
    els.authorLink.textContent = photo.author;
    els.authorLink.href = photo.authorUrl;
    els.downloadPhoto.hidden = false;
  } else {
    els.photoCredit.hidden = true;
    els.downloadPhoto.hidden = true;
  }
}

async function refreshImage({ forceNew = false } = {}) {
  els.themeStatus.textContent = "Buscando foto…";
  const result = await fetchDailyImage(settings, { forceNew });
  applyBackground(result.image);

  if (result.missingKey) {
    els.photoNotice.hidden = false;
    els.photoNotice.textContent = "Añade tu clave gratuita de Unsplash en el engranaje para ver la foto del día.";
    els.themeStatus.textContent = "";
    els.keyStatus.textContent = "Falta la Access Key";
  } else if (result.error) {
    els.photoNotice.hidden = false;
    els.photoNotice.textContent = result.error;
    els.themeStatus.textContent = result.error;
  } else {
    els.photoNotice.hidden = true;
    els.themeStatus.textContent = "";
    els.keyStatus.textContent = "";
  }
}

function formatDayLabel(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const label = new Intl.DateTimeFormat("es-ES", { weekday: "long" }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function renderWeatherDetails(data) {
  if (!settings.location) {
    els.weatherPanelCity.textContent = "Tiempo";
    els.weatherPanelSummary.textContent = "Sin ubicación configurada";
    els.weatherPanelContent.hidden = true;
    els.weatherPanelEmpty.hidden = false;
    els.weatherPanelEmpty.textContent = "Elige tu ciudad para ver la previsión por horas y los próximos días. Pulsa el pequeño engranaje de arriba para configurarla.";
    return;
  }

  els.weatherPanelCity.textContent = `${settings.location.name} · Máx ${data ? data.max : "--"}° Mín ${data ? data.min : "--"}°`;

  if (!data) {
    els.weatherPanelSummary.textContent = "Cargando previsión…";
    els.weatherPanelContent.hidden = true;
    els.weatherPanelEmpty.hidden = false;
    els.weatherPanelEmpty.textContent = "Obteniendo datos de Open-Meteo…";
    return;
  }

  const info = weatherCodeInfo(data.code);
  els.weatherPanelSummary.textContent = `${data.temperature}${data.unitSymbol} · ${info.label}`;
  els.weatherPanelEmpty.hidden = true;
  els.weatherPanelContent.hidden = false;

  els.hourlyList.replaceChildren();
  for (const h of data.hours || []) {
    const card = document.createElement("div");
    card.className = "hour-card";

    const time = document.createElement("span");
    time.className = "hour-time";
    time.textContent = h.label;

    const iconWrap = document.createElement("span");
    iconWrap.className = "icon-sm";
    const hInfo = weatherCodeInfo(h.code);
    setIcon(iconWrap, ICONS[hInfo.icon] || ICONS.partly);
    iconWrap.title = hInfo.label;

    const temp = document.createElement("span");
    temp.className = "hour-temp";
    temp.textContent = `${h.temp}°`;

    const precip = document.createElement("span");
    precip.className = "hour-precip";
    precip.textContent = h.precip > 0 ? `${h.precip}%` : "";

    card.append(time, iconWrap, temp, precip);
    els.hourlyList.appendChild(card);
  }

  els.dailyList.replaceChildren();
  for (const day of data.days || []) {
    const row = document.createElement("div");
    row.className = "daily-row";

    const dayEl = document.createElement("span");
    dayEl.className = "daily-day";
    dayEl.textContent = formatDayLabel(day.date);

    const cond = document.createElement("div");
    cond.className = "daily-cond";
    const dInfo = weatherCodeInfo(day.code);
    const iconWrap = document.createElement("span");
    iconWrap.className = "icon-sm";
    setIcon(iconWrap, ICONS[dInfo.icon] || ICONS.partly);
    const condText = document.createElement("span");
    condText.textContent = dInfo.label;
    cond.append(iconWrap, condText);

    const range = document.createElement("span");
    range.className = "daily-range";
    const minSpan = document.createElement("span");
    minSpan.className = "daily-min";
    minSpan.textContent = `${day.min}°`;
    const maxSpan = document.createElement("span");
    maxSpan.className = "daily-max";
    maxSpan.textContent = `${day.max}°`;
    range.append(minSpan, maxSpan);

    row.append(dayEl, cond, range);
    els.dailyList.appendChild(row);
  }
}

function openWeatherPanel() {
  els.weatherPanel.hidden = false;
  renderWeatherDetails(lastWeatherData);
  if (settings.location) renderWeather(false);
}

function closeWeatherPanel() {
  els.weatherPanel.hidden = true;
}

async function renderWeather(force = false) {
  if (!settings.location) {
    lastWeatherData = null;
    els.weatherIcon.replaceChildren();
    els.weatherTemp.textContent = "Clima";
    els.weatherDesc.textContent = "Sin ubicación";
    els.weatherSub.textContent = "Pulsa para elegir tu ciudad";
    els.locationCurrent.hidden = true;
    if (!els.weatherPanel.hidden) renderWeatherDetails(null);
    return;
  }

  els.locationCurrent.hidden = false;
  els.locationName.textContent = settings.location.name;

  try {
    const data = await fetchWeather(settings.location, settings.unit, force);
    lastWeatherData = data;
    const info = weatherCodeInfo(data.code);
    setIcon(els.weatherIcon, ICONS[info.icon] || ICONS.partly);
    els.weatherTemp.textContent = `${data.temperature}${data.unitSymbol}`;
    els.weatherDesc.textContent = info.label;
    els.weatherSub.textContent = `${settings.location.name} · Máx ${data.max}° Mín ${data.min}°`;
    if (!els.weatherPanel.hidden) renderWeatherDetails(data);
  } catch (err) {
    els.weatherTemp.textContent = "--°";
    els.weatherDesc.textContent = "Tiempo no disponible";
    els.weatherSub.textContent = settings.location.name;
    if (!els.weatherPanel.hidden) renderWeatherDetails(lastWeatherData);
  }
}

function renderThemeChips() {
  els.themeGrid.textContent = "";
  for (const theme of THEMES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-chip";
    btn.textContent = theme.label;
    btn.setAttribute("aria-pressed", String(settings.themes.includes(theme.id)));
    btn.addEventListener("click", async () => {
      const has = settings.themes.includes(theme.id);
      let next;
      if (has) {
        if (settings.themes.length === 1) {
          els.themeStatus.textContent = "Debe quedar al menos una temática.";
          return;
        }
        next = settings.themes.filter((id) => id !== theme.id);
      } else {
        next = [...settings.themes, theme.id];
      }
      settings.themes = next;
      renderThemeChips();
      await saveSettings({ themes: next });
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => refreshImage({ forceNew: true }), 500);
    });
    els.themeGrid.appendChild(btn);
  }
}

function openModal() {
  closeWeatherPanel();
  els.modalBackdrop.hidden = false;
  els.closeSettings.focus();
}

async function persistName(name) {
  settings.userName = name.trim().slice(0, 60);
  settings.namePrompted = true;
  els.userNameInput.value = settings.userName;
  await saveSettings({ userName: settings.userName, namePrompted: true });
  updateClock();
  els.nameBackdrop.hidden = true;
}

function setupNamePrompt() {
  els.userNameInput.value = settings.userName;
  els.nameForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await persistName(els.nameInput.value);
  });
  els.skipName.addEventListener("click", async () => {
    await persistName("");
  });
  els.nameInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape") e.stopPropagation();
  });

  els.userNameInput.addEventListener("change", async () => {
    await persistName(els.userNameInput.value);
    els.nameStatus.textContent = "Guardado";
    setTimeout(() => { els.nameStatus.textContent = ""; }, 2000);
  });
}

function maybePromptName() {
  if (!settings.namePrompted) {
    els.nameInput.value = "";
    els.nameBackdrop.hidden = false;
    setTimeout(() => els.nameInput.focus(), 50);
  }
}

function closeModal() {
  els.modalBackdrop.hidden = true;
  els.cityResults.hidden = true;
  els.openSettings.focus();
}

function setupEvents() {
  els.openSettings.addEventListener("click", openModal);
  els.weatherSettingsBtn.addEventListener("click", openModal);
  els.weatherPill.addEventListener("click", (e) => {
    e.stopPropagation();
    if (els.weatherPanel.hidden) openWeatherPanel();
    else closeWeatherPanel();
  });
  document.addEventListener("click", (e) => {
    if (!els.weatherPanel.hidden && !els.weatherPanel.contains(e.target)) closeWeatherPanel();
  });
  els.closeSettings.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === els.modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!els.nameBackdrop.hidden) return;
    if (!els.modalBackdrop.hidden) closeModal();
    else if (!els.weatherPanel.hidden) closeWeatherPanel();
  });

  els.shufflePhoto.addEventListener("click", async () => {
    els.shufflePhoto.disabled = true;
    await refreshImage({ forceNew: true });
    els.shufflePhoto.disabled = false;
  });

  els.unsplashKey.value = settings.unsplashKey;
  els.unsplashKey.addEventListener("change", async () => {
    settings.unsplashKey = els.unsplashKey.value.trim();
    await saveSettings({ unsplashKey: settings.unsplashKey });
    els.keyStatus.textContent = "Clave guardada";
    if (settings.unsplashKey) refreshImage({ forceNew: true });
  });
  els.unsplashKey.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      els.unsplashKey.dispatchEvent(new Event("change"));
    }, 1200);
  });
  els.showKey.addEventListener("change", () => {
    els.unsplashKey.type = els.showKey.checked ? "text" : "password";
  });

  els.downloadPhoto.addEventListener("click", async () => {
    const { dailyImage } = await api.storage.local.get("dailyImage");
    if (!dailyImage) return;
    triggerDownloadTracking(dailyImage.downloadLocation, settings.unsplashKey);
    window.open(dailyImage.fullUrl, "_blank", "noopener,noreferrer");
  });

  els.citySearch.addEventListener("input", () => {
    clearTimeout(citySearchTimer);
    const q = els.citySearch.value.trim();
    if (q.length < 2) {
      els.cityResults.hidden = true;
      return;
    }
    citySearchTimer = setTimeout(async () => {
      const seq = ++citySearchSeq;
      try {
        const results = await searchCities(q);
        if (seq !== citySearchSeq) return;
        renderCityResults(results);
      } catch {
        els.weatherStatus.textContent = "No se pudo consultar el buscador de ciudades.";
      }
    }, 250);
  });

  els.clearLocation.addEventListener("click", async () => {
    settings.location = null;
    await saveSettings({ location: null });
    await renderWeather(true);
  });

  els.useGeolocation.addEventListener("click", () => {
    els.weatherStatus.textContent = "Solicitando ubicación al navegador…";
    if (!navigator.geolocation) {
      els.weatherStatus.textContent = "La geolocalización no está disponible.";
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        settings.location = {
          name: "Mi ubicación",
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        };
        await saveSettings({ location: settings.location });
        els.weatherStatus.textContent = "Ubicación guardada.";
        await renderWeather(true);
      },
      () => {
        els.weatherStatus.textContent = "Permiso de ubicación denegado. Prueba buscando tu ciudad.";
      },
      { timeout: 10000 }
    );
  });

  document.querySelectorAll('input[name="unit"]').forEach((radio) => {
    radio.checked = radio.value === settings.unit;
    radio.addEventListener("change", async () => {
      if (!radio.checked) return;
      settings.unit = radio.value;
      await saveSettings({ unit: settings.unit });
      if (settings.location) renderWeather(true);
    });
  });
}

function renderCityResults(results) {
  els.cityResults.textContent = "";
  if (results.length === 0) {
    els.cityResults.hidden = true;
    els.weatherStatus.textContent = "No se encontraron ciudades con ese nombre.";
    return;
  }
  els.weatherStatus.textContent = "";
  for (const r of results) {
    const li = document.createElement("li");
    li.textContent = r.label;
    li.tabIndex = 0;
    const select = async () => {
      settings.location = { name: r.name, lat: r.lat, lon: r.lon };
      await saveSettings({ location: settings.location });
      els.citySearch.value = "";
      els.cityResults.hidden = true;
      await renderWeather(true);
    };
    li.addEventListener("click", select);
    li.addEventListener("keydown", (e) => {
      if (e.key === "Enter") select();
    });
    els.cityResults.appendChild(li);
  }
  els.cityResults.hidden = false;
}

async function init() {
  settings = await loadSettings();
  els.bgBase.style.backgroundImage = fallbackGradientForDate(localDateKey(new Date()));
  els.bgBase.classList.add("visible");
  scheduleClock();
  renderThemeChips();
  setupEvents();
  setupNamePrompt();
  maybePromptName();
  await Promise.all([refreshImage(), renderWeather()]);
}

init();
