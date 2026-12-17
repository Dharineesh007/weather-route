
import type {
  RiskAssessment,
  RiskLevel,
  SafetyStatus,
  WeatherCondition,
  HourlyWeatherSample,
} from './weather';

export type NavSection =
  | 'overview'
  | 'plan'
  | 'saved'
  | 'settings';

export interface RoutingSettings {
  maxCrosswindMph: number;
  heavySnowThresholdInHr: number;
  avoidHighRiskPasses: boolean;
  prioritizeSafetyOverSpeed: boolean;
  speedUnit: 'mph' | 'kmh';
  weightUnit: 'lbs' | 'tons';
  tractorClass:
    | 'Class 8 Sleeper'
    | 'High-Cube Van'
    | 'Reefer 53ft'
    | 'Flatbed Heavy';
}

export interface RouteRequest {
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  loadWeightLbs: number;
  settings?: Partial<RoutingSettings>;
}

export type RouteQuery = RouteRequest;

export interface RouteCheckpoint {
  id: string;
  name: string;
  highway: string;
  coordinates: [number, number];
  mileage: number;
  travelHoursFromStart: number;
  baseWeather: WeatherCondition;
  hourlyForecast: HourlyWeatherSample[];
}

export type CheckpointData = RouteCheckpoint;

export interface EvaluatedCheckpoint
  extends Omit<RouteCheckpoint, 'baseWeather'> {
  baseWeather: WeatherCondition | null;
  weatherAvailable?: boolean;
  etaLabel: string;
  windMph: number | null;
  gustMph: number | null;
  rainInHr: number | null;
  snowInHr: number | null;
  tempF: number | null;
  visibilityMi: number | null;
  risk: RiskLevel | null;
  advisoryNote: string;
}

export interface RouteSegmentRisk {
  coordinates: [number, number][];
  risk: RiskLevel | null;
}

export interface RouteOption {
  id: string;
  name: string;
  corridorCode: string;
  summary: string;
  distanceMiles: number;
  travelTimeHours: number;
  coordinates: [number, number][];
  checkpoints: RouteCheckpoint[];
  hourlyCorridorWeather: HourlyWeatherSample[];
}

export type RouteAlternative = RouteOption;

export interface EvaluatedRoute extends RouteOption {
  isRecommended: boolean;
  severeRiskMiles: number;
  highRiskMiles: number;
  averageRisk: RiskLevel;
  riskScore: number;
  safetyStatus: SafetyStatus;
  riskAssessment: RiskAssessment;
  segments: RouteSegmentRisk[];
  evaluatedCheckpoints: EvaluatedCheckpoint[];
  hourlyWeatherAtSelectedHour: WeatherCondition;
}

export interface RouteRecommendation {
  query: RouteRequest;
  originCoords: [number, number];
  destinationCoords: [number, number];
  routes: EvaluatedRoute[];
  recommendedRouteId: string;
  recommendationReason?: string;
  isMockDemonstration: boolean;
}

export type RoutePlanResult = RouteRecommendation;

export interface SavedCorridorItem {
  id: string;
  label: string;
  origin: string;
  destination: string;
  defaultWeightLbs: number;
  frequency: string;
  lastChecked: string;
  currentAlert: RiskLevel;
  recommendedCorridor: string;
  distanceMiles: number;
}
