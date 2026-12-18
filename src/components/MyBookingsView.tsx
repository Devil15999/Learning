import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Car, Clock, Search, XCircle } from 'lucide-react';
import { cancelBooking, lookupBookings } from '../api';
import type { Booking } from '../types';
import {
  formatBookingStatusLabel,
  formatDateParts,
  formatINR,
  getStatusBadgeStyle,
} from '../utils/format';

interface MyBookingsViewProps {
  today: string;
  initialQuery?: string;
  recentBookingIds: string[];
  onSlotFreed: () => Promise<void>;
}

export function MyBookingsView({
  today,
  initialQuery = '',
  recentBookingIds,
  onSlotFreed,
}: MyBookingsViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function runSearch(searchTerm: string) {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    setSearched(true);
    try {
      const { bookings } = await lookupBookings(trimmed);
      setResults(bookings);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void runSearch(initialQuery);
    } else if (recentBookingIds.length > 0 && !searched) {
      const latest = recentBookingIds[0];
      setQuery(latest);
      void runSearch(latest);
    }
  }, [initialQuery]);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    await runSearch(query);
  }

  async function handleCancel(id: string) {
    setCancellingId(id);
    setErrorMsg(null);
    try {
      const { booking } = await cancelBooking(id);
      setResults((prev) => prev.map((b) => (b.id === booking.id ? booking : b)));
      await onSlotFreed();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not cancel booking.');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-up sm:space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-8">
        <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
          Check or Manage Your Wash Booking
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
          Need to verify your slot time or change plans? Enter your Booking ID (e.g.{' '}
          <span className="font-mono font-semibold text-slate-800">CW-1042</span>), mobile
          number, or vehicle number. Cancelling frees the slot immediately.
        </p>

        <form onSubmit={handleFormSubmit} className="mt-4 flex flex-col gap-2.5 sm:mt-5 sm:flex-row sm:gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Booking ID, mobile, or vehicle no."
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="btn-shimmer w-full rounded-xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50 sm:w-auto"
          >
            {loading ? 'Searching...' : 'Find Booking'}
          </button>
        </form>

        {recentBookingIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Recent in this session:</span>
            {recentBookingIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setQuery(id);
                  void runSearch(id);
                }}
                className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono font-semibold text-sky-700 transition hover:bg-sky-100"
              >
                {id}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {searched && !loading && results.length === 0 && (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="font-display text-lg font-semibold text-slate-900">No bookings found</p>
          <p className="mt-1 text-sm text-slate-500">
            Check the Booking ID, phone number, or license plate and try again.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {results.map((booking) => {
          const dateLabel = formatDateParts(booking.date, today).fullLabel;
          const canCancel = booking.status === 'confirmed';

          return (
            <div
              key={booking.id}
              className="animate-scale-in rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-base font-bold text-sky-700">
                      {booking.id}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getStatusBadgeStyle(
                        booking.status
                      )}`}
                    >
                      {formatBookingStatusLabel(booking.status)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                    {booking.packageName}{' '}
                    <span className="font-normal text-slate-400">&middot;</span>{' '}
                    <span className="text-emerald-700">{formatINR(booking.price)}</span>
                  </h3>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel & Release Slot'}
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-sky-600" />
                  <div>
                    <p className="text-xs text-slate-500">Appointment Date</p>
                    <p className="font-semibold text-slate-900">{dateLabel}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 text-sky-600" />
                  <div>
                    <p className="text-xs text-slate-500">Time Window</p>
                    <p className="font-semibold text-slate-900">{booking.timeLabel}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Car className="mt-0.5 h-4 w-4 text-sky-600" />
                  <div>
                    <p className="text-xs text-slate-500">Vehicle</p>
                    <p className="font-semibold text-slate-900">
                      {booking.vehicleModel}{' '}
                      <span className="font-mono text-xs text-slate-600">
                        ({booking.licensePlate})
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
