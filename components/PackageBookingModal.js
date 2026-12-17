'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { Alert, Field } from './Ui';
import Icon from './Icons';
import { useBotGuard } from './BotGuard';
import { waLinkWithText } from '@/lib/whatsapp';
import { money, finalPrice, cartTotals } from '@/lib/packagePricing';

const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const PHONE_RE = /^(\+?88)?01[3-9]\d{8}$/;

const waText = (it) => [
  '*TEST BOOKING REQUEST*',
  'Assalamu alaikum, I would like to book the following tests.',
  `Serial No : ${it.serial}`,
  `Name : ${it.patientName}`,
  `Mobile : ${it.phone}`,
  it.preferredDate && `Preferred Date : ${it.preferredDate}`,
  it.homeCollection && 'Sample collection : Home',
  '*Selected items*',
  ...it.items.map((x, i) => `${i + 1}. ${x.name} - ${money(x.finalPrice)}`),
  `Total : ${money(it.total)} (pay at center)`
].filter(Boolean).join('\n');

export default function PackageBookingModal({ items, waBase = '', onClose, onDone }) {
  const { token, user } = useAuth() || {};
  const bot = useBotGuard();
  // Today's date in Bangladesh time
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  const [f, setF] = useState({ patientName: '', phone: '', email: '', age: '', gender: '', bloodGroup: '', homeCollection: false, address: '', preferredDate: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(null);
  const t = useMemo(() => cartTotals(items), [items]);

  useEffect(() => {
    if (user) setF((x) => ({ ...x, patientName: x.patientName || user.name || '', phone: x.phone || user.phone || '' }));
  }, [user]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [busy, onClose]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!f.patientName.trim()) return setErr('Please enter the patient name');
    if (!PHONE_RE.test(f.phone.trim())) return setErr('Please enter a valid Bangladeshi mobile number');
    if (f.homeCollection && f.address.trim().length < 5) return setErr('Please enter the address for home sample collection');
    if (!bot.ready()) return setErr('Please complete the "I am human" verification');
    setBusy(true);
    try {
      const body = {
        items: items.map((i) => i._id),
        patientName: f.patientName.trim(),
        phone: f.phone.trim(),
        email: f.email.trim() || undefined,
        age: f.age !== '' ? Number(f.age) : undefined,
        gender: f.gender || undefined,
        bloodGroup: f.bloodGroup || undefined,
        homeCollection: f.homeCollection,
        address: f.address.trim() || undefined,
        preferredDate: f.preferredDate || undefined,
        note: f.note.trim() || undefined,
        ...bot.payload()
      };
      const d = await api('/packages/bookings', { method: 'POST', body, token });
      setDone(d.item);
      onDone();
    } catch (e2) {
      setErr(e2.message); bot.reset();
    } finally { setBusy(false); }
  };

  const wa = done ? waLinkWithText(waBase, waText(done)) : '';

  return (
    <div className="pk-modal-back" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="pk-modal" role="dialog" aria-modal="true" aria-label="Order confirmation">
        <div className="pk-modal-head">
          <h2>{done ? 'Booking request received' : 'Order confirmation'}</h2>
          <button type="button" onClick={onClose} aria-label="Close"><Icon name="x" size={20} /></button>
        </div>

        {done ? (
          <div className="pk-success">
            <span className="pk-success-ico"><Icon name="check" size={30} /></span>
            <p>Your booking number is</p>
            <p className="pk-serial">{done.serial}</p>
            <ul className="pk-lines flat">
              {done.items.map((x) => (
                <li key={x._id}><span className="nm">{x.name}</span><span className="pr">{money(x.finalPrice)}</span></li>
              ))}
            </ul>
            <dl className="pk-sum">
              <div className="total"><dt>Total, pay at center</dt><dd>{money(done.total)}</dd></div>
            </dl>
            <p className="muted">Our team will call {done.phone} to confirm your booking{done.homeCollection ? ' and arrange sample collection at your address' : ''}.</p>
            <div className="pk-success-actions">
              {wa && <a className="btn btn-primary" href={wa} target="_blank" rel="noopener noreferrer">Send details on WhatsApp</a>}
              <button type="button" className="btn btn-outline" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <form className="pk-modal-body" onSubmit={submit} noValidate>
            <div className="pk-form">
              <div className="full"><Alert>{err}</Alert></div>
              <div className="full"><Field label="Patient name *"><input value={f.patientName} onChange={set('patientName')} maxLength={80} required autoComplete="name" /></Field></div>
              <Field label="Mobile number *"><input type="tel" inputMode="tel" placeholder="01XXXXXXXXX" value={f.phone} onChange={set('phone')} required autoComplete="tel" /></Field>
              <Field label="Email"><input type="email" value={f.email} onChange={set('email')} maxLength={120} autoComplete="email" /></Field>
              <Field label="Age"><input type="number" min="0" max="120" value={f.age} onChange={set('age')} /></Field>
              <Field label="Gender">
                <select value={f.gender} onChange={set('gender')}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select>
              </Field>
              <Field label="Blood group">
                <select value={f.bloodGroup} onChange={set('bloodGroup')}><option value="">Select</option>{BLOOD.map((b) => <option key={b}>{b}</option>)}</select>
              </Field>
              <Field label="Preferred date"><input type="date" min={today} value={f.preferredDate} onChange={set('preferredDate')} /></Field>
              <label className="pk-check full">
                <input type="checkbox" checked={f.homeCollection} onChange={set('homeCollection')} />
                <span><b>Collect my sample from home</b><small>Our team will visit the address below.</small></span>
              </label>
              {f.homeCollection && (
                <div className="full"><Field label="Home address *"><textarea rows={2} maxLength={300} value={f.address} onChange={set('address')} /></Field></div>
              )}
              <div className="full"><Field label="Note (optional)"><textarea rows={2} maxLength={500} value={f.note} onChange={set('note')} /></Field></div>
            </div>

            <aside className="pk-modal-sum">
              <h3>Selected items <span className="pk-count">{items.length}</span></h3>
              <ul className="pk-lines flat">
                {items.map((i) => <li key={i._id}><span className="nm">{i.name}</span><span className="pr">{money(finalPrice(i.price, i.discountPercent))}</span></li>)}
              </ul>
              <dl className="pk-sum">
                <div><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
                <div><dt>Discount</dt><dd>{t.discount > 0 ? `- ${money(t.discount)}` : money(0)}</dd></div>
                <div className="total"><dt>Total</dt><dd>{money(t.total)}</dd></div>
              </dl>
              <div className="pk-pay"><span>Payment</span><b>Pay at center</b></div>
              {bot.field}
              <button className="btn btn-primary btn-lg pk-confirm" disabled={busy}>{busy ? 'Sending…' : 'Send booking request'}</button>
              <p className="pk-legal">By sending this request you agree to our Terms and Privacy Policy.</p>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}