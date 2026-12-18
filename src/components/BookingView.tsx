import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  MapPin,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import { createBooking } from '../api';
import type {
  Booking,
  DaySummary,
  SlotsResponse,
  TimeSlotItem,
  WashPackage,
} from '../types';
import { formatDateParts } from '../utils/format';

interface BookingViewProps {
  packages: WashPackage[];
  vehicleTypes: string[];
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  daySummaries: DaySummary[];
  slotsData: SlotsResponse | null;
  loadingSlots: boolean;
  onBookingCreated: (booking: Booking) => void;
  onRefreshSlots: () => Promise<void>;
  onGoToMyBookings: (bookingId: string) => void;
}

export function BookingView({
  packages,
  vehicleTypes,
  today,
  selectedDate,
  onSelectDate,
  daySummaries,
  slotsData,
  loadingSlots,
  onBookingCreated,
  onRefreshSlots,
  onGoToMyBookings,
}: BookingViewProps) {
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    packages[1]?.id || packages[0]?.id || ''
  );
  const [selectedSlot, setSelectedSlot] = useState<string>('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleType, setVehicleType] = useState(vehicleTypes[0] || 'Sedan');
  const [licensePlate, setLicensePlate] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const selectedPackage =
    packages.find((p) => p.id === selectedPackageId) || packages[0];

  const selectedSlotObj: TimeSlotItem | undefined = slotsData?.slots.find(
    (s) => s.id === selectedSlot
  );

  // If the currently selected slot became booked/blocked via live SSE sync, clear selection
  const effectiveSelectedSlot =
    selectedSlotObj && selectedSlotObj.status === 'available' ? selectedSlot : '';

  const selectedDateInfo = formatDateParts(selectedDate, today);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedPackage) {
      setErrorMsg('Please choose a wash package.');
      return;
    }
    if (!effectiveSelectedSlot) {
      setErrorMsg('Please choose an available time slot first.');
      return;
    }

    setSubmitting(true);
    try {
      const { booking } = await createBooking({
        date: selectedDate,
        timeSlot: effectiveSelectedSlot,
        packageId: selectedPackage.id,
        customerName,
        customerPhone,
        customerEmail,
        vehicleModel,
        vehicleType,
        licensePlate,
        notes,
      });

      setConfirmedBooking(booking);
      setSelectedSlot('');
      onBookingCreated(booking);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to complete booking.';
      setErrorMsg(message);
      setSelectedSlot('');
      await onRefreshSlots();
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForNewBooking() {
    setConfirmedBooking(null);
    setErrorMsg(null);
    setSelectedSlot('');
    setNotes('');
  }

  async function handleCopyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  }

  if (confirmedBooking) {
    const bookedDateLabel = formatDateParts(confirmedBooking.date, today).fullLabel;
    return (
      <div className="mx-auto max-w-2xl py-6">
        <div className="overflow-hidden rounded-3xl border border-emerald-500/30 bg-slate-900/90 shadow-2xl shadow-emerald-950/30">
          <div className="border-b border-white/10 bg-gradient-to-r from-emerald-500/15 via-cyan-500/10 to-transparent px-6 py-6 sm:px-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    Slot Locked &amp; Confirmed
                  </span>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Your Wash Bay is Reserved
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyId(confirmedBooking.id)}
                className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
              >
                <span className="font-mono text-sm text-cyan-300">{confirmedBooking.id}</span>
                {copiedId ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-300">
              This time slot is now exclusively reserved for your vehicle and marked unavailable to
              other customers.
            </p>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Date &amp; Time Slot
              </p>
              <p className="mt-1.5 font-display text-base font-bold text-white">
                {bookedDateLabel}
              </p>
              <p className="mt-0.5 text-sm font-medium text-cyan-300">
                {confirmedBooking.timeLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Wash Package
              </p>
              <p className="mt-1.5 font-display text-base font-bold text-white">
                {confirmedBooking.packageName}
              </p>
              <p className="mt-0.5 text-sm font-medium text-emerald-300">
                ${confirmedBooking.price} &middot; {confirmedBooking.durationMin} mins
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Vehicle Details
              </p>
              <p className="mt-1.5 font-semibold text-white">
                {confirmedBooking.vehicleModel}
              </p>
              <p className="mt-0.5 text-sm text-slate-400">
                {confirmedBooking.vehicleType} &middot; Plate{' '}
                <span className="font-mono text-slate-200">{confirmedBooking.licensePlate}</span>
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Customer Contact
              </p>
              <p className="mt-1.5 font-semibold text-white">
                {confirmedBooking.customerName}
              </p>
              <p className="mt-0.5 text-sm text-slate-400">
                {confirmedBooking.customerPhone}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 bg-slate-950/40 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <button
              type="button"
              onClick={() => onGoToMyBookings(confirmedBooking.id)}
              className="rounded-xl border border-white/15 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-white/25 hover:bg-slate-800"
            >
              Manage / View Booking
            </button>
            <button
              type="button"
              onClick={handleResetForNewBooking}
              className="rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
            >
              Book Another Appointment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Compact Hero Strip */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/40 p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Instant Bay Reservation &middot; Exclusive Slot Locking
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              Book Your Car Wash Slot in Seconds
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              Pick a wash package, inspect live garage bay availability, and lock your time slot.
              Once booked, your slot is immediately blocked from other customers.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
            <div className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                Garage Hours
              </div>
              <p className="mt-1 text-sm font-semibold text-white">8:00 AM – 6:00 PM</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                Bay Location
              </div>
              <p className="mt-1 text-sm font-semibold text-white">Bay 1 &middot; Main Garage</p>
            </div>
            <div className="col-span-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-xs text-emerald-300">
                <Shield className="h-3.5 w-3.5" />
                Zero Double-Booking
              </div>
              <p className="mt-1 text-sm font-semibold text-white">1 Vehicle Per Slot</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Booking Flow */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Package + Calendar + Slot Grid */}
        <div className="space-y-8 lg:col-span-7">
          {/* Step 1: Packages */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 font-display text-xs font-bold text-cyan-300 ring-1 ring-cyan-400/30">
                  1
                </span>
                <h2 className="font-display text-lg font-bold text-white">
                  Choose Wash Package
                </h2>
              </div>
              <span className="text-xs text-slate-400">All packages include spot-free dry</span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {packages.map((pkg) => {
                const isSelected = pkg.id === selectedPackage?.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/10 shadow-lg shadow-cyan-500/10 ring-1 ring-cyan-400/50'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/25 hover:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isSelected
                              ? 'bg-cyan-400/20 text-cyan-200'
                              : 'bg-white/5 text-slate-300'
                          }`}
                        >
                          {pkg.badge}
                        </span>
                        <span className="font-display text-xl font-extrabold text-white">
                          ${pkg.price}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-base font-bold text-white">
                        {pkg.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {pkg.tagline}
                      </p>

                      <ul className="mt-3.5 space-y-1.5">
                        {pkg.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2 text-xs text-slate-300"
                          >
                            <Check
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                isSelected ? 'text-cyan-400' : 'text-slate-500'
                              }`}
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        Approx. {pkg.durationMin} min
                      </span>
                      <span
                        className={`font-semibold ${
                          isSelected ? 'text-cyan-300' : 'text-slate-400 group-hover:text-white'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Date & Available Time Slots */}
          <section className="space-y-4 rounded-3xl border border-white/10 bg-slate-900/60 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 font-display text-xs font-bold text-cyan-300 ring-1 ring-cyan-400/30">
                  2
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-white">
                    Select Date &amp; Available Slot
                  </h2>
                </div>
              </div>

              {slotsData && (
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/80 px-3 py-1 text-xs font-medium text-slate-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span>
                    <strong className="text-white">{slotsData.availableCount}</strong> of{' '}
                    {slotsData.totalSlots} slots open
                  </span>
                </div>
              )}
            </div>

            {/* 14-Day Horizontal Date Strip */}
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {daySummaries.map((day) => {
                const { weekday, month, dayNum, isToday } = formatDateParts(day.date, today);
                const isSelected = day.date === selectedDate;
                const isFull = day.availableCount === 0;

                return (
                  <button
                    key={day.date}
                    type="button"
                    onClick={() => {
                      onSelectDate(day.date);
                      setSelectedSlot('');
                    }}
                    className={`flex min-w-[82px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-500/15 text-white ring-1 ring-cyan-400/50'
                        : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25 hover:bg-slate-900'
                    }`}
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {isToday ? 'Today' : weekday}
                    </span>
                    <span className="mt-0.5 font-display text-xl font-bold text-white">
                      {dayNum}
                    </span>
                    <span className="text-[11px] text-slate-400">{month}</span>
                    <span
                      className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isFull
                          ? 'bg-rose-500/15 text-rose-300'
                          : isSelected
                          ? 'bg-cyan-400/20 text-cyan-200'
                          : 'bg-emerald-500/15 text-emerald-300'
                      }`}
                    >
                      {isFull ? 'Full' : `${day.availableCount} open`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Date Header & Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
                <Calendar className="h-4 w-4 text-cyan-400" />
                <span>{selectedDateInfo.fullLabel}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-white/20 bg-slate-950" />
                  Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400" />
                  Selected
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-500/40" />
                  Booked / Locked
                </span>
              </div>
            </div>

            {/* Time Slots Grid */}
            {loadingSlots && !slotsData ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-20 animate-pulse rounded-2xl border border-white/5 bg-slate-950/60"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {slotsData?.slots.map((slot) => {
                  const isSelected = effectiveSelectedSlot === slot.id;
                  const isAvailable = slot.status === 'available';
                  const isBooked = slot.status === 'booked';
                  const isBlocked = slot.status === 'blocked';
                  const isPast = slot.status === 'past';

                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        if (isAvailable) {
                          setSelectedSlot(slot.id);
                          setErrorMsg(null);
                        }
                      }}
                      className={`relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/15 ring-1 ring-cyan-400'
                          : isAvailable
                          ? 'border-white/10 bg-slate-950/80 hover:border-cyan-400/50 hover:bg-slate-900'
                          : isBooked
                          ? 'cursor-not-allowed border-rose-500/20 bg-rose-950/15 opacity-75'
                          : 'cursor-not-allowed border-white/5 bg-slate-950/40 opacity-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display text-sm font-bold ${
                            isSelected
                              ? 'text-cyan-200'
                              : isAvailable
                              ? 'text-white'
                              : 'text-slate-400 line-through decoration-slate-600'
                          }`}
                        >
                          {slot.label}
                        </span>

                        {isBooked && <Lock className="h-3.5 w-3.5 text-rose-400" />}
                        {isBlocked && <Ban className="h-3.5 w-3.5 text-amber-400" />}
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-cyan-300" />}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400">
                          to {slot.endLabel}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            isSelected
                              ? 'bg-cyan-400/25 text-cyan-200'
                              : isAvailable
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : isBooked
                              ? 'bg-rose-500/15 text-rose-300'
                              : isBlocked
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {isSelected
                            ? 'Selected'
                            : isAvailable
                            ? 'Open'
                            : isBooked
                            ? 'Booked'
                            : isBlocked
                            ? 'Blocked'
                            : isPast
                            ? 'Passed'
                            : 'Closed'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Sticky Booking Summary + Customer/Vehicle Form */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-3xl border border-white/10 bg-slate-900/85 p-5 shadow-xl sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-white/10 pb-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/15 font-display text-xs font-bold text-cyan-300 ring-1 ring-cyan-400/30">
                3
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-white">
                  Vehicle &amp; Driver Details
                </h2>
                <p className="text-xs text-slate-400">
                  Complete below to lock your selected bay slot
                </p>
              </div>
            </div>

            {/* Live Selection Summary */}
            <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/75 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Selected Service
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-white">
                    {selectedPackage?.name}
                  </p>
                </div>
                <span className="font-display text-lg font-extrabold text-cyan-300">
                  ${selectedPackage?.price ?? 0}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                <span className="text-slate-400">Appointment Window</span>
                {selectedSlotObj && effectiveSelectedSlot ? (
                  <span className="font-semibold text-emerald-300">
                    {selectedDateInfo.weekday}, {selectedDateInfo.month} {selectedDateInfo.dayNum}{' '}
                    &middot; {selectedSlotObj.label}
                  </span>
                ) : (
                  <span className="font-medium text-amber-300">
                    Pick an open time slot on the left
                  </span>
                )}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Jordan Patel"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+1 (555) 019-2834"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="jordan@example.com"
                  className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <Car className="h-3.5 w-3.5 text-slate-400" />
                  Vehicle Type *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {vehicleTypes.map((vt) => {
                    const active = vehicleType === vt;
                    return (
                      <button
                        key={vt}
                        type="button"
                        onClick={() => setVehicleType(vt)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                            : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {vt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Make &amp; Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="2024 Honda Civic"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    License Plate *
                  </label>
                  <input
                    type="text"
                    required
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                    placeholder="ABC-1234"
                    className="w-full rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">
                  Special Requests (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any mud, pet hair, or areas needing extra care?"
                  className="w-full resize-none rounded-xl border border-white/10 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !effectiveSelectedSlot}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-sky-500 px-5 py-3.5 font-display text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-300 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? 'Locking Slot...'
                  : effectiveSelectedSlot
                  ? `Lock Slot & Confirm Booking — $${selectedPackage?.price ?? 0}`
                  : 'Select an Available Time Slot First'}
              </button>

              <p className="text-center text-[11px] text-slate-400">
                Pay at the garage after inspection. Free cancellation releases your slot for
                other drivers.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
