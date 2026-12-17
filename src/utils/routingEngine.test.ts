import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRoutePlan,
  classifyWeatherRisk,
  DEFAULT_SETTINGS,
  validateRouteQuery,
} from './routingEngine';
import type { HourlyWeatherSample, RouteQuery } from '../types/routing';

test('validateRouteQuery rejects missing fields, identical cities, invalid dates, and non-positive or out-of-range loads', () => {
  assert.equal(
    validateRouteQuery({
      origin: '',
      destination: 'Denver, CO',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: 38500,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: '   ',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: 38500,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'chicago, il',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: 38500,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'Denver, CO',
      departureDate: '2026-02-31',
      departureTime: '06:00',
      loadWeightLbs: 38500,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'Denver, CO',
      departureDate: '2026-12-15',
      departureTime: '',
      loadWeightLbs: 38500,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'Denver, CO',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: 0,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'Denver, CO',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: -5000,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'Denver, CO',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: 2000,
    }).valid,
    false
  );

  assert.equal(
    validateRouteQuery({
      origin: 'Chicago, IL',
      destination: 'Denver, CO',
      departureDate: '2026-12-15',
      departureTime: '06:00',
      loadWeightLbs: 38500,
    }).valid,
    true
  );
});

test('classifyWeatherRisk escalates light trailers in crosswinds and heavy trailers in snow', () => {
  const windySample: HourlyWeatherSample = {
    hourOffset: 12,
    windMph: 38,
    gustMph: 50,
    rainInHr: 0,
    snowInHr: 0,
    tempF: 31,
    visibilityMi: 8.5,
  };

  const heavyWindRisk = classifyWeatherRisk(windySample, 40000, DEFAULT_SETTINGS);
  const lightWindRisk = classifyWeatherRisk(windySample, 16000, DEFAULT_SETTINGS);

  assert.ok(
    lightWindRisk === 'Severe' || lightWindRisk === 'No Travel',
    `Expected severe/no-travel for light trailer in 38 mph crosswind, got ${lightWindRisk}`
  );
  assert.notEqual(heavyWindRisk, 'Low');

  const calmSample: HourlyWeatherSample = {
    hourOffset: 0,
    windMph: 8,
    gustMph: 12,
    rainInHr: 0,
    snowInHr: 0,
    tempF: 48,
    visibilityMi: 10,
  };
  assert.equal(classifyWeatherRisk(calmSample, 38500, DEFAULT_SETTINGS), 'Low');
});

test('buildRoutePlan returns 3 routes with forecast-hour updates and unique checkpoints per route', () => {
  const query: RouteQuery = {
    origin: 'Chicago, IL',
    destination: 'Denver, CO',
    departureDate: '2026-12-15',
    departureTime: '06:00',
    loadWeightLbs: 38500,
  };

  const planH0 = buildRoutePlan(query, 0, DEFAULT_SETTINGS);
  const planH15 = buildRoutePlan(query, 15, DEFAULT_SETTINGS);
  assert.equal(planH15.routes.length, 3);
  assert.equal(planH15.isMockDemonstration, true);

  const recommended = planH15.routes.filter((r) => r.isRecommended);
  assert.equal(recommended.length, 1);
  assert.equal(recommended[0].id, 'chi-den-southern');
  assert.ok(recommended[0].evaluatedCheckpoints.length >= 5);

  // Verify forecast hour changes route weather sample
  const southernH0 = planH0.routes.find((r) => r.id === 'chi-den-southern')!;
  const southernH15 = planH15.routes.find((r) => r.id === 'chi-den-southern')!;
  assert.notEqual(
    southernH0.hourlyWeatherAtSelectedHour.windMph,
    southernH15.hourlyWeatherAtSelectedHour.windMph
  );

  // Verify each route carries distinct checkpoint identifiers
  const cpSet0 = new Set(planH15.routes[0].evaluatedCheckpoints.map((c) => c.id));
  const cpSet1 = new Set(planH15.routes[1].evaluatedCheckpoints.map((c) => c.id));
  for (const id of cpSet1) {
    assert.equal(cpSet0.has(id), false);
  }
});

test('buildRoutePlan dynamically generates 3 valid routes for any arbitrary freight city pair', () => {
  const query: RouteQuery = {
    origin: 'Atlanta, GA',
    destination: 'Dallas, TX',
    departureDate: '2026-12-15',
    departureTime: '08:30',
    loadWeightLbs: 42000,
  };

  const plan = buildRoutePlan(query, 6, DEFAULT_SETTINGS);
  assert.equal(plan.routes.length, 3);
  for (const r of plan.routes) {
    assert.ok(r.distanceMiles > 300);
    assert.ok(r.travelTimeHours > 5);
    assert.ok(r.coordinates.length >= 5);
    assert.ok(r.evaluatedCheckpoints.length >= 4);
  }
});
