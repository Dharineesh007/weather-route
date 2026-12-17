import React from 'react';
import { RISK_META, RISK_ORDER } from '../utils/routingEngine';
import type { RiskLevel } from '../types/routing';

interface RiskLabelProps {
  risk: RiskLevel;
  showPrefixDot?: boolean;
  compact?: boolean;
}

export const RiskLabel: React.FC<RiskLabelProps> = ({
  risk,
  showPrefixDot = true,
  compact = false,
}) => {
  const meta = RISK_META[risk];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 ${
        compact ? 'text-xs' : 'text-[13px]'
      }`}
      style={{ color: meta.color }}
    >
      {showPrefixDot && (
        <span
          aria-hidden="true"
          className="inline-block w-2 h-2 rounded-[2px] shrink-0"
          style={{ backgroundColor: meta.color }}
        />
      )}
      <span>{risk}</span>
    </span>
  );
};

interface RiskLegendProps {
  compact?: boolean;
  className?: string;
}

export const RiskLegend: React.FC<RiskLegendProps> = ({ compact = false, className = '' }) => {
  return (
    <div
      aria-label="Route weather risk legend"
      className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`}
    >
      <span className="text-[11px] font-medium tracking-wide text-[#9AAABD] whitespace-nowrap">
        Risk Tiers
      </span>
      <span className="hidden sm:inline-block h-3 w-px bg-white/10" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
        {RISK_ORDER.map((level) => {
          const meta = RISK_META[level];
          return (
            <div
              key={level}
              title={meta.shortDesc}
              className="group relative inline-flex items-center gap-1.5 text-xs text-[#F3F6FA]/90 whitespace-nowrap cursor-default"
            >
              <span
                aria-hidden="true"
                className="inline-block w-2.5 h-2.5 rounded-[2px] shrink-0"
                style={{ backgroundColor: meta.color }}
              />
              <span className={compact ? 'text-[11px] text-[#CBD6E4]' : 'text-xs text-[#F3F6FA]'}>
                {level}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
