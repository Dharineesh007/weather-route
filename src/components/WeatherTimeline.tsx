
import {
  formatTemperature,
  formatWind,
  formatPrecipitation,
} from '../utils/formatters';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CloudRain,
  Pause,
  Play,
  Snowflake,
  Thermometer,
  Wind,
} from 'lucide-react';
import { formatEta } from '../utils/routingEngine';
import type { EvaluatedRoute } from '../types/routing';
import type { WeatherCondition } from '../types/weather';

interface WeatherTimelineProps {
  route: EvaluatedRoute;
  departureDate: string;
  departureTime: string;
  forecastHour: number;
  onChangeForecastHour: (hour: number) => void;
  speedUnit: 'mph' | 'kmh';
}

const HOUR_TICKS = [0, 12, 24, 36, 48];

export const WeatherTimeline: React.FC<WeatherTimelineProps> = ({
  route,
  departureDate,
  departureTime,
  forecastHour,
  onChangeForecastHour,
  speedUnit,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const currentSample: WeatherCondition | null =
    route.hourlyWeatherAtSelectedHour ?? null;

  const weatherAvailable =
    currentSample !== null &&
    currentSample.weatherAvailable !== false;

  const forecastTimeLabel = formatEta(
    departureDate,
    departureTime,
    forecastHour
  );

  const convertSpeed = (mph: number) =>
    speedUnit === 'kmh' ? mph * 1.60934 : mph;

  useEffect(() => {
    if (!weatherAvailable) {
      setIsPlaying(false);
    }
  }, [weatherAvailable]);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      if (forecastHour >= 48) {
        setIsPlaying(false);
        return;
      }

      onChangeForecastHour(forecastHour + 1);
    }, 320);

    return () => window.clearInterval(timer);
  }, [isPlaying, forecastHour, onChangeForecastHour]);

  const chartData = useMemo(
    () =>
      route.hourlyCorridorWeather
        .filter(
          (sample): sample is NonNullable<typeof sample> =>
            sample !== null &&
            sample.weatherAvailable !== false
        )
        .map(sample => ({
          hour: sample.hourOffset,
          label: `+${sample.hourOffset}h`,
          wind: convertSpeed(sample.windMph),
          precipTotal: sample.rainInHr + sample.snowInHr,
          temp: sample.tempF,
        })),
    [route.hourlyCorridorWeather, speedUnit]
  );

  const sliderProgressPct = (forecastHour / 48) * 100;

  return (
    <section
      id="weather-forecast-timeline"
      aria-label="48-hour corridor weather forecast"
      className="px-4 sm:px-6 lg:px-8 pt-6 pb-6"
    >
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="font-display text-base sm:text-[17px] font-semibold text-[#F3F6FA]">
              0–48 Hour Forecast Timeline
            </h2>

            <span className="font-mono-tabular text-xs font-semibold text-[#36C5D9]">
              +{forecastHour}h · {forecastTimeLabel}
            </span>
          </div>

          <p className="mt-1 text-xs text-[#7F91A8]">
            Corridor conditions along{' '}
            <span className="text-[#CBD6E4]">{route.name}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-7 gap-y-3 border-t xl:border-t-0 pt-3 xl:pt-0 border-white/[0.07]">
          <div className="flex items-center gap-2.5">
            <Wind className="w-4 h-4 text-[#36C5D9] shrink-0" />
            <div>
              <span className="block text-[10.5px] text-[#7F91A8]">
                Wind
              </span>
              <span className="font-mono-tabular text-sm sm:text-[15px] font-semibold text-[#F3F6FA]">
                {weatherAvailable
                  ? `${formatWind(convertSpeed(currentSample!.windMph))} ${speedUnit}`
                  : '—'}
              </span>

              {weatherAvailable && (
                <span className="ml-1.5 font-mono-tabular text-[11px] text-[#7F91A8]">
                  g{formatWind(convertSpeed(currentSample!.gustMph))}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <CloudRain className="w-4 h-4 text-[#6B9BFF] shrink-0" />
            <div>
              <span className="block text-[10.5px] text-[#7F91A8]">
                Rainfall
              </span>
              <span className="font-mono-tabular text-sm sm:text-[15px] font-semibold text-[#F3F6FA]">
                {weatherAvailable
                  ? `${formatPrecipitation(currentSample!.rainInHr)} in/hr`
                  : '—'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Snowflake className="w-4 h-4 text-[#36C5D9] shrink-0" />
            <div>
              <span className="block text-[10.5px] text-[#7F91A8]">
                Snowfall
              </span>
              <span className="font-mono-tabular text-sm sm:text-[15px] font-semibold text-[#F3F6FA]">
                {weatherAvailable
                  ? `${formatPrecipitation(currentSample!.snowInHr)} in/hr`
                  : '—'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Thermometer className="w-4 h-4 text-[#E9B949] shrink-0" />
            <div>
              <span className="block text-[10.5px] text-[#7F91A8]">
                Temperature
              </span>
              <span className="font-mono-tabular text-sm sm:text-[15px] font-semibold text-[#F3F6FA]">
                {weatherAvailable
                  ? formatTemperature(currentSample!.tempF)
                  : '—'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (forecastHour >= 48) {
                onChangeForecastHour(0);
              }
              setIsPlaying(previous => !previous);
            }}
            aria-label={
              isPlaying
                ? 'Pause forecast playback'
                : 'Play 48-hour forecast'
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#36C5D9]/15 hover:bg-[#36C5D9]/25 text-xs font-semibold text-[#36C5D9] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Simulate</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onChangeForecastHour(Math.max(0, forecastHour - 3));
            }}
            aria-label="Step back 3 hours"
            className="px-2.5 py-1.5 rounded hover:bg-white/[0.06] font-mono-tabular text-xs text-[#9AAABD] hover:text-[#F3F6FA] transition-colors cursor-pointer"
          >
            -3h
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              onChangeForecastHour(Math.min(48, forecastHour + 3));
            }}
            aria-label="Step forward 3 hours"
            className="px-2.5 py-1.5 rounded hover:bg-white/[0.06] font-mono-tabular text-xs text-[#9AAABD] hover:text-[#F3F6FA] transition-colors cursor-pointer"
          >
            +3h
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <label htmlFor="forecast-hour-slider" className="sr-only">
            Forecast hour (0 to 48 hours)
          </label>

          <input
            id="forecast-hour-slider"
            type="range"
            min={0}
            max={48}
            step={1}
            value={forecastHour}
            onChange={event => {
              setIsPlaying(false);
              onChangeForecastHour(Number(event.target.value));
            }}
            className="wr-slider"
            style={{
              background: `linear-gradient(to right, #36C5D9 0%, #36C5D9 ${sliderProgressPct}%, #1D2D44 ${sliderProgressPct}%, #1D2D44 100%)`,
            }}
          />

          <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono-tabular text-[#7F91A8]">
            {HOUR_TICKS.map(tick => (
              <button
                key={tick}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  onChangeForecastHour(tick);
                }}
                className={`hover:text-[#36C5D9] transition-colors cursor-pointer ${
                  forecastHour === tick
                    ? 'text-[#36C5D9] font-semibold'
                    : ''
                }`}
              >
                +{tick}h
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 h-[164px] w-full">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{
                top: 8,
                right: 10,
                left: -18,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient
                  id="wrWindFill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#36C5D9"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="95%"
                    stopColor="#36C5D9"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="rgba(255,255,255,0.05)"
                vertical={false}
              />

              <XAxis
                dataKey="label"
                interval={5}
                tick={{
                  fill: '#7F91A8',
                  fontSize: 11,
                  fontFamily: 'JetBrains Mono',
                }}
                axisLine={{
                  stroke: 'rgba(255,255,255,0.08)',
                }}
                tickLine={false}
              />

              <YAxis
                yAxisId="wind"
                tick={{
                  fill: '#7F91A8',
                  fontSize: 11,
                  fontFamily: 'JetBrains Mono',
                }}
                axisLine={false}
                tickLine={false}
                unit={speedUnit === 'mph' ? 'm' : 'k'}
              />

              <YAxis
                yAxisId="precip"
                orientation="right"
                hide
                domain={[0, 1]}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: '#132033',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: '#F3F6FA',
                }}
                labelStyle={{
                  color: '#36C5D9',
                  fontFamily: 'JetBrains Mono',
                  marginBottom: '4px',
                }}
                formatter={(value, name) => {
                  if (name === 'wind') {
                    return [
                      `${formatWind(Number(value))} ${speedUnit}`,
                      'Wind',
                    ];
                  }

                  if (name === 'precipTotal') {
                    return [
                      `${formatPrecipitation(Number(value))} in/hr`,
                      'Precip (Rain+Snow)',
                    ];
                  }

                  return [
                    String(value ?? '—'),
                    String(name ?? ''),
                  ];
                }}
              />

              <ReferenceLine
                yAxisId="wind"
                x={`+${forecastHour}h`}
                stroke="#36C5D9"
                strokeDasharray="3 3"
                strokeWidth={1.5}
              />

              <Area
                yAxisId="wind"
                type="monotone"
                dataKey="wind"
                stroke="#36C5D9"
                strokeWidth={2}
                fill="url(#wrWindFill)"
                isAnimationActive={false}
              />

              <Line
                yAxisId="precip"
                type="monotone"
                dataKey="precipTotal"
                stroke="#6B9BFF"
                strokeWidth={1.75}
                dot={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center border border-dashed border-white/[0.10] rounded text-xs text-[#7F91A8]">
            No hourly weather data is available for this route.
          </div>
        )}
      </div>

      {!weatherAvailable && (
        <p className="mt-2 text-xs text-[#E9B949]">
          Weather data is unavailable at the selected forecast hour.
          Risk conditions cannot be verified for this time.
        </p>
      )}
    </section>
  );
};
