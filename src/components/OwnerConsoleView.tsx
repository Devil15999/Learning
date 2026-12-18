import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CalendarDays,
  CheckCircle2,
  Clock,
  IndianRupee,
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
  formatINR,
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
    <div className="space-y-5 animate-fade-up sm:space-y-6">
      {/* Header + Date Selector */}
      <div className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
            Garage Owner Console
          </span>
          <h1 className="mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl">
            Bay Schedule &amp; Appointments
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Manage incoming customer bookings, update wash progress, or block slots for
            maintenance.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
          <div className="flex w-full items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 sm:w-auto sm:py-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-sky-600" />
            <select
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setShowAllDates(false);
              }}
              aria-label="Select schedule date"
              className="w-full bg-transparent text-sm font-semibold text-slate-800 focus:outline-none sm:w-auto"
            >
              {daySummaries.map((d) => {
                const info = formatDateParts(d.date, today);
                return (
                  <option key={d.date} value={d.date}>
                    {info.isToday
                      ? `Today (${info.month} ${info.dayNum})`
                      : `${info.weekday}, ${info.month} ${info.dayNum}`}{' '}
                    — {d.bookedCount} booked
                  </option>
                );
              })}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            <button
              type="button"
              onClick={() => setShowAllDates((v) => !v)}
              className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition sm:px-3.5 sm:py-2 ${
                showAllDates
                  ? 'border-sky-500 bg-sky-50 text-sky-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showAllDates ? 'All Dates On' : 'All Upcoming'}
            </button>

            <button
              type="button"
              onClick={() => void loadConsoleData()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:px-3.5 sm:py-2"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Daily KPI Strip */}
      {summary && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Available Slots</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
              {summary.availableSlots}
              <span className="text-sm font-medium text-slate-400"> / {summary.totalSlots}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Booked Vehicles</span>
              <Lock className="h-4 w-4 text-sky-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
              {summary.bookedSlots}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Blocked / Maintenance</span>
              <Ban className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900">
              {summary.blockedSlots}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs transition hover:-translate-y-0.5 hover:shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
              <span>Day Revenue Est.</span>
              <IndianRupee className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 font-display text-2xl font-extrabold text-emerald-800">
              {formatINR(summary.revenueEstimate)}
            </p>
          </div>
        </div>
      )}

      {/* Bay Slot Control Grid for Selected Date */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Bay Slot Controls — {selectedDateLabel}
            </h2>
            <p className="text-xs text-slate-500">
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
                className={`flex flex-col justify-between rounded-2xl border p-3 transition ${
                  isBooked
                    ? 'border-sky-200 bg-sky-50/70'
                    : isBlocked
                    ? 'border-amber-200 bg-amber-50/70'
                    : isPast
                    ? 'border-slate-200 bg-slate-100 opacity-60'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-display text-xs font-bold text-slate-900 sm:text-sm">
                    {slot.label}
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      isBooked
                        ? 'bg-sky-100 text-sky-700'
                        : isBlocked
                        ? 'bg-amber-100 text-amber-700'
                        : isPast
                        ? 'bg-slate-200 text-slate-500'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {slot.status === 'available' ? 'open' : slot.status}
                  </span>
                </div>

                <div className="mt-3">
                  {isBooked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700">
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
                          ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                          : 'border border-slate-300 bg-white text-slate-700 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800'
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
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
          <h2 className="font-display text-sm font-bold text-slate-900 sm:text-base">
            {showAllDates ? 'All Upcoming Appointments' : `Appointments for ${selectedDateLabel}`}
          </h2>
          <span className="shrink-0 text-xs font-medium text-slate-500">
            {adminData?.bookings.length ?? 0} records
          </span>
        </div>

        {!adminData || adminData.bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No appointments scheduled for this view yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {adminData.bookings.map((b) => {
              const isBusy = busyBookingId === b.id;
              return (
                <div
                  key={b.id}
                  className="flex flex-col gap-3.5 px-4 py-4 transition hover:bg-slate-50/70 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-sky-700">{b.id}</span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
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
                      <span className="font-semibold text-slate-900">{b.customerName}</span>
                      <span className="text-slate-500">{b.customerPhone}</span>
                      <span className="text-slate-700">
                        {b.vehicleModel} ({b.vehicleType}) &middot;{' '}
                        <span className="font-mono font-semibold text-sky-800">
                          {b.licensePlate}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">
                      <span className="font-semibold text-emerald-700">{formatINR(b.price)}</span>{' '}
                      &middot; {b.packageName}
                      {b.notes ? ` — Note: "${b.notes}"` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {b.status === 'confirmed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusUpdate(b.id, 'in_bay')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-200 disabled:opacity-50"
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
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-200 disabled:opacity-50"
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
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
