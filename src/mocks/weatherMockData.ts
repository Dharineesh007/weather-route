import type { WeatherAdvisory, WeatherCondition } from '../types/weather';

export function buildHourlyCurve(
  base: WeatherCondition,
  peakHour: number,
  windAmp: number,
  rainAmp: number,
  snowAmp: number,
  tempSwing: number
): WeatherCondition[] {
  const samples: WeatherCondition[] = [];
  for (let h = 0; h <= 48; h++) {
    const dist = Math.abs(h - peakHour);
    const stormFactor = Math.exp(-(dist * dist) / 72);
    const diurnal = Math.sin(((h - 6) / 24) * Math.PI * 2);

    const windMph = Math.max(4, Math.round(base.windMph + windAmp * stormFactor + diurnal * 2));
    const gustMph = Math.round(windMph * (1.28 + stormFactor * 0.14));
    const rainInHr = Number(Math.max(0, base.rainInHr + rainAmp * stormFactor).toFixed(2));
    const snowInHr = Number(Math.max(0, base.snowInHr + snowAmp * stormFactor).toFixed(2));
    const tempF = Math.round(base.tempF + diurnal * tempSwing - stormFactor * 5);
    const visibilityMi = Number(
      Math.max(0.4, Math.min(10, base.visibilityMi - stormFactor * (snowAmp > 0.2 ? 6.5 : 3.2))).toFixed(1)
    );

    samples.push({
      hourOffset: h,
      windMph,
      gustMph,
      rainInHr,
      snowInHr,
      tempF,
      visibilityMi,
    });
  }
  return samples;
}

export function createSyntheticHourlySeries(
  seed: number,
  baseWind: number,
  baseRain: number,
  baseSnow: number,
  baseTemp: number,
  peakHour: number
): WeatherCondition[] {
  const list: WeatherCondition[] = [];
  for (let h = 0; h <= 48; h++) {
    const dist = Math.abs(h - peakHour);
    const storm = Math.exp(-(dist * dist) / 68);
    const wave = Math.sin((h + seed) * 0.26);
    const windMph = Math.max(6, Math.round(baseWind + storm * 16 + wave * 3));
    const gustMph = Math.round(windMph * 1.32);
    const rainInHr = Number(Math.max(0, baseRain + storm * 0.14).toFixed(2));
    const snowInHr = Number(Math.max(0, baseSnow + storm * 0.22).toFixed(2));
    const tempF = Math.round(baseTemp + wave * 4 - storm * 5);
    const visibilityMi = Number(
      Math.max(0.8, Math.min(10, 9.4 - storm * (baseSnow > 0.1 ? 5.8 : 3.0))).toFixed(1)
    );
    list.push({ hourOffset: h, windMph, gustMph, rainInHr, snowInHr, tempF, visibilityMi });
  }
  return list;
}

export const INITIAL_ADVISORIES: WeatherAdvisory[] = [
  {
    id: 'adv-1',
    title: 'Severe Crosswind Warning — I-80 Cheyenne Ridge',
    corridor: 'Chicago, IL → Denver, CO',
    risk: 'Severe',
    detail:
      'Sustained 49 mph winds with 66 mph gusts and blowing snow expected +14h to +18h. High-profile trailers advised to reroute via I-70.',
    issuedAt: 'Today, 04:30 AM',
    read: false,
  },
  {
    id: 'adv-2',
    title: 'Mountain Pass Snowfall — I-90 Butte Divide',
    corridor: 'Seattle, WA → Salt Lake City, UT',
    risk: 'High',
    detail:
      '0.52 in/hr heavy snowfall reducing visibility below 1 mile across Continental Divide passes. I-84 river corridor remains clear.',
    issuedAt: 'Today, 03:45 AM',
    read: false,
  },
  {
    id: 'adv-3',
    title: 'Moderate Plains Rain Squalls — I-70 Kansas',
    corridor: 'Chicago, IL → Denver, CO',
    risk: 'Moderate',
    detail:
      'Light freezing rain transitioning to sleet near Colby between +16h and +20h. Maintain 4-second following intervals.',
    issuedAt: 'Yesterday, 11:15 PM',
    read: true,
  },
];
