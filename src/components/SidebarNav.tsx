import React from 'react';
import {
  Bookmark,
  Compass,
  LayoutDashboard,
  Route as RouteIcon,
  Settings,
} from 'lucide-react';
import type { NavSection } from '../types/routing';

interface SidebarNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  savedCount: number;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'plan', label: 'Plan Route', icon: RouteIcon },
  { id: 'saved', label: 'Saved Routes', icon: Bookmark },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeSection,
  onSelectSection,
  savedCount,
}) => {
  return (
    <>
      {/* Desktop / Tablet Slim Navigation Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex flex-col justify-between w-[68px] lg:w-[192px] shrink-0 bg-[#0D1626] border-r border-white/[0.08] select-none"
      >
        <div>
          {/* Brand Logo */}
          <div className="h-[68px] flex items-center gap-2.5 px-4 lg:px-5 border-b border-white/[0.06]">
            <div className="w-8 h-8 rounded-md bg-[#36C5D9]/15 border border-[#36C5D9]/35 flex items-center justify-center shrink-0">
              <Compass className="w-4 h-4 text-[#36C5D9]" />
            </div>
            <div className="hidden lg:block min-w-0">
              <span className="font-display text-[15px] font-semibold tracking-tight text-[#F3F6FA] whitespace-nowrap">
                WeatherRoute
              </span>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="py-5 px-2.5 lg:px-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  className={`group relative w-full flex items-center justify-center lg:justify-between gap-2.5 px-2.5 lg:px-3 py-2.5 rounded-md text-[13.5px] font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#18263A] text-[#F3F6FA]'
                      : 'text-[#9AAABD] hover:text-[#F3F6FA] hover:bg-white/[0.04]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-2 bottom-2 w-[2px] rounded-r transition-opacity duration-150 ${
                      isActive ? 'bg-[#36C5D9] opacity-100' : 'opacity-0'
                    }`}
                  />
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                        isActive ? 'text-[#36C5D9]' : 'text-[#7F91A8] group-hover:text-[#F3F6FA]'
                      }`}
                    />
                    <span className="hidden lg:inline truncate">{item.label}</span>
                  </span>
                  {item.id === 'saved' && (
                    <span className="hidden lg:inline font-mono-tabular text-[11px] text-[#9AAABD]">
                      {savedCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet Corridor Data Mode Note */}
        <div className="hidden lg:block px-5 py-4 border-t border-white/[0.06]">
          <p className="text-[11px] leading-relaxed text-[#7F91A8]">
            Demo telemetry · Simulated NOAA &amp; DOT corridor feeds
          </p>
        </div>
      </aside>

      {/* Mobile Compact Bottom Navigation Bar (<= 60px, well under 15% mobile height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 h-[56px] bg-[#0D1626]/95 backdrop-blur-md border-t border-white/[0.1] grid grid-cols-4"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive ? 'text-[#36C5D9]' : 'text-[#9AAABD]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{item.label.replace(' Routes', '')}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
