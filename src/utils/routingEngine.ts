
import { FREIGHT_HUBS, MOCK_CORRIDOR_PRESETS } from '../mocks/routeMockData';
import { createSyntheticHourlySeries } from '../mocks/weatherMockData';
import type {
  CheckpointData,
  EvaluatedCheckpoint,
  EvaluatedRoute,
  HourlyWeatherSample,
  WeatherCondition,
  RiskAssessment,
  RiskLevel,
  RouteAlternative,
  RoutePlanResult,
  RouteQuery,
  RouteSegmentRisk,
  RoutingSettings,
  SafetyStatus,
} from '../types/routing';

export const RISK_ORDER: RiskLevel[] = ['Low', 'Moderate', 'High', 'Severe', 'No Travel'];

export const RISK_META: Record<
  RiskLevel,
  {
    color: string;
    mutedBg: string;
    border: string;
    shortDesc: string;
    score: number;
  }
> = {
  Low: {
    color: '#36B37E',
    mutedBg: 'rgba(54, 179, 126, 0.14)',
    border: 'rgba(54, 179, 126, 0.35)',
    shortDesc: 'Clear corridor · Wind < 22 mph · Dry or trace precip',
    score: 1,
  },
  Moderate: {
    color: '#E9B949',
    mutedBg: 'rgba(233, 185, 73, 0.14)',
    border: 'rgba(233, 185, 73, 0.35)',
    shortDesc: 'Gusts 22–31 mph · Light rain or flurries · Normal caution',
    score: 2,
  },
  High: {
    color: '#F28C45',
    mutedBg: 'rgba(242, 140, 69, 0.15)',
    border: 'rgba(242, 140, 69, 0.38)',
    shortDesc: 'Crosswinds 32–41 mph · Moderate snow/rain · Reduced speed',
    score: 3,
  },
  Severe: {
    color: '#E05260',
    mutedBg: 'rgba(224, 82, 96, 0.16)',
    border: 'rgba(224, 82, 96, 0.4)',
    shortDesc: 'Gale gusts 42–51 mph · Heavy snow/ice · Blow-over hazard',
    score: 4,
  },
  'No Travel': {
    color: '#B42332',
    mutedBg: 'rgba(180, 35, 50, 0.22)',
    border: 'rgba(180, 35, 50, 0.5)',
    shortDesc: 'Extreme winds ≥ 52 mph or whiteout snow · Corridor hold',
    score: 5,
  },
};

export const DEFAULT_SETTINGS: RoutingSettings = {
  maxCrosswindMph: 38,
  heavySnowThresholdInHr: 0.35,
  avoidHighRiskPasses: true,
  prioritizeSafetyOverSpeed: true,
  speedUnit: 'mph',
  weightUnit: 'lbs',
  tractorClass: 'High-Cube Van',
};

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRouteQuery(query: RouteQuery): ValidationResult {
  const origin = query.origin.trim();
  const destination = query.destination.trim();

  if (!origin) {
    return { valid: false, error: 'Enter an origin freight hub or city to plan a route.' };
  }

  if (!destination) {
    return { valid: false, error: 'Enter a destination freight hub or city to plan a route.' };
  }

  if (origin.toLowerCase() === destination.toLowerCase()) {
    return { valid: false, error: 'Origin and destination must be different locations.' };
  }

  const dateMatch = /^\d{4}-\d{2}-\d{2}$/.test(query.departureDate);
  const timeMatch = /^\d{2}:\d{2}$/.test(query.departureTime);

  if (!dateMatch || !timeMatch) {
    return { valid: false, error: 'Select both a valid departure date and departure time.' };
  }

  const [y, m, d] = query.departureDate.split('-').map(Number);
  const [hh, mm] = query.departureTime.split(':').map(Number);
  const parsedDate = new Date(y, m - 1, d, hh, mm);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getFullYear() !== y ||
    parsedDate.getMonth() !== m - 1 ||
    parsedDate.getDate() !== d ||
    hh > 23 ||
    mm > 59
  ) {
    return { valid: false, error: 'Enter a valid calendar departure date and time.' };
  }

  if (!Number.isFinite(query.loadWeightLbs) || query.loadWeightLbs <= 0) {
    return {
      valid: false,
      error: 'Enter a positive truck load weight (5,000–120,000 lbs).',
    };
  }

  if (query.loadWeightLbs < 5000 || query.loadWeightLbs > 120000) {
    return {
      valid: false,
      error: 'Truck load weight must be between 5,000 lbs and 120,000 lbs.',
    };
  }

  return { valid: true };
}

export function classifyWeatherRisk(
  sample: WeatherCondition,
  loadWeightLbs: number,
  settings: RoutingSettings = DEFAULT_SETTINGS
): RiskLevel {
  const lightTrailerWindFactor =
    loadWeightLbs < 22000 ? 1.18 : loadWeightLbs < 30000 ? 1.07 : 1.0;

  const heavyLoadTractionFactor = loadWeightLbs > 58000 ? 1.16 : 1.0;
  const highCubeFactor = settings.tractorClass === 'High-Cube Van' ? 1.06 : 1.0;

  const effectiveWind = sample.windMph * lightTrailerWindFactor * highCubeFactor;
  const effectiveSnow = sample.snowInHr * heavyLoadTractionFactor;
  const effectiveRain = sample.rainInHr * heavyLoadTractionFactor;

  const severeWindGate = Math.max(40, settings.maxCrosswindMph + 4);
  const noTravelWindGate = severeWindGate + 10;
  const snowNoTravel = Math.max(0.55, settings.heavySnowThresholdInHr + 0.25);

  if (
    effectiveWind >= noTravelWindGate ||
    effectiveSnow >= snowNoTravel ||
    sample.visibilityMi <= 0.65
  ) {
    return 'No Travel';
  }

  if (
    effectiveWind >= severeWindGate ||
    effectiveSnow >= settings.heavySnowThresholdInHr ||
    effectiveRain >= 0.45 ||
    sample.visibilityMi <= 1.5
  ) {
    return 'Severe';
  }

  if (
    effectiveWind >= Math.max(28, settings.maxCrosswindMph - 8) ||
    effectiveSnow >= 0.16 ||
    effectiveRain >= 0.25 ||
    sample.visibilityMi <= 3.2
  ) {
    return 'High';
  }

  if (
    effectiveWind >= 20 ||
    effectiveSnow >= 0.04 ||
    effectiveRain >= 0.08 ||
    sample.visibilityMi <= 6.0
  ) {
    return 'Moderate';
  }

  return 'Low';
}

function resolveCityCoordinates(cityName: string): [number, number] {
  const normalized = cityName.trim().toLowerCase();

  const exact = Object.entries(FREIGHT_HUBS).find(
    ([name]) => name.toLowerCase() === normalized
  );

  if (exact) return exact[1];

  const partial = Object.entries(FREIGHT_HUBS).find(([name]) =>
    name.toLowerCase().includes(normalized)
  );

  if (partial) return partial[1];

  let hash = 0;

  for (let i = 0; i < normalized.length; i++) {
    hash = (hash * 31 + normalized.charCodeAt(i)) % 100000;
  }

  const lng = -118 + (hash % 42);
  const lat = 31 + ((Math.floor(hash / 43) % 16) + 0.5);

  return [Number(lng.toFixed(3)), Number(lat.toFixed(3))];
}

function haversineMiles(a: [number, number], b: [number, number]): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 3958.8;

  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

  return 2 * R * Math.asin(Math.sqrt(h));
}

function generateDynamicRoutes(
  originName: string,
  destName: string,
  originCoords: [number, number],
  destCoords: [number, number]
): RouteAlternative[] {
  const straightMiles = Math.max(
    180,
    Math.round(haversineMiles(originCoords, destCoords))
  );

  const dx = destCoords[0] - originCoords[0];
  const dy = destCoords[1] - originCoords[1];
  const len = Math.sqrt(dx * dx + dy * dy) || 1;

  const nx = -dy / len;
  const ny = dx / len;

  const variants = [
    {
      id: 'dyn-southern',
      name: 'Southern Valley Avoidance',
      corridorCode: 'ALT-SOUTH',
      summary: 'Lower-elevation detour designed to avoid northern crosswind ridges.',
      arcOffset: -Math.min(3.1, len * 0.22),
      distanceMult: 1.19,
      speedMph: 63,
      windBase: 14,
      rainBase: 0.06,
      snowBase: 0.01,
      tempBase: 39,
      peakHour: 16,
    },
    {
      id: 'dyn-direct',
      name: 'Direct Interstate Express',
      corridorCode: 'PRIMARY-DIR',
      summary: 'Shortest point-to-point highway corridor across central plains and passes.',
      arcOffset: 0.25,
      distanceMult: 1.12,
      speedMph: 64,
      windBase: 26,
      rainBase: 0.04,
      snowBase: 0.16,
      tempBase: 28,
      peakHour: 13,
    },
    {
      id: 'dyn-northern',
      name: 'Northern High-Ridge Corridor',
      corridorCode: 'ALT-NORTH',
      summary: 'Northern trunk highway with elevated exposure to cold fronts and gusts.',
      arcOffset: Math.min(3.4, len * 0.25),
      distanceMult: 1.24,
      speedMph: 59,
      windBase: 34,
      rainBase: 0.02,
      snowBase: 0.28,
      tempBase: 21,
      peakHour: 14,
    },
  ];

  return variants.map((v, vIdx) => {
    const distanceMiles = Math.round(straightMiles * v.distanceMult);
    const travelTimeHours = Number((distanceMiles / v.speedMph).toFixed(1));
    const pointsCount = 7;

    const coordinates: [number, number][] = [];
    const checkpoints: CheckpointData[] = [];

    for (let i = 0; i < pointsCount; i++) {
      const t = i / (pointsCount - 1);
      const curve = Math.sin(t * Math.PI) * v.arcOffset;

      const lng = Number(
        (originCoords[0] + dx * t + nx * curve).toFixed(3)
      );

      const lat = Number(
        (originCoords[1] + dy * t + ny * curve).toFixed(3)
      );

      coordinates.push([lng, lat]);

      if (i > 0 && i < pointsCount - 1) {
        const mileage = Math.round(distanceMiles * t);
        const travelHoursFromStart = Number((travelTimeHours * t).toFixed(1));
        const cpFactor = Math.sin(t * Math.PI);

        const hourlyForecast = createSyntheticHourlySeries(
          vIdx * 7 + i * 3,
          v.windBase + Math.round(cpFactor * 8),
          v.rainBase,
          v.snowBase * (0.6 + cpFactor * 0.8),
          v.tempBase - Math.round(cpFactor * 4),
          v.peakHour + (i % 3)
        );

        checkpoints.push({
          id: `${v.id}-cp-${i}`,
          name: `Mile ${mileage} Weather Station`,
          highway: v.corridorCode,
          coordinates: [lng, lat],
          mileage,
          travelHoursFromStart,
          baseWeather: hourlyForecast[0],
          hourlyForecast,
        });
      }
    }

    const hourlyCorridorWeather = createSyntheticHourlySeries(
      vIdx * 11,
      v.windBase + 3,
      v.rainBase,
      v.snowBase,
      v.tempBase,
      v.peakHour
    );

    return {
      id: v.id,
      name: v.name,
      corridorCode: v.corridorCode,
      summary: `${v.summary} (${originName.split(',')[0]} to ${destName.split(',')[0]})`,
      distanceMiles,
      travelTimeHours,
      coordinates,
      checkpoints,
      hourlyCorridorWeather,
    };
  });
}

function findPresetRoutes(
  origin: string,
  destination: string
): RouteAlternative[] | null {
  const norm = (s: string) => s.trim().toLowerCase();

  const key = Object.keys(MOCK_CORRIDOR_PRESETS).find((k) => {
    const [o, d] = k.split('|');
    return norm(o) === norm(origin) && norm(d) === norm(destination);
  });

  return key ? MOCK_CORRIDOR_PRESETS[key] : null;
}

export function formatEta(
  departureDate: string,
  departureTime: string,
  hoursOffset: number
): string {
  const base = new Date(`${departureDate}T${departureTime}:00`);

  if (Number.isNaN(base.getTime())) {
    return `+${hoursOffset.toFixed(1)}h`;
  }

  const eta = new Date(base.getTime() + hoursOffset * 3600 * 1000);

  const day = eta.toLocaleDateString('en-US', { weekday: 'short' });

  const time = eta.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return `${day} ${time}`;
}

function buildAdvisoryNote(
  risk: RiskLevel,
  sample: WeatherCondition
): string {
  switch (risk) {
    case 'No Travel':
      return `Hold dispatch: ${sample.gustMph} mph gusts / ${sample.snowInHr} in/hr snow`;

    case 'Severe':
      return `Blow-over & traction risk (${sample.windMph} mph wind, ${sample.visibilityMi} mi vis)`;

    case 'High':
      return `Reduce speed to 45 mph (${sample.windMph} mph crosswind)`;

    case 'Moderate':
      return `Wet or light winter surface (${sample.tempF}°F)`;

    default:
      return 'Clear freight conditions';
  }
}

function deriveSafetyStatus(
  worstRisk: RiskLevel,
  severeMiles: number
): SafetyStatus {
  if (worstRisk === 'No Travel') return 'Route Closed / Hold';

  if (worstRisk === 'Severe' || severeMiles > 140) {
    return 'Delay Recommended';
  }

  if (worstRisk === 'High') return 'High-Profile Advisory';
  if (worstRisk === 'Moderate') return 'Proceed with Caution';

  return 'Cleared for Dispatch';
}

export function evaluateRouteAtHour(
  route: RouteAlternative,
  query: RouteQuery,
  forecastHour: number,
  settings: RoutingSettings
): Omit<EvaluatedRoute, 'isRecommended'> {
  const clampedHour = Math.max(0, Math.min(48, Math.round(forecastHour)));

  const corridorSample =
    route.hourlyCorridorWeather[clampedHour] ??
    route.hourlyCorridorWeather.find(
      (sample): sample is WeatherCondition => sample !== null
    );

  if (!corridorSample) {
    throw new Error('Mock corridor forecast is missing all weather samples.');
  }

  const evaluatedCheckpoints: EvaluatedCheckpoint[] = route.checkpoints.map(
    (cp) => {
      const effectiveHour = Math.min(
        48,
        Math.round(clampedHour + cp.travelHoursFromStart * 0.35)
      );

      const sample = cp.hourlyForecast[effectiveHour] ?? cp.baseWeather;

      if (!sample) {
        throw new Error(`Mock weather forecast is missing for ${cp.name}.`);
      }

      const risk = classifyWeatherRisk(
        sample,
        query.loadWeightLbs,
        settings
      );

      return {
        ...cp,
        etaLabel: formatEta(
          query.departureDate,
          query.departureTime,
          cp.travelHoursFromStart
        ),
        windMph: sample.windMph,
        gustMph: sample.gustMph,
        rainInHr: sample.rainInHr,
        snowInHr: sample.snowInHr,
        tempF: sample.tempF,
        visibilityMi: sample.visibilityMi,
        risk,
        weatherAvailable: true,
        advisoryNote: buildAdvisoryNote(risk, sample),
      };
    }
  );

  const segments: RouteSegmentRisk[] = [];
  const coords = route.coordinates;

  for (let i = 0; i < coords.length - 1; i++) {
    const ratio = i / Math.max(1, coords.length - 2);

    const cpIdx = Math.min(
      evaluatedCheckpoints.length - 1,
      Math.floor(ratio * evaluatedCheckpoints.length)
    );

    const segRisk = evaluatedCheckpoints[cpIdx]?.risk ?? null;

    segments.push({
      coordinates: [coords[i], coords[i + 1]],
      risk: segRisk,
    });
  }

  // Calculate mileage and risk scores using valid checkpoint assessments.
  const totalCheckpoints = Math.max(1, evaluatedCheckpoints.length);
  const milesPerSlot = route.distanceMiles / totalCheckpoints;

  let severeRiskMiles = 0;
  let highRiskMiles = 0;
  let scoreSum = 0;
  let worstScore = 1;
  let validRiskCount = 0;

  for (const cp of evaluatedCheckpoints) {
    if (cp.risk === null) continue;

    const score = RISK_META[cp.risk].score;

    scoreSum += score;
    validRiskCount++;

    if (score > worstScore) {
      worstScore = score;
    }

    if (cp.risk === 'Severe' || cp.risk === 'No Travel') {
      severeRiskMiles += milesPerSlot;
    } else if (cp.risk === 'High') {
      highRiskMiles += milesPerSlot;
    }
  }

  if (validRiskCount === 0) {
    throw new Error('No valid checkpoint risk assessments are available.');
  }

  const avgScore = scoreSum / validRiskCount;

  const averageRisk: RiskLevel =
    avgScore >= 4.2
      ? 'No Travel'
      : avgScore >= 3.3
        ? 'Severe'
        : avgScore >= 2.4
          ? 'High'
          : avgScore >= 1.5
            ? 'Moderate'
            : 'Low';

  const worstRisk: RiskLevel =
    worstScore >= 5
      ? 'No Travel'
      : worstScore >= 4
        ? 'Severe'
        : worstScore >= 3
          ? 'High'
          : worstScore >= 2
            ? 'Moderate'
            : 'Low';

  const roundedSevere = Math.round(severeRiskMiles);
  const roundedHigh = Math.round(highRiskMiles);

  const safetyStatus = deriveSafetyStatus(worstRisk, roundedSevere);

  const riskAssessment: RiskAssessment = {
    averageRisk,
    worstRisk,
    riskScore: Number(avgScore.toFixed(2)),
    severeRiskMiles: roundedSevere,
    highRiskMiles: roundedHigh,
    safetyStatus,
  };

  return {
    ...route,
    severeRiskMiles: roundedSevere,
    highRiskMiles: roundedHigh,
    averageRisk,
    riskScore: riskAssessment.riskScore,
    safetyStatus,
    riskAssessment,
    segments,
    evaluatedCheckpoints,
    hourlyWeatherAtSelectedHour: corridorSample,
  };
}

export function buildRoutePlan(
  query: RouteQuery,
  forecastHour: number = 0,
  settings: RoutingSettings = DEFAULT_SETTINGS
): RoutePlanResult {
  const originCoords = resolveCityCoordinates(query.origin);
  const destinationCoords = resolveCityCoordinates(query.destination);

  const rawRoutes =
    findPresetRoutes(query.origin, query.destination) ??
    generateDynamicRoutes(
      query.origin,
      query.destination,
      originCoords,
      destinationCoords
    );

  const evaluated = rawRoutes.map((route) =>
    evaluateRouteAtHour(route, query, forecastHour, settings)
  );

  let bestId = evaluated[0].id;
  let bestCost = Infinity;

  for (const route of evaluated) {
    const safetyWeight = settings.prioritizeSafetyOverSpeed ? 140 : 65;

    const passPenalty =
      settings.avoidHighRiskPasses &&
      (route.averageRisk === 'Severe' || route.averageRisk === 'No Travel')
        ? 300
        : 0;

    const cost =
      route.severeRiskMiles * 2.6 +
      route.highRiskMiles * 1.25 +
      route.riskScore * safetyWeight +
      route.travelTimeHours * 8 +
      passPenalty;

    if (cost < bestCost) {
      bestCost = cost;
      bestId = route.id;
    }
  }

  const routes: EvaluatedRoute[] = evaluated.map((route) => ({
    ...route,
    isRecommended: route.id === bestId,
  }));

  routes.sort(
    (a, b) => Number(b.isRecommended) - Number(a.isRecommended)
  );

  const bestRoute = routes[0];

  return {
    query,
    originCoords,
    destinationCoords,
    routes,
    recommendedRouteId: bestId,
    recommendationReason: bestRoute
      ? `Lowest composite weather risk (${bestRoute.averageRisk}, ${bestRoute.severeRiskMiles} severe mi) with ${bestRoute.travelTimeHours.toFixed(1)}h transit.`
      : undefined,
    isMockDemonstration: true,
  };
}
