import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Cloud,
  Search,
  Droplets,
  Wind,
  Thermometer,
  Calendar,
  MapPin,
} from 'lucide-react';
import './App.css';


const API_KEY = "6d40d4fc502b5e3d43fbe4e93d66ee4d";

const COUNTRIES = [
  { code: '', name: 'Any / All' },
  { code: 'PH', name: 'Philippines' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'IN', name: 'India' },
  { code: 'JP', name: 'Japan' },
  { code: 'SG', name: 'Singapore' },
  { code: 'KR', name: 'South Korea' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
];

const App = () => {
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [localTimeStr, setLocalTimeStr] = useState('');
  const clockIntervalRef = useRef(null);

  const getWeatherIcon = (iconCode) => {
    const baseClass = 'weather-icon';
    switch (iconCode) {
      case '01d':
      case '01n':
        return <Thermometer size={80} className={`${baseClass} icon-yellow`} />;
      case '02d':
      case '02n':
      case '03d':
      case '03n':
        return <Cloud size={80} className={`${baseClass} icon-blue-light`} />;
      case '04d':
      case '04n':
        return <Cloud size={80} className={`${baseClass} icon-gray-dark`} />;
      case '09d':
      case '09n':
      case '10d':
      case '10n':
        return <Droplets size={80} className={`${baseClass} icon-blue-dark`} />;
      case '11d':
      case '11n':
        return <Cloud size={80} className={`${baseClass} icon-indigo`} />;
      case '13d':
      case '13n':
        return <Cloud size={80} className={`${baseClass} icon-cyan`} />;
      case '50d':
      case '50n':
        return <Wind size={80} className={`${baseClass} icon-gray`} />;
      default:
        return <Cloud size={80} className={`${baseClass} icon-gray`} />;
    }
  };

  const getBgClassFromWeather = (weatherMain, iconCode) => {
    if (!weatherMain) return 'bg-default';
    const w = weatherMain.toLowerCase();
    if (w.includes('clear'))
      return iconCode && iconCode.endsWith('n') ? 'bg-clear-night' : 'bg-sunny';
    if (w.includes('cloud')) return 'bg-cloudy';
    if (w.includes('rain') || w.includes('drizzle')) return 'bg-rain';
    if (w.includes('thunder')) return 'bg-thunder';
    if (w.includes('snow')) return 'bg-snow';
    if (w.includes('mist') || w.includes('haze') || w.includes('fog'))
      return 'bg-mist';
    return 'bg-default';
  };

  const buildCityQuery = (cityName, countryCode) => {
    if (!cityName) return '';
    const trimmed = cityName.trim();
    if (!countryCode) return encodeURIComponent(trimmed);
    return `${encodeURIComponent(trimmed)},${encodeURIComponent(countryCode)}`;
  };

  const fetchWeatherByCity = useCallback(async (cityName, countryCode = '') => {
    const q = buildCityQuery(cityName, countryCode);
    if (!q) {
      setError('Please enter a city name.');
      return;
    }
    setLoading(true);
    setError('');
    setWeather(null);

    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${q}&appid=${API_KEY}&units=metric`;
      const resp = await fetch(url);
      const data = await resp.json();
      if (data.cod === 200) {
        setWeather(data);
      } else {
        setError(data.message || 'City not found. Check spelling or country code.');
      }
    } catch (err) {
      console.error('Fetch error:', err);
      setError('Network error connecting to OpenWeatherMap.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchWeatherByCoords = useCallback(async (lat, lon) => {
    setLoading(true);
    setError('');
    setWeather(null);
    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
      const resp = await fetch(url);
      const data = await resp.json();
      if (data.cod === 200) {
        setWeather(data);
      } else {
        setError(data.message || 'Failed to fetch weather for your location.');
      }
    } catch (err) {
      console.error('Coords fetch error:', err);
      setError('Network error connecting to OpenWeatherMap.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setError('');
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetchWeatherByCoords(latitude, longitude);
      },
      (err) => {
        console.error('Geolocation error:', err);
        setError('Unable to retrieve your location. Allow location access and try again.');
        setLoading(false);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      fetchWeatherByCity(city, country);
    }
  };

  useEffect(() => {
    if (clockIntervalRef.current) {
      clearInterval(clockIntervalRef.current);
      clockIntervalRef.current = null;
    }

    if (!weather || typeof weather.timezone !== 'number') {
      setLocalTimeStr('');
      return;
    }

    const timezoneOffset = weather.timezone;
    const updateClock = () => {
      const now = new Date();
      const utc = now.getTime() + now.getTimezoneOffset() * 60000;
      const local = new Date(utc + timezoneOffset * 1000);
      const options = {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      };
      setLocalTimeStr(local.toLocaleString('en-US', options));
    };

    updateClock();
    clockIntervalRef.current = setInterval(updateClock, 1000);

    return () => {
      if (clockIntervalRef.current) {
        clearInterval(clockIntervalRef.current);
        clockIntervalRef.current = null;
      }
    };
  }, [weather]);

  const fmt = (v, fallback = '-') =>
    v === undefined || v === null ? fallback : v;

  const bgClass = weather
    ? getBgClassFromWeather(weather.weather[0].main, weather.weather[0].icon)
    : 'bg-default';

  return (
    <div className={`app-container ${bgClass}`}>
      <div className="main-content">
        <h1 className="app-title">Weather Forecast</h1>

        <div className="search-box-container">
          <input
            type="text"
            placeholder="Enter city name..."
            value={city}
            onChange={(e) => setCity(e.target.value)}
            onKeyPress={handleKeyPress}
            className="city-input"
          />
          <select
            className="country-select"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          >
            {COUNTRIES.map((c) => (
              <option key={c.code || 'any'} value={c.code}>
                {c.name} {c.code ? `(${c.code})` : ''}
              </option>
            ))}
          </select>
          <button
            onClick={() => fetchWeatherByCity(city, country)}
            disabled={loading}
            className="search-button"
          >
            {loading ? (
              <svg
                className="loading-spinner"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 
3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            ) : (
              <Search size={18} />
            )}
          </button>
          <button
            onClick={handleUseMyLocation}
            className="location-button"
            title="Use my location"
          >
            <MapPin size={18} />
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        {weather && (
          <div className="weather-card">
            <h2 className="location-title">
              {weather.name}, {weather.sys.country}
            </h2>
            <p className="current-date-text">
              <Calendar size={14} className="date-icon" /> {localTimeStr}
            </p>

            <div className="weather-icon-description-container">
              {getWeatherIcon(weather.weather[0].icon)}
              <p className="weather-description">
                {weather.weather[0].description}
              </p>
            </div>

            <div className="metrics-grid">
              <div className="metric-item metric-temp">
                <Thermometer size={24} className="metric-icon icon-red" />
                <div>
                  <p className="metric-label">Temperature</p>
                  <p className="metric-value">
                    {fmt(weather.main.temp)}°C
                  </p>
                </div>
              </div>

              <div className="metric-item metric-humidity">
                <Droplets size={24} className="metric-icon icon-cyan-blue" />
                <div>
                  <p className="metric-label">Humidity</p>
                  <p className="metric-value">{fmt(weather.main.humidity)}%</p>
                </div>
              </div>

              <div className="metric-item metric-wind">
                <Wind size={24} className="metric-icon icon-green" />
                <div>
                  <p className="metric-label">Wind Speed</p>
                  <p className="metric-value">{fmt(weather.wind.speed)} m/s</p>
                </div>
              </div>

              <div className="metric-item metric-feels-like">
                <Thermometer size={24} className="metric-icon icon-orange" />
                <div>
                  <p className="metric-label">Feels Like</p>
                  <p className="metric-value">
                    {fmt(weather.main.feels_like)}°C
                  </p>
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 16,
                fontSize: 12,
                color: '#0f172a',
                opacity: 0.8,
              }}
            >
              ALLRIGHT RESERVE 2025 
              BY JEYMAR CALIMPOSAN BSIT -4A
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;

