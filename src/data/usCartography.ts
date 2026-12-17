import type { FeatureCollection, Geometry } from 'geojson';

/**
 * Self-contained dark cartography GeoJSON layers for Mapbox GL JS.
 * Allows full offline/tokenless rendering of US landmass, regional state borders,
 * and major interstate reference grid without external tile dependencies.
 */

export const US_LANDMASS_GEOJSON: FeatureCollection<Geometry> = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Contiguous United States' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [-124.7, 48.4],
            [-123.1, 48.3],
            [-122.4, 49.0],
            [-117.0, 49.0],
            [-111.0, 49.0],
            [-104.0, 49.0],
            [-97.2, 49.0],
            [-95.1, 49.3],
            [-94.7, 48.7],
            [-89.6, 48.0],
            [-84.7, 46.5],
            [-83.5, 45.8],
            [-82.4, 43.0],
            [-83.0, 42.3],
            [-79.0, 43.2],
            [-76.1, 44.1],
            [-74.7, 45.0],
            [-71.5, 45.0],
            [-69.2, 47.4],
            [-67.8, 47.0],
            [-67.0, 44.9],
            [-70.2, 43.5],
            [-70.0, 41.7],
            [-71.8, 41.3],
            [-73.9, 40.6],
            [-74.9, 39.0],
            [-75.5, 37.9],
            [-76.0, 36.8],
            [-75.5, 35.2],
            [-77.9, 33.9],
            [-79.9, 32.7],
            [-81.1, 31.9],
            [-81.4, 30.5],
            [-80.2, 27.0],
            [-80.2, 25.2],
            [-81.8, 24.6],
            [-82.7, 27.7],
            [-84.2, 30.0],
            [-87.5, 30.3],
            [-89.2, 29.1],
            [-91.4, 29.5],
            [-94.0, 29.7],
            [-97.1, 27.8],
            [-97.2, 25.9],
            [-99.5, 27.5],
            [-101.4, 29.7],
            [-104.5, 29.6],
            [-106.5, 31.8],
            [-111.1, 31.3],
            [-114.8, 32.5],
            [-117.1, 32.5],
            [-118.5, 34.0],
            [-120.6, 34.5],
            [-122.4, 37.8],
            [-124.2, 40.8],
            [-124.5, 43.0],
            [-124.0, 46.2],
            [-124.7, 48.4],
          ],
        ],
      },
    },
  ],
};

export const US_STATE_GRID_GEOJSON: FeatureCollection<Geometry> = {
  type: 'FeatureCollection',
  features: [
    // Western & Mountain State Boundaries
    { type: 'Feature', properties: { code: 'WA-OR' }, geometry: { type: 'LineString', coordinates: [[-124.0, 46.2], [-119.0, 45.9], [-116.9, 46.0]] } },
    { type: 'Feature', properties: { code: 'OR-CA-NV' }, geometry: { type: 'LineString', coordinates: [[-124.2, 42.0], [-120.0, 42.0], [-117.0, 42.0], [-114.0, 42.0]] } },
    { type: 'Feature', properties: { code: 'CA-NV-AZ' }, geometry: { type: 'LineString', coordinates: [[-120.0, 42.0], [-120.0, 39.0], [-114.6, 35.0], [-114.7, 32.7]] } },
    { type: 'Feature', properties: { code: 'ID-MT-WY' }, geometry: { type: 'LineString', coordinates: [[-116.9, 49.0], [-116.0, 47.0], [-114.4, 45.6], [-111.0, 44.6], [-111.0, 41.0]] } },
    { type: 'Feature', properties: { code: 'MT-WY' }, geometry: { type: 'LineString', coordinates: [[-111.0, 45.0], [-104.0, 45.0]] } },
    { type: 'Feature', properties: { code: 'NV-UT' }, geometry: { type: 'LineString', coordinates: [[-114.0, 42.0], [-114.0, 37.0]] } },
    { type: 'Feature', properties: { code: 'UT-CO' }, geometry: { type: 'LineString', coordinates: [[-109.05, 41.0], [-109.05, 37.0]] } },
    { type: 'Feature', properties: { code: 'WY-CO' }, geometry: { type: 'LineString', coordinates: [[-111.0, 41.0], [-104.05, 41.0], [-102.05, 41.0]] } },
    { type: 'Feature', properties: { code: 'UT-AZ-NM' }, geometry: { type: 'LineString', coordinates: [[-114.0, 37.0], [-109.05, 37.0], [-103.0, 37.0]] } },
    { type: 'Feature', properties: { code: 'CO-NM' }, geometry: { type: 'LineString', coordinates: [[-109.05, 37.0], [-103.0, 37.0], [-103.0, 32.0]] } },
    // Plains & Midwest Boundaries
    { type: 'Feature', properties: { code: 'ND-SD-NE-KS-OK' }, geometry: { type: 'LineString', coordinates: [[-104.05, 49.0], [-104.05, 41.0], [-102.05, 41.0], [-102.05, 37.0], [-100.0, 37.0], [-100.0, 34.5]] } },
    { type: 'Feature', properties: { code: 'ND-SD' }, geometry: { type: 'LineString', coordinates: [[-104.05, 45.9], [-96.6, 45.9]] } },
    { type: 'Feature', properties: { code: 'SD-NE' }, geometry: { type: 'LineString', coordinates: [[-104.05, 43.0], [-98.5, 43.0], [-96.4, 42.5]] } },
    { type: 'Feature', properties: { code: 'NE-KS' }, geometry: { type: 'LineString', coordinates: [[-102.05, 40.0], [-95.3, 40.0]] } },
    { type: 'Feature', properties: { code: 'KS-OK' }, geometry: { type: 'LineString', coordinates: [[-102.05, 37.0], [-94.6, 37.0]] } },
    { type: 'Feature', properties: { code: 'OK-TX' }, geometry: { type: 'LineString', coordinates: [[-103.0, 36.5], [-100.0, 36.5], [-100.0, 34.5], [-94.0, 33.6]] } },
    { type: 'Feature', properties: { code: 'MN-IA-MO-AR-LA' }, geometry: { type: 'LineString', coordinates: [[-96.8, 49.0], [-96.5, 43.5], [-95.8, 40.6], [-94.6, 39.1], [-94.5, 33.0], [-93.8, 29.8]] } },
    { type: 'Feature', properties: { code: 'MN-IA' }, geometry: { type: 'LineString', coordinates: [[-96.5, 43.5], [-91.2, 43.5]] } },
    { type: 'Feature', properties: { code: 'IA-MO' }, geometry: { type: 'LineString', coordinates: [[-95.8, 40.6], [-91.4, 40.6]] } },
    { type: 'Feature', properties: { code: 'MO-AR' }, geometry: { type: 'LineString', coordinates: [[-94.6, 36.5], [-90.2, 36.5]] } },
    { type: 'Feature', properties: { code: 'MN-WI-IL-MS' }, geometry: { type: 'LineString', coordinates: [[-92.2, 46.7], [-92.8, 44.8], [-91.2, 43.5], [-90.2, 41.8], [-91.4, 40.1], [-89.5, 37.0], [-91.1, 33.0], [-91.4, 30.9]] } },
    { type: 'Feature', properties: { code: 'WI-IL' }, geometry: { type: 'LineString', coordinates: [[-90.6, 42.5], [-87.8, 42.5]] } },
    { type: 'Feature', properties: { code: 'IL-IN-OH-PA' }, geometry: { type: 'LineString', coordinates: [[-87.5, 41.7], [-87.6, 39.0], [-88.0, 37.8]] } },
    { type: 'Feature', properties: { code: 'IN-OH' }, geometry: { type: 'LineString', coordinates: [[-84.8, 41.7], [-84.8, 39.1]] } },
    { type: 'Feature', properties: { code: 'MI-OH-IN' }, geometry: { type: 'LineString', coordinates: [[-86.8, 41.75], [-83.4, 41.7]] } },
    // South & East Boundaries
    { type: 'Feature', properties: { code: 'KY-TN' }, geometry: { type: 'LineString', coordinates: [[-89.5, 36.5], [-81.7, 36.6]] } },
    { type: 'Feature', properties: { code: 'TN-MS-AL-GA' }, geometry: { type: 'LineString', coordinates: [[-90.2, 35.0], [-84.3, 35.0]] } },
    { type: 'Feature', properties: { code: 'OH-WV-PA' }, geometry: { type: 'LineString', coordinates: [[-80.5, 42.0], [-80.5, 39.7], [-75.2, 39.8]] } },
    { type: 'Feature', properties: { code: 'NY-PA' }, geometry: { type: 'LineString', coordinates: [[-79.8, 42.0], [-75.3, 42.0]] } },
    { type: 'Feature', properties: { code: 'VA-NC' }, geometry: { type: 'LineString', coordinates: [[-81.7, 36.55], [-75.8, 36.55]] } },
    { type: 'Feature', properties: { code: 'GA-FL' }, geometry: { type: 'LineString', coordinates: [[-87.5, 31.0], [-85.0, 31.0], [-82.0, 30.7]] } },
  ],
};

export const INTERSTATE_GRID_GEOJSON: FeatureCollection<Geometry> = {
  type: 'FeatureCollection',
  features: [
    // I-80 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-80' },
      geometry: {
        type: 'LineString',
        coordinates: [[-122.4, 37.8], [-119.8, 39.5], [-111.9, 40.76], [-104.8, 41.14], [-96.0, 41.25], [-93.6, 41.58], [-87.6, 41.88], [-81.7, 41.49], [-74.0, 40.75]],
      },
    },
    // I-70 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-70' },
      geometry: {
        type: 'LineString',
        coordinates: [[-112.6, 38.7], [-104.99, 39.74], [-98.3, 38.9], [-94.58, 39.1], [-90.2, 38.63], [-86.15, 39.77], [-82.99, 39.96], [-76.6, 39.29]],
      },
    },
    // I-90 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-90' },
      geometry: {
        type: 'LineString',
        coordinates: [[-122.33, 47.61], [-117.42, 47.66], [-112.0, 46.5], [-108.5, 45.78], [-103.2, 44.08], [-96.7, 43.55], [-93.26, 44.97], [-87.63, 41.88], [-78.88, 42.89], [-71.06, 42.36]],
      },
    },
    // I-35 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-35' },
      geometry: {
        type: 'LineString',
        coordinates: [[-93.26, 44.97], [-93.6, 41.58], [-94.58, 39.1], [-97.33, 37.69], [-97.52, 35.47], [-96.8, 32.78], [-97.74, 30.27], [-99.5, 27.51]],
      },
    },
    // I-40 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-40' },
      geometry: {
        type: 'LineString',
        coordinates: [[-117.0, 34.9], [-111.65, 35.2], [-106.65, 35.08], [-101.83, 35.22], [-97.52, 35.47], [-90.05, 35.15], [-86.78, 36.16], [-78.64, 35.78]],
      },
    },
    // I-15 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-15' },
      geometry: {
        type: 'LineString',
        coordinates: [[-111.9, 48.9], [-112.0, 46.6], [-112.45, 42.87], [-111.89, 40.76], [-115.14, 36.17], [-117.3, 34.1], [-117.16, 32.72]],
      },
    },
    // I-5 Corridor
    {
      type: 'Feature',
      properties: { highway: 'I-5' },
      geometry: {
        type: 'LineString',
        coordinates: [[-122.33, 47.61], [-122.68, 45.52], [-122.87, 42.33], [-121.49, 38.58], [-118.24, 34.05], [-117.16, 32.72]],
      },
    },
  ],
};

export interface HubCoordinate {
  city: string;
  coordinates: [number, number];
}

export const MAP_REFERENCE_CITIES: HubCoordinate[] = [
  { city: 'Chicago, IL', coordinates: [-87.6298, 41.8781] },
  { city: 'Denver, CO', coordinates: [-104.9903, 39.7392] },
  { city: 'Seattle, WA', coordinates: [-122.3321, 47.6062] },
  { city: 'Salt Lake City, UT', coordinates: [-111.891, 40.7608] },
  { city: 'Minneapolis, MN', coordinates: [-93.265, 44.9778] },
  { city: 'Dallas, TX', coordinates: [-96.797, 32.7767] },
  { city: 'Kansas City, MO', coordinates: [-94.5786, 39.0997] },
  { city: 'Atlanta, GA', coordinates: [-84.388, 33.749] },
  { city: 'Los Angeles, CA', coordinates: [-118.2437, 34.0522] },
  { city: 'Phoenix, AZ', coordinates: [-112.074, 33.4484] },
];
