'use client';
import '@/styles/packages.css';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Alert } from '@/components/Ui';
import PkgPager from '@/components/PkgPager';
import { money } from '@/lib/packagePricing';

const STATUSES = [
  ['pending', 'Pending'], ['confirmed', 'Confirmed'], ['sample_collected', 'Sample collected'],
  ['completed', 'Completed'], ['cancelled', 'Cancelled']
];
const LABEL = Object.fromEntries(STATUSES);
const when = (iso) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short' });

// Admin > Packages > Bookings
export default function PackageBookingsAdmin({ token }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  useEffect(() => {
    const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ page, limit: 20 });
      if (status) qs.set('status', status);
      if (q) qs.set('q', q);
      setData(await api(`/packages/bookings?${qs}`, { token }));
    } catch (e) { setErr(e.message); }
  }, [token, page, status, q]);
  useEffect(() => { load(); }, [load]);

  const setState = async (b, next) => {
    setErr(''); setOk('');
    try {
      await api(`/packages/bookings/${b._id}/status`, { method: 'PATCH', token, body: { status: next } });
      setOk(`${b.serial} marked as ${LABEL[next].toLowerCase()}`);
      await load();
    } catch (x) { setErr(x.message); }
  };

  const del = async (b) => {
    if (!confirm(`Delete booking ${b.serial}?`)) return;
    setErr(''); setOk('');
    try { await api(`/packages/bookings/${b._id}`, { method: 'DELETE', token }); setOk('Booking deleted'); await load(); }
    catch (x) { setErr(x.message); }
  };

  const counts = data?.counts || {};

  return (
    <div>
      <Alert>{err}</Alert><Alert type="ok">{ok}</Alert>
      <div className="pka-filters">
        <input type="search" placeholder="Search by name, phone or booking number" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}{counts[v] ? ` (${counts[v]})` : ''}</option>)}
        </select>
      </div>

      <div className="admin-list">
        {!data && <p>Loading…</p>}
        {data?.items.length === 0 && <p className="muted">No bookings found.</p>}
        {data?.items.map((b) => (
          <div className={`pka-book s-${b.status}`} key={b._id}>
            <button type="button" className="pka-book-head" onClick={() => setOpen(open === b._id ? null : b._id)} aria-expanded={open === b._id}>
              <span className="grow">
                <b>{b.patientName}</b> <small>{b.serial}</small>
                <small>{b.items.length} {b.items.length === 1 ? 'item' : 'items'} · {money(b.total)} · {when(b.createdAt)}{b.homeCollection ? ' · Home collection' : ''}</small>
              </span>
              <span className={`pka-status s-${b.status}`}>{LABEL[b.status]}</span>
            </button>
            {open === b._id && (
              <div className="pka-book-body">
                <div className="pka-cols">
                  <div>
                    <h4>Patient</h4>
                    <p><a href={`tel:${b.phone}`}>{b.phone}</a>{b.email ? <> · <a href={`mailto:${b.email}`}>{b.email}</a></> : null}</p>
                    <p className="muted">
                      {[b.age && `${b.age} years`, b.gender, b.bloodGroup && `Blood group ${b.bloodGroup}`].filter(Boolean).join(' · ') || 'No extra details'}
                    </p>
                    {b.preferredDate && <p>Preferred date: <b>{b.preferredDate}</b></p>}
                    {b.homeCollection && <p>Home address: {b.address}</p>}
                    {b.note && <p>Note: {b.note}</p>}
                  </div>
                  <div>
                    <h4>Items</h4>
                    <ul className="pk-lines flat">
                      {b.items.map((x) => <li key={x._id}><span className="nm">{x.name}</span><span className="pr">{money(x.finalPrice)}</span></li>)}
                    </ul>
                    <dl className="pk-sum">
                      <div><dt>Subtotal</dt><dd>{money(b.subtotal)}</dd></div>
                      <div><dt>Discount</dt><dd>{money(b.discount)}</dd></div>
                      <div className="total"><dt>Total (pay at center)</dt><dd>{money(b.total)}</dd></div>
                    </dl>
                  </div>
                </div>
                <div className="row-actions">
                  <select value={b.status} onChange={(e) => setState(b, e.target.value)} aria-label="Change status">
                    {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <button type="button" className="btn btn-sm btn-del" onClick={() => del(b)}>Delete</button>
                </div>
              </div>
            )}
          </div>
        ))}
        {data && <PkgPager page={data.page} pages={data.pages} onChange={setPage} />}
      </div>
    </div>
  );
}