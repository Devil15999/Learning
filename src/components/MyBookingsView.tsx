import { useEffect, useState, type FormEvent } from 'react';
import { Calendar, Car, Clock, Search, XCircle } from 'lucide-react';
import { cancelBooking, lookupBookings } from '../api';
import type { Booking } from '../types';
import {
  formatBookingStatusLabel,
  formatDateParts,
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
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-900/75 p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-white">Find &amp; Manage Booking</h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Look up your reservation by Booking ID (e.g.{' '}
          <span className="font-mono text-slate-300">CW-1042</span>), phone number, or license
          plate. Cancelling immediately frees the slot for other customers.
        </p>

        <form onSubmit={handleFormSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Booking ID, phone number, or license plate..."
              className="w-full rounded-xl border border-white/10 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="rounded-xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Find Booking'}
          </button>
        </form>

        {recentBookingIds.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Recent in this session:</span>
            {recentBookingIds.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setQuery(id);
                  void runSearch(id);
                }}
                className="rounded-lg border border-white/10 bg-slate-950 px-2.5 py-1 font-mono text-cyan-300 transition hover:border-cyan-400/50"
              >
                {id}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {searched && !loading && results.length === 0 && (
        <div className="rounded-3xl border border-white/10 bg-slate-900/50 p-10 text-center">
          <p className="font-display text-lg font-semibold text-white">No bookings found</p>
          <p className="mt-1 text-sm text-slate-400">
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
              className="rounded-3xl border border-white/10 bg-slate-900/80 p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-base font-bold text-cyan-300">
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
                  <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                    {booking.packageName}{' '}
                    <span className="text-slate-400 font-normal">&middot;</span>{' '}
                    <span className="text-emerald-300">${booking.price}</span>
                  </h3>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    disabled={cancellingId === booking.id}
                    onClick={() => handleCancel(booking.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" />
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel & Release Slot'}
                  </button>
                )}
              </div>

              <div className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
                <div className="flex items-start gap-2.5">
                  <Calendar className="mt-0.5 h-4 w-4 text-cyan-400" />
                  <div>
                    <p className="text-xs text-slate-400">Appointment Date</p>
                    <p className="font-medium text-white">{dateLabel}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 text-cyan-400" />
                  <div>
                    <p className="text-xs text-slate-400">Time Window</p>
                    <p className="font-medium text-white">{booking.timeLabel}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Car className="mt-0.5 h-4 w-4 text-cyan-400" />
                  <div>
                    <p className="text-xs text-slate-400">Vehicle</p>
                    <p className="font-medium text-white">
                      {booking.vehicleModel}{' '}
                      <span className="font-mono text-xs text-slate-300">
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
