// Real, live weather for Wobbleton, from Open-Meteo (free, no key).
// Wobbleton's weather is a real city's weather right now (default: London;
// change it with the repo variables ZIBBLE_CITY / ZIBBLE_LAT / ZIBBLE_LON).
const CODES = {
  0: "clear sky", 1: "mostly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "freezing fog",
  51: "light drizzle", 53: "drizzle", 55: "heavy drizzle", 56: "freezing drizzle", 57: "freezing drizzle",
  61: "light rain", 63: "rain", 65: "heavy rain", 66: "freezing rain", 67: "freezing rain",
  71: "light snow", 73: "snow", 75: "heavy snow", 77: "snow grains", 80: "rain showers", 81: "rain showers", 82: "violent rain showers",
  85: "snow showers", 86: "heavy snow showers", 95: "thunderstorm", 96: "thunderstorm with hail", 99: "thunderstorm with hail",
};
export function kindOf(code) {
  if (code >= 95) return "storm";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if (code === 45 || code === 48) return "fog";
  if (code === 3) return "cloudy";
  return code === 2 ? "partly cloudy" : "clear";
}
export async function fetchWeather({ city = "London", lat = 51.51, lon = -0.13 } = {}) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day&timezone=auto`;
  const res = await fetch(url, { headers: { "User-Agent": "ZibbleOfWobbleton/1.0" }, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`weather service said ${res.status}`);
  const c = (await res.json()).current;
  return {
    city, lat, lon,
    temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature),
    precip: c.precipitation, wind: Math.round(c.wind_speed_10m), isDay: !!c.is_day,
    code: c.weather_code, desc: CODES[c.weather_code] || "strange weather", kind: kindOf(c.weather_code),
    at: new Date().toISOString(), source: "open-meteo.com (live)",
  };
}
