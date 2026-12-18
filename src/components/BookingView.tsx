import { useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  Award,
  Ban,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Sunset,
  User,
  Zap,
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

const PACKAGE_AUDIENCE_HINT: Record<string, string> = {
  'express-wash': 'Great for weekly dust & rain refresh',
  'signature-detail': 'Best value for daily city commuters',
  'ceramic-shield': 'Ideal for highway shine & water beading',
  'showroom-pro': 'Complete deep restoration inside & out',
};

const CUSTOMER_REVIEWS = [
  {
    name: 'Karthik Rao',
    car: '2024 Hyundai Creta',
    quote:
      'Booked the 10 AM slot from my phone and drove straight into Bay 1 with zero waiting. Interior smelled brand new!',
    package: 'Signature Inside & Out',
  },
  {
    name: 'Sneha Kulkarni',
    car: '2023 Tata Nexon EV',
    quote:
      'Love that once you book a time slot, nobody else can take it. Paid by UPI after checking the car.',
    package: 'Ceramic Gloss & Shield',
  },
  {
    name: 'Vikram Menon',
    car: '2022 Honda City',
    quote:
      'Super clean studio, soft microfiber towels, and no swirl marks on my black paint. Worth every rupee.',
    package: 'Showroom Pro Bay',
  },
];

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

  const slotSectionRef = useRef<HTMLElement | null>(null);
  const formSectionRef = useRef<HTMLDivElement | null>(null);

  const selectedPackage =
    packages.find((p) => p.id === selectedPackageId) || packages[0];

  const selectedSlotObj: TimeSlotItem | undefined = slotsData?.slots.find(
    (s) => s.id === selectedSlot
  );

  const effectiveSelectedSlot =
    selectedSlotObj && selectedSlotObj.status === 'available' ? selectedSlot : '';

  const nextAvailableSlot = slotsData?.slots.find((s) => s.status === 'available');
  const selectedDateInfo = formatDateParts(selectedDate, today);

  function handleQuickPickNextSlot() {
    if (nextAvailableSlot) {
      setSelectedSlot(nextAvailableSlot.id);
      setErrorMsg(null);
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      slotSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function handleMobileBarAction() {
    if (effectiveSelectedSlot) {
      formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      slotSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedPackage) {
      setErrorMsg('Please choose a wash package.');
      return;
    }
    if (!effectiveSelectedSlot) {
      setErrorMsg('Please pick an open time slot first.');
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
      <div className="mx-auto max-w-2xl py-2 sm:py-6 animate-scale-in">
        <div className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-xl shadow-emerald-900/10">
          <div className="border-b border-slate-200 bg-gradient-to-r from-emerald-50 via-sky-50 to-white px-5 py-5 sm:px-8 sm:py-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200 sm:h-12 sm:w-12">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 sm:text-xs">
                    Booking Confirmed &middot; Slot Reserved
                  </span>
                  <h2 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                    See You Soon, {confirmedBooking.customerName.split(' ')[0]}!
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
            <p className="mt-3 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Your wash bay is locked exclusively for your car—no one else can book this slot.
              Please arrive <strong className="text-slate-900">5 minutes early</strong> at Bay 1.
            </p>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-2 sm:gap-4 sm:p-8">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Date &amp; Time Slot
              </p>
              <p className="mt-1 font-display text-sm font-bold text-slate-900 sm:text-base">
                {bookedDateLabel}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-sky-700">
                {confirmedBooking.timeLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Selected Package
              </p>
              <p className="mt-1 font-display text-sm font-bold text-slate-900 sm:text-base">
                {confirmedBooking.packageName}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-emerald-700">
                {formatINR(confirmedBooking.price)} &middot; Pay after wash
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Your Vehicle
              </p>
              <p className="mt-1 font-semibold text-slate-900">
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
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Driver Contact
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {confirmedBooking.customerName}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">
                {confirmedBooking.customerPhone}
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-5">
            <button
              type="button"
              onClick={() => onGoToMyBookings(confirmedBooking.id)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto sm:py-2.5"
            >
              View / Cancel Booking
            </button>
            <button
              type="button"
              onClick={handleResetForNewBooking}
              className="btn-shimmer w-full rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-700 sm:w-auto sm:py-2.5"
            >
              Book Another Car
            </button>
          </div>
        </div>
      </div>
    );
  }

  const morningSlots = slotsData?.slots.filter((s) => s.hour < 12) ?? [];
  const afternoonSlots = slotsData?.slots.filter((s) => s.hour >= 12 && s.hour < 16) ?? [];
  const eveningSlots = slotsData?.slots.filter((s) => s.hour >= 16) ?? [];

  function renderSlotButton(slot: TimeSlotItem) {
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
        className={`relative flex min-h-[64px] flex-col justify-between rounded-2xl border p-3 text-left transition-all duration-200 ${
          isSelected
            ? 'border-sky-500 bg-sky-50 shadow-md shadow-sky-500/15 ring-2 ring-sky-500/25'
            : isAvailable
            ? 'border-slate-200 bg-white active:scale-[0.98] hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-sm'
            : isBooked
            ? 'cursor-not-allowed border-rose-200/90 bg-rose-50/75 opacity-85'
            : isBlocked
            ? 'cursor-not-allowed border-amber-200 bg-amber-50/60 opacity-80'
            : 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-60'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span
            className={`font-display text-[13px] font-bold sm:text-sm ${
              isSelected
                ? 'text-sky-800'
                : isAvailable
                ? 'text-slate-900'
                : 'text-slate-400 line-through decoration-slate-400'
            }`}
          >
            {slot.label}
          </span>

          {isBooked && <Lock className="h-3.5 w-3.5 shrink-0 text-rose-500" />}
          {isBlocked && <Ban className="h-3.5 w-3.5 shrink-0 text-amber-600" />}
          {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-sky-600" />}
        </div>

        <div className="mt-1.5 flex items-center justify-between gap-1">
          <span className="truncate text-[10px] text-slate-500 sm:text-[11px]">
            – {slot.endLabel}
          </span>
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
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
              ? 'Picked'
              : isAvailable
              ? 'Open'
              : isBooked
              ? 'Taken'
              : isBlocked
              ? 'Break'
              : isPast
              ? 'Passed'
              : 'Closed'}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-9">
      {/* Welcoming Mobile-Optimized Hero */}
      <section className="animate-fade-up relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-sky-900/5 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-100/80 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-cyan-50 blur-3xl" />

        <div className="relative grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-4 sm:space-y-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800 sm:px-3 sm:text-xs">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                4.9 Rated &middot; 420+ Cars
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 sm:px-3 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                Zero Waiting Queue
              </span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                Showroom Shine for Your Car,{' '}
                <span className="bg-gradient-to-r from-sky-600 to-cyan-600 bg-clip-text text-transparent">
                  Zero Waiting.
                </span>
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-3 sm:text-base">
                Pick a wash starting at <strong className="text-slate-900">₹399</strong>, reserve
                your own private time slot in 30 seconds, and drive straight into Bay 1.
              </p>
            </div>

            {/* Primary Customer CTAs — Full width stack on mobile */}
            <div className="flex flex-col gap-2.5 pt-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <button
                type="button"
                onClick={handleQuickPickNextSlot}
                className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-3.5 font-display text-sm font-bold text-white shadow-lg shadow-sky-600/25 transition hover:-translate-y-0.5 hover:from-sky-500 hover:to-cyan-500 sm:w-auto"
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span>
                  {nextAvailableSlot
                    ? `Book Next Open Slot (${nextAvailableSlot.label})`
                    : 'Check Open Time Slots'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  slotSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-sky-300 hover:bg-sky-50/50 hover:text-sky-800 sm:w-auto sm:py-3.5"
              >
                <span>Browse All Slots</span>
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>

            {/* Compact Assurance Chips */}
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 sm:gap-2.5">
              <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-2.5 py-2 text-[11px] font-semibold text-slate-700 sm:px-3 sm:py-2.5 sm:text-xs">
                <CreditCard className="h-3.5 w-3.5 shrink-0 text-sky-600 sm:h-4 sm:w-4" />
                <span className="truncate">Pay After Wash</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-2.5 py-2 text-[11px] font-semibold text-slate-700 sm:px-3 sm:py-2.5 sm:text-xs">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600 sm:h-4 sm:w-4" />
                <span className="truncate">Soft Microfiber</span>
              </div>
              <div className="col-span-2 flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/90 px-2.5 py-2 text-[11px] font-semibold text-slate-700 sm:col-span-1 sm:px-3 sm:py-2.5 sm:text-xs">
                <Clock className="h-3.5 w-3.5 shrink-0 text-sky-600 sm:h-4 sm:w-4" />
                <span className="truncate">8 AM – 6 PM Daily</span>
              </div>
            </div>
          </div>

          {/* Studio Car Visual Showcase */}
          <div className="space-y-2.5 lg:col-span-5">
            <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-md">
              <img
                src="/images/hero-bay.jpg"
                alt="Sleek sedan inside ApexBay modern car wash studio bay"
                className="h-44 w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 sm:h-64"
              />
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />
              <div className="animate-float-slow absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between rounded-xl border border-white/50 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-md sm:bottom-3 sm:left-3 sm:right-3 sm:px-3.5 sm:py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-emerald-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">Bay 1 Ready &amp; Spotless</p>
                    <p className="text-[10px] text-slate-500 sm:text-[11px]">
                      1 car per slot &middot; Exclusive lock
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-sky-600 px-2 py-1 text-[11px] font-bold text-white sm:px-2.5 sm:text-xs">
                  From ₹399
                </span>
              </div>
            </div>

            <div className="hidden grid-cols-2 gap-3 sm:grid">
              <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md">
                <img
                  src="/images/foam-wash.jpg"
                  alt="Snow foam pre-wash treatment on SUV"
                  className="h-24 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs font-semibold text-slate-800">Snow Foam Bath</span>
                  <span className="text-xs font-bold text-sky-700">₹399</span>
                </div>
              </div>

              <div className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md">
                <img
                  src="/images/ceramic-shine.jpg"
                  alt="Hydrophobic SiO2 ceramic coating gloss finish"
                  className="h-24 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs font-semibold text-slate-800">Ceramic Shield</span>
                  <span className="text-xs font-bold text-sky-700">₹1,499</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Compact Mobile-Friendly 3-Step Progress Tracker */}
      <div className="animate-fade-up grid grid-cols-3 gap-1.5 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs sm:flex sm:items-center sm:justify-between sm:gap-3 sm:px-5 sm:py-3.5">
        <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-700 sm:justify-start sm:gap-2.5 sm:text-xs">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 sm:h-6 sm:w-6">
            <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </span>
          <span className="truncate">
            <span className="sm:hidden">1. Wash</span>
            <span className="hidden sm:inline">1. Wash Chosen: {selectedPackage?.name}</span>
          </span>
        </div>

        <span className="hidden h-px flex-1 bg-slate-200 sm:block" />

        <div
          className={`flex items-center justify-center gap-1.5 text-[11px] font-semibold sm:justify-start sm:gap-2.5 sm:text-xs ${
            effectiveSelectedSlot ? 'text-emerald-700' : 'text-sky-700'
          }`}
        >
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full sm:h-6 sm:w-6 ${
              effectiveSelectedSlot
                ? 'bg-emerald-100 text-emerald-700'
                : 'bg-sky-100 text-sky-700'
            }`}
          >
            {effectiveSelectedSlot ? (
              <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            ) : (
              '2'
            )}
          </span>
          <span className="truncate">
            <span className="sm:hidden">
              {selectedSlotObj && effectiveSelectedSlot ? selectedSlotObj.label : '2. Time'}
            </span>
            <span className="hidden sm:inline">
              2. Time Slot:{' '}
              {selectedSlotObj && effectiveSelectedSlot
                ? `${selectedDateInfo.weekday}, ${selectedSlotObj.label}`
                : 'Pick below'}
            </span>
          </span>
        </div>

        <span className="hidden h-px flex-1 bg-slate-200 sm:block" />

        <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-500 sm:justify-start sm:gap-2.5 sm:text-xs">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 sm:h-6 sm:w-6">
            3
          </span>
          <span className="truncate">
            <span className="sm:hidden">3. Confirm</span>
            <span className="hidden sm:inline">3. Enter Car &amp; Confirm</span>
          </span>
        </div>
      </div>

      {/* Main 2-Column Booking Flow */}
      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left Column: Package + Calendar + Slot Grid */}
        <div className="min-w-0 space-y-7 lg:col-span-7">
          {/* Step 1: Packages */}
          <section className="animate-fade-up-delay-1 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-100 font-display text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                  1
                </span>
                <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                  Choose Your Wash Package
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-500 sm:text-xs">
                Transparent INR pricing
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {packages.map((pkg) => {
                const isSelected = pkg.id === selectedPackage?.id;
                const isPopular = pkg.id === 'signature-detail';
                const audienceHint = PACKAGE_AUDIENCE_HINT[pkg.id];

                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 active:scale-[0.99] sm:p-4.5 sm:hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50/70 shadow-md shadow-sky-500/10 ring-2 ring-sky-500/20'
                        : isPopular
                        ? 'border-sky-200 bg-white shadow-sm hover:border-sky-400 hover:shadow-md'
                        : 'border-slate-200 bg-white shadow-xs hover:border-sky-300 hover:shadow-md'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold sm:text-[11px] ${
                            isSelected
                              ? 'bg-sky-600 text-white'
                              : isPopular
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {pkg.badge}
                        </span>
                        <span className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
                          {formatINR(pkg.price)}
                        </span>
                      </div>

                      <h3 className="mt-2.5 font-display text-base font-bold text-slate-900">
                        {pkg.name}
                      </h3>
                      {audienceHint && (
                        <p className="mt-0.5 text-xs font-medium text-sky-700">
                          {audienceHint}
                        </p>
                      )}
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {pkg.tagline}
                      </p>

                      <ul className="mt-3 space-y-1">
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

                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                      <span className="flex items-center gap-1 font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        ~{pkg.durationMin} mins
                      </span>
                      <span
                        className={`font-bold ${
                          isSelected
                            ? 'text-sky-700'
                            : 'text-slate-500 group-hover:text-sky-700'
                        }`}
                      >
                        {isSelected ? 'Selected ✓' : 'Choose'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Date & Available Time Slots */}
          <section
            ref={slotSectionRef}
            className="animate-fade-up-delay-2 space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:space-y-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 font-display text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                  2
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                    Pick Date &amp; Time Slot
                  </h2>
                  <p className="text-[11px] text-slate-500 sm:text-xs">
                    Tap any open green slot to hold it for your car
                  </p>
                </div>
              </div>

              {slotsData && (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 sm:px-3 sm:text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>
                    <strong>{slotsData.availableCount}</strong>/{slotsData.totalSlots} open
                  </span>
                </div>
              )}
            </div>

            {/* 14-Day Horizontal Date Strip */}
            <div className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1 sm:gap-2.5">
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
                    className={`flex min-w-[74px] shrink-0 snap-start flex-col items-center rounded-2xl border px-2.5 py-2 transition-all duration-200 sm:min-w-[82px] sm:px-3 sm:py-2.5 sm:hover:-translate-y-0.5 ${
                      isSelected
                        ? 'border-sky-500 bg-sky-50 text-sky-950 shadow-sm ring-2 ring-sky-500/20'
                        : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-sky-300 hover:bg-white'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                      {isToday ? 'Today' : weekday}
                    </span>
                    <span className="mt-0.5 font-display text-lg font-bold text-slate-900 sm:text-xl">
                      {dayNum}
                    </span>
                    <span className="text-[10px] text-slate-500 sm:text-[11px]">{month}</span>
                    <span
                      className={`mt-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold sm:px-2 ${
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
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 sm:text-sm">
                <Calendar className="h-4 w-4 text-sky-600" />
                <span>{selectedDateInfo.fullLabel}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-medium text-slate-500 sm:gap-3">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white" />
                  Open
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />
                  Picked
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm border border-rose-200 bg-rose-100" />
                  Taken
                </span>
              </div>
            </div>

            {/* Grouped Time Slots (Morning / Afternoon / Evening) */}
            {loadingSlots && !slotsData ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-16 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-5">
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                    Morning Slots
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                    {morningSlots.map(renderSlotButton)}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                    <Sun className="h-3.5 w-3.5 text-sky-500" />
                    Afternoon Slots
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                    {afternoonSlots.map(renderSlotButton)}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 sm:text-xs">
                    <Sunset className="h-3.5 w-3.5 text-orange-500" />
                    Evening Slots
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                    {eveningSlots.map(renderSlotButton)}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Sticky Booking Summary + Customer/Vehicle Form */}
        <div ref={formSectionRef} className="min-w-0 lg:col-span-5">
          <div className="animate-fade-up-delay-1 sticky top-24 rounded-3xl border border-slate-200 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-6">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 sm:pb-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 font-display text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                3
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 sm:text-lg">
                  Your Car &amp; Contact Details
                </h2>
                <p className="text-[11px] text-slate-500 sm:text-xs">
                  Takes less than 20 seconds &middot; Pay only after wash
                </p>
              </div>
            </div>

            {/* Live Selection Summary */}
            <div className="mt-4 rounded-2xl border border-sky-200/70 bg-gradient-to-br from-sky-50/80 to-slate-50 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[11px]">
                    Selected Wash
                  </p>
                  <p className="mt-0.5 truncate font-display text-sm font-bold text-slate-900">
                    {selectedPackage?.name}
                  </p>
                </div>
                <span className="shrink-0 font-display text-lg font-extrabold text-sky-700 sm:text-xl">
                  {formatINR(selectedPackage?.price ?? 0)}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5 text-xs">
                <span className="text-slate-500">Time Slot</span>
                {selectedSlotObj && effectiveSelectedSlot ? (
                  <span className="font-bold text-emerald-700">
                    {selectedDateInfo.weekday}, {selectedDateInfo.month} {selectedDateInfo.dayNum}{' '}
                    &middot; {selectedSlotObj.label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleQuickPickNextSlot}
                    className="font-bold text-sky-700 underline decoration-sky-300 underline-offset-2 hover:text-sky-800"
                  >
                    {nextAvailableSlot
                      ? `Tap to auto-pick ${nextAvailableSlot.label}`
                      : 'Choose an open slot'}
                  </button>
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

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 sm:mt-5 sm:space-y-4">
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-3.5">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <User className="h-3.5 w-3.5 text-slate-400" />
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rohan Sharma"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email (optional, for receipt)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="rohan@example.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Car className="h-3.5 w-3.5 text-slate-400" />
                  Car Body Type *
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

              <div className="grid gap-3 sm:grid-cols-2 sm:gap-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Car Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    placeholder="2024 Hyundai Creta"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Vehicle Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={licensePlate}
                    onChange={(e) => setLicensePlate(e.target.value.toUpperCase())}
                    placeholder="KA-01-AB-1234"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base uppercase text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Any Special Care Note? (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Extra mud on wheels, pet hair, or sensitive trim?"
                  className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 sm:text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !effectiveSelectedSlot}
                className="btn-shimmer flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-3.5 font-display text-sm font-bold text-white shadow-lg shadow-sky-600/25 transition hover:from-sky-500 hover:to-cyan-500 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Reserving Your Slot...'
                    : effectiveSelectedSlot
                    ? `Confirm & Reserve Slot — ${formatINR(selectedPackage?.price ?? 0)}`
                    : 'Select an Open Time Slot First'}
                </span>
              </button>

              <p className="text-center text-[11px] leading-relaxed text-slate-500">
                No prepayment needed. Pay via <strong>UPI / GPay / Card / Cash</strong> after
                inspecting your car. Free cancellation anytime.
              </p>
            </form>
          </div>
        </div>
      </div>

      {/* How ApexBay Works + Customer Reviews */}
      <section className="grid gap-5 lg:grid-cols-12 lg:gap-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
            <Award className="h-3.5 w-3.5" />
            Simple 3-Step Experience
          </div>
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900 sm:text-xl">
            How Your Visit Works
          </h2>
          <div className="mt-4 space-y-3.5 sm:mt-5 sm:space-y-4">
            <div className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-100 font-display text-xs font-bold text-sky-700 sm:h-8 sm:w-8 sm:text-sm">
                1
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Reserve Your Exact Hour</h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Pick an open slot above. It locks exclusively for your car so nobody takes your
                  spot.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-100 font-display text-xs font-bold text-sky-700 sm:h-8 sm:w-8 sm:text-sm">
                2
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Drive Straight Into Bay 1</h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Show your Booking ID (<span className="font-mono font-semibold">CW-XXXX</span>)
                  at arrival—our detailing bay is ready the moment you pull in.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-100 font-display text-xs font-bold text-emerald-700 sm:h-8 sm:w-8 sm:text-sm">
                3
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Inspect &amp; Pay After</h3>
                <p className="text-xs leading-relaxed text-slate-600">
                  Check the shine under our studio lights, then pay smoothly via UPI, card, or
                  cash.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700">
                Trusted Local Studio
              </span>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900 sm:text-xl">
                What Drivers Say About ApexBay
              </h2>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              4.9 / 5 Average
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-3 sm:gap-3.5">
            {CUSTOMER_REVIEWS.map((rev) => (
              <div
                key={rev.name}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 transition sm:p-4 sm:hover:-translate-y-0.5 sm:hover:bg-white sm:hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    &ldquo;{rev.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-3 border-t border-slate-200/70 pt-2">
                  <p className="text-xs font-bold text-slate-900">{rev.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {rev.car} &middot; {rev.package}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Friendly Customer Footer */}
      <footer className="flex flex-col items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left">
        <div className="flex items-center gap-2 font-medium text-slate-700">
          <MapPin className="h-4 w-4 shrink-0 text-sky-600" />
          <span>ApexBay Car Spa &middot; Bay 1, Main Garage &middot; 8:00 AM – 6:00 PM</span>
        </div>
        <div className="font-medium">
          <span>Accepted: UPI &middot; GPay &middot; PhonePe &middot; Cards &middot; Cash</span>
        </div>
      </footer>

      {/* Sticky Mobile Quick-Action Bottom Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-slate-900">
              {selectedPackage?.name} &middot;{' '}
              <span className="text-sky-700">{formatINR(selectedPackage?.price ?? 0)}</span>
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {selectedSlotObj && effectiveSelectedSlot
                ? `${selectedDateInfo.weekday}, ${selectedSlotObj.label} selected`
                : 'No time slot picked yet'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleMobileBarAction}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95 hover:bg-sky-700"
          >
            <span>{effectiveSelectedSlot ? 'Enter Details' : 'Pick Slot'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
