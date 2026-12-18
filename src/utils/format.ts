export function formatINR(amount: number): string {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function formatDateParts(dateStr: string, todayStr: string) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
  const month = dt.toLocaleDateString('en-US', { month: 'short' });
  const dayNum = String(d);
  const fullLabel = dt.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const isToday = dateStr === todayStr;
  return { weekday, month, dayNum, fullLabel, isToday };
}

export function getStatusBadgeStyle(status: string) {
  switch (status) {
    case 'confirmed':
      return 'bg-sky-50 text-sky-700 border-sky-200';
    case 'in_bay':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function formatBookingStatusLabel(status: string) {
  switch (status) {
    case 'confirmed':
      return 'Confirmed';
    case 'in_bay':
      return 'In Wash Bay';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}
