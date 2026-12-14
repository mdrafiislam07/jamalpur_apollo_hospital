export const DAYS = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

// Uses doctor.schedule; old doctors fall back to days + startTime + endTime
export const rowsOf = (d) => {
  if (Array.isArray(d?.schedule)) return d.schedule;
  return d?.startTime ? [{ days: d.days?.length ? d.days : DAYS, start: d.startTime, end: d.endTime }] : [];
};

export const t12 = (t) => {
  const [h, m] = String(t || '').split(':').map(Number);
  if (Number.isNaN(h)) return '';
  return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

// ['Sat','Sun','Mon'] -> "Sat – Mon"
export const daysLabel = (days = []) => {
  if (days.length === 7) return 'Every day';
  const idx = days.map((d) => DAYS.indexOf(d)).sort((a, b) => a - b);
  const runs = [];
  for (const i of idx) {
    const last = runs[runs.length - 1];
    if (last && i === last[1] + 1) last[1] = i; else runs.push([i, i]);
  }
  return runs.map(([a, b]) => (b - a >= 2 ? `${DAYS[a]} – ${DAYS[b]}` : DAYS.slice(a, b + 1).join(', '))).join(', ');
};