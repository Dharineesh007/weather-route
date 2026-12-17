
import React from 'react';
import { CheckCircle2, ShieldAlert, AlertTriangle } from 'lucide-react';
import { RiskLabel } from './RiskLabel';
import { RISK_META } from '../utils/routingEngine';
import {
  formatMileage,
  formatDistance,
} from '../utils/formatters';
import type { EvaluatedRoute } from '../types/routing';

interface RouteComparisonStripProps {
  routes: EvaluatedRoute[];
  selectedRouteId: string;
  onSelectRoute: (routeId: string) => void;
  variant?: 'overlay' | 'inline';
  isMockData?: boolean;
}

export const RouteComparisonStrip: React.FC<RouteComparisonStripProps> = ({
  routes,
  selectedRouteId,
  onSelectRoute,
  variant = 'inline',
  isMockData = true,
}) => {
  if (routes.length === 0) return null;

  return (
    <div
      role="radiogroup"
      aria-label="Route alternatives comparison"
      className={
        variant === 'overlay'
          ? 'bg-[#0B1422]/90 backdrop-blur-md border-t border-white/[0.1]'
          : 'bg-[#121F32]/85 border-b border-white/[0.08]'
      }
    >
      {isMockData && (
        <div className="px-4 sm:px-5 py-1 border-b border-white/[0.06] flex items-center justify-between text-[10.5px] text-[#7F91A8]">
          <span>Route Alternatives ({routes.length})</span>
          <span className="font-mono-tabular">
            Mock corridor &amp; weather demonstration data
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;

          const isWeatherUnavailable =
            route.safetyStatus === 'Weather Unavailable';

          const isClosureOrSevere =
            route.safetyStatus === 'Route Closed / Hold' ||
            route.safetyStatus === 'Delay Recommended' ||
            route.severeRiskMiles > 0;

          const statusColor = isWeatherUnavailable
            ? '#E9B949'
            : route.safetyStatus === 'Route Closed / Hold'
              ? RISK_META['No Travel'].color
              : route.safetyStatus === 'Delay Recommended'
                ? RISK_META.Severe.color
                : route.safetyStatus === 'High-Profile Advisory'
                  ? RISK_META.High.color
                  : RISK_META[route.averageRisk].color;

          return (
            <button
              key={route.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectRoute(route.id)}
              className={`relative min-w-0 text-left px-4 sm:px-5 py-3 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#36C5D9] ${
                isSelected
                  ? 'bg-[#36C5D9]/[0.11]'
                  : route.isRecommended
                    ? 'bg-[#36C5D9]/[0.04] hover:bg-[#36C5D9]/[0.08]'
                    : 'hover:bg-white/[0.03] bg-transparent'
              }`}
            >
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 h-[2.5px] transition-opacity ${
                  isSelected
                    ? 'bg-[#36C5D9] opacity-100'
                    : route.isRecommended
                      ? 'bg-[#36C5D9]/55 opacity-100'
                      : 'opacity-0'
                }`}
              />

              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="min-w-0 flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`w-2.5 h-2.5 rounded-full border shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[#36C5D9] border-[#36C5D9] shadow-[0_0_8px_rgba(54,197,217,0.7)]'
                        : 'border-[#5F728A] bg-transparent'
                    }`}
                  />

                  <span
                    className={`font-display text-[13px] xl:text-[13.5px] font-semibold truncate ${
                      isSelected || route.isRecommended
                        ? 'text-[#F3F6FA]'
                        : 'text-[#CBD6E4]'
                    }`}
                  >
                    {route.name}
                  </span>
                </div>

                {route.isRecommended ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#36C5D9]/18 text-[11px] font-semibold text-[#36C5D9] whitespace-nowrap shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Recommended</span>
                  </span>
                ) : (
                  <span className="font-mono-tabular text-[11px] text-[#7F91A8] whitespace-nowrap shrink-0">
                    {route.corridorCode}
                  </span>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-4 gap-2 items-end">
                <div className="min-w-0">
                  <span className="block text-[10.5px] text-[#7F91A8] truncate">
                    Travel Time
                  </span>
                  <span className="font-mono-tabular text-[13px] font-semibold text-[#F3F6FA] whitespace-nowrap">
                    {route.travelTimeHours.toFixed(1)} hrs
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="block text-[10.5px] text-[#7F91A8] truncate">
                    Severe Risk
                  </span>
                  <span
                    className={`font-mono-tabular text-[13px] font-semibold whitespace-nowrap ${
                      route.severeRiskMiles > 0
                        ? 'text-[#E05260]'
                        : 'text-[#7F91A8]'
                    }`}
                  >
                    {formatMileage(route.severeRiskMiles)} mi
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="block text-[10.5px] text-[#7F91A8] truncate">
                    High Risk
                  </span>
                  <span
                    className={`font-mono-tabular text-[13px] font-semibold whitespace-nowrap ${
                      route.highRiskMiles > 0
                        ? 'text-[#F28C45]'
                        : 'text-[#7F91A8]'
                    }`}
                  >
                    {formatMileage(route.highRiskMiles)} mi
                  </span>
                </div>

                <div className="min-w-0">
                  <span className="block text-[10.5px] text-[#7F91A8] truncate">
                    Avg Risk
                  </span>
                  <div className="mt-0.5">
                    <RiskLabel risk={route.averageRisk} compact />
                  </div>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-2 min-w-0">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap truncate"
                  style={{ color: statusColor }}
                >
                  {isWeatherUnavailable ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : isClosureOrSevere ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : route.safetyStatus === 'High-Profile Advisory' ? (
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  )}

                  <span className="truncate">{route.safetyStatus}</span>
                </span>

                <span className="font-mono-tabular text-[11px] text-[#7F91A8] whitespace-nowrap shrink-0">
                  {formatDistance(route.distanceMiles)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
