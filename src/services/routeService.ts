
import { SAVED_CORRIDORS } from '../mocks/routeMockData';
import {
  buildRoutePlan,
  DEFAULT_SETTINGS,
  evaluateRouteAtHour,
} from '../utils/routingEngine';
import { ApiError, apiRequest, getDataMode } from './api';

import type {
  EvaluatedCheckpoint,
  EvaluatedRoute,
  RouteRecommendation,
  RouteRequest,
  RoutingSettings,
  SavedCorridorItem,
  RouteSegmentRisk,
} from '../types/route';

import type {
  RiskLevel,
  SafetyStatus,
  WeatherCondition,
  HourlyWeatherSample,
} from '../types/weather';

const DEFAULT_CONTEXT_QUERY: RouteRequest = {
  origin: 'Chicago, IL',
  destination: 'Denver, CO',
  departureDate: '2026-12-15',
  departureTime: '06:00',
  loadWeightLbs: 38500,
};

interface BackendWeather {
  temperature_f?: number | null;
  wind_mph?: number | null;
  wind_gust_mph?: number | null;
  precipitation_in?: number | null;
  rain_in_hr?: number | null;
  snow_in_hr?: number | null;
  visibility_miles?: number | null;
}

interface BackendHourlySample {
  hour_offset: number;
  weather_time?: string | null;
  weather_available: boolean;
  weather?: BackendWeather | null;
  reason?: string;
}

interface BackendCheckpoint {
  id: string;
  name: string;
  highway?: string;
  coordinates: [number, number];
  mileage: number;
  travel_hours_from_start: number;
  weather_available: boolean;
  weather_time?: string | null;
  weather?: BackendWeather | null;
  hourly_forecast?: BackendHourlySample[];
  risk: RiskLevel | null;
  risk_details?: {
    reason?: string;
  };
}

interface BackendRoute {
  id: string;
  name: string;
  distance_miles: number;
  travel_time_hours: number;
  coordinates: [number, number][];
  severe_risk_miles: number;
  high_risk_miles: number;
  no_travel_miles: number;
  average_risk_score: number | null;
  evaluated_miles: number;
  unavailable_miles: number;
  weather_coverage_complete: boolean;
  safety_status: string;
  evaluated_checkpoints: BackendCheckpoint[];
}

interface BackendPlanResponse {
  success: boolean;
  origin_coords: [number, number];
  destination_coords: [number, number];
  recommended_route_id: string | null;
  routes: BackendRoute[];
  message: string;
}

const RISK_ORDER: RiskLevel[] = [
  'Low',
  'Moderate',
  'High',
  'Severe',
  'No Travel',
];

function riskFromScore(score: number | null): RiskLevel {
  if (score === null) return 'Moderate';
  if (score < 1.5) return 'Low';
  if (score < 2.5) return 'Moderate';
  if (score < 3.5) return 'High';
  if (score < 4.5) return 'Severe';
  return 'No Travel';
}

function safetyStatus(value: string): SafetyStatus {
  const allowed: SafetyStatus[] = [
    'Cleared for Dispatch',
    'Proceed with Caution',
    'High-Profile Advisory',
    'Delay Recommended',
    'Route Closed / Hold',
    'Weather Unavailable',
  ];

  return allowed.includes(value as SafetyStatus)
    ? (value as SafetyStatus)
    : 'Weather Unavailable';
}

function formatUtcTimestamp(value?: string | null): string {
  if (!value) return 'ETA unavailable';

  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
  const timestamp = new Date(hasTimezone ? value : `${value}Z`);

  if (Number.isNaN(timestamp.getTime())) {
    return 'ETA unavailable';
  }

  return `${timestamp.toLocaleString('en-US', {
    timeZone: 'UTC',
    dateStyle: 'medium',
    timeStyle: 'short',
  })} UTC`;
}

function convertWeather(
  weather: BackendWeather | null | undefined,
  hourOffset: number,
  available: boolean
): WeatherCondition | null {
  if (!available || !weather) return null;

  if (
    weather.wind_mph == null ||
    weather.wind_gust_mph == null ||
    weather.rain_in_hr == null ||
    weather.snow_in_hr == null ||
    weather.temperature_f == null ||
    weather.visibility_miles == null
  ) {
    return null;
  }

  return {
    hourOffset,
    windMph: weather.wind_mph,
    gustMph: weather.wind_gust_mph,
    rainInHr: weather.rain_in_hr,
    snowInHr: weather.snow_in_hr,
    tempF: weather.temperature_f,
    visibilityMi: weather.visibility_miles,
    conditionSummary: 'Weather forecast',
    weatherAvailable: true,
  };
}

function weatherCondition(
  checkpoint: BackendCheckpoint
): WeatherCondition | null {
  return convertWeather(
    checkpoint.weather,
    checkpoint.travel_hours_from_start,
    checkpoint.weather_available
  );
}

function convertHourlyForecast(
  checkpoint: BackendCheckpoint
): HourlyWeatherSample[] {
  return (checkpoint.hourly_forecast ?? [])
    .slice()
    .sort((a, b) => a.hour_offset - b.hour_offset)
    .map(sample =>
      convertWeather(
        sample.weather,
        sample.hour_offset,
        sample.weather_available
      )
    );
}

function createEvaluatedCheckpoint(
  checkpoint: BackendCheckpoint
): EvaluatedCheckpoint {
  const weather = weatherCondition(checkpoint);
  const available = weather !== null;

  return {
    id: checkpoint.id,
    name: checkpoint.name,
    highway: checkpoint.highway ?? 'Route corridor',
    coordinates: checkpoint.coordinates,
    mileage: checkpoint.mileage,
    travelHoursFromStart: checkpoint.travel_hours_from_start,
    baseWeather: weather,
    hourlyForecast: convertHourlyForecast(checkpoint),
    weatherAvailable: available,
    etaLabel: formatUtcTimestamp(checkpoint.weather_time),
    windMph: available ? weather.windMph : null,
    gustMph: available ? weather.gustMph : null,
    rainInHr: available ? weather.rainInHr : null,
    snowInHr: available ? weather.snowInHr : null,
    tempF: available ? weather.tempF : null,
    visibilityMi: available ? weather.visibilityMi : null,
    risk: available ? checkpoint.risk : null,
    advisoryNote: available
      ? checkpoint.risk_details?.reason ??
        `Weather risk: ${checkpoint.risk ?? 'Unknown'}`
      : 'Weather data unavailable. This checkpoint is not verified safe.',
  };
}

function createSegments(
  coordinates: [number, number][],
  checkpoints: EvaluatedCheckpoint[]
): RouteSegmentRisk[] {
  if (coordinates.length < 2 || checkpoints.length === 0) {
    return [];
  }

  const segments: RouteSegmentRisk[] = [];

  for (let i = 1; i < coordinates.length; i++) {
    const start = coordinates[i - 1];
    const end = coordinates[i];

    const midpoint: [number, number] = [
      (start[0] + end[0]) / 2,
      (start[1] + end[1]) / 2,
    ];

    let nearest = checkpoints[0];

    for (const checkpoint of checkpoints) {
      const distance =
        Math.pow(checkpoint.coordinates[0] - midpoint[0], 2) +
        Math.pow(checkpoint.coordinates[1] - midpoint[1], 2);

      const nearestDistance =
        Math.pow(nearest.coordinates[0] - midpoint[0], 2) +
        Math.pow(nearest.coordinates[1] - midpoint[1], 2);

      if (distance < nearestDistance) {
        nearest = checkpoint;
      }
    }

    segments.push({
      coordinates: [start, end],
      risk: nearest.risk,
    });
  }

  return segments;
}

function getWorstRisk(
  checkpoints: EvaluatedCheckpoint[]
): RiskLevel {
  const availableRisks = checkpoints
    .map(checkpoint => checkpoint.risk)
    .filter((risk): risk is RiskLevel => risk !== null);

  if (availableRisks.length === 0) {
    return 'Moderate';
  }

  return availableRisks.reduce((worst, current) => {
    return RISK_ORDER.indexOf(current) > RISK_ORDER.indexOf(worst)
      ? current
      : worst;
  }, 'Low');
}

function buildCorridorHourlyWeather(
  checkpoints: EvaluatedCheckpoint[]
): HourlyWeatherSample[] {
  const result: HourlyWeatherSample[] = [];

  for (let hour = 0; hour <= 48; hour++) {
    const samples = checkpoints
      .map(checkpoint =>
        checkpoint.hourlyForecast.find(
          sample => sample?.hourOffset === hour
        )
      )
      .filter(
        (sample): sample is WeatherCondition =>
          sample !== null &&
          sample !== undefined &&
          sample.weatherAvailable !== false
      );

    if (samples.length === 0) {
      result.push(null);
      continue;
    }

    const average = (
      getValue: (sample: WeatherCondition) => number
    ): number =>
      samples.reduce(
        (total, sample) => total + getValue(sample),
        0
      ) / samples.length;

    result.push({
      hourOffset: hour,
      windMph: average(sample => sample.windMph),
      gustMph: average(sample => sample.gustMph),
      rainInHr: average(sample => sample.rainInHr),
      snowInHr: average(sample => sample.snowInHr),
      tempF: average(sample => sample.tempF),
      visibilityMi: average(sample => sample.visibilityMi),
      conditionSummary: 'Average forecast across route checkpoints',
      weatherAvailable: true,
    });
  }

  return result;
}

function convertBackendRoute(
  route: BackendRoute,
  recommendedId: string | null,
  forecastHour: number
): EvaluatedRoute {
  const evaluatedCheckpoints =
    route.evaluated_checkpoints.map(createEvaluatedCheckpoint);

  const hourlyCorridorWeather =
    buildCorridorHourlyWeather(evaluatedCheckpoints);

  const selectedHour = Math.max(
    0,
    Math.min(48, Math.round(forecastHour))
  );

  const selectedWeather =
    hourlyCorridorWeather[selectedHour] ?? null;

  const averageRisk = riskFromScore(route.average_risk_score);

  const worstRisk = getWorstRisk(evaluatedCheckpoints);

  const status: SafetyStatus = route.weather_coverage_complete
    ? safetyStatus(route.safety_status)
    : 'Weather Unavailable';

  const riskAssessment = {
    averageRisk,
    worstRisk,
    riskScore: route.average_risk_score ?? 0,
    severeRiskMiles: route.severe_risk_miles,
    highRiskMiles: route.high_risk_miles,
    safetyStatus: status,
    advisoryNote: route.weather_coverage_complete
      ? route.safety_status
      : `Weather forecast unavailable for ${route.unavailable_miles.toFixed(
          1
        )} miles. Route safety cannot be verified. Try a departure date within the available forecast period.`,
  };

  const fallbackWeather: WeatherCondition = {
    hourOffset: selectedHour,
    windMph: 0,
    gustMph: 0,
    rainInHr: 0,
    snowInHr: 0,
    tempF: 0,
    visibilityMi: 0,
    conditionSummary: 'No weather reading available',
    weatherAvailable: false,
  };

  return {
    id: route.id,
    name: route.name,
    corridorCode: route.id,
    summary: `${route.distance_miles.toFixed(1)} miles · ${route.travel_time_hours.toFixed(1)} hours`,
    distanceMiles: route.distance_miles,
    travelTimeHours: route.travel_time_hours,
    coordinates: route.coordinates,

    checkpoints: evaluatedCheckpoints.map(checkpoint => ({
      id: checkpoint.id,
      name: checkpoint.name,
      highway: checkpoint.highway,
      coordinates: checkpoint.coordinates,
      mileage: checkpoint.mileage,
      travelHoursFromStart: checkpoint.travelHoursFromStart,
      baseWeather: checkpoint.baseWeather ?? {
        ...fallbackWeather,
        hourOffset: checkpoint.travelHoursFromStart,
      },
      hourlyForecast: checkpoint.hourlyForecast,
    })),

    hourlyCorridorWeather,
    isRecommended: route.id === recommendedId,
    severeRiskMiles: route.severe_risk_miles,
    highRiskMiles: route.high_risk_miles,
    averageRisk,
    riskScore: route.average_risk_score ?? 0,
    safetyStatus: status,
    riskAssessment,

    segments: createSegments(
      route.coordinates,
      evaluatedCheckpoints
    ),

    evaluatedCheckpoints,

    hourlyWeatherAtSelectedHour:
      selectedWeather ?? fallbackWeather,
  };
}

export function buildMockRoutePlanSync(
  request: RouteRequest,
  forecastHour: number = 0,
  settings: RoutingSettings = DEFAULT_SETTINGS
): RouteRecommendation {
  return buildRoutePlan(request, forecastHour, settings);
}

export async function planRoutes(
  request: RouteRequest,
  forecastHour: number = 0,
  settings: RoutingSettings = DEFAULT_SETTINGS
): Promise<RouteRecommendation> {
  if (getDataMode() === 'api') {
    const response = await apiRequest<BackendPlanResponse>(
      '/routes/plan/',
      {
        method: 'POST',
        timeoutMs: 90000,
        body: {
          origin: request.origin,
          destination: request.destination,
          departure_date: request.departureDate,
          departure_time: request.departureTime,
          load_weight_lbs: request.loadWeightLbs,
          forecast_hour: forecastHour,
          settings: {
            max_crosswind_mph: settings.maxCrosswindMph,
            heavy_snow_threshold_in_hr:
              settings.heavySnowThresholdInHr,
            avoid_high_risk_passes: settings.avoidHighRiskPasses,
            prioritize_safety_over_speed:
              settings.prioritizeSafetyOverSpeed,
            tractor_class: settings.tractorClass,
          },
        },
      }
    );

    if (!response.success) {
      throw new ApiError(
        response.message || 'Route planning failed.',
        {
          status: 400,
          code: 'HTTP_ERROR',
        }
      );
    }

    const routes = response.routes.map(route =>
      convertBackendRoute(
        route,
        response.recommended_route_id,
        forecastHour
      )
    );

    return {
      query: request,
      originCoords: response.origin_coords,
      destinationCoords: response.destination_coords,
      routes,
      recommendedRouteId: response.recommended_route_id ?? '',
      recommendationReason: response.message,
      isMockDemonstration: false,
    };
  }

  return buildRoutePlan(request, forecastHour, settings);
}

export async function listRoutes(): Promise<SavedCorridorItem[]> {
  return SAVED_CORRIDORS;
}

function findMockRouteById(id: string) {
  const plan = buildRoutePlan(
    DEFAULT_CONTEXT_QUERY,
    0,
    DEFAULT_SETTINGS
  );

  const route = plan.routes.find(item => item.id === id);

  if (!route) return null;

  return {
    route,
    origin: DEFAULT_CONTEXT_QUERY.origin,
    destination: DEFAULT_CONTEXT_QUERY.destination,
  };
}

export async function getRouteById(
  id: string,
  forecastHour: number = 0,
  settings: RoutingSettings = DEFAULT_SETTINGS
): Promise<EvaluatedRoute> {
  const found = findMockRouteById(id);

  if (!found) {
    throw new ApiError(`Route "${id}" not found.`, {
      status: 404,
      code: 'HTTP_ERROR',
    });
  }

  const evaluated = evaluateRouteAtHour(
    found.route,
    {
      ...DEFAULT_CONTEXT_QUERY,
      origin: found.origin,
      destination: found.destination,
    },
    forecastHour,
    settings
  );

  return {
    ...evaluated,
    isRecommended: false,
  };
}

export async function getRouteCheckpoints(
  id: string,
  forecastHour: number = 0,
  settings: RoutingSettings = DEFAULT_SETTINGS
): Promise<EvaluatedCheckpoint[]> {
  const route = await getRouteById(id, forecastHour, settings);
  return route.evaluatedCheckpoints;
}
