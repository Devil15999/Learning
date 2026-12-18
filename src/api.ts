import type {
  AdminBookingsResponse,
  AppConfig,
  Booking,
  BookingStatus,
  CreateBookingPayload,
  DaySummary,
  SlotUpdateEvent,
  SlotsResponse,
} from './types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`) as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export function fetchConfig(): Promise<AppConfig> {
  return requestJson<AppConfig>('/api/config');
}

export function fetchSlots(date: string): Promise<SlotsResponse> {
  return requestJson<SlotsResponse>(`/api/slots?date=${encodeURIComponent(date)}`);
}

export function fetchSlotsSummary(days = 14): Promise<{ today: string; days: DaySummary[] }> {
  return requestJson<{ today: string; days: DaySummary[] }>(`/api/slots/summary?days=${days}`);
}

export function createBooking(payload: CreateBookingPayload): Promise<{ booking: Booking }> {
  return requestJson<{ booking: Booking }>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function lookupBookings(query: string): Promise<{ bookings: Booking[] }> {
  return requestJson<{ bookings: Booking[] }>(
    `/api/bookings/lookup?query=${encodeURIComponent(query)}`
  );
}

export function cancelBooking(id: string): Promise<{ booking: Booking }> {
  return requestJson<{ booking: Booking }>(`/api/bookings/${encodeURIComponent(id)}/cancel`, {
    method: 'PATCH',
  });
}

export function fetchAdminBookings(date?: string): Promise<AdminBookingsResponse> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return requestJson<AdminBookingsResponse>(`/api/admin/bookings${qs}`);
}

export function updateBookingStatus(
  id: string,
  status: BookingStatus
): Promise<{ booking: Booking }> {
  return requestJson<{ booking: Booking }>(
    `/api/admin/bookings/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }
  );
}

export function toggleBlockedSlot(payload: {
  date: string;
  timeSlot: string;
  blocked: boolean;
  reason?: string;
}): Promise<SlotsResponse> {
  return requestJson<SlotsResponse>('/api/admin/blocked-slots', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function subscribeToSlotEvents(
  onEvent: (event: SlotUpdateEvent) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  const source = new EventSource(`${API_BASE}/api/events`);

  source.onopen = () => {
    onStatusChange?.(true);
  };

  source.onmessage = (msg) => {
    try {
      const parsed = JSON.parse(msg.data) as SlotUpdateEvent;
      if (parsed.type === 'connected') {
        onStatusChange?.(true);
      }
      onEvent(parsed);
    } catch {
      // ignore malformed heartbeat
    }
  };

  source.onerror = () => {
    onStatusChange?.(false);
  };

  return () => {
    source.close();
  };
}
