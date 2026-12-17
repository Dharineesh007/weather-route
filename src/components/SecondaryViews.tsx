import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Bookmark, Check, Search, Sliders, Truck } from 'lucide-react';
import { RiskLabel } from './RiskLabel';
import type {
  RiskLevel,
  RoutingSettings,
  SavedCorridorItem,
  WeatherAdvisory,
} from '../types/routing';

interface OverviewViewProps {
  savedCorridors: SavedCorridorItem[];
  advisories: WeatherAdvisory[];
  onInspectCorridor: (origin: string, destination: string, weightLbs: number) => void;
  onGoToPlanner: () => void;
  apiError?: string | null;
  isLoading?: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  savedCorridors,
  advisories,
  onInspectCorridor,
  onGoToPlanner,
  apiError,
  isLoading = false,
}) => {
  const highAlertCount = savedCorridors.filter(
    (c) => c.currentAlert === 'High' || c.currentAlert === 'Severe' || c.currentAlert === 'No Travel'
  ).length;

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 max-w-[1280px]">
      {apiError && (
        <div
          role="alert"
          className="mb-6 pb-4 border-b border-[#E05260]/30 text-xs font-medium text-[#E05260]"
        >
          {apiError}
        </div>
      )}

      {/* Open Typographic KPI Strip (No Boxed Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-7 border-b border-white/[0.08]">
        <div>
          <span className="text-xs text-[#9AAABD]">Active Monitored Lanes</span>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#F3F6FA]">
            {savedCorridors.length}
          </p>
          <span className="text-xs text-[#7F91A8]">Across 48h forecast horizon</span>
        </div>
        <div>
          <span className="text-xs text-[#9AAABD]">Elevated Risk Lanes</span>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#F28C45]">
            {highAlertCount}
          </p>
          <span className="text-xs text-[#7F91A8]">Crosswind or winter pass advisories</span>
        </div>
        <div>
          <span className="text-xs text-[#9AAABD]">Active Weather Alerts</span>
          <p className="mt-1 font-display text-2xl sm:text-3xl font-semibold font-mono-tabular text-[#E05260]">
            {advisories.length}
          </p>
          <span className="text-xs text-[#7F91A8]">Midwest &amp; Mountain corridors</span>
        </div>
        <div className="flex flex-col justify-between items-start">
          <div>
            <span className="text-xs text-[#9AAABD]">Route Engine</span>
            <p className="mt-1 text-sm font-medium text-[#36C5D9]">
              {isLoading ? 'Loading corridors...' : 'Ready for dispatch evaluation'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToPlanner}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#36C5D9] hover:bg-[#4AD1E3] text-[#0B1422] font-display text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Open Route Planner</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Corridor Watchlist */}
      <div className="mt-8">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#F3F6FA]">
            Priority Freight Corridors
          </h2>
          <span className="text-xs text-[#7F91A8]">Select any corridor to analyze on map</span>
        </div>

        <div className="divide-y divide-white/[0.07] border-t border-white/[0.07]">
          {savedCorridors.length === 0 ? (
            <p className="py-8 text-xs text-[#9AAABD]">
              {isLoading
                ? 'Loading freight corridors from backend...'
                : 'No freight corridors available.'}
            </p>
          ) : (
            savedCorridors.map((lane) => (
              <div
                key={lane.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-display text-sm font-semibold text-[#F3F6FA]">
                      {lane.origin} → {lane.destination}
                    </span>
                    <span className="text-xs text-[#7F91A8] font-mono-tabular">
                      {lane.distanceMiles.toLocaleString()} mi
                    </span>
                    <RiskLabel risk={lane.currentAlert} compact />
                  </div>
                  <p className="mt-1 text-xs text-[#9AAABD]">
                    {lane.label} · Recommended:{' '}
                    <span className="text-[#CBD6E4]">{lane.recommendedCorridor}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onInspectCorridor(lane.origin, lane.destination, lane.defaultWeightLbs)
                  }
                  className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-white/[0.12] hover:border-[#36C5D9]/60 text-xs font-medium text-[#F3F6FA] hover:text-[#36C5D9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Inspect Route</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

interface SavedRoutesViewProps {
  corridors: SavedCorridorItem[];
  onLoadCorridor: (origin: string, destination: string, weightLbs: number) => void;
  apiError?: string | null;
  isLoading?: boolean;
}

export const SavedRoutesView: React.FC<SavedRoutesViewProps> = ({
  corridors,
  onLoadCorridor,
  apiError,
  isLoading = false,
}) => {
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'all' | RiskLevel>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return corridors.filter((item) => {
      const matchesRisk = riskFilter === 'all' || item.currentAlert === riskFilter;
      const matchesQuery =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.origin.toLowerCase().includes(q) ||
        item.destination.toLowerCase().includes(q) ||
        item.recommendedCorridor.toLowerCase().includes(q);
      return matchesRisk && matchesQuery;
    });
  }, [corridors, search, riskFilter]);

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 max-w-[1280px]">
      {apiError && (
        <div
          role="alert"
          className="mb-5 pb-3 border-b border-[#E05260]/30 text-xs font-medium text-[#E05260]"
        >
          {apiError}
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F3F6FA]">Saved Freight Lanes</h2>
          <p className="text-xs text-[#9AAABD] mt-0.5">
            Load recurring dispatch lanes directly into the weather route analyzer
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div className="relative border-b border-white/[0.14] focus-within:border-[#36C5D9] transition-colors">
            <Search className="w-3.5 h-3.5 text-[#7F91A8] absolute left-0 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter city or corridor..."
              aria-label="Filter saved routes"
              className="pl-6 pr-2 py-1.5 bg-transparent text-xs text-[#F3F6FA] placeholder-[#6B7E96] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.08]">
            {(['all', 'Low', 'Moderate', 'High', 'Severe'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setRiskFilter(tier)}
                className={`pb-1.5 -mb-px border-b-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  riskFilter === tier
                    ? 'border-[#36C5D9] text-[#36C5D9]'
                    : 'border-transparent text-[#9AAABD] hover:text-[#F3F6FA]'
                }`}
              >
                {tier === 'all' ? 'All Tiers' : tier}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-16 text-center text-xs text-[#9AAABD]">
          Loading saved corridors from backend...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <Bookmark className="w-7 h-7 text-[#5F728A] mx-auto" />
          <p className="mt-3 font-display text-sm font-medium text-[#F3F6FA]">
            No saved corridors match your filter
          </p>
          <p className="mt-1 text-xs text-[#9AAABD]">
            Clear the search query or select All Tiers to view recurring lanes.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setRiskFilter('all');
            }}
            className="mt-4 px-3.5 py-1.5 rounded-md border border-white/[0.12] text-xs font-medium text-[#36C5D9] hover:bg-white/[0.04] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.07]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-display text-sm font-semibold text-[#F3F6FA]">
                    {item.origin} → {item.destination}
                  </span>
                  <RiskLabel risk={item.currentAlert} compact />
                </div>
                <p className="mt-1 text-xs text-[#9AAABD]">
                  {item.label} · {item.frequency} · Load:{' '}
                  <span className="font-mono-tabular text-[#CBD6E4]">
                    {item.defaultWeightLbs.toLocaleString()} lbs
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-5 shrink-0">
                <div className="text-right hidden sm:block">
                  <span className="block text-[11px] text-[#7F91A8]">Preferred Alignment</span>
                  <span className="text-xs text-[#CBD6E4]">{item.recommendedCorridor}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onLoadCorridor(item.origin, item.destination, item.defaultWeightLbs)
                  }
                  className="px-3.5 py-2 rounded-md bg-[#36C5D9]/15 hover:bg-[#36C5D9]/25 border border-[#36C5D9]/40 text-xs font-semibold text-[#36C5D9] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Load in Planner
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface SettingsViewProps {
  settings: RoutingSettings;
  onUpdateSettings: (updated: RoutingSettings) => void;
  onResetDefaults: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetDefaults,
}) => {
  const [savedToast, setSavedToast] = useState(false);
  const toastTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    return () => window.clearTimeout(toastTimerRef.current);
  }, []);

  const triggerToast = () => {
    setSavedToast(true);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleChange = <K extends keyof RoutingSettings>(
    key: K,
    value: RoutingSettings[K]
  ) => {
    onUpdateSettings({ ...settings, [key]: value });
    triggerToast();
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 max-w-[840px]">
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div>
          <h2 className="font-display text-lg font-semibold text-[#F3F6FA]">
            Truck &amp; Risk Thresholds
          </h2>
          <p className="text-xs text-[#9AAABD] mt-0.5">
            Changes immediately recalculate route safety classifications and recommendations
          </p>
        </div>

        {savedToast && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#36B37E]">
            <Check className="w-3.5 h-3.5" />
            Applied to route model
          </span>
        )}
      </div>

      <div className="divide-y divide-white/[0.08]">
        {/* Tractor Configuration */}
        <div className="py-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-[#F3F6FA]">
              <Truck className="w-4 h-4 text-[#36C5D9]" />
              <span>Tractor &amp; Trailer Profile</span>
            </div>
            <p className="mt-1 text-xs text-[#9AAABD]">
              High-cube trailers apply heightened crosswind sensitivity.
            </p>
          </div>
          <div className="sm:col-span-2 grid grid-cols-2 gap-x-6 gap-y-2 border-t sm:border-t-0 border-white/[0.06] pt-2 sm:pt-0">
            {(
              ['Class 8 Sleeper', 'High-Cube Van', 'Reefer 53ft', 'Flatbed Heavy'] as const
            ).map((cls) => {
              const isSelected = settings.tractorClass === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => handleChange('tractorClass', cls)}
                  className={`py-2 border-b text-left text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#36C5D9] text-[#F3F6FA]'
                      : 'border-white/[0.08] text-[#9AAABD] hover:text-[#F3F6FA]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isSelected ? 'bg-[#36C5D9]' : 'bg-white/20'
                    }`}
                  />
                  <span>{cls}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Weather Threshold Sliders */}
        <div className="py-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-[#F3F6FA]">
              <Sliders className="w-4 h-4 text-[#36C5D9]" />
              <span>Hazard Thresholds</span>
            </div>
            <p className="mt-1 text-xs text-[#9AAABD]">
              Customize wind and snowfall gates for Severe classification.
            </p>
          </div>

          <div className="sm:col-span-2 space-y-5">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="setting-wind-limit" className="text-[#CBD6E4]">
                  Max Crosswind Threshold
                </label>
                <span className="font-mono-tabular text-[#36C5D9] font-medium">
                  {settings.maxCrosswindMph} mph
                </span>
              </div>
              <input
                id="setting-wind-limit"
                type="range"
                min={25}
                max={55}
                value={settings.maxCrosswindMph}
                onChange={(e) => handleChange('maxCrosswindMph', Number(e.target.value))}
                className="wr-slider bg-[#1D2D44]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2">
                <label htmlFor="setting-snow-limit" className="text-[#CBD6E4]">
                  Heavy Snowfall Alert Threshold
                </label>
                <span className="font-mono-tabular text-[#36C5D9] font-medium">
                  {settings.heavySnowThresholdInHr.toFixed(2)} in/hr
                </span>
              </div>
              <input
                id="setting-snow-limit"
                type="range"
                min={0.15}
                max={0.75}
                step={0.05}
                value={settings.heavySnowThresholdInHr}
                onChange={(e) => handleChange('heavySnowThresholdInHr', Number(e.target.value))}
                className="wr-slider bg-[#1D2D44]"
              />
            </div>
          </div>
        </div>

        {/* Routing Behavior & Units */}
        <div className="py-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
          <div>
            <span className="text-sm font-medium text-[#F3F6FA]">Routing &amp; Display</span>
            <p className="mt-1 text-xs text-[#9AAABD]">
              Control recommendation scoring and telemetry units.
            </p>
          </div>
          <div className="sm:col-span-2 space-y-4">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-xs text-[#CBD6E4]">
                Prioritize weather safety over shortest travel time
              </span>
              <input
                type="checkbox"
                checked={settings.prioritizeSafetyOverSpeed}
                onChange={(e) => handleChange('prioritizeSafetyOverSpeed', e.target.checked)}
                className="w-4 h-4 accent-[#36C5D9] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-xs text-[#CBD6E4]">
                Penalize severe high-elevation mountain passes
              </span>
              <input
                type="checkbox"
                checked={settings.avoidHighRiskPasses}
                onChange={(e) => handleChange('avoidHighRiskPasses', e.target.checked)}
                className="w-4 h-4 accent-[#36C5D9] cursor-pointer"
              />
            </label>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-[#CBD6E4]">Wind Speed Display Units</span>
              <div className="flex items-center gap-4 border-b border-white/[0.08]">
                {(['mph', 'kmh'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => handleChange('speedUnit', unit)}
                    className={`pb-1.5 -mb-px border-b-2 text-xs font-mono-tabular cursor-pointer transition-colors ${
                      settings.speedUnit === unit
                        ? 'border-[#36C5D9] text-[#36C5D9] font-semibold'
                        : 'border-transparent text-[#9AAABD] hover:text-[#F3F6FA]'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={() => {
            onResetDefaults();
            triggerToast();
          }}
          className="px-4 py-2 rounded-md border border-white/[0.12] text-xs font-medium text-[#9AAABD] hover:text-[#F3F6FA] hover:border-white/25 transition-colors cursor-pointer"
        >
          Restore Default Thresholds
        </button>
      </div>
    </div>
  );
};
