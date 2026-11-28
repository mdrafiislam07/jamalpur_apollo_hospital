'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { cld } from '@/lib/img';

const GROUPS = [
  ['doctors', 'Doctors'],
  ['departments', 'Departments'],
  ['services', 'Services'],
  ['packages', 'Checkup packages'],
  ['pages', 'Pages'],
  ['news', 'News & updates']
];
// [icon, title, subtitle, href]
const QUICK = [
  ['doctor', 'Find a doctor', 'By name or specialty', '/doctors'],
  ['calendar', 'Book appointment', 'Pick a slot online', '/appointment'],
  ['packages', 'Checkup packages', 'Health screening plans', '/packages'],
  ['ambulance', 'Ambulance', '24/7 emergency help', '/ambulance'],
  ['gallery', 'Gallery', 'Photos & videos', '/gallery'],
  ['contact', 'Contact us', 'Reach our team', '/contact']
];

/* ---------- small inline icons ---------- */
const Svg = ({ children, size = 20, sw = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const SearchSvg = ({ size }) => <Svg size={size}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>;
const CloseSvg = () => <Svg size={18}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
const ArrowSvg = () => <Svg size={16}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
const GIcon = ({ k }) => (
  <Svg>
    {k === 'departments' && <path d="M3 21V8l9-5 9 5v13M9 21v-6h6v6" />}
    {k === 'services' && <path d="M12 5v14M5 12h14" />}
    {k === 'packages' && <path d="M9 3h6l1 2h3v16H5V5h3l1-2zM9 13l2 2 4-4" />}
    {k === 'pages' && <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" />}
    {k === 'news' && <path d="M4 5h13v14H6a2 2 0 0 1-2-2V5zM17 8h3v9a2 2 0 0 1-2 2M8 9h5M8 13h5" />}
  </Svg>
);
const QIcon = ({ k }) => (
  <Svg size={22}>
    {k === 'doctor' && <><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.8-3.6 3.9-5.5 7.5-5.5s6.7 1.9 7.5 5.5" /></>}
    {k === 'calendar' && <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>}
    {k === 'packages' && <path d="M9 3h6l1 2h3v16H5V5h3l1-2zM9 13l2 2 4-4" />}
    {k === 'ambulance' && <><path d="M3 16V7h11v9M14 10h4l3 3v3h-1M3 16h2M9 16h6" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /><path d="M8.5 9v4M6.5 11h4" /></>}
    {k === 'gallery' && <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-4.5 4 3.5 3-2.5 4 3.5" /></>}
    {k === 'contact' && <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3.5 7.5l8.5 6 8.5-6" /></>}
  </Svg>
);

/* ---------- helpers ---------- */
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function Hl({ text, q }) {
  const t = String(text || ''); const s = q.trim();
  if (!s) return t;
  return t.split(new RegExp(`(${escRe(s)})`, 'ig')).map((p, i) => (p.toLowerCase() === s.toLowerCase() ? <mark key={i}>{p}</mark> : p));
}
const initial = (name) => String(name || '').replace(/^dr\.?\s*/i, '').trim().charAt(0).toUpperCase() || 'D';

function useSearch(q) {
  const [data, setData] = useState(null);
  const seq = useRef(0);
  useEffect(() => {
    const t = q.trim();
    const id = ++seq.current;
    if (!t) { setData(null); return; }
    const h = setTimeout(async () => {
      try { const r = await api(`/search?q=${encodeURIComponent(t)}`); if (id === seq.current) setData(r); }
      catch { if (id === seq.current) setData({ total: 0, groups: {}, counts: {}, error: true }); }
    }, 200);
    return () => clearTimeout(h);
  }, [q]);
  return data;
}

// department chips (ekbar load hole cache thake)
let deptCache = null;
function useDepts() {
  const [d, setD] = useState(deptCache || []);
  useEffect(() => {
    if (deptCache) return;
    api('/doctors/departments').then((r) => { deptCache = (r.items || []).slice(0, 10); setD(deptCache); }).catch(() => {});
  }, []);
  return d;
}

function flatten(data) {
  const out = [];
  GROUPS.forEach(([k]) => (data?.groups?.[k] || []).forEach((it) => out.push({ ...it, group: k })));
  return out;
}

/* ---------- start screen (search khali thakle) ---------- */
function Start({ onPick }) {
  const depts = useDepts();
  return (
    <div className="sx-start">
      <div className="sx-sec">Quick access</div>
      <div className="sx-cards">
        {QUICK.map(([k, t, s, h]) => (
          <Link key={h} href={h} className="sx-card" onClick={onPick}>
            <span className="sx-card-ic"><QIcon k={k} /></span>
            <span className="sx-card-t"><b>{t}</b><small>{s}</small></span>
            <span className="sx-go-ic"><ArrowSvg /></span>
          </Link>
        ))}
      </div>
      {depts.length > 0 && (
        <>
          <div className="sx-sec">Browse by department</div>
          <div className="sx-chips">
            {depts.map((d) => (
              <Link key={d.name} href={`/doctors?department=${encodeURIComponent(d.name)}`} onClick={onPick}>{d.name}<em>{d.count}</em></Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- results panel ---------- */
function Row({ it, on, q, onPick, onHover }) {
  const doc = it.group === 'doctors';
  return (
    <Link href={it.href} className={`sx-row${on ? ' on' : ''}${doc ? ' doc' : ''}`} onClick={onPick} onMouseEnter={onHover}>
      {doc
        ? (it.photo
          ? <img className="sx-av" src={cld(it.photo, 'w_96,h_96,c_fill,g_face,q_auto,f_auto')} alt="" loading="lazy" />
          : <span className="sx-av">{initial(it.title)}</span>)
        : <span className="sx-ic"><GIcon k={it.group} /></span>}
      <span className="sx-t">
        <b><Hl text={it.title} q={q} /></b>
        {(it.sub || it.alt) && <small><Hl text={[it.alt, it.sub].filter(Boolean).join(' · ')} q={q} /></small>}
      </span>
      {doc ? <span className="sx-tag">Book</span> : <span className="sx-go-ic"><ArrowSvg /></span>}
    </Link>
  );
}

function Panel({ q, data, active, setActive, onPick, className = '' }) {
  const t = q.trim();
  let i = -1;
  let body;
  if (!t) {
    body = <Start onPick={onPick} />;
  } else if (!data) {
    body = <div className="sx-sk">{[0, 1, 2, 3].map((n) => <span key={n}><i /><b /></span>)}</div>;
  } else if (!data.total) {
    body = (
      <div className="sx-empty">
        <span className="sx-empty-ic"><SearchSvg size={26} /></span>
        <b>No results for “{t}”</b>
        <p>Try a different keyword, or contact us directly.</p>
        <div className="sx-chips c">
          <Link href="/doctors" onClick={onPick}>All doctors</Link>
          <Link href="/contact" onClick={onPick}>Contact us</Link>
        </div>
      </div>
    );
  } else {
    body = GROUPS.map(([k, label]) => {
      const list = data.groups?.[k] || [];
      if (!list.length) return null;
      return (
        <section key={k} className="sx-group">
          <div className="sx-gh">
            <span>{label}<em>{k === 'doctors' ? data.counts?.doctors ?? list.length : list.length}</em></span>
            {k === 'doctors' && (data.counts?.doctors || 0) > list.length && <Link href={`/doctors?q=${encodeURIComponent(t)}`} onClick={onPick}>See all →</Link>}
          </div>
          {list.map((it) => {
            i += 1; const idx = i;
            return <Row key={k + idx} it={{ ...it, group: k }} on={idx === active} q={t} onPick={onPick} onHover={() => setActive(idx)} />;
          })}
        </section>
      );
    });
  }
  return (
    <div className={`sx-panel ${className}`} role="listbox">
      {body}
      {!className && t && data?.total > 0 && (
        <div className="sx-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd>navigate</span>
          <span><kbd>Enter</kbd>open</span>
          <span><kbd>Esc</kbd>close</span>
        </div>
      )}
    </div>
  );
}

/* ---------- main component ---------- */
export default function SearchBox() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [active, setActive] = useState(-1);
  const [mounted, setMounted] = useState(false);
  const wrap = useRef(null);
  const router = useRouter();
  const path = usePathname();
  const data = useSearch(q);
  const flat = useMemo(() => flatten(data), [data]);

  useEffect(() => setMounted(true), []);
  useEffect(() => { setOpen(false); setFull(false); }, [path]);
  useEffect(() => { setActive(-1); }, [q, data]);
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h); document.addEventListener('touchstart', h);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('touchstart', h); };
  }, [open]);
  useEffect(() => {
    if (!full) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [full]);

  const close = () => { setOpen(false); setFull(false); };
  const submit = () => {
    const t = q.trim(); if (!t) return;
    const it = flat[active] || flat[0];
    close();
    router.push(it ? it.href : `/doctors?q=${encodeURIComponent(t)}`);
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === 'Enter') { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') close();
  };

  const field = (auto) => (
    <div className="sx-field">
      <input
        type="text" value={q} autoFocus={auto} autoComplete="off" autoCorrect="off" spellCheck="false" enterKeyHint="search"
        placeholder="Search doctors, departments, services…" aria-label="Search the website"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onKeyDown={onKey}
      />
      {q && <button type="button" className="sx-clear" aria-label="Clear search" onClick={() => setQ('')}><CloseSvg /></button>}
      <button type="button" className="sx-go" aria-label="Search" onClick={submit}><SearchSvg size={20} /></button>
    </div>
  );

  return (
    <>
      <div className={`sx${open ? ' open' : ''}`} ref={wrap}>
        {field(false)}
        {open && <Panel q={q} data={data} active={active} setActive={setActive} onPick={close} />}
      </div>

      <button type="button" className="sx-open-btn" aria-label="Search" onClick={() => setFull(true)}><SearchSvg size={22} /></button>

      {mounted && full && createPortal(
        <div className="sx-ov" role="dialog" aria-modal="true" aria-label="Search">
          <div className="sx-ov-top">
            {field(true)}
            <button type="button" className="sx-cancel" onClick={close}>Cancel</button>
          </div>
          <div className="sx-ov-body">
            <Panel q={q} data={data} active={active} setActive={setActive} onPick={close} className="static" />
          </div>
        </div>,
        document.body
      )}
    </>
  );
}