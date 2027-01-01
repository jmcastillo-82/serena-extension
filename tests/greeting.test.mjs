import test from "node:test";
import assert from "node:assert/strict";
import { getGreeting, formatTime, localDateKey, pickThemeForDate } from "../src/js/greeting.js";
import { weatherCodeInfo } from "../src/js/weather.js";

test("saludo cambia en los límites horarios", () => {
  assert.equal(getGreeting(0), "Buenas noches");
  assert.equal(getGreeting(5), "Buenas noches");
  assert.equal(getGreeting(6), "Buenos días");
  assert.equal(getGreeting(13), "Buenos días");
  assert.equal(getGreeting(14), "Buenas tardes");
  assert.equal(getGreeting(20), "Buenas tardes");
  assert.equal(getGreeting(21), "Buenas noches");
  assert.equal(getGreeting(23), "Buenas noches");
});

test("saludo personalizado con nombre y sin nombre en blanco", () => {
  assert.equal(getGreeting(9, "Juan Manuel"), "Buenos días Juan Manuel");
  assert.equal(getGreeting(15, "  Ana  "), "Buenas tardes Ana");
  assert.equal(getGreeting(23, "   "), "Buenas noches");
  assert.equal(getGreeting(9), "Buenos días");
});

test("formato de hora 24h con ceros a la izquierda", () => {
  assert.equal(formatTime(new Date(2027, 0, 1, 7, 5)), "07:05");
  assert.equal(formatTime(new Date(2027, 0, 1, 23, 59)), "23:59");
});

test("fecha local con ceros a la izquierda", () => {
  assert.equal(localDateKey(new Date(2027, 0, 3, 12, 0)), "2027-01-03");
});

test("temática diaria determinista y siempre dentro de las elegidas", () => {
  const themes = ["forest", "lakes", "snow"];
  const a = pickThemeForDate(themes, "2027-01-01");
  const b = pickThemeForDate(themes, "2027-01-01");
  assert.equal(a, b);
  assert.ok(themes.includes(a));
  assert.equal(pickThemeForDate([], "2027-01-01"), "mountains");
});

test("códigos meteorológicos WMO mapean a etiqueta e icono válidos", () => {
  assert.deepEqual(weatherCodeInfo(0), { label: "Despejado", icon: "sun" });
  assert.equal(weatherCodeInfo(63).icon, "rain");
  assert.equal(weatherCodeInfo(75).icon, "snow");
  assert.equal(weatherCodeInfo(95).icon, "storm");
  assert.equal(weatherCodeInfo(999).label, "Condición variable");
});
