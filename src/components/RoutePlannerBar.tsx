import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowRightLeft,
  Loader2,
  MapPin,
  Navigation,
  Scale,
  X,
} from 'lucide-react';
import type { RouteQuery } from '../types/routing';

interface RoutePlannerBarProps {
  query: RouteQuery;
  onChange: (updated: RouteQuery) => void;
  onSubmit: () => void;
  onReset: () => void;
  isLoading: boolean;
  validationError: string | null;
  apiError?: string | null;
  onDismissApiError?: () => void;
  hasActivePlan: boolean;
}

const LOCATION_GROUPS = [
  {
    region: 'Northeast',
    locations: [
      'New York, NY',
      'Boston, MA',
      'Philadelphia, PA',
      'Newark, NJ',
      'Pittsburgh, PA',
      'Buffalo, NY',
    ],
  },
  {
    region: 'Southeast',
    locations: [
      'Atlanta, GA',
      'Miami, FL',
      'Orlando, FL',
      'Charlotte, NC',
      'Nashville, TN',
      'Jacksonville, FL',
      'Memphis, TN',
    ],
  },
  {
    region: 'Midwest',
    locations: [
      'Chicago, IL',
      'Detroit, MI',
      'Indianapolis, IN',
      'Columbus, OH',
      'Cleveland, OH',
      'Minneapolis, MN',
      'St. Louis, MO',
      'Kansas City, MO',
      'Omaha, NE',
      'Des Moines, IA',
      'Fargo, ND',
    ],
  },
  {
    region: 'South Central',
    locations: [
      'Dallas, TX',
      'Houston, TX',
      'Austin, TX',
      'San Antonio, TX',
      'Oklahoma City, OK',
      'New Orleans, LA',
    ],
  },
  {
    region: 'Mountain',
    locations: [
      'Denver, CO',
      'Salt Lake City, UT',
      'Phoenix, AZ',
      'Albuquerque, NM',
      'Las Vegas, NV',
      'Cheyenne, WY',
      'Boise, ID',
    ],
  },
  {
    region: 'West Coast',
    locations: [
      'Los Angeles, CA',
      'San Francisco, CA',
      'San Diego, CA',
      'Sacramento, CA',
      'Seattle, WA',
      'Portland, OR',
      'Spokane, WA',
    ],
  },
] as const;

interface LocationAutocompleteProps {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  excludedValue: string;
  onChange: (value: string) => void;
}

const LocationAutocomplete: React.FC<LocationAutocompleteProps> = ({
  id,
  label,
  value,
  placeholder,
  excludedValue,
  onChange,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const options = LOCATION_GROUPS.map(({ region, locations }) => ({
    region,
    locations: locations.filter(
      (location) =>
        location.toLowerCase().includes(value.trim().toLowerCase()) &&
        location.toLowerCase() !== excludedValue.trim().toLowerCase()
    ),
  })).filter(({ locations }) => locations.length > 0);
  const flatOptions = options.flatMap(({ locations }) => locations);
  const listId = `${id}-suggestions`;

  React.useEffect(() => {
    setActiveIndex(-1);
  }, [value, excludedValue]);

  const selectLocation = (location: string) => {
    onChange(location);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsOpen(true);
      if (flatOptions.length) {
        setActiveIndex((index) => (index + 1) % flatOptions.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) =>
        index <= 0 ? flatOptions.length - 1 : index - 1
      );
    } else if (event.key === 'Enter' && isOpen && activeIndex >= 0) {
      event.preventDefault();
      const location = flatOptions[activeIndex];
      if (location) selectLocation(location);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div className="relative min-w-0 flex-1">
      <div className="flex items-center gap-1">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={
            activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined
          }
          autoComplete="off"
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setActiveIndex(-1);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full min-w-0 bg-transparent text-sm font-medium text-[#F3F6FA] placeholder-[#5F728A] focus:outline-none focus:text-[#36C5D9] transition-colors"
        />
        {value && (
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange('');
              setActiveIndex(-1);
              setIsOpen(true);
            }}
            aria-label={`Clear ${label.toLowerCase()}`}
            title={`Clear ${label.toLowerCase()}`}
            className="p-1 rounded text-[#7F91A8] hover:text-[#F3F6FA] hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          id={listId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute left-0 top-full z-50 mt-2 max-h-72 w-[min(22rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-white/[0.1] bg-[#142238]/[0.98] py-2 shadow-[0_16px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl"
        >
          {options.length ? (
            options.map(({ region, locations }) => (
              <div key={region}>
                <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7F91A8]">
                  {region}
                </div>
                {locations.map((location) => {
                  const optionIndex = flatOptions.indexOf(location);
                  return (
                    <button
                      key={location}
                      id={`${id}-option-${optionIndex}`}
                      type="button"
                      role="option"
                      aria-selected={activeIndex === optionIndex}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActiveIndex(optionIndex)}
                      onClick={() => selectLocation(location)}
                      className={`block w-full px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        activeIndex === optionIndex
                          ? 'bg-[#36C5D9]/[0.14] text-[#36C5D9]'
                          : 'text-[#DCE5EF] hover:bg-white/[0.06]'
                      }`}
                    >
                      {location}
                    </button>
                  );
                })}
              </div>
            ))
          ) : (
            <p className="px-3 py-3 text-xs text-[#9AAABD]">
              No matches. Keep typing to use a custom location.
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export const RoutePlannerBar: React.FC<RoutePlannerBarProps> = ({
  query,
  onChange,
  onSubmit,
  onReset,
  isLoading,
  validationError,
  apiError,
  onDismissApiError,
  hasActivePlan,
}) => {
  const handleSwap = () => {
    onChange({
      ...query,
      origin: query.destination,
      destination: query.origin,
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <section
      aria-label="Route planning controls"
      className="bg-[#121F32]/75 border-b border-white/[0.08] px-4 sm:px-6 lg:px-8"
    >
      <form onSubmit={handleFormSubmit} noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-center gap-x-0 gap-y-0 divide-y sm:divide-y-0 lg:divide-x divide-white/[0.07]">
          {/* Origin */}
          <div className="lg:flex-[2] lg:min-w-[168px] py-3 lg:pr-4 flex flex-col justify-center border-b-2 border-transparent focus-within:border-[#36C5D9]/80 transition-colors">
            <label
              htmlFor="route-origin"
              className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#7F91A8] mb-1"
            >
              <MapPin className="w-3 h-3 text-[#36C5D9]" />
              <span>Origin</span>
            </label>
            <div className="flex items-center gap-2">
              <LocationAutocomplete
                id="route-origin"
                label="Origin"
                value={query.origin}
                excludedValue={query.destination}
                onChange={(origin) => onChange({ ...query, origin })}
                placeholder="e.g. Chicago, IL"
              />
              <button
                type="button"
                onClick={handleSwap}
                title="Swap origin and destination"
                aria-label="Swap origin and destination"
                className="p-1 rounded text-[#7F91A8] hover:text-[#36C5D9] hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Destination */}
          <div className="lg:flex-[2] lg:min-w-[168px] py-3 sm:pl-4 lg:px-4 flex flex-col justify-center sm:border-l sm:border-white/[0.07] lg:border-l-0 border-b-2 border-transparent focus-within:border-[#36C5D9]/80 transition-colors">
            <label
              htmlFor="route-destination"
              className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#7F91A8] mb-1"
            >
              <Navigation className="w-3 h-3 text-[#6B9BFF]" />
              <span>Destination</span>
            </label>
            <LocationAutocomplete
              id="route-destination"
              label="Destination"
              value={query.destination}
              excludedValue={query.origin}
              onChange={(destination) => onChange({ ...query, destination })}
              placeholder="e.g. Denver, CO"
            />
          </div>

          {/* Departure Date */}
          <div className="lg:flex-[1.35] lg:min-w-[144px] py-3 lg:px-4 flex flex-col justify-center sm:border-t sm:border-white/[0.07] lg:border-t-0 border-b-2 border-transparent focus-within:border-[#36C5D9]/80 transition-colors">
            <label
              htmlFor="route-date"
              className="text-[11px] font-medium tracking-wide text-[#7F91A8] mb-1 whitespace-nowrap"
            >
              Departure Date
            </label>
            <input
              id="route-date"
              type="date"
              value={query.departureDate}
              onChange={(e) => onChange({ ...query, departureDate: e.target.value })}
              className="w-full min-w-0 bg-transparent font-mono-tabular text-[13px] font-medium text-[#F3F6FA] focus:outline-none focus:text-[#36C5D9] transition-colors"
            />
          </div>

          {/* Departure Time */}
          <div className="lg:flex-[1.15] lg:min-w-[128px] py-3 sm:pl-4 lg:px-4 flex flex-col justify-center sm:border-t sm:border-l sm:border-white/[0.07] lg:border-t-0 lg:border-l-0 border-b-2 border-transparent focus-within:border-[#36C5D9]/80 transition-colors">
            <label
              htmlFor="route-time"
              className="text-[11px] font-medium tracking-wide text-[#7F91A8] mb-1 whitespace-nowrap"
            >
              Departure Time
            </label>
            <input
              id="route-time"
              type="time"
              value={query.departureTime}
              onChange={(e) => onChange({ ...query, departureTime: e.target.value })}
              className="w-full min-w-0 bg-transparent font-mono-tabular text-[13px] font-medium text-[#F3F6FA] focus:outline-none focus:text-[#36C5D9] transition-colors"
            />
          </div>

          {/* Truck Load Weight */}
          <div className="lg:flex-1 lg:min-w-[112px] py-3 lg:px-4 flex flex-col justify-center sm:border-t sm:border-white/[0.07] lg:border-t-0 border-b-2 border-transparent focus-within:border-[#36C5D9]/80 transition-colors">
            <label
              htmlFor="route-weight"
              className="flex items-center gap-1 text-[11px] font-medium tracking-wide text-[#7F91A8] mb-1 whitespace-nowrap"
            >
              <Scale className="w-3 h-3 text-[#7F91A8]" />
              <span>Load (lbs)</span>
            </label>
            <input
              id="route-weight"
              type="number"
              min={5000}
              max={120000}
              step={500}
              value={Number.isNaN(query.loadWeightLbs) ? '' : query.loadWeightLbs}
              onChange={(e) =>
                onChange({
                  ...query,
                  loadWeightLbs: e.target.value === '' ? NaN : Number(e.target.value),
                })
              }
              className="w-full min-w-0 bg-transparent font-mono-tabular text-[13px] font-medium text-[#F3F6FA] focus:outline-none focus:text-[#36C5D9] transition-colors"
            />
          </div>

          {/* Primary Action */}
          <div className="lg:shrink-0 py-3 sm:pl-4 lg:pl-5 lg:pr-0 flex items-center justify-end gap-3 sm:border-t sm:border-l sm:border-white/[0.07] lg:border-t-0 lg:border-l-0">
            {hasActivePlan && (
              <button
                type="button"
                onClick={onReset}
                className="px-2 py-2 text-xs font-medium text-[#7F91A8] hover:text-[#F3F6FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 sm:flex-initial sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#36C5D9] hover:bg-[#4FD3E5] active:bg-[#2DB3C7] disabled:opacity-70 text-[#08121E] font-display text-[13.5px] font-semibold tracking-tight transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_0_20px_rgba(54,197,217,0.3)] hover:shadow-[0_0_24px_rgba(54,197,217,0.45)]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <span>Find Best Route</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

      </form>

      {/* Inline Validation / Error Banner */}
      {(validationError || apiError) && (
        <div
          role="alert"
          className="pb-3 flex items-center justify-between gap-3 text-xs font-medium text-[#E05260]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{validationError ?? apiError}</span>
          </div>
          {!validationError && apiError && onDismissApiError && (
            <button
              type="button"
              onClick={onDismissApiError}
              className="text-[11px] text-[#9AAABD] hover:text-[#F3F6FA] shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </section>
  );
};
