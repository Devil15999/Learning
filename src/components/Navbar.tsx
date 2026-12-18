import { CalendarCheck2, Droplets, Search, ShieldCheck } from 'lucide-react';

export type ActiveTab = 'book' | 'my-bookings' | 'owner';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  liveConnected: boolean;
}

export function Navbar({ activeTab, onChangeTab, liveConnected }: NavbarProps) {
  const navItems: Array<{ id: ActiveTab; label: string; icon: typeof CalendarCheck2 }> = [
    { id: 'book', label: 'Book Appointment', icon: CalendarCheck2 },
    { id: 'my-bookings', label: 'My Bookings', icon: Search },
    { id: 'owner', label: 'Garage Console', icon: ShieldCheck },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onChangeTab('book')}
            className="flex items-center gap-3 text-left transition hover:opacity-90"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-sky-600 text-slate-950 shadow-lg shadow-cyan-500/20">
              <Droplets className="h-5 w-5 stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  ApexBay
                </span>
                <span className="rounded-md border border-cyan-400/25 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  Garage
                </span>
              </div>
              <p className="text-xs text-slate-400">Precision Car Wash &amp; Detailing</p>
            </div>
          </button>

          <div
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-300 sm:hidden"
            title={liveConnected ? 'Real-time slot sync active' : 'Reconnecting...'}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {liveConnected ? 'Live Sync' : 'Syncing'}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <nav
            aria-label="Primary navigation"
            className="flex w-full items-center gap-1 rounded-xl border border-white/10 bg-slate-900/80 p-1 sm:w-auto"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:flex-initial sm:text-sm ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/30'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div
            className="hidden items-center gap-2 rounded-full border border-white/10 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-300 sm:flex"
            title={
              liveConnected
                ? 'Live bay sync active — slots update instantly across all users'
                : 'Reconnecting to live bay sync...'
            }
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span>{liveConnected ? 'Live Bay Sync' : 'Reconnecting'}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
