
import { INITIAL_ADVISORIES } from '../mocks/weatherMockData';
import { ApiError, getDataMode } from './api';
import { getRouteById } from './routeService';
import type { EvaluatedRoute } from '../types/route';
import type { WeatherAdvisory, WeatherForecast } from '../types/weather';

/**
 * Retrieves forecast data for a route.
 *
 * Mock mode:
 * Uses the existing mock forecast data.
 *
 * API mode:
 * The Django backend currently provides weather at estimated
 * route checkpoint arrival times, not a 0–48 hour forecast.
 * Therefore, this function does not make an unsupported API request.
 */
export async function getRouteForecast(
  routeId: string,
  hour: number = 0,
  contextRoute?: EvaluatedRoute
): Promise<WeatherForecast> {
  const clampedHour = Math.max(0, Math.min(48, Math.round(hour)));

  if (getDataMode() === 'api') {
    throw new ApiError(
      'The 0–48 hour forecast is not available from the backend yet. Route weather is evaluated at estimated checkpoint arrival times.',
      {
        status: 501,
        code: 'HTTP_ERROR',
      }
    );
  }

  const route =
    contextRoute ?? (await getRouteById(routeId, clampedHour));

  const sample =
    route.hourlyCorridorWeather[clampedHour] ??
    route.hourlyCorridorWeather[0];

  if (!sample) {
    throw new ApiError(
      `Forecast data unavailable for route "${routeId}".`,
      {
        status: 404,
        code: 'HTTP_ERROR',
      }
    );
  }

  return {
    routeId: route.id,
    forecastHour: clampedHour,
    currentCondition: sample,
    hourlySeries: route.hourlyCorridorWeather,
  };
}

/**
 * Retrieves active weather advisories.
 *
 * The Django advisories endpoint has not been implemented yet.
 * Continue using mock advisories until that endpoint is available.
 */
export async function listWeatherAdvisories(): Promise<WeatherAdvisory[]> {
  return INITIAL_ADVISORIES;
}
