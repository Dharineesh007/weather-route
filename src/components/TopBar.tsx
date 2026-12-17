import React, { useEffect, useRef, useState } from 'react';
import { Bell, Calendar, Check, ChevronDown, Compass, User } from 'lucide-react';
import { RiskLabel } from './RiskLabel';
import type { NavSection, WeatherAdvisory } from '../types/routing';

interface TopBarProps {
  activeSection: NavSection;
  advisories: WeatherAdvisory[];
  onMarkAdvisoryRead: (id: string) => void;
  onJumpToCorridor: (corridor: string) => void;
  onNavigateSettings: () => void;
}

const SECTION_DESCRIPTIONS: Record<NavSection, string> = {
  overview: 'Fleet weather posture & active freight corridors',
  plan: 'Smarter routes. Safer journeys.',
  saved: 'Recurring freight lanes & scheduled departures',
  settings: 'Tractor profile, wind thresholds & routing preferences',
};

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  advisories,
  onMarkAdvisoryRead,
  onJumpToCorridor,
  onNavigateSettings,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const controlsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!notifOpen && !profileOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen, profileOpen]);

  const unreadCount = advisories.filter((a) => !a.read).length;
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date('2026-12-15T08:00:00'));

  return (
    <header className="relative z-30 flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-4 border-b border-white/[0.07]">
      {/* Left: Brand / Workspace Heading */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="md:hidden w-8 h-8 rounded-md bg-[#36C5D9]/15 border border-[#36C5D9]/35 flex items-center justify-center shrink-0">
          <Compass className="w-4 h-4 text-[#36C5D9]" />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#F3F6FA] leading-tight truncate">
            WeatherRoute
          </h1>
          <p className="text-xs sm:text-[13px] text-[#9AAABD] truncate">
            {SECTION_DESCRIPTIONS[activeSection]}
          </p>
        </div>
      </div>

      {/* Right: Date, Advisories & Dispatcher Profile */}
      <div ref={controlsRef} className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#9AAABD] font-mono-tabular whitespace-nowrap">
          <Calendar className="w-3.5 h-3.5 text-[#7F91A8]" />
          <span>{formattedDate}</span>
        </div>

        <span className="hidden sm:inline-block h-4 w-px bg-white/[0.1]" aria-hidden="true" />

        {/* Notifications / Weather Advisories */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`Weather advisories (${unreadCount} unread)`}
            aria-expanded={notifOpen}
            className="relative flex items-center justify-center w-9 h-9 rounded-md text-[#9AAABD] hover:text-[#F3F6FA] hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            <Bell className="w-[17px] h-[17px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-[#36C5D9] text-[#0D1626] text-[10px] font-bold flex items-center justify-center leading-none">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Corridor weather advisories"
              className="absolute right-0 mt-2 w-[320px] sm:w-[360px] bg-[#142236] border border-white/[0.12] rounded-lg shadow-2xl overflow-hidden z-50"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
                <span className="font-display text-xs font-semibold text-[#F3F6FA]">
                  Corridor Weather Advisories
                </span>
                <span className="text-[11px] text-[#9AAABD] font-mono-tabular">
                  {unreadCount} active
                </span>
              </div>
              <div className="divide-y divide-white/[0.06] max-h-[320px] overflow-y-auto">
                {advisories.map((adv) => (
                  <div
                    key={adv.id}
                    className={`px-4 py-3 transition-colors ${
                      adv.read ? 'opacity-70' : 'bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <RiskLabel risk={adv.risk} compact />
                      <span className="text-[11px] text-[#7F91A8] whitespace-nowrap">
                        {adv.issuedAt}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#F3F6FA]">{adv.title}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#9AAABD]">
                      {adv.detail}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onJumpToCorridor(adv.corridor);
                          setNotifOpen(false);
                        }}
                        className="text-[11.5px] font-medium text-[#36C5D9] hover:underline cursor-pointer"
                      >
                        Inspect {adv.corridor}
                      </button>
                      {!adv.read && (
                        <button
                          type="button"
                          onClick={() => onMarkAdvisoryRead(adv.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#9AAABD] hover:text-[#F3F6FA] cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Acknowledge
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Dispatcher Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="Dispatcher profile menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            <div className="w-7 h-7 rounded-md bg-[#18263A] border border-white/[0.12] flex items-center justify-center text-xs font-semibold text-[#36C5D9]">
              AM
            </div>
            <div className="hidden md:flex flex-col items-start leading-tight">
              <span className="text-xs font-medium text-[#F3F6FA] whitespace-nowrap">
                Alex Mercer
              </span>
              <span className="text-[11px] text-[#9AAABD] whitespace-nowrap">
                Midwest Dispatch
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#7F91A8] hidden md:block" />
          </button>

          {profileOpen && (
            <div
              role="menu"
              aria-label="Account menu"
              className="absolute right-0 mt-2 w-56 bg-[#142236] border border-white/[0.12] rounded-lg shadow-2xl py-2 z-50"
            >
              <div className="px-4 py-2 border-b border-white/[0.07]">
                <p className="text-xs font-medium text-[#F3F6FA]">Alex Mercer</p>
                <p className="text-[11px] text-[#9AAABD]">Senior Fleet Dispatcher</p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigateSettings();
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-[#F3F6FA] hover:bg-white/[0.05] text-left cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#36C5D9]" />
                Tractor &amp; Risk Thresholds
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
