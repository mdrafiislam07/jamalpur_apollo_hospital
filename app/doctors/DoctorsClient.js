'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import DoctorCard from '@/components/DoctorCard';
import { api } from '@/lib/api';
import '@/styles/doctors.css';

const LIMIT = 12;

export default function DoctorsClient() {
  const sp = useSearchParams();
  const router = useRouter();
  const dept = sp.get('department') || '';
  const urlQ = (sp.get('q') || '').trim();

  const [q, setQ] = useState(urlQ);
  const [term, setTerm] = useState(urlQ);
  const [spec, setSpec] = useState('');
  const [page, setPage] = useState(1);
  const [depts, setDepts] = useState([]);
  const [specs, setSpecs] = useState([]);
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => { setQ(urlQ); setTerm(urlQ); setPage(1); }, [urlQ]);
  useEffect(() => { setPage(1); }, [dept]);
  useEffect(() => {
    const t = setTimeout(() => { setTerm(q.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => {
    api('/doctors/departments').then((r) => setDepts(r.items || [])).catch(() => {});
    api('/doctors/specialties').then((r) => setSpecs(r.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true); setErr('');
    const p = new URLSearchParams({ limit: String(LIMIT), page: String(page) });
    if (dept) p.set('department', dept);
    if (spec) p.set('specialty', spec);
    if (term) p.set('q', term);
    api(`/doctors?${p}`)
      .then((r) => { if (live) { setRes(r); setLoading(false); } })
      .catch((e) => { if (live) { setErr(e.message); setLoading(false); } });
    return () => { live = false; };
  }, [dept, spec, term, page]);

  const pick = (d) => router.push(d ? `/doctors?department=${encodeURIComponent(d)}` : '/doctors', { scroll: false });
  const go = (n) => { setPage(n); document.getElementById('dc-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const items = res?.items || [];
  const from = res?.total ? (res.page - 1) * LIMIT + 1 : 0;

  return (
    <section className="container section dc-section" id="dc-list">
      <div className="dc-bar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search doctor by name…" aria-label="Search doctor" />
        <select value={dept} onChange={(e) => pick(e.target.value)} aria-label="Department">
          <option value="">All Departments</option>
          {depts.map((d) => <option key={d.name} value={d.name}>{d.name} ({d.count})</option>)}
        </select>
        <select value={spec} onChange={(e) => { setSpec(e.target.value); setPage(1); }} aria-label="Specialization">
          <option value="">All Specializations</option>
          {specs.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {err && <p className="dc-empty">{err}</p>}
      {loading && !res && <div className="dc-grid" aria-busy="true">{[0, 1, 2, 3].map((i) => <div className="dc-skel" key={i} />)}</div>}

      {res && (
        <>
          <div className="dc-head">
            <h2>Doctor Consultation</h2>
            <p>Showing {from} to {from ? from + items.length - 1 : 0} of {res.total} doctors</p>
          </div>
          {items.length === 0
            ? <p className="dc-empty">No doctor found. Try another name or department.</p>
            : <div className={`dc-grid ${loading ? 'is-loading' : ''}`}>{items.map((d) => <DoctorCard key={d._id} d={d} />)}</div>}
          {res.pages > 1 && (
            <div className="pager">
              <button className="btn btn-outline" disabled={page <= 1} onClick={() => go(page - 1)}>← Previous</button>
              <span>Page {res.page} of {res.pages}</span>
              <button className="btn btn-outline" disabled={page >= res.pages} onClick={() => go(page + 1)}>Next →</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}