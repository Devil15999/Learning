import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing } from 'lucide-react';
import {
  fetchConfig,
  fetchSlots,
  fetchSlotsSummary,
  subscribeToSlotEvents,
} from './api';
import { BookingView } from './components/BookingView';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { OwnerConsoleView } from './components/OwnerConsoleView';
import type { AppConfig, Booking, DaySummary, SlotsResponse } from './types';

const RECENT_IDS_KEY = 'apexbay_recent_booking_ids';

function loadRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_IDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function App() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('book');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [daySummaries, setDaySummaries] = useState<DaySummary[]>([]);
  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);
  const [adminRefreshKey, setAdminRefreshKey] = useState(0);
  const [recentBookingIds, setRecentBookingIds] = useState<string[]>(loadRecentIds);
  const [lookupBookingId, setLookupBookingId] = useState<string>('');
  const [liveToast, setLiveToast] = useState<string | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);

  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;

  const refreshSlotsAndSummary = useCallback(async (targetDate?: string) => {
    const dateToLoad = targetDate || selectedDateRef.current;
    if (!dateToLoad) return;

    setLoadingSlots(true);
    try {
      const [slotsRes, summaryRes] = await Promise.all([
        fetchSlots(dateToLoad),
        fetchSlotsSummary(14),
      ]);
      setSlotsData(slotsRes);
      setDaySummaries(summaryRes.days);
    } catch (err) {
      console.error('Failed to refresh slots:', err);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  // Initial boot
  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const [cfg, summaryRes] = await Promise.all([
          fetchConfig(),
          fetchSlotsSummary(14),
        ]);
        if (cancelled) return;
        setConfig(cfg);
        setDaySummaries(summaryRes.days);
        const defaultDate =
          summaryRes.days.find((d) => d.availableCount > 0)?.date || cfg.today;
        setSelectedDate(defaultDate);
        const slotsRes = await fetchSlots(defaultDate);
        if (!cancelled) {
          setSlotsData(slotsRes);
        }
      } catch (err) {
        if (!cancelled) {
          setBootError(
            err instanceof Error
              ? err.message
              : 'Unable to connect to the ApexBay booking server.'
          );
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch slots whenever selectedDate changes
  useEffect(() => {
    if (!selectedDate) return;
    let cancelled = false;
    setLoadingSlots(true);
    fetchSlots(selectedDate)
      .then((res) => {
        if (!cancelled) setSlotsData(res);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  // Real-time SSE listener across all connected users/tabs
  useEffect(() => {
    const unsubscribe = subscribeToSlotEvents(
      (event) => {
        if (event.type === 'slots_updated') {
          void refreshSlotsAndSummary(selectedDateRef.current);
          setAdminRefreshKey((k) => k + 1);

          if (event.date && event.timeSlot && event.action) {
            const actionWord =
              event.action === 'booked'
                ? 'booked & locked'
                : event.action === 'cancelled'
                ? 'cancelled & reopened'
                : event.action;
            setLiveToast(`Live update: ${event.timeSlot} on ${event.date} was ${actionWord}.`);
            setTimeout(() => setLiveToast(null), 4500);
          }
        }
      },
      (connected) => setLiveConnected(connected)
    );
    return unsubscribe;
  }, [refreshSlotsAndSummary]);

  function handleBookingCreated(booking: Booking) {
    setRecentBookingIds((prev) => {
      const next = [booking.id, ...prev.filter((id) => id !== booking.id)].slice(0, 5);
      try {
        localStorage.setItem(RECENT_IDS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    void refreshSlotsAndSummary(booking.date);
  }

  function handleGoToMyBookings(bookingId: string) {
    setLookupBookingId(bookingId);
    setActiveTab('my-bookings');
  }

  if (bootError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-6 text-center shadow-lg">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Booking Server Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-600">{bootError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!config || !selectedDate) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          <p className="text-sm font-medium text-slate-500">Loading live garage schedule...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-gradient-to-b from-sky-50/75 via-slate-50 to-white pb-24 text-slate-900 lg:pb-8">
      <Navbar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        liveConnected={liveConnected}
      />

      {liveToast && (
        <div className="animate-scale-in fixed bottom-20 left-4 right-4 z-50 flex items-center gap-2.5 rounded-2xl border border-sky-200 bg-white/95 px-4 py-3 text-xs font-semibold text-slate-800 shadow-xl shadow-sky-900/10 backdrop-blur-xl sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm">
          <BellRing className="h-4 w-4 shrink-0 text-sky-600" />
          <span>{liveToast}</span>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-3.5 py-4 sm:px-6 sm:py-8 lg:px-8">
        {activeTab === 'book' && (
          <BookingView
            packages={config.packages}
            vehicleTypes={config.vehicleTypes}
            today={config.today}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            daySummaries={daySummaries}
            slotsData={slotsData}
            loadingSlots={loadingSlots}
            onBookingCreated={handleBookingCreated}
            onRefreshSlots={() => refreshSlotsAndSummary(selectedDate)}
            onGoToMyBookings={handleGoToMyBookings}
          />
        )}

        {activeTab === 'my-bookings' && (
          <MyBookingsView
            today={config.today}
            initialQuery={lookupBookingId}
            recentBookingIds={recentBookingIds}
            onSlotFreed={() => refreshSlotsAndSummary(selectedDate)}
          />
        )}

        {activeTab === 'owner' && (
          <OwnerConsoleView
            today={config.today}
            daySummaries={daySummaries}
            refreshKey={adminRefreshKey}
            onDataChanged={() => refreshSlotsAndSummary(selectedDate)}
          />
        )}
      </main>
    </div>
  );
}

export default App;
