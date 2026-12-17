
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { CheckpointTable } from './components/CheckpointTable';
import { RouteIntelligenceMap } from './components/RouteIntelligenceMap';
import { RoutePlannerBar } from './components/RoutePlannerBar';
import {
  OverviewView,
  SavedRoutesView,
  SettingsView,
} from './components/SecondaryViews';
import { SidebarNav } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import { WeatherTimeline } from './components/WeatherTimeline';

import { SAVED_CORRIDORS } from './mocks/routeMockData';
import { INITIAL_ADVISORIES } from './mocks/weatherMockData';

import { ApiError, getDataMode } from './services/api';
import {
  buildMockRoutePlanSync,
  listRoutes,
  planRoutes,
} from './services/routeService';
import { listWeatherAdvisories } from './services/weatherService';

import { DEFAULT_SETTINGS, validateRouteQuery } from './utils/routingEngine';

import type {
  NavSection,
  RouteRecommendation,
  RouteRequest,
  RoutingSettings,
  SavedCorridorItem,
} from './types/route';

import type {
  WeatherAdvisory,
  WeatherCondition,
} from './types/weather';

function getLocalDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// Used only when the user explicitly selects Load Sample Corridor.
const DEFAULT_QUERY: RouteRequest = {
  origin: 'Chicago, IL',
  destination: 'Denver, CO',
  departureDate: getLocalDateString(),
  departureTime: '06:00',
  loadWeightLbs: 38500,
};

// Empty initial planner values.
const INITIAL_DRAFT_QUERY: RouteRequest = {
  origin: '',
  destination: '',
  departureDate: getLocalDateString(),
  departureTime: '06:00',
  loadWeightLbs: 38500,
};

function formatApiErrorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }

  if (err instanceof Error && err.message.trim()) {
    return err.message;
  }

  return 'WeatherRoute backend is currently unavailable.';
}

function getUnavailableWeather(hour: number): WeatherCondition {
  return {
    hourOffset: hour,
    windMph: 0,
    gustMph: 0,
    rainInHr: 0,
    snowInHr: 0,
    tempF: 0,
    visibilityMi: 0,
    conditionSummary: 'Weather unavailable',
    weatherAvailable: false,
  };
}

export default function App() {
  const isMockInitial = getDataMode() === 'mock';
  const isApiMode = getDataMode() === 'api';

  const [activeSection, setActiveSection] = useState<NavSection>('plan');

  const [draftQuery, setDraftQuery] =
    useState<RouteRequest>(INITIAL_DRAFT_QUERY);

  const [committedQuery, setCommittedQuery] =
    useState<RouteRequest | null>(null);

  const [forecastHour, setForecastHour] = useState<number>(12);

  const [settings, setSettings] = useState<RoutingSettings>(DEFAULT_SETTINGS);

  // Start with no route. The user must submit a route search.
  const [routePlan, setRoutePlan] =
    useState<RouteRecommendation | null>(null);

  const [selectedRouteId, setSelectedRouteId] = useState<string>('');

  const [selectedCheckpointId, setSelectedCheckpointId] =
    useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [isCorridorsLoading, setIsCorridorsLoading] =
    useState<boolean>(isApiMode);

  const [validationError, setValidationError] =
    useState<string | null>(null);

  const [apiError, setApiError] = useState<string | null>(null);

  const [savedCorridors, setSavedCorridors] =
    useState<SavedCorridorItem[]>(
      () => (isMockInitial ? SAVED_CORRIDORS : [])
    );

  const [advisories, setAdvisories] =
    useState<WeatherAdvisory[]>(
      () => (isMockInitial ? INITIAL_ADVISORIES : [])
    );

  const searchTimerRef = useRef<number | undefined>(undefined);

  const planRequestIdRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      window.clearTimeout(searchTimerRef.current);
    };
  }, []);

  // Load saved corridors and advisories without automatically generating a route.
  useEffect(() => {
    if (!isApiMode) return;

    let cancelled = false;

    setIsCorridorsLoading(true);

    Promise.allSettled([
      listRoutes(),
      listWeatherAdvisories(),
    ]).then(([corridorsRes, advisoriesRes]) => {
      if (cancelled) return;

      if (corridorsRes.status === 'fulfilled') {
        setSavedCorridors(corridorsRes.value);
      } else {
        setApiError(formatApiErrorMessage(corridorsRes.reason));
      }

      if (advisoriesRes.status === 'fulfilled') {
        setAdvisories(advisoriesRes.value);
      } else {
        setApiError((prev) =>
          prev ?? formatApiErrorMessage(advisoriesRes.reason)
        );
      }

      setIsCorridorsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [isApiMode]);

  const activeRoute = useMemo(() => {
    if (!routePlan) return null;

    return (
      routePlan.routes.find((route) => route.id === selectedRouteId) ??
      routePlan.routes[0] ??
      null
    );
  }, [routePlan, selectedRouteId]);

  const executePlanRequest = useCallback(
    async (
      queryToRun: RouteRequest,
      hourToUse: number,
      settingsToUse: RoutingSettings,
      preserveSelection: boolean
    ) => {
      const reqId = ++planRequestIdRef.current;

      try {
        const nextPlan = await planRoutes(
          queryToRun,
          hourToUse,
          settingsToUse
        );

        if (reqId !== planRequestIdRef.current) return;

        setCommittedQuery(queryToRun);
        setRoutePlan(nextPlan);

        setSelectedRouteId((previousSelected) => {
          if (
            preserveSelection &&
            nextPlan.routes.some((route) => route.id === previousSelected)
          ) {
            return previousSelected;
          }

          return (
            nextPlan.recommendedRouteId ||
            nextPlan.routes[0]?.id ||
            ''
          );
        });

        setApiError(null);
      } catch (err) {
        if (reqId !== planRequestIdRef.current) return;

        setApiError(formatApiErrorMessage(err));
      } finally {
        if (reqId === planRequestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  const runRouteSearch = (queryToRun: RouteRequest) => {
    const check = validateRouteQuery(queryToRun);

    if (!check.valid) {
      setValidationError(
        check.error ?? 'Check route parameters and try again.'
      );
      return;
    }

    window.clearTimeout(searchTimerRef.current);

    setValidationError(null);
    setApiError(null);
    setIsLoading(true);
    setSelectedCheckpointId(null);

    if (getDataMode() === 'api') {
      void executePlanRequest(
        queryToRun,
        forecastHour,
        settings,
        false
      );
      return;
    }

    searchTimerRef.current = window.setTimeout(() => {
      void executePlanRequest(
        queryToRun,
        forecastHour,
        settings,
        false
      );
    }, 320);
  };

  // Change the displayed forecast without making another API request.
  const handleChangeForecastHour = useCallback(
    (nextHour: number) => {
      const clampedHour = Math.max(
        0,
        Math.min(48, Math.round(nextHour))
      );

      setForecastHour(clampedHour);

      if (getDataMode() === 'api') {
        setRoutePlan((previousPlan) => {
          if (!previousPlan) return previousPlan;

          return {
            ...previousPlan,
            routes: previousPlan.routes.map((route) => {
              const selectedWeather =
                route.hourlyCorridorWeather[clampedHour] ?? null;

              return {
                ...route,
                hourlyWeatherAtSelectedHour:
                  selectedWeather ??
                  getUnavailableWeather(clampedHour),
              };
            }),
          };
        });

        return;
      }

      if (!committedQuery) return;

      const nextPlan = buildMockRoutePlanSync(
        committedQuery,
        clampedHour,
        settings
      );

      setRoutePlan(nextPlan);
    },
    [committedQuery, settings]
  );

  const handleUpdateSettings = useCallback(
    (nextSettings: RoutingSettings) => {
      setSettings(nextSettings);

      if (!committedQuery) return;

      if (getDataMode() === 'mock') {
        const nextPlan = buildMockRoutePlanSync(
          committedQuery,
          forecastHour,
          nextSettings
        );

        setRoutePlan(nextPlan);

        setSelectedRouteId((previousSelected) =>
          nextPlan.routes.some((route) => route.id === previousSelected)
            ? previousSelected
            : nextPlan.recommendedRouteId
        );

        return;
      }

      setApiError(
        'Display settings updated. Live risk calculations still use the backend default thresholds.'
      );
    },
    [committedQuery, forecastHour]
  );

  const handleLoadCorridor = (
    origin: string,
    destination: string,
    weightLbs: number
  ) => {
    const nextQuery: RouteRequest = {
      ...draftQuery,
      origin,
      destination,
      departureDate:
        draftQuery.departureDate || DEFAULT_QUERY.departureDate,
      departureTime:
        draftQuery.departureTime || DEFAULT_QUERY.departureTime,
      loadWeightLbs: weightLbs,
    };

    setDraftQuery(nextQuery);
    setActiveSection('plan');

    runRouteSearch(nextQuery);
  };

  const handleJumpFromAdvisory = (corridor: string) => {
    const parts = corridor.split('→').map((part) => part.trim());

    if (parts.length === 2) {
      handleLoadCorridor(
        parts[0],
        parts[1],
        draftQuery.loadWeightLbs || 38500
      );
    } else {
      setActiveSection('plan');
    }
  };

  const handleMarkAdvisoryRead = (id: string) => {
    setAdvisories((previous) =>
      previous.map((advisory) =>
        advisory.id === id
          ? { ...advisory, read: true }
          : advisory
      )
    );
  };

  const handleResetPlan = () => {
    window.clearTimeout(searchTimerRef.current);

    planRequestIdRef.current += 1;

    setIsLoading(false);
    setCommittedQuery(null);
    setRoutePlan(null);
    setSelectedRouteId('');
    setSelectedCheckpointId(null);
    setForecastHour(12);
    setDraftQuery(INITIAL_DRAFT_QUERY);
    setValidationError(null);
    setApiError(null);
  };

  const handleLoadSampleCorridor = () => {
    setDraftQuery(DEFAULT_QUERY);
    runRouteSearch(DEFAULT_QUERY);
  };

  return (
    <div className="min-h-screen flex bg-[#101B2D] text-[#F3F6FA]">
      <SidebarNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        savedCount={savedCorridors.length}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          advisories={advisories}
          onMarkAdvisoryRead={handleMarkAdvisoryRead}
          onJumpToCorridor={handleJumpFromAdvisory}
          onNavigateSettings={() => setActiveSection('settings')}
        />

        <main className="flex-1 min-w-0">
          {activeSection === 'plan' && (
            <>
              <RoutePlannerBar
                query={draftQuery}
                onChange={(updated) => {
                  setDraftQuery(updated);

                  if (validationError) {
                    setValidationError(null);
                  }

                  if (apiError) {
                    setApiError(null);
                  }
                }}
                onSubmit={() => runRouteSearch(draftQuery)}
                onReset={handleResetPlan}
                isLoading={isLoading}
                validationError={validationError}
                apiError={apiError}
                onDismissApiError={() => setApiError(null)}
                hasActivePlan={Boolean(routePlan)}
              />

              <RouteIntelligenceMap
                plan={routePlan}
                selectedRouteId={activeRoute?.id ?? ''}
                onSelectRoute={(id) => {
                  setSelectedRouteId(id);
                  setSelectedCheckpointId(null);
                }}
                selectedCheckpointId={selectedCheckpointId}
                onSelectCheckpoint={setSelectedCheckpointId}
                isLoading={isLoading}
                onLoadSampleCorridor={handleLoadSampleCorridor}
                forecastHour={forecastHour}
                speedUnit={settings.speedUnit}
              />

              {routePlan && activeRoute && (
                <>
                  <WeatherTimeline
                    route={activeRoute}
                    departureDate={routePlan.query.departureDate}
                    departureTime={routePlan.query.departureTime}
                    forecastHour={forecastHour}
                    onChangeForecastHour={handleChangeForecastHour}
                    speedUnit={settings.speedUnit}
                  />

                  <CheckpointTable
                    checkpoints={activeRoute.evaluatedCheckpoints}
                    routeName={activeRoute.name}
                    selectedCheckpointId={selectedCheckpointId}
                    onSelectCheckpoint={setSelectedCheckpointId}
                    speedUnit={settings.speedUnit}
                  />
                </>
              )}
            </>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              savedCorridors={savedCorridors}
              advisories={advisories}
              onInspectCorridor={handleLoadCorridor}
              onGoToPlanner={() => setActiveSection('plan')}
              apiError={apiError}
              isLoading={isCorridorsLoading}
            />
          )}

          {activeSection === 'saved' && (
            <SavedRoutesView
              corridors={savedCorridors}
              onLoadCorridor={handleLoadCorridor}
              apiError={apiError}
              isLoading={isCorridorsLoading}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onResetDefaults={() =>
                handleUpdateSettings(DEFAULT_SETTINGS)
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
