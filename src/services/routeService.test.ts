import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, getApiBaseUrl, getDataMode, setDataMode } from './api';
import {
  getRouteById,
  getRouteCheckpoints,
  listRoutes,
  planRoutes,
} from './routeService';
import { getRouteForecast, listWeatherAdvisories } from './weatherService';
import { DEFAULT_SETTINGS } from '../utils/routingEngine';
import type { RouteRequest } from '../types/route';

const SAMPLE_REQUEST: RouteRequest = {
  origin: 'Chicago, IL',
  destination: 'Denver, CO',
  departureDate: '2026-12-15',
  departureTime: '06:00',
  loadWeightLbs: 38500,
};

test('api configuration defaults to mock mode and localhost Django base URL', () => {
  assert.equal(getDataMode(), 'mock');
  assert.equal(getApiBaseUrl(), 'http://localhost:8000/api');
});

test('mock mode resolves all route and weather service endpoints cleanly', async () => {
  setDataMode('mock');

  const plan = await planRoutes(SAMPLE_REQUEST, 12, DEFAULT_SETTINGS);
  assert.equal(plan.routes.length, 3);
  assert.ok(plan.recommendedRouteId);
  assert.ok(plan.recommendationReason);
  assert.ok(plan.routes[0].riskAssessment);

  const saved = await listRoutes();
  assert.ok(saved.length > 0);

  const singleRoute = await getRouteById('chi-den-southern', 6, DEFAULT_SETTINGS);
  assert.equal(singleRoute.id, 'chi-den-southern');
  assert.ok(singleRoute.evaluatedCheckpoints.length >= 5);

  const checkpoints = await getRouteCheckpoints('chi-den-southern', 6, DEFAULT_SETTINGS);
  assert.equal(checkpoints.length, singleRoute.evaluatedCheckpoints.length);

  const forecast = await getRouteForecast('chi-den-southern', 18);
  assert.equal(forecast.routeId, 'chi-den-southern');
  assert.equal(forecast.forecastHour, 18);
  assert.equal(forecast.currentCondition.hourOffset, 18);
  assert.equal(forecast.hourlySeries.length, 49);

  const advisories = await listWeatherAdvisories();
  assert.ok(advisories.length > 0);
});

test('api mode calls Django DRF endpoints and never silently falls back to mock data on failure', async () => {
  const originalFetch = globalThis.fetch;
  const capturedCalls: Array<{ url: string; method: string; body?: string }> = [];

  try {
    setDataMode('api');

    // 1. Network unavailable -> throws ApiError with NETWORK_UNAVAILABLE, no mock fallback
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedCalls.push({
        url: String(input),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? init.body : undefined,
      });
      throw new TypeError('fetch failed: ECONNREFUSED');
    }) as typeof fetch;

    await assert.rejects(
      () => planRoutes(SAMPLE_REQUEST, 12, DEFAULT_SETTINGS),
      (err: unknown) =>
        err instanceof ApiError &&
        err.code === 'NETWORK_UNAVAILABLE' &&
        err.message.includes('http://localhost:8000/api')
    );

    await assert.rejects(
      () => listRoutes(),
      (err: unknown) => err instanceof ApiError && err.code === 'NETWORK_UNAVAILABLE'
    );

    await assert.rejects(
      () => getRouteById('chi-den-southern'),
      (err: unknown) => err instanceof ApiError && err.code === 'NETWORK_UNAVAILABLE'
    );

    await assert.rejects(
      () => getRouteCheckpoints('chi-den-southern', 9),
      (err: unknown) => err instanceof ApiError && err.code === 'NETWORK_UNAVAILABLE'
    );

    await assert.rejects(
      () => getRouteForecast('chi-den-southern', 14),
      (err: unknown) => err instanceof ApiError && err.code === 'NETWORK_UNAVAILABLE'
    );

    // Verify expected Django REST endpoint URLs and request format
    assert.equal(capturedCalls[0].url, 'http://localhost:8000/api/routes/plan/');
    assert.equal(capturedCalls[0].method, 'POST');
    const parsedPayload = JSON.parse(capturedCalls[0].body ?? '{}') as Record<string, unknown>;
    assert.equal(parsedPayload.origin, 'Chicago, IL');
    assert.equal(parsedPayload.departure_date, '2026-12-15');
    assert.equal(parsedPayload.load_weight_lbs, 38500);
    assert.equal(parsedPayload.forecast_hour, 12);

    assert.equal(capturedCalls[1].url, 'http://localhost:8000/api/routes/');
    assert.equal(capturedCalls[2].url, 'http://localhost:8000/api/routes/chi-den-southern/');
    assert.equal(
      capturedCalls[3].url,
      'http://localhost:8000/api/routes/chi-den-southern/checkpoints/?hour=9'
    );
    assert.equal(
      capturedCalls[4].url,
      'http://localhost:8000/api/routes/chi-den-southern/forecast/?hour=14'
    );

    // 2. DRF HTTP 400 validation error -> surfaces DRF detail/field error
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Weather service upstream unavailable.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    await assert.rejects(
      () => planRoutes(SAMPLE_REQUEST, 0, DEFAULT_SETTINGS),
      (err: unknown) =>
        err instanceof ApiError &&
        err.code === 'HTTP_ERROR' &&
        err.status === 503 &&
        err.message === 'Weather service upstream unavailable.'
    );
  } finally {
    setDataMode('mock');
    globalThis.fetch = originalFetch;
  }
});
