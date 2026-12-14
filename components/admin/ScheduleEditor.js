'use client';
import { DAYS } from '@/lib/schedule';
import '@/styles/doctors.css';

const NEW_ROW = { days: [], start: '09:00', end: '17:00' };

export default function ScheduleEditor({ value = [], onChange }) {
  const patch = (i, change) => onChange(value.map((r, n) => (n === i ? { ...r, ...change } : r)));
  const toggle = (i, d) => patch(i, { days: value[i].days.includes(d) ? value[i].days.filter((x) => x !== d) : [...value[i].days, d] });
  return (
    <div className="field full">
      <span>Chamber schedule</span>
      <label className="se-off">
        <input type="checkbox" checked={value.length === 0} onChange={(e) => onChange(e.target.checked ? [] : [NEW_ROW])} />
        No schedule available at this time
      </label>
      {value.map((r, i) => (
        <div className="se-row" key={i}>
          <div className="chips">{DAYS.map((d) => <button type="button" key={d} className={`chip-btn ${r.days.includes(d) ? 'on' : ''}`} onClick={() => toggle(i, d)}>{d}</button>)}</div>
          <div className="se-time">
            <input type="time" required value={r.start} onChange={(e) => patch(i, { start: e.target.value })} aria-label="Start time" />
            <span>to</span>
            <input type="time" required value={r.end} onChange={(e) => patch(i, { end: e.target.value })} aria-label="End time" />
            <button type="button" className="btn btn-sm btn-del" onClick={() => onChange(value.filter((_, n) => n !== i))}>Remove</button>
          </div>
        </div>
      ))}
      {value.length > 0 && value.length < 10 && <button type="button" className="btn btn-sm btn-soft" onClick={() => onChange([...value, NEW_ROW])}>+ Add another schedule</button>}
    </div>
  );
}