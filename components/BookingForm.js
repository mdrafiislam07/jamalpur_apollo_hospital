'use client';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { Alert, Field } from './Ui';
import { SPECIALTIES } from '@/lib/data';
import { useBotGuard } from './BotGuard';
import { waLinkWithText } from '@/lib/whatsapp';
import { rowsOf, daysLabel } from '@/lib/schedule';

export default function BookingForm({ waBase = '' }) {
  const sp = useSearchParams();
  const { token, user } = useAuth() || {};
  const [doctors, setDoctors] = useState([]);
  const [depts, setDepts] = useState(SPECIALTIES);   // a new department appears automatically when the admin adds a doctor
  const [dept, setDept] = useState('');
  const [doctor, setDoctor] = useState(sp.get('doctor') || '');
  const [date, setDate] = useState('');
  const [f, setF] = useState({ patientName: '', phone: '', age: '', gender: '', reason: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const bot = useBotGuard();
  // Today's date in Bangladesh time (the API also uses Dhaka time; toISOString() is UTC and would show yesterday after midnight in Dhaka)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());

  useEffect(() => {
    api('/doctors/departments').then((d) => { if (d.items?.length) setDepts(d.items.map((i) => i.name)); }).catch(() => {});
  }, []);

  useEffect(() => { if (user) setF((x) => ({ ...x, patientName: x.patientName || user.name, phone: x.phone || user.phone || '' })); }, [user]);

  useEffect(() => {
    api(`/doctors?limit=50${dept ? `&department=${encodeURIComponent(dept)}` : ''}`).then((d) => setDoctors(d.items)).catch(() => setErr('Could not load the doctor list'));
  }, [dept]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const selected = doctors.find((d) => d._id === doctor);
  const noSchedule = selected && rowsOf(selected).length === 0;

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!bot.ready()) return setErr('Please complete the “I am human” verification');
    setBusy(true);
    try {
      const body = { doctor, date, patientName: f.patientName, phone: f.phone, reason: f.reason || undefined,
        age: f.age ? Number(f.age) : undefined, gender: f.gender || undefined, ...bot.payload() };
      const d = await api('/appointments', { method: 'POST', body, token });
      setDone(d.item);   // fallback screen (shown only if the user comes back)
      // Saved in the database -> open WhatsApp straight away with the ready message
      const href = waLinkWithText(waBase, makeWaMessage(d.item));
      if (href) window.location.assign(href);
    } catch (e2) { setErr(e2.message); bot.reset(); } finally { setBusy(false); }
  };

  // Ready-made WhatsApp message, grouped by topic (the user only has to press Send)
  const makeWaMessage = (item) => {
    const gender = item.gender || f.gender;
    const reason = (item.reason || f.reason || '').trim();
    const age = item.age ?? f.age;
    const rows = (arr) => arr.filter(Boolean).join('\n');
    const blocks = [
      '*APPOINTMENT REQUEST*\nAssalamu alaikum, I would like to book the following appointment.',
      '*Appointment Details*\n' + rows([
        `Serial No : ${item.serial}`,
        selected?.name && `Doctor : ${selected.name}`,
        selected?.department && `Department : ${selected.department}`,
        `Preferred Date : ${item.date}`
      ]),
      '*Patient Details*\n' + rows([
        `Name : ${item.patientName || f.patientName}`,
        `Mobile : ${item.phone || f.phone}`,
        age && `Age : ${age}`,
        gender && `Gender : ${gender.charAt(0).toUpperCase() + gender.slice(1)}`
      ]),
      reason && `*Problem / Reason*\n${reason}`,
      'Please confirm my appointment and let me know my time slot. Thank you.'
    ];
    return blocks.filter(Boolean).join('\n\n');
  };
  const waHref = done ? waLinkWithText(waBase, makeWaMessage(done)) : '';

  if (done) return (
    <div className="card success-card">
      <h2>Appointment request sent</h2>
      <p>Serial no: <b>{done.serial}</b></p>
      <p>{selected?.name} · {done.date}</p>
      <p>We will confirm your time slot on WhatsApp after you send your request.</p>
      {waHref && (
        <>
          <p>WhatsApp did not open? Tap the button below and press Send.</p>
          <p>
            <a className="wa-confirm" href={waHref} target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true" fill="currentColor"><path d="M16.04 3C8.84 3 3 8.8 3 15.95c0 2.28.6 4.5 1.74 6.46L3 29l6.78-1.7a13.1 13.1 0 0 0 6.26 1.6C23.2 28.9 29 23.1 29 15.95 29 8.8 23.2 3 16.04 3zm0 23.7c-1.96 0-3.88-.52-5.56-1.5l-.4-.24-4.02 1 1.08-3.9-.26-.4a10.6 10.6 0 0 1-1.64-5.7c0-5.88 4.82-10.66 10.8-10.66 5.9 0 10.7 4.78 10.7 10.66 0 5.88-4.8 10.74-10.7 10.74zm5.9-8c-.32-.16-1.9-.94-2.2-1.04-.3-.1-.5-.16-.72.16-.22.32-.84 1.04-1.02 1.26-.2.2-.38.24-.7.08-.32-.16-1.36-.5-2.58-1.6-.96-.84-1.6-1.9-1.8-2.2-.18-.32-.02-.5.14-.66.14-.14.32-.38.48-.56.16-.2.2-.32.32-.54.1-.2.06-.4-.02-.56-.08-.16-.72-1.72-1-2.36-.26-.62-.52-.54-.72-.54h-.6c-.2 0-.56.08-.84.4-.3.32-1.12 1.1-1.12 2.66s1.14 3.08 1.3 3.3c.16.2 2.24 3.4 5.42 4.76.76.32 1.34.52 1.8.66.76.24 1.44.2 2 .12.6-.1 1.9-.78 2.16-1.52.26-.76.26-1.4.18-1.54-.08-.14-.3-.22-.62-.38z" /></svg>
              Confirm on WhatsApp
            </a>
          </p>
        </>
      )}
      <button className="btn btn-primary" onClick={() => setDone(null)}>Book another appointment</button>
    </div>
  );

  return (
    <form className="card form-grid" onSubmit={submit} noValidate>
      <Alert>{err}</Alert>
      <Field label="Department">
        <select value={dept} onChange={(e) => { setDept(e.target.value); setDoctor(''); }}>
          <option value="">All Department</option>
          {depts.map((s) => <option key={s}>{s}</option>)}
        </select>
      </Field>
      <Field label="Doctor *">
        <select value={doctor} onChange={(e) => setDoctor(e.target.value)} required>
          <option value="">Select a doctor</option>
          {doctors.map((d) => <option key={d._id} value={d._id}>{d.name} — {d.department}</option>)}
        </select>
      </Field>
      <Field label="Date *" hint={noSchedule ? 'No schedule available at this time' : selected ? rowsOf(selected).map((r) => daysLabel(r.days)).join(', ') : ''}>
        <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
      </Field>

      {doctor && date && (
        <div className="field full">
          <span>Time slot</span>
          <p className="muted">After you send your request, our team will confirm your time slot on WhatsApp.</p>
        </div>
      )}

      <Field label="Patient name *"><input value={f.patientName} onChange={set('patientName')} required maxLength={80} /></Field>
      <Field label="Mobile number *"><input type="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={f.phone} onChange={set('phone')} required /></Field>
      <Field label="Age"><input type="number" min="0" max="120" value={f.age} onChange={set('age')} /></Field>
      <Field label="Gender">
        <select value={f.gender} onChange={set('gender')}><option value="">—</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>
      </Field>
      <Field label="Problem / reason"><textarea rows={3} maxLength={500} value={f.reason} onChange={set('reason')} /></Field>
      {bot.field}
      <button className="btn btn-primary btn-lg full" disabled={busy || noSchedule}>{busy ? 'Submitting…' : 'Confirm appointment'}</button>
    </form>
  );
}