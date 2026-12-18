import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  DollarSign,
  Lock,
  Play,
  RefreshCw,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  fetchAdminBookings,
  fetchSlots,
  toggleBlockedSlot,
  updateBookingStatus,
} from '../api';
import type {
  AdminBookingsResponse,
  BookingStatus,
  DaySummary,
  SlotsResponse,
} from '../types';
import {
  formatBookingStatusLabel,
  formatDateParts,
  getStatusBadgeStyle,
} from '../utils/format';

interface OwnerConsoleViewProps {
  today: string;
  daySummaries: DaySummary[];
  refreshKey: number;
  onDataChanged: () => Promise<void>;
}

export function OwnerConsoleView({
  today,
  daySummaries,
  refreshKey,
  onDataChanged,
}: OwnerConsoleViewProps) {
  const [selectedDate, setSelectedDate] = useState(today);
  const [showAllDates, setShowAllDates] = useState(false);
  const [adminData, setAdminData] = useState<AdminBookingsResponse | null>(null);
  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const loadConsoleData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [adminRes, slotsRes] = await Promise.all([
        fetchAdminBookings(showAllDates ? undefined : selectedDate),
        fetchSlots(selectedDate),
      ]);
      setAdminData(adminRes);
      setSlotsData(slotsRes);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load garage schedule.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, showAllDates]);

  useEffect(() => {
    void loadConsoleData();
  }, [loadConsoleData, refreshKey]);

  async function handleToggleBlock(timeSlot: string, currentlyBlocked: boolean) {
    setBusySlot(timeSlot);
    setErrorMsg(null);
    try {
      const updatedSlots = await toggleBlockedSlot({
        date: selectedDate,
        timeSlot,
        blocked: !currentlyBlocked,
        reason: 'Garage maintenance / walk-in hold',
      });
      setSlotsData(updatedSlots);
      await onDataChanged();
      await loadConsoleData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update slot.');
    } finally {
      setBusySlot(null);
    }
  }

  async function handleStatusUpdate(bookingId: string, status: BookingStatus) {
    setBusyBookingId(bookingId);
    setErrorMsg(null);
    try {
      await updateBookingStatus(bookingId, status);
      await onDataChanged();
      await loadConsoleData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update booking status.');
    } finally {
      setBusyBookingId(null);
    }
  }

  const summary = adminData?.daySummary;
  const selectedDateLabel = formatDateParts(selectedDate, today).fullLabel;

  return (
    <div className="space-y-6">
      {/* Header + Date Selector */}
      <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-slate-900/75 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Garage Owner Console
          </span>
          <h1 className="mt-1 font-display text-2xl font-bold text-white">
            Bay Schedule &amp; Appointments
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage incoming customer bookings, update wash progress, or block slots for
            maintenance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-950 px-3 py-2">
            <CalendarDays className="h-4 w-4 text-cyan-400" />
            <select
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setShowAllDates(false);
              }}
              aria-label="Select schedule date"
              className="bg-transparent text-sm font-medium text-white focus:outline-none"
            >
              {daySummaries.map((d) => {
                const info = formatDateParts(d.date, today);
                return (
                  <option key={d.date} value={d.date} className="bg-slate-900 text-white">
                    {info.isToday ? `Today (${info.month} ${info.dayNum})` : `${info.weekday}, ${info.month} ${info.dayNum}`} — {d.bookedCount} booked
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setShowAllDates((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              showAllDates
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/25'
            }`}
          >
            {showAllDates ? 'Showing All Dates' : 'Show All Upcoming'}
          </button>

          <button
            type="button"
            onClick={() => void loadConsoleData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Daily KPI Strip */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Available Slots</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">
              {summary.availableSlots}
              <span className="text-sm font-medium text-slate-400"> / {summary.totalSlots}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Booked Vehicles</span>
              <Lock className="h-4 w-4 text-cyan-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">
              {summary.bookedSlots}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Blocked / Maintenance</span>
              <Ban className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-white">
              {summary.blockedSlots}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Day Revenue Est.</span>
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-emerald-300">
              ${summary.revenueEstimate}
            </p>
          </div>
        </div>
      )}

      {/* Bay Slot Control Grid for Selected Date */}
      <section className="rounded-3xl border border-white/10 bg-slate-900/70 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Bay Slot Controls — {selectedDateLabel}
            </h2>
            <p className="text-xs text-slate-400">
              Block open slots for lunch, maintenance, or walk-in cars so online users cannot
              book them.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {slotsData?.slots.map((slot) => {
            const isBooked = slot.status === 'booked';
            const isBlocked = slot.status === 'blocked';
            const isPast = slot.status === 'past';
            const isBusy = busySlot === slot.id;

            return (
              <div
                key={slot.id}
                className={`flex flex-col justify-between rounded-2xl border p-3 ${
                  isBooked
                    ? 'border-cyan-500/30 bg-cyan-500/10'
                    : isBlocked
                    ? 'border-amber-500/30 bg-amber-500/10'
                    : isPast
                    ? 'border-white/5 bg-slate-950/40 opacity-50'
                    : 'border-white/10 bg-slate-950/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-white">{slot.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      isBooked
                        ? 'bg-cyan-400/20 text-cyan-200'
                        : isBlocked
                        ? 'bg-amber-400/20 text-amber-200'
                        : isPast
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {slot.status}
                  </span>
                </div>

                <div className="mt-3">
                  {isBooked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-200">
                      <Lock className="h-3 w-3" /> Reserved
                    </span>
                  ) : isPast ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="h-3 w-3" /> Passed
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleBlock(slot.id, isBlocked)}
                      className={`flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                        isBlocked
                          ? 'bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                          : 'border border-white/10 bg-slate-900 text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
                      }`}
                    >
                      {isBlocked ? (
                        <>
                          <Unlock className="h-3 w-3" />
                          {isBusy ? 'Updating...' : 'Unblock'}
                        </>
                      ) : (
                        <>
                          <Ban className="h-3 w-3" />
                          {isBusy ? 'Updating...' : 'Block Slot'}
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bookings List */}
      <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/70">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 className="font-display text-base font-bold text-white">
            {showAllDates ? 'All Upcoming Appointments' : `Appointments for ${selectedDateLabel}`}
          </h2>
          <span className="text-xs text-slate-400">
            {adminData?.bookings.length ?? 0} total records
          </span>
        </div>

        {!adminData || adminData.bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            No appointments scheduled for this view yet.
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {adminData.bookings.map((b) => {
              const isBusy = busyBookingId === b.id;
              return (
                <div
                  key={b.id}
                  className="flex flex-col gap-4 px-6 py-4 transition hover:bg-white/[0.02] lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-cyan-300">{b.id}</span>
                      <span className="rounded-lg bg-slate-950 px-2 py-0.5 text-xs font-semibold text-white">
                        {b.date} &middot; {b.timeLabel}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                          b.status
                        )}`}
                      >
                        {formatBookingStatusLabel(b.status)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-semibold text-white">{b.customerName}</span>
                      <span className="text-slate-400">{b.customerPhone}</span>
                      <span className="text-slate-300">
                        {b.vehicleModel} ({b.vehicleType}) &middot;{' '}
                        <span className="font-mono text-cyan-200">{b.licensePlate}</span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-400">
                      <span className="font-medium text-emerald-300">${b.price}</span> &middot;{' '}
                      {b.packageName}
                      {b.notes ? ` — Note: "${b.notes}"` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(b.id, 'in_bay')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/30 disabled:opacity-50"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Start Wash
                      </button>
                    )}

                    {(b.status === 'confirmed' || b.status === 'in_bay') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(b.id, 'completed')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/30 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete
                      </button>
                    )}

                    {b.status !== 'cancelled' && b.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(b.id, 'cancelled')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel &amp; Free Slot
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
