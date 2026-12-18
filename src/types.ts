export interface WashPackage {
  id: string;
  name: string;
  tagline: string;
  price: number;
  durationMin: number;
  badge: string;
  features: string[];
}

export type SlotStatus = 'available' | 'booked' | 'blocked' | 'past';

export interface TimeSlotItem {
  id: string;
  label: string;
  endLabel: string;
  hour: number;
  status: SlotStatus;
  detail: string;
}

export interface SlotsResponse {
  date: string;
  slots: TimeSlotItem[];
  availableCount: number;
  bookedCount: number;
  blockedCount: number;
  totalSlots: number;
}

export interface DaySummary {
  date: string;
  availableCount: number;
  bookedCount: number;
  blockedCount: number;
  totalSlots: number;
}

export type BookingStatus = 'confirmed' | 'in_bay' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  date: string;
  timeSlot: string;
  timeLabel: string;
  packageId: string;
  packageName: string;
  price: number;
  durationMin: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  vehicleModel: string;
  vehicleType: string;
  licensePlate: string;
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export interface AdminBookingsResponse {
  bookings: Booking[];
  daySummary: {
    date: string;
    availableSlots: number;
    bookedSlots: number;
    blockedSlots: number;
    totalSlots: number;
    revenueEstimate: number;
  };
}

export interface AppConfig {
  packages: WashPackage[];
  vehicleTypes: string[];
  timeSlots: Array<{ id: string; label: string; endLabel: string; hour: number }>;
  today: string;
}

export interface CreateBookingPayload {
  date: string;
  timeSlot: string;
  packageId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  vehicleModel: string;
  vehicleType: string;
  licensePlate: string;
  notes?: string;
}

export interface SlotUpdateEvent {
  type: 'connected' | 'slots_updated';
  date?: string;
  timeSlot?: string;
  action?: string;
}
