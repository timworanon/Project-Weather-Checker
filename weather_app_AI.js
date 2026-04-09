/**
 * =========================
 * 💾 Weather Cache Class
 * =========================
 */
class WeatherCache {
  constructor(fetchFunction, ttl = 3600000) { // 1 ชั่วโมง
    this.fetchFunction = fetchFunction;
    this.ttl = ttl;
    this.cache = new Map();
  }

  async get(city) {
    const now = Date.now();
    const cityKey = city.toLowerCase();

    // 🔍 เช็ค Cache
    if (this.cache.has(cityKey)) {
      const { data, timestamp } = this.cache.get(cityKey);
      if (now - timestamp < this.ttl) {
        console.log("✅ ดึงข้อมูลจาก Cache");
        return data;
      }
    }

    // 🌍 ดึงใหม่จาก API
    console.log("🌍 ดึงข้อมูลใหม่จาก API");
    const data = await this.fetchFunction(cityKey);
    
    // 💾 เก็บลง Cache
    this.cache.set(cityKey, { data, timestamp: now });
    return data;
  }
}

/**
 * =========================
 * 🌦️ Weather Service & API Fetching
 * =========================
 */
async function fetchWeatherFromAPI(cityName) {
  if (!cityName || cityName.trim() === "") {
    throw new Error("กรุณาระบุชื่อเมือง");
  }

  const city = cityName.trim();

  // 1. Geocoding API (หา Latitude / Longitude)
  const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoURL);
  const geoData = await geoRes.json();

  if (!geoData.results || geoData.results.length === 0) {
    throw new Error(`ไม่พบข้อมูลของเมือง "${city}"`);
  }

  const { latitude, longitude, name: foundCityName } = geoData.results[0];

  // 2. Weather API (ดึงสภาพอากาศ)
  const weatherURL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weathercode,windspeed_10m&temperature_unit=celsius`;
  const weatherRes = await fetch(weatherURL);
  const weatherData = await weatherRes.json();

  if (!weatherData.current) {
    throw new Error("ข้อมูลสภาพอากาศไม่สมบูรณ์");
  }

  const weatherCode = weatherData.current.weathercode;
  const descInfo = getWeatherDescription(weatherCode);

  return {
    city: foundCityName,
    temperature: weatherData.current.temperature_2m,
    wind: weatherData.current.windspeed_10m,
    description: descInfo.text,
    icon: descInfo.emoji
  };
}

/**
 * =========================
 * 🌈 แปลงรหัสสภาพอากาศเป็นข้อความและไอคอน
 * =========================
 */
function getWeatherDescription(code) {
  const map = {
    0: { text: "ท้องฟ้าแจ่มใส", emoji: "☀️" },
    1: { text: "ส่วนใหญ่แจ่มใส", emoji: "🌤️" },
    2: { text: "มีเมฆบางส่วน", emoji: "⛅" },
    3: { text: "มีเมฆมาก", emoji: "☁️" },
    45: { text: "มีหมอก", emoji: "🌫️" },
    48: { text: "มีน้ำค้างแข็ง", emoji: "🌫️" },
    61: { text: "ฝนตกเบาบาง", emoji: "🌧️" },
    63: { text: "ฝนตกปานกลาง", emoji: "🌧️" },
    65: { text: "ฝนตกหนัก", emoji: "🌧️" },
    80: { text: "ฝนตกประปราย", emoji: "🌦️" },
    95: { text: "พายุฝนฟ้าคะนอง", emoji: "⛈️" }
  };
  return map[code] || { text: "สภาพอากาศทั่วไป", emoji: "🌡️" };
}

/**
 * =========================
 * 🚀 UI Interaction (ผูกการทำงานกับหน้าเว็บ)
 * =========================
 */

// สร้าง Instance ของ Cache
const weatherAppCache = new WeatherCache(fetchWeatherFromAPI);

// ดึง Element จาก DOM
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const cityEl = document.getElementById("cityName");
const tempEl = document.getElementById("temp");
const descEl = document.getElementById("desc");
const windEl = document.getElementById("wind");
const iconEl = document.getElementById("weatherIcon");
const errorEl = document.getElementById("error");

// ฟังก์ชันหลักที่ทำงานเมื่อกดค้นหา
async function handleSearch() {
  const city = cityInput.value;

  // รีเซ็ตหน้าจอก่อนโหลด
  errorEl.innerText = "";
  cityEl.innerText = "กำลังโหลด...";
  tempEl.innerText = "-";
  descEl.innerText = "-";
  windEl.innerText = "-";
  iconEl.innerText = "⏳";

  try {
    // เรียกใช้ผ่าน Cache แทนการเรียก API ตรงๆ
    const result = await weatherAppCache.get(city);

    // อัปเดตหน้าจอ
    cityEl.innerText = result.city;
    tempEl.innerText = result.temperature + "°C";
    descEl.innerText = result.description;
    windEl.innerText = result.wind + " km/h";
    iconEl.innerText = result.icon;

  } catch (err) {
    errorEl.innerText = "❌ " + err.message;
    cityEl.innerText = "-";
    iconEl.innerText = "🤷‍♂️";
  }
}

// ตั้งค่า Event Listeners
searchBtn.addEventListener("click", handleSearch);

// ให้กด Enter ในช่องพิมพ์ข้อความเพื่อค้นหาได้ด้วย
cityInput.addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    handleSearch();
  }
});