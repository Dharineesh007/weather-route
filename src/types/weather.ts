
export type RiskLevel =
  | 'Low'
  | 'Moderate'
  | 'High'
  | 'Severe'
  | 'No Travel';

export type SafetyStatus =
  | 'Cleared for Dispatch'
  | 'Proceed with Caution'
  | 'High-Profile Advisory'
  | 'Delay Recommended'
  | 'Route Closed / Hold'
  | 'Weather Unavailable';

export interface WeatherCondition {
  hourOffset: number;
  windMph: number;
  gustMph: number;
  rainInHr: number;
  snowInHr: number;
  tempF: number;
  visibilityMi: number;
  conditionSummary?: string;
  weatherAvailable?: boolean;
}

/** Null means forecast data is unavailable for that hour. */
export type HourlyWeatherSample = WeatherCondition | null;

export interface WeatherForecast {
  routeId: string;
  forecastHour: number;
  currentCondition: WeatherCondition;
  hourlySeries: HourlyWeatherSample[];
  updatedAt?: string;
}

export interface RiskAssessment {
  averageRisk: RiskLevel;
  worstRisk: RiskLevel;
  riskScore: number;
  severeRiskMiles: number;
  highRiskMiles: number;
  safetyStatus: SafetyStatus;
  advisoryNote?: string;
}

export interface WeatherAdvisory {
  id: string;
  title: string;
  corridor: string;
  risk: RiskLevel;
  detail: string;
  issuedAt: string;
  read: boolean;
}
