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
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onChangeTab('book')}
            className="group flex items-center gap-3 text-left transition"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md shadow-sky-500/25 transition-transform duration-200 group-hover:scale-105">
              <Droplets className="h-5 w-5 stroke-[2.3]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                  ApexBay
                </span>
                <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-700">
                  Garage
                </span>
              </div>
              <p className="text-xs text-slate-500">Precision Car Wash &amp; Detailing</p>
            </div>
          </button>

          <div
            className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:hidden ${
              liveConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            {liveConnected ? 'Live Sync' : 'Syncing'}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <nav
            aria-label="Primary navigation"
            className="flex w-full items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1 sm:w-auto"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all duration-200 sm:flex-initial sm:text-sm ${
                    isActive
                      ? 'bg-white text-sky-700 shadow-sm ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div
            className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold sm:flex ${
              liveConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
            title={
              liveConnected
                ? 'Live bay sync active — slots update instantly across all users'
                : 'Reconnecting to live bay sync...'
            }
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span>{liveConnected ? 'Live Bay Sync' : 'Reconnecting'}</span>
          </div>
        </div>
      </div>
    </header>
  );
}
