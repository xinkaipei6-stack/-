const WEATHER_CACHE_KEY = 'todo_weather_cache';
const CITY_KEY = 'todo_selected_city';
const CACHE_DURATION_MS = 30 * 60 * 1000;

interface WeatherCache {
  temp: number;
  weatherCode: number;
  locationName: string;
  fetchedAt: number;
}

export interface CityResult {
  name: string;      // e.g. "上海"
  admin1: string;    // e.g. "上海市"
  country: string;   // e.g. "中国"
  lat: number;
  lon: number;
}

const WEATHER_MAP: Record<number, { icon: string; label: string }> = {
  0: { icon: '☀️', label: '晴朗' },
  1: { icon: '🌤️', label: '大部晴' },
  2: { icon: '⛅', label: '多云' },
  3: { icon: '☁️', label: '阴天' },
  45: { icon: '🌫️', label: '雾' },
  48: { icon: '🌫️', label: '霜雾' },
  51: { icon: '🌦️', label: '小雨' },
  53: { icon: '🌦️', label: '中雨' },
  55: { icon: '🌧️', label: '大雨' },
  61: { icon: '🌧️', label: '小雨' },
  63: { icon: '🌧️', label: '中雨' },
  65: { icon: '🌧️', label: '大雨' },
  71: { icon: '🌨️', label: '小雪' },
  73: { icon: '🌨️', label: '中雪' },
  75: { icon: '❄️', label: '大雪' },
  80: { icon: '🌦️', label: '阵雨' },
  95: { icon: '⛈️', label: '雷暴' },
};

function getWeatherEmoji(code: number): string {
  return WEATHER_MAP[code]?.icon ?? '🌡️';
}

async function fetchWeather(lat: number, lon: number): Promise<{ temp: number; weatherCode: number }> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather API failed');
  const data = await res.json();
  return {
    temp: Math.round(data.current_weather.temperature),
    weatherCode: data.current_weather.weathercode,
  };
}

export async function searchCities(query: string): Promise<CityResult[]> {
  if (!query.trim() || query.trim().length < 1) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=10&language=zh&format=json`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  if (!data.results) return [];
  return data.results
    .filter((r: { country?: string }) => r.country === '中国' || r.country === 'China')
    .map((r: { name: string; admin1?: string; country: string; latitude: number; longitude: number }) => ({
      name: r.name,
      admin1: r.admin1 || '',
      country: '中国',
      lat: r.latitude,
      lon: r.longitude,
    }));
}

export function getSavedCity(): CityResult | null {
  try {
    const raw = localStorage.getItem(CITY_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return null;
}

export function saveCity(city: CityResult): void {
  localStorage.setItem(CITY_KEY, JSON.stringify(city));
  localStorage.removeItem(WEATHER_CACHE_KEY);
}

export async function getWeather(specifiedCity?: CityResult | null): Promise<{
  temp: number;
  weatherIcon: string;
  weatherLabel: string;
  locationName: string;
}> {
  // Check cache
  try {
    const cached = localStorage.getItem(WEATHER_CACHE_KEY);
    if (cached) {
      const parsed: WeatherCache = JSON.parse(cached);
      if (Date.now() - parsed.fetchedAt < CACHE_DURATION_MS) {
        return {
          temp: parsed.temp,
          weatherIcon: getWeatherEmoji(parsed.weatherCode),
          weatherLabel: WEATHER_MAP[parsed.weatherCode]?.label ?? '未知',
          locationName: parsed.locationName,
        };
      }
    }
  } catch { /* ignore */ }

  // Use specified city if provided
  if (specifiedCity) {
    try {
      const { temp, weatherCode } = await fetchWeather(specifiedCity.lat, specifiedCity.lon);
      const cache: WeatherCache = { temp, weatherCode, locationName: specifiedCity.name, fetchedAt: Date.now() };
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cache));
      return {
        temp,
        weatherIcon: getWeatherEmoji(weatherCode),
        weatherLabel: WEATHER_MAP[weatherCode]?.label ?? '未知',
        locationName: specifiedCity.name,
      };
    } catch {
      return fallbackWeather(specifiedCity.name);
    }
  }

  // No city specified — try geolocation
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(fallbackWeather('北京'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { temp, weatherCode } = await fetchWeather(pos.coords.latitude, pos.coords.longitude);
          const cityName = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          const cache: WeatherCache = { temp, weatherCode, locationName: cityName, fetchedAt: Date.now() };
          localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cache));
          resolve({
            temp,
            weatherIcon: getWeatherEmoji(weatherCode),
            weatherLabel: WEATHER_MAP[weatherCode]?.label ?? '未知',
            locationName: cityName,
          });
        } catch {
          resolve(fallbackWeather('北京'));
        }
      },
      () => resolve(fallbackWeather('北京')),
      { timeout: 5000 },
    );
  });
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&accept-language=zh`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const addr = data.address;
      return addr.city || addr.town || addr.county || addr.state || '北京';
    }
  } catch { /* fallthrough */ }
  return '北京';
}

function fallbackWeather(cityName: string) {
  return { temp: 20, weatherIcon: '☀️', weatherLabel: '晴朗', locationName: cityName };
}
