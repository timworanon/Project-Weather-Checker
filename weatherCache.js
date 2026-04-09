class WeatherCache {
  constructor(ttl = 3600000) { // 1 hour (ms)
    this.ttl = ttl;
    this.cache = new Map();
  }

  async getWeather(city, lat, lon) {
    const now = Date.now();

    // 🔍 Check cache
    if (this.cache.has(city)) {
      const { data, timestamp } = this.cache.get(city);

      if (now - timestamp < this.ttl) {
        console.log("✅ Using cached data");
        return data;
      }
    }

    // 🌍 Fetch new data
    console.log("🌍 Fetching new data from API");

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;

    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`API Error: ${res.status}`);
    }

    const data = await res.json();

    // 💾 Save to cache
    this.cache.set(city, {
      data,
      timestamp: now
    });

    return data;
  }
}

export default WeatherCache;