
function isValidNumber(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

// Temperature: 1 decimal place
export const formatTemperature = (
  value: number | null | undefined
): string => {
  return isValidNumber(value) ? `${value.toFixed(1)}°F` : '—';
};

// Wind speed: 1 decimal place
export const formatWind = (
  value: number | null | undefined
): string => {
  return isValidNumber(value) ? value.toFixed(1) : '—';
};

// Risk mileage: 1 decimal place
export const formatMileage = (
  value: number | null | undefined
): string => {
  return isValidNumber(value) ? value.toFixed(1) : '—';
};

// Route distance: nearest whole mile with thousands separator
export const formatDistance = (
  value: number | null | undefined
): string => {
  return isValidNumber(value)
    ? `${Math.round(value).toLocaleString('en-US')} mi`
    : '—';
};

// Visibility: 1 decimal place
export const formatVisibility = (
  value: number | null | undefined
): string => {
  return isValidNumber(value) ? `${value.toFixed(1)} mi` : '—';
};

// Rain and snowfall: 2 decimal places
export const formatPrecipitation = (
  value: number | null | undefined
): string => {
  return isValidNumber(value) ? value.toFixed(2) : '—';
};
