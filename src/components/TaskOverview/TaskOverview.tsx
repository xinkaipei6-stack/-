import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getWeather,
  searchCities,
  getSavedCity,
  saveCity,
  type CityResult,
} from '../../services/weatherService';
import styles from './TaskOverview.module.css';

export type PriorityFilter = 'all' | 'high' | 'medium' | 'low' | 'completed';

export interface TodayStats {
  totalCount: number;
  completedCount: number;
  pendingCount: number;
  completionRateText: string;
}

export interface PriorityCounts {
  high: number;
  medium: number;
  low: number;
  completed: number;
  total: number;
}

interface Props {
  activeFilter: PriorityFilter;
  onFilterChange: (filter: PriorityFilter) => void;
  priorityCounts: PriorityCounts;
  searchText: string;
  onSearchChange: (text: string) => void;
}

const FILTER_CARDS: Array<{
  key: PriorityFilter;
  label: string;
  icon: string;
  colorVar: string;
  bgVar: string;
}> = [
  { key: 'high', label: '高优先级', icon: '🔴', colorVar: '#e74c3c', bgVar: '#fde8e8' },
  { key: 'medium', label: '中优先级', icon: '🟡', colorVar: '#f39c12', bgVar: '#fff3e0' },
  { key: 'low', label: '低优先级', icon: '🔵', colorVar: '#3498db', bgVar: '#e8f4fd' },
  { key: 'completed', label: '已完成', icon: '✅', colorVar: '#2ecc71', bgVar: '#e8f8ef' },
];

export function TaskOverview({
  activeFilter,
  onFilterChange,
  priorityCounts,
  searchText,
  onSearchChange,
}: Props) {
  const [weather, setWeather] = useState<{
    temp: number;
    weatherIcon: string;
    weatherLabel: string;
    locationName: string;
  } | null>(null);

  const [timeStr, setTimeStr] = useState('');
  const [selectedCity, setSelectedCity] = useState<CityResult | null>(getSavedCity);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityResult[]>([]);
  const [searching, setSearching] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchTimerRef = useRef<number | null>(null);

  // Fetch weather
  const refreshWeather = useCallback(() => {
    getWeather(selectedCity).then(setWeather);
  }, [selectedCity]);

  useEffect(() => {
    refreshWeather();
  }, [refreshWeather]);

  // Clock tick
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  // Close picker on outside click
  useEffect(() => {
    if (!cityPickerOpen) return;
    const handler = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setCityPickerOpen(false);
        setCityQuery('');
        setCityResults([]);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [cityPickerOpen]);

  // Search cities with debounce
  const handleCitySearch = (val: string) => {
    setCityQuery(val);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!val.trim()) {
      setCityResults([]);
      return;
    }
    setSearching(true);
    searchTimerRef.current = window.setTimeout(async () => {
      const results = await searchCities(val.trim());
      setCityResults(results);
      setSearching(false);
    }, 300);
  };

  const handleSelectCity = (city: CityResult) => {
    setSelectedCity(city);
    saveCity(city);
    setCityPickerOpen(false);
    setCityQuery('');
    setCityResults([]);
    getWeather(city).then(setWeather);
  };

  const now = new Date();
  const dateStr = now.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const weekdayStr = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()];

  const getCardCount = (key: PriorityFilter) => {
    if (key === 'completed') return priorityCounts.completed;
    if (key === 'high') return priorityCounts.high;
    if (key === 'medium') return priorityCounts.medium;
    if (key === 'low') return priorityCounts.low;
    return 0;
  };

  return (
    <div className={styles.overview}>
      {/* Time / Date / Weather Row */}
      <div className={styles.infoRow}>
        <div className={styles.timeBlock}>
          <span className={styles.time}>{timeStr}</span>
          <span className={styles.timezone}>UTC+8</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.dateBlock}>
          <span className={styles.date}>{dateStr}</span>
          <span className={styles.weekday}>{weekdayStr}</span>
        </div>
        <div className={styles.divider} />
        {weather && (
          <div className={styles.locationBlock}>
            <span className={styles.weatherIcon}>{weather.weatherIcon}</span>
            <span className={styles.temp}>{weather.temp}°C</span>
            <span className={styles.weatherLabel}>{weather.weatherLabel}</span>
          </div>
        )}
        <div className={styles.divider} />
        <div className={styles.cityBlock} ref={pickerRef}>
          <button
            className={styles.cityBtn}
            onClick={() => {
              setCityPickerOpen(!cityPickerOpen);
              setCityQuery('');
              setCityResults([]);
            }}
            title="点击切换城市"
          >
            <span className={styles.locationIcon}>📍</span>
            <span className={styles.locationName}>
              {weather?.locationName ?? selectedCity?.name ?? '北京'}
            </span>
            <span className={styles.cityArrow}>▾</span>
          </button>
          {cityPickerOpen && (
            <div className={styles.cityPicker}>
              <input
                ref={inputRef}
                className={styles.citySearchInput}
                type="text"
                value={cityQuery}
                onChange={(e) => handleCitySearch(e.target.value)}
                placeholder="输入城市名搜索..."
                autoFocus
              />
              {searching && <div className={styles.cityHint}>搜索中...</div>}
              {!searching && cityResults.length > 0 && (
                <ul className={styles.cityList}>
                  {cityResults.map((city) => (
                    <li key={`${city.lat},${city.lon}`}>
                      <button
                        className={styles.cityOption}
                        onClick={() => handleSelectCity(city)}
                      >
                        {city.name}
                        {city.admin1 && city.admin1 !== city.name && (
                          <span className={styles.cityAdmin}>, {city.admin1}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {!searching && cityQuery.trim() && cityResults.length === 0 && (
                <div className={styles.cityHint}>未找到城市</div>
              )}
              {!cityQuery.trim() && (
                <div className={styles.cityHint}>输入城市名搜索，如"上海"、"成都"、"广州"</div>
              )}
            </div>
          )}
        </div>
        <div className={styles.spacer} />
        <input
          className={styles.searchInput}
          type="text"
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="搜索任务..."
        />
      </div>

      {/* Priority / Status Cards */}
      <div className={styles.cardGrid}>
        {FILTER_CARDS.map((card) => {
          const count = getCardCount(card.key);
          const isActive = activeFilter === card.key;
          return (
            <button
              key={card.key}
              className={`${styles.card} ${isActive ? styles.cardActive : ''}`}
              style={{
                '--card-color': card.colorVar,
                '--card-bg': card.bgVar,
              } as React.CSSProperties}
              onClick={() =>
                onFilterChange(activeFilter === card.key ? 'all' : card.key)
              }
            >
              <span className={styles.cardIcon}>{card.icon}</span>
              <span className={styles.cardLabel}>{card.label}</span>
              <span className={styles.cardCount}>{count}</span>
            </button>
          );
        })}
        <button
          className={`${styles.card} ${activeFilter === 'all' ? styles.cardActiveAll : ''}`}
          onClick={() => onFilterChange('all')}
        >
          <span className={styles.cardIcon}>📋</span>
          <span className={styles.cardLabel}>全部任务</span>
          <span className={styles.cardCount}>{priorityCounts.total}</span>
        </button>
      </div>
    </div>
  );
}
