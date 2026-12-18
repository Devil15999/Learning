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
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30';
    case 'in_bay':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'completed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'cancelled':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    default:
      return 'bg-slate-800 text-slate-300 border-white/10';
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
