
import React from 'react';
import { MapPin } from 'lucide-react';
import { RiskLabel } from './RiskLabel';
import type { EvaluatedCheckpoint } from '../types/route';

interface CheckpointTableProps {
  checkpoints: EvaluatedCheckpoint[];
  routeName: string;
  selectedCheckpointId: string | null;
  onSelectCheckpoint: (id: string | null) => void;
  speedUnit: 'mph' | 'kmh';
}

export const CheckpointTable: React.FC<CheckpointTableProps> = ({
  checkpoints,
  routeName,
  selectedCheckpointId,
  onSelectCheckpoint,
  speedUnit,
}) => {
  const convertSpeed = (mph: number | null) =>
    mph === null
      ? '—'
      : speedUnit === 'kmh'
        ? Math.round(mph * 1.60934)
        : mph;

  const formatWeather = (value: number | null) =>
    value === null ? '—' : value.toFixed(2);

  return (
    <section
      aria-label="Checkpoint weather intelligence"
      className="px-4 sm:px-6 lg:px-8 pt-7 pb-24 md:pb-12 border-t border-white/[0.08]"
    >
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="font-display text-base sm:text-[17px] font-semibold text-[#F3F6FA]">
            Checkpoint Intelligence
          </h2>
          <p className="mt-0.5 text-xs text-[#9AAABD]">
            Click any waypoint along{' '}
            <span className="text-[#F3F6FA]">{routeName}</span> to inspect
            it on the map
          </p>
        </div>

        <span className="font-mono-tabular text-xs text-[#7F91A8]">
          {checkpoints.length} waypoints monitored
        </span>
      </div>

      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/[0.1] text-[11px] font-medium text-[#7F91A8]">
              <th className="py-2.5 pr-4 font-medium">Checkpoint</th>
              <th className="py-2.5 px-4 font-medium text-right">Mileage</th>
              <th className="py-2.5 px-4 font-medium">Est. Arrival</th>
              <th className="py-2.5 px-4 font-medium text-right">Wind</th>
              <th className="py-2.5 px-4 font-medium text-right">Rain</th>
              <th className="py-2.5 px-4 font-medium text-right">Snow</th>
              <th className="py-2.5 pl-4 font-medium">Risk Classification</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.06] text-[13px]">
            {checkpoints.map((cp) => {
              const isSelected = cp.id === selectedCheckpointId;
              const weatherAvailable =
                cp.weatherAvailable !== false && cp.risk !== null;

              return (
                <tr
                  key={cp.id}
                  onClick={() =>
                    onSelectCheckpoint(isSelected ? null : cp.id)
                  }
                  className={`transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#36C5D9]/[0.09]'
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <MapPin
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected
                            ? 'text-[#36C5D9]'
                            : 'text-[#5F728A]'
                        }`}
                      />
                      <div>
                        <span className="font-medium text-[#F3F6FA]">
                          {cp.name}
                        </span>
                        <span className="ml-2 text-xs text-[#7F91A8]">
                          {cp.highway}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono-tabular text-right text-[#CBD6E4]">
                    {cp.mileage.toLocaleString()} mi
                  </td>

                  <td className="py-3 px-4 font-mono-tabular text-[#CBD6E4] whitespace-nowrap">
                    {cp.etaLabel}
                  </td>

                  <td className="py-3 px-4 font-mono-tabular text-right text-[#F3F6FA]">
                    {weatherAvailable
                      ? `${convertSpeed(cp.windMph)} ${speedUnit}`
                      : '—'}
                  </td>

                  <td className="py-3 px-4 font-mono-tabular text-right text-[#CBD6E4]">
                    {weatherAvailable
                      ? `${formatWeather(cp.rainInHr)} in/h`
                      : '—'}
                  </td>

                  <td className="py-3 px-4 font-mono-tabular text-right text-[#CBD6E4]">
                    {weatherAvailable
                      ? `${formatWeather(cp.snowInHr)} in/h`
                      : '—'}
                  </td>

                  <td className="py-3 pl-4">
                    <div className="flex items-center justify-between gap-4">
                      {cp.weatherAvailable !== false && cp.risk !== null ? (
                        <RiskLabel risk={cp.risk} />
                      ) : (
                        <span className="text-xs text-[#9AAABD]">
                          Unavailable
                        </span>
                      )}

                      <span className="hidden xl:inline text-xs text-[#7F91A8] truncate max-w-[240px]">
                        {cp.advisoryNote}
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="md:hidden divide-y divide-white/[0.08] border-t border-white/[0.08]">
        {checkpoints.map((cp) => {
          const isSelected = cp.id === selectedCheckpointId;
          const weatherAvailable =
            cp.weatherAvailable !== false && cp.risk !== null;

          return (
            <button
              key={cp.id}
              type="button"
              onClick={() =>
                onSelectCheckpoint(isSelected ? null : cp.id)
              }
              className={`w-full text-left py-3.5 px-1 transition-colors cursor-pointer ${
                isSelected ? 'bg-[#36C5D9]/[0.08]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[#F3F6FA]">
                    {cp.name}
                  </p>
                  <p className="text-xs text-[#9AAABD] font-mono-tabular mt-0.5">
                    Mile {cp.mileage} · {cp.etaLabel}
                  </p>
                </div>

                {cp.weatherAvailable !== false && cp.risk !== null ? (
                  <RiskLabel risk={cp.risk} compact />
                ) : (
                  <span className="text-xs text-[#9AAABD]">
                    Unavailable
                  </span>
                )}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs font-mono-tabular text-[#CBD6E4]">
                <span>
                  Wind:{' '}
                  {weatherAvailable
                    ? `${convertSpeed(cp.windMph)} ${speedUnit}`
                    : '—'}
                </span>
                <span>
                  Rain:{' '}
                  {weatherAvailable
                    ? formatWeather(cp.rainInHr)
                    : '—'}
                </span>
                <span>
                  Snow:{' '}
                  {weatherAvailable
                    ? formatWeather(cp.snowInHr)
                    : '—'}
                </span>
              </div>

              {!weatherAvailable && (
                <p className="mt-2 text-xs text-[#9AAABD]">
                  Weather data unavailable. Safety cannot be verified.
                </p>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};
