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
import { formatDateParts, formatINR } from '../utils/format';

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
      <div className="mx-auto max-w-2xl py-6 animate-scale-in">
        <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-xl shadow-emerald-900/10">
          <div className="border-b border-slate-200 bg-gradient-to-r from-emerald-50 via-sky-50 to-white px-6 py-6 sm:px-8">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    Slot Locked &amp; Confirmed
                  </span>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Your Wash Bay is Reserved
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyId(confirmedBooking.id)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-sky-300 hover:text-sky-700"
              >
                <span className="font-mono text-sm font-bold text-sky-700">
                  {confirmedBooking.id}
                </span>
                {copiedId ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              This time slot is now exclusively reserved for your vehicle and marked unavailable to
              other customers.
            </p>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Date &amp; Time Slot
              </p>
              <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                {bookedDateLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-sky-700">
                {confirmedBooking.timeLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Wash Package
              </p>
              <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                {confirmedBooking.packageName}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-emerald-700">
                {formatINR(confirmedBooking.price)} &middot; {confirmedBooking.durationMin} mins
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Vehicle Details
              </p>
              <p className="mt-1.5 font-semibold text-slate-900">
                {confirmedBooking.vehicleModel}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                {confirmedBooking.vehicleType} &middot; Plate{' '}
                <span className="font-mono font-semibold text-slate-800">
                  {confirmedBooking.licensePlate}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Customer Contact
              </p>
              <p className="mt-1.5 font-semibold text-slate-900">
                {confirmedBooking.customerName}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                {confirmedBooking.customerPhone}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <button
              type="button"
              onClick={() => onGoToMyBookings(confirmedBooking.id)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Manage / View Booking
            </button>
            <button
              type="button"
              onClick={handleResetForNewBooking}
              className="btn-shimmer rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-700"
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
      {/* Light Mode Hero Showcase with Studio Car Photography */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-6 shadow-lg shadow-sky-900/5 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-100/80 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-50 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-semibold text-sky-700">
              <Sparkles className="h-3.5 w-3.5 text-sky-600" />
              Instant Bay Reservation &middot; Exclusive Slot Locking
            </div>

            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Book Your Car Wash Slot in Seconds
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Choose a wash package starting at{' '}
                <span className="font-semibold text-slate-900">₹399</span>, check live bay
                availability, and lock your time window. Once booked, that slot is immediately
                blocked for other drivers.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 transition hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-sky-600" />
                  Garage Hours
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">8:00 AM – 6:00 PM</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 transition hover:-translate-y-0.5 hover:border-sky-200 hover:bg-white">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-sky-600" />
                  Bay Location
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">Bay 1 &middot; Main Garage</p>
              </div>
              <div className="col-span-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 transition hover:-translate-y-0.5 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <Shield className="h-3.5 w-3.5" />
                  Zero Double-Booking
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">1 Vehicle Per Slot</p>
              </div>
            </div>
          </div>

          {/* Studio Car Visual Showcase */}
          <div className="space-y-3 lg:col-span-5">
            <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-md">
              <img
                src="/images/hero-bay.jpg"
                alt="Sleek sedan inside ApexBay modern car wash studio bay"
                className="h-52 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 sm:h-60"
              />
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-900/65 via-slate-900/20 to-transparent" />
              <div className="animate-float-slow absolute bottom-3 left-3 right-3 flex items-center justify-between rounded-xl border border-white/40 bg-white/90 px-3.5 py-2 shadow-lg backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-bold text-slate-900">
                    Spotless Studio Bay Ready
                  </span>
                </div>
                <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                  From ₹399
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <img
                  src="/images/foam-wash.jpg"
                  alt="Snow foam pre-wash treatment on SUV"
                  className="h-20 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-slate-700">
                    pH-Neutral Snow Foam
                  </span>
                  <span className="text-[11px] font-bold text-sky-700">₹399+</span>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                <img
                  src="/images/ceramic-shine.jpg"
                  alt="Hydrophobic SiO2 ceramic coating gloss finish"
                  className="h-20 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="flex items-center justify-between px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-slate-700">
                    SiO2 Ceramic Shield
                  </span>
                  <span className="text-[11px] font-bold text-sky-700">₹1,499</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Booking Flow */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: Package + Calendar + Slot Grid */}
        <div className="space-y-8 lg:col-span-7">
          {/* Step 1: Packages */}
          <section className="animate-fade-up-delay-1 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 font-display text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                  1
                </span>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Choose Wash Package
                </h2>
              </div>
              <span className="text-xs font-medium text-slate-500">
                All prices in INR (₹) &middot; Spot-free dry included
              </span>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2">
              {packages.map((pkg) => {
                const isSelected = pkg.id === selectedPackage?.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/60 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/20'
                        : 'border-slate-200 bg-white shadow-xs hover:border-sky-300 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isSelected
                              ? 'bg-sky-600 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {pkg.badge}
                        </span>
                        <span className="font-display text-xl font-extrabold text-slate-900">
                          {formatINR(pkg.price)}
                        </span>
                      </div>

                      <h3 className="mt-3 font-display text-base font-bold text-slate-900">
                        {pkg.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {pkg.tagline}
                      </p>

                      <ul className="mt-3.5 space-y-1.5">
                        {pkg.features.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2 text-xs text-slate-700"
                          >
                            <Check
                              className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                                isSelected ? 'text-sky-600' : 'text-emerald-600'
                              }`}
                            />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="flex items-center gap-1 text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        Approx. {pkg.durationMin} min
                      </span>
                      <span
                        className={`font-semibold ${
                          isSelected
                            ? 'text-sky-700'
                            : 'text-slate-500 group-hover:text-sky-700'
                        }`}
                      >
                        {isSelected ? 'Selected ✓' : 'Select'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Date & Available Time Slots */}
          <section className="animate-fade-up-delay-2 space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 font-display text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                  2
                </span>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Select Date &amp; Available Slot
                </h2>
              </div>

              {slotsData && (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>
                    <strong>{slotsData.availableCount}</strong> of {slotsData.totalSlots} slots
                    open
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
                    className={`flex min-w-[82px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 transition-all duration-200 hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm ring-2 ring-sky-500/20'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-sky-300 hover:bg-white'
                    }`}
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      {isToday ? 'Today' : weekday}
                    </span>
                    <span className="mt-0.5 font-display text-xl font-bold text-slate-900">
                      {dayNum}
                    </span>
                    <span className="text-[11px] text-slate-500">{month}</span>
                    <span
                      className={`mt-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isFull
                          ? 'bg-rose-100 text-rose-700'
                          : isSelected
                          ? 'bg-sky-600 text-white'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isFull ? 'Full' : `${day.availableCount} open`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Date Header & Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Calendar className="h-4 w-4 text-sky-600" />
                <span>{selectedDateInfo.fullLabel}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white" />
                  Available
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />
                  Selected
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm border border-rose-200 bg-rose-100" />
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
                    className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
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
                      className={`relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-200 ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/25'
                          : isAvailable
                          ? 'border-slate-200 bg-white hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-sm'
                          : isBooked
                          ? 'cursor-not-allowed border-rose-200 bg-rose-50/70 opacity-85'
                          : isBlocked
                          ? 'cursor-not-allowed border-amber-200 bg-amber-50/60 opacity-80'
                          : 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-display text-sm font-bold ${
                            isSelected
                              ? 'text-sky-800'
                              : isAvailable
                              ? 'text-slate-900'
                              : 'text-slate-400 line-through decoration-slate-400'
                          }`}
                        >
                          {slot.label}
                        </span>

                        {isBooked && <Lock className="h-3.5 w-3.5 text-rose-500" />}
                        {isBlocked && <Ban className="h-3.5 w-3.5 text-amber-600" />}
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-sky-600" />}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] text-slate-500">
                          to {slot.endLabel}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            isSelected
                              ? 'bg-sky-600 text-white'
                              : isAvailable
                              ? 'bg-emerald-50 text-emerald-700'
                              : isBooked
                              ? 'bg-rose-100 text-rose-700'
                              : isBlocked
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-slate-200 text-slate-500'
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
          <div className="animate-fade-up-delay-1 sticky top-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 font-display text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                3
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Vehicle &amp; Driver Details
                </h2>
                <p className="text-xs text-slate-500">
                  Complete below to lock your selected bay slot
                </p>
              </div>
            </div>

            {/* Live Selection Summary */}
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/90 p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Selected Service
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold text-slate-900">
                    {selectedPackage?.name}
                  </p>
                </div>
                <span className="font-display text-lg font-extrabold text-sky-700">
                  {formatINR(selectedPackage?.price ?? 0)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-3 text-xs">
                <span className="text-slate-500">Appointment Window</span>
                {selectedSlotObj && effectiveSelectedSlot ? (
                  <span className="font-semibold text-emerald-700">
                    {selectedDateInfo.weekday}, {selectedDateInfo.month} {selectedDateInfo.dayNum}{' '}
                    &middot; {selectedSlotObj.label}
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700">
                    Pick an open time slot on the left
                  </span>
                )}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="animate-scale-in mt-4 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email (optional)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="rohan@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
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
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-sky-500 bg-sky-50 text-sky-700 ring-1 ring-sky-500/25'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white'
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
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Make &amp; Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="2024 Hyundai Creta"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    License Plate *
                  </label>
                  <input
                    type="text"
                    required
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                    placeholder="KA-01-AB-1234"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Special Requests (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any mud, pet hair, or areas needing extra care?"
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !effectiveSelectedSlot}
                className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-3.5 font-display text-sm font-bold text-white shadow-lg shadow-sky-600/25 transition hover:from-sky-500 hover:to-cyan-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? 'Locking Slot...'
                  : effectiveSelectedSlot
                  ? `Lock Slot & Confirm Booking — ${formatINR(selectedPackage?.price ?? 0)}`
                  : 'Select an Available Time Slot First'}
              </button>

              <p className="text-center text-[11px] text-slate-500">
                Pay via UPI / Cash / Card at the garage after inspection. Free cancellation
                releases your slot for other drivers.
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
