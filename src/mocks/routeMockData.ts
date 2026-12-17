import { buildHourlyCurve } from './weatherMockData';
import type { RouteOption, SavedCorridorItem } from '../types/route';

export const FREIGHT_HUBS: Record<string, [number, number]> = {
  'Chicago, IL': [-87.6298, 41.8781],
  'Denver, CO': [-104.9903, 39.7392],
  'Seattle, WA': [-122.3321, 47.6062],
  'Salt Lake City, UT': [-111.891, 40.7608],
  'Minneapolis, MN': [-93.265, 44.9778],
  'Dallas, TX': [-96.797, 32.7767],
  'Kansas City, MO': [-94.5786, 39.0997],
  'Omaha, NE': [-95.9345, 41.2565],
  'Cheyenne, WY': [-104.8202, 41.14],
  'Atlanta, GA': [-84.388, 33.749],
  'Memphis, TN': [-90.049, 35.1495],
  'Los Angeles, CA': [-118.2437, 34.0522],
  'Phoenix, AZ': [-112.074, 33.4484],
  'Spokane, WA': [-117.426, 47.6588],
  'Boise, ID': [-116.2023, 43.615],
  'St. Louis, MO': [-90.1994, 38.627],
  'Des Moines, IA': [-93.625, 41.5868],
  'Fargo, ND': [-96.7898, 46.8772],
};

/**
 * Pre-authored flagship mock corridors for frontend demonstration.
 * Clearly isolated from live Django REST routing/weather APIs.
 */
export const MOCK_CORRIDOR_PRESETS: Record<string, RouteOption[]> = {
  'Chicago, IL|Denver, CO': [
    {
      id: 'chi-den-southern',
      name: 'I-70 / I-76 Southern Bypass',
      corridorCode: 'US-I70-S',
      summary: 'Routes south of the Platte River crosswind corridor via Kansas City and Colby.',
      distanceMiles: 1068,
      travelTimeHours: 16.4,
      coordinates: [
        [-87.63, 41.88],
        [-89.65, 39.8],
        [-90.2, 38.63],
        [-92.33, 38.95],
        [-94.58, 39.1],
        [-97.61, 38.84],
        [-99.33, 38.88],
        [-101.05, 39.39],
        [-103.65, 39.73],
        [-104.99, 39.74],
      ],
      checkpoints: [
        {
          id: 'cp-chi-s1',
          name: 'Springfield Yard, IL',
          highway: 'I-55 S',
          coordinates: [-89.65, 39.8],
          mileage: 202,
          travelHoursFromStart: 3.1,
          baseWeather: { hourOffset: 0, windMph: 14, gustMph: 19, rainInHr: 0.04, snowInHr: 0, tempF: 36, visibilityMi: 9.2 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 14, gustMph: 19, rainInHr: 0.04, snowInHr: 0, tempF: 36, visibilityMi: 9.2 },
            8, 8, 0.12, 0, 5
          ),
        },
        {
          id: 'cp-chi-s2',
          name: 'St. Louis Gateway, MO',
          highway: 'I-70 W',
          coordinates: [-90.2, 38.63],
          mileage: 298,
          travelHoursFromStart: 4.6,
          baseWeather: { hourOffset: 0, windMph: 12, gustMph: 17, rainInHr: 0.08, snowInHr: 0, tempF: 39, visibilityMi: 8.6 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 12, gustMph: 17, rainInHr: 0.08, snowInHr: 0, tempF: 39, visibilityMi: 8.6 },
            10, 9, 0.18, 0, 6
          ),
        },
        {
          id: 'cp-chi-s3',
          name: 'Kansas City Intermodal, MO',
          highway: 'I-70 W',
          coordinates: [-94.58, 39.1],
          mileage: 546,
          travelHoursFromStart: 8.4,
          baseWeather: { hourOffset: 0, windMph: 18, gustMph: 25, rainInHr: 0.06, snowInHr: 0, tempF: 35, visibilityMi: 8.4 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 18, gustMph: 25, rainInHr: 0.06, snowInHr: 0, tempF: 35, visibilityMi: 8.4 },
            14, 10, 0.15, 0.04, 6
          ),
        },
        {
          id: 'cp-chi-s4',
          name: 'Salina Weigh Station, KS',
          highway: 'I-70 W',
          coordinates: [-97.61, 38.84],
          mileage: 721,
          travelHoursFromStart: 11.1,
          baseWeather: { hourOffset: 0, windMph: 22, gustMph: 29, rainInHr: 0.02, snowInHr: 0.02, tempF: 31, visibilityMi: 7.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 22, gustMph: 29, rainInHr: 0.02, snowInHr: 0.02, tempF: 31, visibilityMi: 7.8 },
            16, 12, 0.05, 0.08, 7
          ),
        },
        {
          id: 'cp-chi-s5',
          name: 'Colby Plains Hub, KS',
          highway: 'I-70 W',
          coordinates: [-101.05, 39.39],
          mileage: 892,
          travelHoursFromStart: 13.7,
          baseWeather: { hourOffset: 0, windMph: 25, gustMph: 33, rainInHr: 0, snowInHr: 0.05, tempF: 28, visibilityMi: 7.2 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 25, gustMph: 33, rainInHr: 0, snowInHr: 0.05, tempF: 28, visibilityMi: 7.2 },
            18, 11, 0, 0.14, 7
          ),
        },
        {
          id: 'cp-chi-s6',
          name: 'Limon Junction, CO',
          highway: 'I-70 W',
          coordinates: [-103.65, 39.73],
          mileage: 996,
          travelHoursFromStart: 15.3,
          baseWeather: { hourOffset: 0, windMph: 19, gustMph: 25, rainInHr: 0, snowInHr: 0.03, tempF: 27, visibilityMi: 8.5 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 19, gustMph: 25, rainInHr: 0, snowInHr: 0.03, tempF: 27, visibilityMi: 8.5 },
            20, 9, 0, 0.1, 8
          ),
        },
      ],
      hourlyCorridorWeather: buildHourlyCurve(
        { hourOffset: 0, windMph: 18, gustMph: 24, rainInHr: 0.05, snowInHr: 0.02, tempF: 33, visibilityMi: 8.2 },
        15, 9, 0.11, 0.06, 6
      ),
    },
    {
      id: 'chi-den-direct',
      name: 'I-80 / I-76 Direct Overland',
      corridorCode: 'US-I80-C',
      summary: 'Shortest mileage corridor via Des Moines, Omaha, and North Platte.',
      distanceMiles: 1004,
      travelTimeHours: 15.6,
      coordinates: [
        [-87.63, 41.88],
        [-90.57, 41.52],
        [-93.62, 41.59],
        [-95.93, 41.26],
        [-98.34, 40.92],
        [-100.76, 41.13],
        [-102.97, 40.98],
        [-104.22, 40.26],
        [-104.99, 39.74],
      ],
      checkpoints: [
        {
          id: 'cp-chi-d1',
          name: 'Davenport Mississippi Crossing, IA',
          highway: 'I-80 W',
          coordinates: [-90.57, 41.52],
          mileage: 174,
          travelHoursFromStart: 2.7,
          baseWeather: { hourOffset: 0, windMph: 19, gustMph: 26, rainInHr: 0.05, snowInHr: 0.04, tempF: 30, visibilityMi: 7.4 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 19, gustMph: 26, rainInHr: 0.05, snowInHr: 0.04, tempF: 30, visibilityMi: 7.4 },
            8, 12, 0.08, 0.14, 5
          ),
        },
        {
          id: 'cp-chi-d2',
          name: 'Des Moines Freight Terminal, IA',
          highway: 'I-80 W',
          coordinates: [-93.62, 41.59],
          mileage: 334,
          travelHoursFromStart: 5.1,
          baseWeather: { hourOffset: 0, windMph: 26, gustMph: 35, rainInHr: 0.02, snowInHr: 0.12, tempF: 26, visibilityMi: 5.6 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 26, gustMph: 35, rainInHr: 0.02, snowInHr: 0.12, tempF: 26, visibilityMi: 5.6 },
            11, 15, 0.04, 0.28, 6
          ),
        },
        {
          id: 'cp-chi-d3',
          name: 'Omaha Missouri Bridge, NE',
          highway: 'I-80 W',
          coordinates: [-95.93, 41.26],
          mileage: 468,
          travelHoursFromStart: 7.2,
          baseWeather: { hourOffset: 0, windMph: 31, gustMph: 42, rainInHr: 0, snowInHr: 0.24, tempF: 23, visibilityMi: 3.4 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 31, gustMph: 42, rainInHr: 0, snowInHr: 0.24, tempF: 23, visibilityMi: 3.4 },
            14, 18, 0, 0.42, 6
          ),
        },
        {
          id: 'cp-chi-d4',
          name: 'North Platte Classification, NE',
          highway: 'I-80 W',
          coordinates: [-100.76, 41.13],
          mileage: 738,
          travelHoursFromStart: 11.4,
          baseWeather: { hourOffset: 0, windMph: 39, gustMph: 52, rainInHr: 0, snowInHr: 0.42, tempF: 19, visibilityMi: 1.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 39, gustMph: 52, rainInHr: 0, snowInHr: 0.42, tempF: 19, visibilityMi: 1.8 },
            15, 20, 0, 0.56, 7
          ),
        },
        {
          id: 'cp-chi-d5',
          name: 'Julesburg Split, CO',
          highway: 'I-76 W',
          coordinates: [-102.97, 40.98],
          mileage: 866,
          travelHoursFromStart: 13.4,
          baseWeather: { hourOffset: 0, windMph: 34, gustMph: 45, rainInHr: 0, snowInHr: 0.28, tempF: 21, visibilityMi: 2.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 34, gustMph: 45, rainInHr: 0, snowInHr: 0.28, tempF: 21, visibilityMi: 2.8 },
            16, 17, 0, 0.36, 7
          ),
        },
        {
          id: 'cp-chi-d6',
          name: 'Fort Morgan Front Range, CO',
          highway: 'I-76 W',
          coordinates: [-104.22, 40.26],
          mileage: 938,
          travelHoursFromStart: 14.5,
          baseWeather: { hourOffset: 0, windMph: 25, gustMph: 33, rainInHr: 0, snowInHr: 0.1, tempF: 24, visibilityMi: 6.2 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 25, gustMph: 33, rainInHr: 0, snowInHr: 0.1, tempF: 24, visibilityMi: 6.2 },
            18, 13, 0, 0.22, 7
          ),
        },
      ],
      hourlyCorridorWeather: buildHourlyCurve(
        { hourOffset: 0, windMph: 30, gustMph: 41, rainInHr: 0.02, snowInHr: 0.22, tempF: 24, visibilityMi: 4.5 },
        14, 17, 0.04, 0.38, 6
      ),
    },
    {
      id: 'chi-den-northern',
      name: 'I-80 / I-25 Cheyenne Ridge',
      corridorCode: 'US-I80-N',
      summary: 'High-elevation crossing through Cheyenne and the Laramie Range.',
      distanceMiles: 1036,
      travelTimeHours: 16.9,
      coordinates: [
        [-87.63, 41.88],
        [-91.53, 41.66],
        [-95.93, 41.26],
        [-100.76, 41.13],
        [-103.66, 41.19],
        [-104.82, 41.14],
        [-105.08, 40.58],
        [-104.99, 39.74],
      ],
      checkpoints: [
        {
          id: 'cp-chi-n1',
          name: 'Iowa City Corridor, IA',
          highway: 'I-80 W',
          coordinates: [-91.53, 41.66],
          mileage: 224,
          travelHoursFromStart: 3.5,
          baseWeather: { hourOffset: 0, windMph: 21, gustMph: 28, rainInHr: 0.03, snowInHr: 0.08, tempF: 28, visibilityMi: 6.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 21, gustMph: 28, rainInHr: 0.03, snowInHr: 0.08, tempF: 28, visibilityMi: 6.8 },
            9, 13, 0.06, 0.18, 5
          ),
        },
        {
          id: 'cp-chi-n2',
          name: 'Omaha West Exchange, NE',
          highway: 'I-80 W',
          coordinates: [-95.93, 41.26],
          mileage: 468,
          travelHoursFromStart: 7.3,
          baseWeather: { hourOffset: 0, windMph: 32, gustMph: 43, rainInHr: 0, snowInHr: 0.22, tempF: 22, visibilityMi: 3.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 32, gustMph: 43, rainInHr: 0, snowInHr: 0.22, tempF: 22, visibilityMi: 3.8 },
            13, 18, 0, 0.36, 6
          ),
        },
        {
          id: 'cp-chi-n3',
          name: 'Sidney High Plains, NE',
          highway: 'I-80 W',
          coordinates: [-103.66, 41.19],
          mileage: 862,
          travelHoursFromStart: 13.5,
          baseWeather: { hourOffset: 0, windMph: 43, gustMph: 58, rainInHr: 0, snowInHr: 0.48, tempF: 16, visibilityMi: 1.1 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 43, gustMph: 58, rainInHr: 0, snowInHr: 0.48, tempF: 16, visibilityMi: 1.1 },
            15, 22, 0, 0.65, 7
          ),
        },
        {
          id: 'cp-chi-n4',
          name: 'Cheyenne Blow-Over Zone, WY',
          highway: 'I-80 / I-25',
          coordinates: [-104.82, 41.14],
          mileage: 938,
          travelHoursFromStart: 15.1,
          baseWeather: { hourOffset: 0, windMph: 49, gustMph: 66, rainInHr: 0, snowInHr: 0.62, tempF: 13, visibilityMi: 0.6 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 49, gustMph: 66, rainInHr: 0, snowInHr: 0.62, tempF: 13, visibilityMi: 0.6 },
            16, 24, 0, 0.72, 7
          ),
        },
        {
          id: 'cp-chi-n5',
          name: 'Fort Collins Port of Entry, CO',
          highway: 'I-25 S',
          coordinates: [-105.08, 40.58],
          mileage: 984,
          travelHoursFromStart: 16.0,
          baseWeather: { hourOffset: 0, windMph: 30, gustMph: 40, rainInHr: 0, snowInHr: 0.25, tempF: 20, visibilityMi: 3.9 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 30, gustMph: 40, rainInHr: 0, snowInHr: 0.25, tempF: 20, visibilityMi: 3.9 },
            17, 16, 0, 0.34, 7
          ),
        },
      ],
      hourlyCorridorWeather: buildHourlyCurve(
        { hourOffset: 0, windMph: 36, gustMph: 49, rainInHr: 0.01, snowInHr: 0.36, tempF: 19, visibilityMi: 2.9 },
        15, 21, 0.02, 0.52, 7
      ),
    },
  ],
  'Seattle, WA|Salt Lake City, UT': [
    {
      id: 'sea-slc-gorge',
      name: 'I-82 / I-84 Columbia & Snake River',
      corridorCode: 'NW-I84-E',
      summary: 'Lower elevation river-grade crossing via Kennewick, Boise, and Twin Falls.',
      distanceMiles: 834,
      travelTimeHours: 13.1,
      coordinates: [
        [-122.33, 47.61],
        [-120.5, 46.6],
        [-119.14, 46.21],
        [-117.83, 45.32],
        [-116.2, 43.62],
        [-114.46, 42.56],
        [-111.89, 40.76],
      ],
      checkpoints: [
        {
          id: 'cp-ss-1',
          name: 'Yakima Valley Pass, WA',
          highway: 'I-82 E',
          coordinates: [-120.5, 46.6],
          mileage: 142,
          travelHoursFromStart: 2.3,
          baseWeather: { hourOffset: 0, windMph: 15, gustMph: 22, rainInHr: 0.14, snowInHr: 0.04, tempF: 36, visibilityMi: 6.5 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 15, gustMph: 22, rainInHr: 0.14, snowInHr: 0.04, tempF: 36, visibilityMi: 6.5 },
            9, 8, 0.2, 0.1, 5
          ),
        },
        {
          id: 'cp-ss-2',
          name: 'La Grande Cabbage Hill, OR',
          highway: 'I-84 E',
          coordinates: [-117.83, 45.32],
          mileage: 332,
          travelHoursFromStart: 5.4,
          baseWeather: { hourOffset: 0, windMph: 22, gustMph: 30, rainInHr: 0.06, snowInHr: 0.14, tempF: 30, visibilityMi: 5.2 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 22, gustMph: 30, rainInHr: 0.06, snowInHr: 0.14, tempF: 30, visibilityMi: 5.2 },
            13, 12, 0.08, 0.24, 6
          ),
        },
        {
          id: 'cp-ss-3',
          name: 'Boise Treasure Valley, ID',
          highway: 'I-84 E',
          coordinates: [-116.2, 43.62],
          mileage: 502,
          travelHoursFromStart: 8.0,
          baseWeather: { hourOffset: 0, windMph: 14, gustMph: 20, rainInHr: 0.04, snowInHr: 0, tempF: 35, visibilityMi: 8.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 14, gustMph: 20, rainInHr: 0.04, snowInHr: 0, tempF: 35, visibilityMi: 8.8 },
            16, 9, 0.12, 0.04, 6
          ),
        },
        {
          id: 'cp-ss-4',
          name: 'Twin Falls Snake Plain, ID',
          highway: 'I-84 E',
          coordinates: [-114.46, 42.56],
          mileage: 632,
          travelHoursFromStart: 10.0,
          baseWeather: { hourOffset: 0, windMph: 19, gustMph: 26, rainInHr: 0.02, snowInHr: 0.05, tempF: 32, visibilityMi: 7.9 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 19, gustMph: 26, rainInHr: 0.02, snowInHr: 0.05, tempF: 32, visibilityMi: 7.9 },
            19, 11, 0.05, 0.1, 6
          ),
        },
      ],
      hourlyCorridorWeather: buildHourlyCurve(
        { hourOffset: 0, windMph: 17, gustMph: 24, rainInHr: 0.07, snowInHr: 0.06, tempF: 33, visibilityMi: 7.4 },
        14, 10, 0.14, 0.12, 6
      ),
    },
    {
      id: 'sea-slc-northern',
      name: 'I-90 / I-15 Montana Divide',
      corridorCode: 'NW-I90-N',
      summary: 'Northern Rockies alignment through Snoqualmie, Lookout Pass, and Monida.',
      distanceMiles: 988,
      travelTimeHours: 16.0,
      coordinates: [
        [-122.33, 47.61],
        [-121.41, 47.42],
        [-117.43, 47.66],
        [-113.99, 46.87],
        [-112.53, 46.0],
        [-112.45, 42.87],
        [-111.89, 40.76],
      ],
      checkpoints: [
        {
          id: 'cp-ssn-1',
          name: 'Snoqualmie Summit, WA',
          highway: 'I-90 E',
          coordinates: [-121.41, 47.42],
          mileage: 54,
          travelHoursFromStart: 1.1,
          baseWeather: { hourOffset: 0, windMph: 28, gustMph: 39, rainInHr: 0.04, snowInHr: 0.45, tempF: 25, visibilityMi: 1.6 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 28, gustMph: 39, rainInHr: 0.04, snowInHr: 0.45, tempF: 25, visibilityMi: 1.6 },
            6, 15, 0.04, 0.62, 5
          ),
        },
        {
          id: 'cp-ssn-2',
          name: 'Missoula Bitterroot, MT',
          highway: 'I-90 E',
          coordinates: [-113.99, 46.87],
          mileage: 478,
          travelHoursFromStart: 7.9,
          baseWeather: { hourOffset: 0, windMph: 31, gustMph: 43, rainInHr: 0, snowInHr: 0.34, tempF: 18, visibilityMi: 2.2 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 31, gustMph: 43, rainInHr: 0, snowInHr: 0.34, tempF: 18, visibilityMi: 2.2 },
            14, 16, 0, 0.48, 6
          ),
        },
        {
          id: 'cp-ssn-3',
          name: 'Butte Continental Divide, MT',
          highway: 'I-15 S',
          coordinates: [-112.53, 46.0],
          mileage: 596,
          travelHoursFromStart: 9.8,
          baseWeather: { hourOffset: 0, windMph: 42, gustMph: 55, rainInHr: 0, snowInHr: 0.52, tempF: 14, visibilityMi: 0.9 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 42, gustMph: 55, rainInHr: 0, snowInHr: 0.52, tempF: 14, visibilityMi: 0.9 },
            16, 20, 0, 0.64, 7
          ),
        },
        {
          id: 'cp-ssn-4',
          name: 'Pocatello Gate, ID',
          highway: 'I-15 S',
          coordinates: [-112.45, 42.87],
          mileage: 822,
          travelHoursFromStart: 13.4,
          baseWeather: { hourOffset: 0, windMph: 26, gustMph: 34, rainInHr: 0, snowInHr: 0.16, tempF: 23, visibilityMi: 4.9 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 26, gustMph: 34, rainInHr: 0, snowInHr: 0.16, tempF: 23, visibilityMi: 4.9 },
            18, 12, 0, 0.25, 7
          ),
        },
      ],
      hourlyCorridorWeather: buildHourlyCurve(
        { hourOffset: 0, windMph: 32, gustMph: 43, rainInHr: 0.01, snowInHr: 0.36, tempF: 20, visibilityMi: 2.7 },
        14, 17, 0.02, 0.52, 6
      ),
    },
    {
      id: 'sea-slc-southern',
      name: 'I-5 / US-97 / I-80 Great Basin',
      corridorCode: 'NW-GB-S',
      summary: 'Avoids mountain snowpacks by traversing central Oregon and northern Nevada.',
      distanceMiles: 1094,
      travelTimeHours: 17.4,
      coordinates: [
        [-122.33, 47.61],
        [-122.68, 45.52],
        [-121.31, 44.06],
        [-117.73, 40.97],
        [-115.76, 40.83],
        [-111.89, 40.76],
      ],
      checkpoints: [
        {
          id: 'cp-sss-1',
          name: 'Portland Columbia Yard, OR',
          highway: 'I-5 S',
          coordinates: [-122.68, 45.52],
          mileage: 174,
          travelHoursFromStart: 2.8,
          baseWeather: { hourOffset: 0, windMph: 16, gustMph: 23, rainInHr: 0.22, snowInHr: 0, tempF: 44, visibilityMi: 5.8 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 16, gustMph: 23, rainInHr: 0.22, snowInHr: 0, tempF: 44, visibilityMi: 5.8 },
            8, 9, 0.28, 0, 4
          ),
        },
        {
          id: 'cp-sss-2',
          name: 'Bend High Desert, OR',
          highway: 'US-97 S',
          coordinates: [-121.31, 44.06],
          mileage: 338,
          travelHoursFromStart: 5.6,
          baseWeather: { hourOffset: 0, windMph: 18, gustMph: 24, rainInHr: 0.04, snowInHr: 0.06, tempF: 32, visibilityMi: 7.2 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 18, gustMph: 24, rainInHr: 0.04, snowInHr: 0.06, tempF: 32, visibilityMi: 7.2 },
            12, 10, 0.05, 0.14, 6
          ),
        },
        {
          id: 'cp-sss-3',
          name: 'Winnemucca Basin, NV',
          highway: 'I-80 E',
          coordinates: [-117.73, 40.97],
          mileage: 682,
          travelHoursFromStart: 11.1,
          baseWeather: { hourOffset: 0, windMph: 24, gustMph: 32, rainInHr: 0.01, snowInHr: 0.02, tempF: 33, visibilityMi: 8.6 },
          hourlyForecast: buildHourlyCurve(
            { hourOffset: 0, windMph: 24, gustMph: 32, rainInHr: 0.01, snowInHr: 0.02, tempF: 33, visibilityMi: 8.6 },
            17, 11, 0.04, 0.06, 7
          ),
        },
      ],
      hourlyCorridorWeather: buildHourlyCurve(
        { hourOffset: 0, windMph: 20, gustMph: 27, rainInHr: 0.08, snowInHr: 0.03, tempF: 36, visibilityMi: 7.5 },
        13, 10, 0.14, 0.08, 6
      ),
    },
  ],
};

export const SAVED_CORRIDORS: SavedCorridorItem[] = [
  {
    id: 'saved-1',
    label: 'Midwest to Front Range Linehaul',
    origin: 'Chicago, IL',
    destination: 'Denver, CO',
    defaultWeightLbs: 38500,
    frequency: 'Daily · 06:00 Depart',
    lastChecked: '14 min ago',
    currentAlert: 'Moderate',
    recommendedCorridor: 'I-70 / I-76 Southern Bypass',
    distanceMiles: 1068,
  },
  {
    id: 'saved-2',
    label: 'Pacific Northwest Intermodal',
    origin: 'Seattle, WA',
    destination: 'Salt Lake City, UT',
    defaultWeightLbs: 42000,
    frequency: '3x Weekly · 04:30 Depart',
    lastChecked: '42 min ago',
    currentAlert: 'Low',
    recommendedCorridor: 'I-82 / I-84 Columbia & Snake River',
    distanceMiles: 834,
  },
  {
    id: 'saved-3',
    label: 'Central Plains Reefer Express',
    origin: 'Minneapolis, MN',
    destination: 'Dallas, TX',
    defaultWeightLbs: 44500,
    frequency: 'Daily · 08:00 Depart',
    lastChecked: '1 hr ago',
    currentAlert: 'High',
    recommendedCorridor: 'I-35 / I-44 Eastern Avoidance',
    distanceMiles: 1026,
  },
  {
    id: 'saved-4',
    label: 'Southwest Desert Freight',
    origin: 'Los Angeles, CA',
    destination: 'Phoenix, AZ',
    defaultWeightLbs: 34000,
    frequency: 'Daily · 11:00 Depart',
    lastChecked: '2 hrs ago',
    currentAlert: 'Low',
    recommendedCorridor: 'I-10 Indio Valley Direct',
    distanceMiles: 372,
  },
  {
    id: 'saved-5',
    label: 'Southeast Regional Trunk',
    origin: 'Atlanta, GA',
    destination: 'Dallas, TX',
    defaultWeightLbs: 39200,
    frequency: 'Weekdays · 05:30 Depart',
    lastChecked: '3 hrs ago',
    currentAlert: 'Moderate',
    recommendedCorridor: 'I-20 Birmingham Corridor',
    distanceMiles: 795,
  },
];
