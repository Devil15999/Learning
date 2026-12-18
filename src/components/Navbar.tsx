import { CalendarCheck2, Droplets, Search, Wrench } from 'lucide-react';

export type ActiveTab = 'book' | 'my-bookings' | 'owner';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  liveConnected: boolean;
}

export function Navbar({ activeTab, onChangeTab, liveConnected }: NavbarProps) {
  const customerTabs: Array<{ id: ActiveTab; label: string; icon: typeof CalendarCheck2 }> = [
    { id: 'book', label: 'Book a Wash', icon: CalendarCheck2 },
    { id: 'my-bookings', label: 'My Bookings', icon: Search },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onChangeTab('book')}
            className="group flex items-center gap-2.5 text-left transition"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-md shadow-sky-500/25 transition-transform duration-200 group-hover:scale-105 sm:h-10 sm:w-10">
              <Droplets className="h-4.5 w-4.5 stroke-[2.3] sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                  ApexBay
                </span>
                <span className="rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-700">
                  Car Spa
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                Showroom Wash &amp; Detailing Studio
              </p>
            </div>
          </button>

          <div
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold sm:hidden ${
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
            {liveConnected ? 'Live' : 'Sync'}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <nav
            aria-label="Customer navigation"
            className="flex flex-1 items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1 sm:flex-initial"
          >
            {customerTabs.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeTab(item.id)}
                  className={`flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-200 sm:flex-initial sm:px-3.5 sm:py-2 sm:text-sm ${
                    isActive
                      ? 'bg-white text-sky-700 shadow-sm ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div
            className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold md:flex ${
              liveConnected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
            title="Real-time slot availability synced across all visitors"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                liveConnected ? 'animate-pulse bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span>{liveConnected ? 'Live Slots' : 'Syncing'}</span>
          </div>

          <button
            type="button"
            onClick={() => onChangeTab('owner')}
            title="Garage Owner Console"
            className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition sm:py-2 ${
              activeTab === 'owner'
                ? 'border-sky-500 bg-sky-50 text-sky-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Owner Portal</span>
            <span className="sm:hidden">Owner</span>
          </button>
        </div>
      </div>
    </header>
  );
}
