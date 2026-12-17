
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LngLatBounds,
  Map as MapLibreMap,
  setWorkerUrl,
  type RequestParameters,
  type ResourceType,
  type StyleSpecification,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  CloudRain,
  Eye,
  LocateFixed,
  MapPinOff,
  Minus,
  PanelBottomClose,
  PanelBottomOpen,
  Plus,
  RefreshCw,
  ShieldAlert,
  Snowflake,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import {
  formatTemperature,
  formatWind,
  formatPrecipitation,
  formatMileage,
  formatVisibility,
} from '../utils/formatters';
import { RISK_META } from '../utils/routingEngine';
import { RiskLabel, RiskLegend } from './RiskLabel';
import { RouteComparisonStrip } from './RouteComparisonStrip';
import type {
  EvaluatedCheckpoint,
  EvaluatedRoute,
  RoutePlanResult,
} from '../types/route';

setWorkerUrl(maplibreWorkerUrl);

interface RouteIntelligenceMapProps {
  plan: RoutePlanResult | null;
  selectedRouteId: string;
  onSelectRoute: (routeId: string) => void;
  selectedCheckpointId: string | null;
  onSelectCheckpoint: (checkpointId: string | null) => void;
  isLoading: boolean;
  onLoadSampleCorridor: () => void;
  forecastHour?: number;
  speedUnit?: 'mph' | 'kmh';
}

function getMapboxToken(): string {
  const raw = import.meta.env.VITE_MAPBOX_TOKEN;
  return typeof raw === 'string' ? raw.trim() : '';
}

function transformMapboxRequest(
  url: string,
  resourceType: ResourceType | undefined,
  token: string
): RequestParameters {
  if (url.startsWith('mapbox://')) {
    let transformedUrl = url;

    if (resourceType === 'Style') {
      transformedUrl = url.replace(
        'mapbox://styles/',
        'https://api.mapbox.com/styles/v1/'
      );
    } else if (resourceType === 'Source') {
      transformedUrl = `${url.replace(
        'mapbox://',
        'https://api.mapbox.com/v4/'
      )}.json?secure`;
    } else if (resourceType === 'Glyphs') {
      transformedUrl = url.replace(
        'mapbox://fonts/',
        'https://api.mapbox.com/fonts/v1/'
      );
    } else if (
      resourceType === 'SpriteImage' ||
      resourceType === 'SpriteJSON'
    ) {
      const spritePath = url.replace('mapbox://sprites/', '');
      const normalizedSprite = spritePath.includes('/sprite')
        ? spritePath
        : spritePath.replace(
            /^([^/]+\/[^/@.]+)((?:@\dx)?\.(?:json|png))$/,
            '$1/sprite$2'
          );

      transformedUrl = `https://api.mapbox.com/styles/v1/${normalizedSprite}`;
    } else if (url.startsWith('mapbox://tiles/')) {
      transformedUrl = url.replace(
        'mapbox://tiles/',
        'https://api.mapbox.com/v4/'
      );
    } else {
      transformedUrl = url.replace(
        'mapbox://',
        'https://api.mapbox.com/'
      );
    }

    const separator = transformedUrl.includes('?') ? '&' : '?';

    return {
      url: `${transformedUrl}${separator}access_token=${token}`,
    };
  }

  if (url.includes('mapbox.com') && !url.includes('access_token=')) {
    const separator = url.includes('?') ? '&' : '?';

    return {
      url: `${url}${separator}access_token=${token}`,
    };
  }

  return { url };
}

function pointsToSvgPath(
  points: { x: number; y: number }[],
  closed = false
): string {
  if (points.length === 0) return '';

  const commands = points.map(
    (point, index) =>
      `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`
  );

  return closed
    ? `${commands.join(' ')} Z`
    : commands.join(' ');
}

export const RouteIntelligenceMap: React.FC<RouteIntelligenceMapProps> = ({
  plan,
  selectedRouteId,
  onSelectRoute,
  selectedCheckpointId,
  onSelectCheckpoint,
  isLoading,
  onLoadSampleCorridor,
  forecastHour = 0,
  speedUnit = 'mph',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const mapReadyRef = useRef(false);

  const [mapReady, setMapReady] = useState(false);
  const [mapLoading, setMapLoading] = useState(true);
  const [mapError, setMapError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  const [projectionTick, setProjectionTick] = useState(0);
  const [showOverlayComparison, setShowOverlayComparison] = useState(true);

  const mapboxToken = getMapboxToken();

  const selectedRoute: EvaluatedRoute | null = useMemo(() => {
    if (!plan) return null;

    return (
      plan.routes.find(route => route.id === selectedRouteId) ??
      plan.routes[0] ??
      null
    );
  }, [plan, selectedRouteId]);

  const activeCheckpoint: EvaluatedCheckpoint | null = useMemo(() => {
    if (!selectedRoute || !selectedCheckpointId) return null;

    return (
      selectedRoute.evaluatedCheckpoints.find(
        checkpoint => checkpoint.id === selectedCheckpointId
      ) ?? null
    );
  }, [selectedRoute, selectedCheckpointId]);

  const activeWeatherAvailable =
    activeCheckpoint !== null &&
    activeCheckpoint.weatherAvailable !== false &&
    activeCheckpoint.risk !== null;

  const fitMapToPlan = useCallback(
    (targetPlan: RoutePlanResult, overlayVisible = showOverlayComparison) => {
      const map = mapRef.current;

      if (!map || !mapReadyRef.current) return;

      const bounds = new LngLatBounds();

      bounds.extend(targetPlan.originCoords);
      bounds.extend(targetPlan.destinationCoords);

      for (const route of targetPlan.routes) {
        for (const coordinate of route.coordinates) {
          bounds.extend(coordinate);
        }
      }

      const isWide = window.innerWidth >= 1024;

      map.fitBounds(bounds, {
        padding: isWide
          ? {
              top: 112,
              bottom: overlayVisible ? 182 : 58,
              left: 78,
              right: 112,
            }
          : {
              top: 96,
              bottom: 56,
              left: 56,
              right: 86,
            },
        duration: 450,
        maxZoom: 5.7,
      });
    },
    [showOverlayComparison]
  );

  useEffect(() => {
    const element = containerRef.current;

    if (!element) return;

    mapReadyRef.current = false;
    setMapReady(false);

    if (!mapboxToken) {
      setMapLoading(false);
      setMapError(
        'Mapbox access token (VITE_MAPBOX_TOKEN) is missing. Configure a valid token to render the map.'
      );
      return;
    }

    setMapLoading(true);
    setMapError(null);

    const styleUrl = `https://api.mapbox.com/styles/v1/mapbox/dark-v11?access_token=${mapboxToken}`;

    let map: MapLibreMap;

    try {
      map = new MapLibreMap({
        container: element,
        transformRequest: (url, resourceType) =>
          transformMapboxRequest(url, resourceType, mapboxToken),
        center: [-97.5, 40.2],
        zoom: 3.8,
        minZoom: 2.8,
        maxZoom: 16,
        attributionControl: { compact: true },
        canvasContextAttributes: {
          preserveDrawingBuffer: true,
        },
      });
    } catch (error) {
      setMapLoading(false);
      setMapError(
        error instanceof Error
          ? `Unable to initialize map renderer: ${error.message}`
          : 'Unable to initialize MapLibre GL JS renderer.'
      );
      return;
    }

    mapRef.current = map;

    const syncProjection = () => {
      setProjectionTick(tick => tick + 1);
    };

    map.on('load', () => {
      mapReadyRef.current = true;
      setMapReady(true);
      setMapLoading(false);
      setMapError(null);
      syncProjection();
    });

    map.on('error', event => {
      const error = event.error as
        | (Error & { status?: number })
        | undefined;

      const status =
        typeof error?.status === 'number'
          ? error.status
          : undefined;

      if (status === 401 || status === 403) {
        mapReadyRef.current = false;
        setMapReady(false);
        setMapLoading(false);
        setMapError(
          `Mapbox rejected the access token (HTTP ${status}). Verify VITE_MAPBOX_TOKEN and its URL restrictions.`
        );
        return;
      }

      if (!mapReadyRef.current) {
        setMapLoading(false);
        setMapError(
          error?.message
            ? `Failed to load Mapbox dark-v11 style: ${error.message}`
            : 'Failed to load the map style. Check your token and network connection.'
        );
      }
    });

    map.on('move', syncProjection);
    map.on('zoom', syncProjection);
    map.on('rotate', syncProjection);
    map.on('pitch', syncProjection);
    map.on('resize', syncProjection);

    map.setStyle(styleUrl, {
      validate: false,
      transformStyle: (_previous, nextStyle) => {
        const styleRecord = nextStyle as unknown as Record<
          string,
          unknown
        >;

        const sanitized = { ...styleRecord };

        if (
          sanitized.projection &&
          typeof sanitized.projection === 'object' &&
          !('type' in sanitized.projection)
        ) {
          sanitized.projection = { type: 'mercator' };
        }

        return sanitized as unknown as StyleSpecification;
      },
    });

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.resize();
            syncProjection();
          })
        : null;

    resizeObserver?.observe(element);

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      mapReadyRef.current = false;
      setMapReady(false);
    };
  }, [mapboxToken, retryNonce]);

  const lastPlanSignatureRef = useRef('');

  useEffect(() => {
    if (!plan) {
      lastPlanSignatureRef.current = '';
      return;
    }

    if (!mapReady) return;

    const signature = [
      plan.query.origin,
      plan.query.destination,
      plan.originCoords.join(','),
      plan.destinationCoords.join(','),
    ].join('|');

    if (signature !== lastPlanSignatureRef.current) {
      lastPlanSignatureRef.current = signature;
      fitMapToPlan(plan);
    }
  }, [plan, mapReady, fitMapToPlan]);

  useEffect(() => {
    if (!plan || !mapReady) return;

    let timer: number | undefined;

    const handleResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(
        () => fitMapToPlan(plan),
        140
      );
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.clearTimeout(timer);
    };
  }, [plan, mapReady, fitMapToPlan]);

  const projectedScene = useMemo(() => {
    const map = mapRef.current;

    if (!map || !mapReady || mapError) return null;

    void projectionTick;

    const projectCoordinate = (coordinate: number[]) =>
      map.project([coordinate[0], coordinate[1]]);

    const unselectedRoutes =
      plan && selectedRoute
        ? plan.routes
            .filter(route => route.id !== selectedRoute.id)
            .map(route => ({
              id: route.id,
              name: route.name,
              path: pointsToSvgPath(
                route.coordinates.map(projectCoordinate)
              ),
            }))
        : [];

    const selectedFullPath = selectedRoute
      ? pointsToSvgPath(
          selectedRoute.coordinates.map(projectCoordinate)
        )
      : '';

    const selectedSegments = selectedRoute
      ? selectedRoute.segments.map((segment, index) => ({
          id: `${selectedRoute.id}-seg-${index}`,
          color: segment.risk
            ? RISK_META[segment.risk].color
            : '#7F91A8',
          path: pointsToSvgPath(
            segment.coordinates.map(projectCoordinate)
          ),
        }))
      : [];

    const originPin = plan
      ? {
          label: plan.query.origin.split(',')[0],
          point: projectCoordinate(plan.originCoords),
        }
      : null;

    const destinationPin = plan
      ? {
          label: plan.query.destination.split(',')[0],
          point: projectCoordinate(plan.destinationCoords),
        }
      : null;

    const checkpoints = selectedRoute
      ? selectedRoute.evaluatedCheckpoints.map(checkpoint => ({
          ...checkpoint,
          point: projectCoordinate(checkpoint.coordinates),
        }))
      : [];

    return {
      unselectedRoutes,
      selectedFullPath,
      selectedSegments,
      originPin,
      destinationPin,
      checkpoints,
    };
  }, [mapReady, mapError, projectionTick, plan, selectedRoute]);

  const handleZoom = (delta: number) => {
    const map = mapRef.current;

    if (!map || !mapReadyRef.current) return;

    map.easeTo({
      zoom: map.getZoom() + delta,
      duration: 220,
    });
  };

  const scrollToTimeline = () => {
    document
      .getElementById('weather-forecast-timeline')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const isSevereRoute =
    selectedRoute !== null &&
    (selectedRoute.safetyStatus === 'Route Closed / Hold' ||
      selectedRoute.safetyStatus === 'Delay Recommended' ||
      selectedRoute.severeRiskMiles > 0);

  const isCautionRoute =
    selectedRoute !== null &&
    !isSevereRoute &&
    (selectedRoute.safetyStatus === 'High-Profile Advisory' ||
      selectedRoute.highRiskMiles > 0);

  const safetyColor = selectedRoute
    ? selectedRoute.safetyStatus === 'Route Closed / Hold'
      ? RISK_META['No Travel'].color
      : isSevereRoute
        ? RISK_META.Severe.color
        : isCautionRoute
          ? RISK_META.High.color
          : RISK_META.Low.color
    : '#36C5D9';

  const displayedWind =
    activeCheckpoint?.windMph === null ||
    activeCheckpoint?.windMph === undefined
      ? '—'
      : formatWind(
          speedUnit === 'kmh'
            ? activeCheckpoint.windMph * 1.60934
            : activeCheckpoint.windMph
        );

  const displayedTemperature =
    activeCheckpoint?.tempF === null ||
    activeCheckpoint?.tempF === undefined
      ? '—'
      : formatTemperature(activeCheckpoint.tempF);

  const displayedVisibility =
    activeCheckpoint?.visibilityMi === null ||
    activeCheckpoint?.visibilityMi === undefined
      ? '—'
      : formatVisibility(activeCheckpoint.visibilityMi);

  return (
    <section
      aria-label="Route intelligence map"
      className="relative w-full"
    >
      <div className="relative w-full h-[460px] sm:h-[540px] lg:h-[clamp(560px,calc(100vh-148px),760px)] overflow-hidden border-b border-white/[0.08] bg-[#0B1422]">

        <div
          ref={containerRef}
          data-testid="mapbox-canvas-container"
          className="absolute inset-0 w-full h-full"
        />

        {projectedScene && (
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none z-[1]"
          >
            {projectedScene.unselectedRoutes.map(route => (
              <g
                key={route.id}
                className="pointer-events-auto cursor-pointer"
              >
                <path
                  d={route.path}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  onClick={() => onSelectRoute(route.id)}
                />

                <path
                  d={route.path}
                  fill="none"
                  stroke="#6B9BFF"
                  strokeWidth={2.4}
                  strokeOpacity={0.62}
                  strokeDasharray="6 5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  onClick={() => onSelectRoute(route.id)}
                />
              </g>
            ))}

            {projectedScene.selectedFullPath && (
              <path
                d={projectedScene.selectedFullPath}
                fill="none"
                stroke={
                  selectedRoute?.isRecommended
                    ? '#36C5D9'
                    : '#6B9BFF'
                }
                strokeWidth={10}
                strokeOpacity={0.24}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {projectedScene.selectedSegments.map(segment => (
              <path
                key={segment.id}
                d={segment.path}
                fill="none"
                stroke={segment.color}
                strokeWidth={4.2}
                strokeOpacity={0.98}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        )}

        {projectedScene && (
          <div className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
            {projectedScene.originPin && (
              <div
                style={{
                  transform: `translate(${projectedScene.originPin.point.x}px, ${projectedScene.originPin.point.y}px) translate(-50%, calc(-100% + 7px))`,
                }}
                className="absolute top-0 left-0 flex flex-col items-center gap-1 select-none"
              >
                <span className="px-2 py-0.5 rounded bg-[#0D1727]/92 border border-[#36C5D9]/50 text-[11px] font-semibold text-[#F3F6FA] whitespace-nowrap shadow-lg">
                  {projectedScene.originPin.label}
                </span>
                <span className="w-3.5 h-3.5 rounded-full bg-[#36C5D9] border-2 border-[#0C1625] shadow-[0_0_12px_rgba(54,197,217,0.85)]" />
              </div>
            )}

            {projectedScene.destinationPin && (
              <div
                style={{
                  transform: `translate(${projectedScene.destinationPin.point.x}px, ${projectedScene.destinationPin.point.y}px) translate(-50%, calc(-100% + 7px))`,
                }}
                className="absolute top-0 left-0 flex flex-col items-center gap-1 select-none"
              >
                <span className="px-2 py-0.5 rounded bg-[#0D1727]/92 border border-white/25 text-[11px] font-semibold text-[#F3F6FA] whitespace-nowrap shadow-lg">
                  {projectedScene.destinationPin.label}
                </span>
                <span className="w-3.5 h-3.5 rounded-sm bg-[#F3F6FA] border-2 border-[#36C5D9] shadow-lg" />
              </div>
            )}

            {projectedScene.checkpoints.map(checkpoint => {
              const weatherAvailable =
                checkpoint.weatherAvailable !== false &&
                checkpoint.risk !== null;

              const riskColor = weatherAvailable
                ? RISK_META[checkpoint.risk!].color
                : '#7F91A8';

              const isSelected =
                checkpoint.id === selectedCheckpointId;

              return (
                <button
                  key={checkpoint.id}
                  type="button"
                  onClick={() =>
                    onSelectCheckpoint(
                      isSelected ? null : checkpoint.id
                    )
                  }
                  aria-label={
                    weatherAvailable
                      ? `Inspect checkpoint ${checkpoint.name} (${checkpoint.risk} risk)`
                      : `Inspect checkpoint ${checkpoint.name} (weather unavailable)`
                  }
                  style={{
                    transform: `translate(${checkpoint.point.x}px, ${checkpoint.point.y}px) translate(-50%, -50%) scale(${isSelected ? 1.24 : 1})`,
                    backgroundColor: '#0D1727',
                    border: `2.5px solid ${riskColor}`,
                    boxShadow: isSelected
                      ? '0 0 0 4px rgba(54, 197, 217, 0.35), 0 4px 12px rgba(0,0,0,0.6)'
                      : '0 2px 8px rgba(0,0,0,0.55)',
                  }}
                  className="pointer-events-auto absolute top-0 left-0 flex items-center justify-center w-6 h-6 rounded-full cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#36C5D9]"
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: riskColor }}
                  />
                </button>
              );
            })}
          </div>
        )}

        <div className="absolute top-3 left-3 sm:left-5 z-10 max-w-[calc(100%-84px)] flex flex-col items-start gap-2 pointer-events-none">
          <div className="pointer-events-auto bg-[#0B1524]/78 backdrop-blur-md rounded px-3 py-1.5 border border-white/[0.06]">
            <RiskLegend compact />
          </div>

          {selectedRoute && (
            <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#0B1524]/82 backdrop-blur-md rounded px-3 py-1.5 border border-white/[0.07]">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: safetyColor }}
              >
                {isSevereRoute ? (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                ) : isCautionRoute ? (
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                )}

                <span>{selectedRoute.safetyStatus}</span>
              </span>

              <span className="text-[11px] text-[#9AAABD] font-mono-tabular">
                {selectedRoute.severeRiskMiles > 0
                  ? `${formatMileage(selectedRoute.severeRiskMiles)} mi severe · ${formatMileage(selectedRoute.highRiskMiles)} mi high`
                  : selectedRoute.highRiskMiles > 0
                    ? `${formatMileage(selectedRoute.highRiskMiles)} mi high-risk corridor`
                    : `${selectedRoute.name} · Low hazard exposure`}
              </span>

              <button
                type="button"
                onClick={scrollToTimeline}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-mono-tabular font-medium text-[#36C5D9] hover:text-[#5CE0F2] transition-colors cursor-pointer"
              >
                <span>+{forecastHour}h Forecast</span>
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <div className="absolute top-3 right-3 sm:right-5 z-10 flex flex-col gap-1.5">
          <div className="flex flex-col bg-[#0B1524]/82 backdrop-blur-md border border-white/[0.08] rounded overflow-hidden divide-y divide-white/[0.07]">
            <button
              type="button"
              onClick={() => handleZoom(0.75)}
              disabled={!mapReady}
              aria-label="Zoom in map"
              className="w-8 h-8 flex items-center justify-center text-[#CBD6E4] hover:text-[#36C5D9] hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => handleZoom(-0.75)}
              disabled={!mapReady}
              aria-label="Zoom out map"
              className="w-8 h-8 flex items-center justify-center text-[#CBD6E4] hover:text-[#36C5D9] hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            {plan && (
              <button
                type="button"
                onClick={() => fitMapToPlan(plan)}
                disabled={!mapReady}
                title="Recenter corridor"
                aria-label="Recenter map to route corridor"
                className="w-8 h-8 flex items-center justify-center text-[#CBD6E4] hover:text-[#36C5D9] hover:bg-white/[0.05] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <LocateFixed className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {plan && (
            <button
              type="button"
              onClick={() => {
                const next = !showOverlayComparison;
                setShowOverlayComparison(next);
                fitMapToPlan(plan, next);
              }}
              title={
                showOverlayComparison
                  ? 'Dock comparison below map'
                  : 'Show route overlay'
              }
              aria-label={
                showOverlayComparison
                  ? 'Collapse floating route comparison'
                  : 'Expand floating route comparison'
              }
              className="hidden lg:flex w-8 h-8 items-center justify-center bg-[#0B1524]/82 backdrop-blur-md border border-white/[0.08] rounded text-[#CBD6E4] hover:text-[#36C5D9] transition-colors cursor-pointer"
            >
              {showOverlayComparison ? (
                <PanelBottomClose className="w-3.5 h-3.5" />
              ) : (
                <PanelBottomOpen className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>

        {activeCheckpoint && (
          <div
            role="dialog"
            aria-label={`Checkpoint details for ${activeCheckpoint.name}`}
            className="fixed bottom-16 left-3 right-3 sm:absolute sm:bottom-auto sm:top-16 sm:left-auto sm:right-16 z-30 sm:w-[310px] bg-[#0F1C2F]/95 backdrop-blur-md border border-white/[0.14] rounded-md p-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono-tabular text-[#36C5D9]">
                  Mile {formatMileage(activeCheckpoint.mileage)} · {activeCheckpoint.highway}
                </p>

                <h3 className="font-display text-sm font-semibold text-[#F3F6FA] mt-0.5">
                  {activeCheckpoint.name}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => onSelectCheckpoint(null)}
                aria-label="Close checkpoint popup"
                className="p-1 rounded text-[#7F91A8] hover:text-[#F3F6FA] hover:bg-white/[0.06] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-xs pb-2.5 border-b border-white/[0.08]">
              <span className="text-[#9AAABD]">
                ETA:{' '}
                <span className="font-mono-tabular text-[#F3F6FA]">
                  {activeCheckpoint.etaLabel}
                </span>
              </span>

              {activeWeatherAvailable && activeCheckpoint.risk !== null ? (
                <RiskLabel
                  risk={activeCheckpoint.risk}
                  compact
                />
              ) : (
                <span className="text-xs text-[#9AAABD]">
                  Weather unavailable
                </span>
              )}
            </div>

            {!activeWeatherAvailable && (
              <div className="mt-3 rounded border border-[#7F91A8]/30 bg-[#7F91A8]/[0.08] px-3 py-2">
                <p className="text-xs text-[#CBD6E4]">
                  Weather data is unavailable for this checkpoint.
                  Its safety risk cannot be verified.
                </p>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#9AAABD]">
                  <Wind className="w-3 h-3 text-[#36C5D9]" />
                  Wind
                </span>

                <span className="font-mono-tabular text-[#F3F6FA]">
                  {activeWeatherAvailable
                    ? `${displayedWind} ${speedUnit}`
                    : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#9AAABD]">
                  <Thermometer className="w-3 h-3 text-[#6B9BFF]" />
                  Temp
                </span>

                <span className="font-mono-tabular text-[#F3F6FA]">
                  {activeWeatherAvailable
                    ? displayedTemperature
                    : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#9AAABD]">
                  <CloudRain className="w-3 h-3 text-[#6B9BFF]" />
                  Rain
                </span>

                <span className="font-mono-tabular text-[#F3F6FA]">
                  {activeWeatherAvailable
                    ? `${formatPrecipitation(activeCheckpoint.rainInHr)} in/h`
                    : '—'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1 text-[#9AAABD]">
                  <Snowflake className="w-3 h-3 text-[#36C5D9]" />
                  Snow
                </span>

                <span className="font-mono-tabular text-[#F3F6FA]">
                  {activeWeatherAvailable
                    ? `${formatPrecipitation(activeCheckpoint.snowInHr)} in/h`
                    : '—'}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-2 text-[11.5px]">
              <span className="inline-flex items-center gap-1 text-[#9AAABD] shrink-0">
                <Eye className="w-3 h-3" />
                {activeWeatherAvailable ? displayedVisibility : '—'}
              </span>

              <span
                className="text-right text-[#CBD6E4] truncate"
                title={activeCheckpoint.advisoryNote}
              >
                {activeCheckpoint.advisoryNote}
              </span>
            </div>
          </div>
        )}

        {mapLoading && !isLoading && !mapError && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none absolute inset-x-4 top-28 bottom-4 ${
              plan && showOverlayComparison
                ? 'lg:bottom-36'
                : 'lg:bottom-4'
            } z-[9] flex flex-col items-center justify-center gap-2`}
          >
            <div className="w-6 h-6 rounded-full border-2 border-[#36C5D9]/25 border-t-[#36C5D9] animate-spin" />

            <span className="text-xs font-medium text-[#CBD6E4]">
              Loading Mapbox dark-v11 road map...
            </span>
          </div>
        )}

        {mapError && !isLoading && (
          <div
            role="alert"
            className={`absolute inset-x-4 top-28 sm:top-24 bottom-4 ${
              plan && showOverlayComparison
                ? 'lg:bottom-36'
                : 'lg:bottom-4'
            } z-[9] flex items-center justify-center pointer-events-none`}
          >
            <div className="pointer-events-auto max-w-md w-full bg-[#0F1C2F]/92 backdrop-blur-md border border-[#E05260]/40 rounded-md px-5 py-4 text-center shadow-2xl">
              <div className="mx-auto w-9 h-9 rounded-full bg-[#E05260]/15 border border-[#E05260]/35 flex items-center justify-center text-[#E05260]">
                <MapPinOff className="w-4 h-4" />
              </div>

              <h2 className="mt-2.5 font-display text-sm font-semibold text-[#F3F6FA]">
                Map Tile Layer Unavailable
              </h2>

              <p className="mt-1 text-xs leading-relaxed text-[#9AAABD]">
                {mapError}
              </p>

              {mapboxToken && (
                <button
                  type="button"
                  onClick={() => setRetryNonce(nonce => nonce + 1)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#36C5D9]/15 hover:bg-[#36C5D9]/25 border border-[#36C5D9]/40 text-xs font-semibold text-[#36C5D9] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Map</span>
                </button>
              )}
            </div>
          </div>
        )}

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-20 bg-[#0C1625]/75 backdrop-blur-xs flex flex-col items-center justify-center gap-2.5"
          >
            <div className="w-7 h-7 rounded-full border-2 border-[#36C5D9]/25 border-t-[#36C5D9] animate-spin" />

            <p className="font-display text-sm font-medium text-[#F3F6FA]">
              Evaluating corridor weather and crosswind risk...
            </p>

            <p className="text-xs text-[#9AAABD]">
              Evaluating available freight route alternatives
            </p>
          </div>
        )}

        {!plan && !isLoading && !mapError && (
          <div className="absolute inset-0 z-10 bg-[#0C1625]/65 backdrop-blur-[2px] flex flex-col items-center justify-center text-center px-6">
            <h2 className="font-display text-lg font-semibold text-[#F3F6FA]">
              No active freight corridor selected
            </h2>

            <p className="mt-1.5 max-w-md text-xs sm:text-sm text-[#9AAABD]">
              Enter an origin, destination, departure window, and load
              weight above to evaluate weather-aware route alternatives.
            </p>

            <button
              type="button"
              onClick={onLoadSampleCorridor}
              className="mt-4 px-4 py-2 rounded-md bg-[#36C5D9] hover:bg-[#4AD1E3] text-[#0B1422] font-display text-xs font-semibold transition-colors cursor-pointer"
            >
              Load Chicago → Denver Corridor
            </button>
          </div>
        )}

        {plan && showOverlayComparison && (
          <div className="hidden lg:block absolute inset-x-0 bottom-0 z-10">
            <RouteComparisonStrip
              routes={plan.routes}
              selectedRouteId={selectedRouteId}
              onSelectRoute={onSelectRoute}
              variant="overlay"
              isMockData={plan.isMockDemonstration}
            />
          </div>
        )}
      </div>

      {plan && (
        <div className={showOverlayComparison ? 'lg:hidden' : 'block'}>
          <RouteComparisonStrip
            routes={plan.routes}
            selectedRouteId={selectedRouteId}
            onSelectRoute={onSelectRoute}
            variant="inline"
            isMockData={plan.isMockDemonstration}
          />
        </div>
      )}
    </section>
  );
};
