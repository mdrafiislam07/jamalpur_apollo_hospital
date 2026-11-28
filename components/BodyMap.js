'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from './Icons';
import { api } from '@/lib/api';
import { cld } from '@/lib/img';
import { buildBody } from '@/lib/bodyShapes';
import '@/styles/doctors.css';
import '@/styles/bodymap.css';

// label: [side (l/r), label Y, dot X, dot Y, region]  -- SVG viewBox "0 14 420 584"
// Ek region er sob label ekshathe select/highlight hoy (jemon Heart + Lungs = chest)
const PARTS = {
  Eye: ['l', 46, 199, 56, 'head'], Nose: ['l', 70, 207, 70, 'head'], Throat: ['l', 106, 203, 104, 'neck'],
  Arm: ['l', 190, 134, 186, 'armL'], Liver: ['l', 218, 192, 212, 'abdomen'], Spine: ['l', 246, 210, 238, 'abdomen'],
  'Lower Back': ['l', 288, 190, 282, 'pelvis'], Thigh: ['l', 372, 178, 360, 'thighL'], Skin: ['l', 490, 178, 490, 'calfL'],
  Foot: ['l', 576, 178, 570, 'footL'],
  Brain: ['r', 36, 212, 40, 'head'], Ear: ['r', 62, 237, 60, 'head'], Teeth: ['r', 88, 214, 84, 'head'],
  Heart: ['r', 152, 226, 156, 'chest'], Lungs: ['r', 178, 238, 168, 'chest'], Elbow: ['r', 226, 304, 226, 'armR'],
  Kidneys: ['r', 250, 234, 232, 'abdomen'], Stomach: ['r', 278, 230, 258, 'abdomen'], Hip: ['r', 314, 238, 300, 'pelvis'],
  Knee: ['r', 490, 240, 486, 'calfR'], Ankle: ['r', 560, 244, 570, 'footR']
};
const REGION_ORDER = ['head', 'neck', 'chest', 'abdomen', 'pelvis', 'armL', 'armR', 'thighL', 'calfL', 'calfR', 'footL', 'footR'];
const partsOf = (region) => Object.keys(PARTS).filter((p) => PARTS[p][4] === region);
// Animation er jonno shorir 5 ta part e bhag kora (draw order: pa, buk, dui haat, matha)
const GROUPS = {
  legs: ['thighL', 'thighR', 'calfL', 'calfR', 'footL', 'footR'],
  torso: ['neck', 'chest', 'abdomen', 'pelvis'],
  armL: ['armL'], armR: ['armR'], head: ['head']
};
const GROUP_ORDER = ['legs', 'torso', 'armL', 'armR', 'head'];
const initials = (n = '') => n.replace(/^(Prof\.|Dr\.|Dr)\s*/i, '').split(' ').slice(0, 2).map((w) => w[0]).join('');
const daysText = (days = []) => (days.length > 4 ? `${days.slice(0, 3).join(', ')} +${days.length - 3}` : days.join(', '));

export default function BodyMap({ items = [], brand = '' }) {
  // region -> [{ department, count }]   (ek doctor ek region e duibar gonona hoy na)
  const regionDepts = useMemo(() => {
    const tmp = {};
    items.forEach((r) => {
      const reg = PARTS[r.part]?.[4];
      if (!reg) return;
      const m = (tmp[reg] = tmp[reg] || new Map());
      const s = m.get(r.department) || new Set();
      (r.ids || []).forEach((i) => s.add(i));
      m.set(r.department, s);
    });
    const out = {};
    Object.entries(tmp).forEach(([reg, m]) => {
      out[reg] = [...m].map(([department, s]) => ({ department, count: s.size })).sort((a, b) => a.department.localeCompare(b.department));
    });
    return out;
  }, [items]);

  const firstRegion = REGION_ORDER.find((r) => regionDepts[r]?.length) || 'head';   // prothome je ongsher doctor ache seta highlight
  const [female, setFemale] = useState(false);
  const [region, setRegion] = useState(firstRegion);
  const [part, setPart] = useState(partsOf(firstRegion)[0]);
  const [hover, setHover] = useState(null);
  const [dept, setDept] = useState(null);
  const [docs, setDocs] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [phone, setPhone] = useState(false); // phone e DoctorCard design, desktop e ager design
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)');
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  const rid = useRef(0);
  const rootRef = useRef(null);
  const depRef = useRef(null);
  const docRef = useRef(null);

  // ---- Animation: shudhu bhalo phone/PC te. Kom RAM / dhimi device e auto bondho ----
  const [anim, setAnim] = useState(false);       // animation allowed?
  const [visible, setVisible] = useState(false); // screen e dekha jacche? (na dekhale loop animation thame thake)
  const probed = useRef(false);
  useEffect(() => {
    let off = false;
    try {
      const n = navigator;
      off = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !!n.connection?.saveData
        || (n.deviceMemory && n.deviceMemory <= 2) || (n.hardwareConcurrency && n.hardwareConcurrency <= 2)
        || localStorage.getItem('bm-lite') === '1';
    } catch { /* ignore */ }
    if (off) return undefined;
    setAnim(true);
    const el = rootRef.current;
    if (!el || !('IntersectionObserver' in window)) { setVisible(true); return undefined; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // Frame rate check: lag korle animation permanently bondho (ei browser e)
  useEffect(() => {
    if (!anim || !visible || probed.current) return undefined;
    probed.current = true;
    let raf; let timer;
    timer = setTimeout(() => {
      let last = 0; let n = 0; let sum = 0;
      const tick = (t) => {
        if (last) { sum += t - last; n += 1; }
        last = t;
        if (n < 50) raf = requestAnimationFrame(tick);
        else if (sum / n > 34) { setAnim(false); try { localStorage.setItem('bm-lite', '1'); } catch { /* ignore */ } }
      };
      raf = requestAnimationFrame(tick);
    }, 1500);
    return () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  }, [anim, visible]);

  const body = useMemo(() => buildBody(female), [female]);
  const depts = regionDepts[region] || [];

  const nudge = (ref) => {      // phone/tablet e porer column e scroll
    if (typeof window !== 'undefined' && window.innerWidth < 1100) setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 90);
  };

  const loadDocs = (reg, d) => {
    const id = ++rid.current;
    setDept(d); setDocs(null); setErr(''); setLoading(true);
    api(`/doctors?bodyPart=${encodeURIComponent(partsOf(reg).join(','))}&department=${encodeURIComponent(d)}&limit=24`)
      .then((r) => { if (id === rid.current) setDocs(r.items || []); })
      .catch((e) => { if (id === rid.current) setErr(e.message); })
      .finally(() => { if (id === rid.current) setLoading(false); });
    nudge(docRef);
  };

  const pickPart = (name) => {
    const reg = PARTS[name][4];
    rid.current++;
    setHover(null); setRegion(reg); setPart(name); setDept(null); setDocs(null); setErr(''); setLoading(false);
    const ds = regionDepts[reg] || [];
    if (ds.length === 1) loadDocs(reg, ds[0].department);     // ekta-i department hole shorashori doctor dekhao
    else nudge(depRef);
  };

  return (
    <div className={`bm ${anim ? 'bm-on' : ''} ${anim && visible ? 'bm-live' : ''}`} ref={rootRef}>
      {/* 1) BODY */}
      <div className="bm-col">
        <h3 className="bm-h">Please identify the area of discomfort.</h3>
        <div className="bm-seg" role="group" aria-label="Gender">
          <button type="button" className={!female ? 'on' : ''} onClick={() => setFemale(false)} aria-pressed={!female}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="3" /><path d="M8 10h8l1 7h-2.5L14 22h-4l-.5-5H7z" /></svg> Male
          </button>
          <button type="button" className={female ? 'on' : ''} onClick={() => setFemale(true)} aria-pressed={female}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="3" /><path d="M9 10h6l3 8h-4v4h-4v-4H6z" /></svg> Female
          </button>
        </div>

        <svg className="bm-svg" viewBox="0 14 420 584" role="group" aria-label="Human body map">
          <defs>
            <linearGradient id="bmBody" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="0" y2="590">
              <stop offset="0" stopColor="#d6e3f9" /><stop offset="1" stopColor="#b3c9ee" />
            </linearGradient>
            <linearGradient id="bmHi" gradientUnits="userSpaceOnUse" x1="90" y1="20" x2="330" y2="590">
              <stop offset="0" stopColor="#3b7cff" /><stop offset="1" stopColor="#1749a8" />
            </linearGradient>
            <radialGradient id="bmGround" cx=".5" cy=".5" r=".5">
              <stop offset="0" stopColor="#1749a8" stopOpacity=".22" /><stop offset="1" stopColor="#1749a8" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse cx="210" cy="589" rx="92" ry="7" fill="url(#bmGround)" />
          <g className="bm-fig" key={String(female)}>
            {GROUP_ORDER.map((g) => {
              const regs = GROUPS[g];
              const gShapes = regs.flatMap((r) => body.regions[r] || []);
              const hiShapes = regs.includes(region) ? body.regions[region] : null;
              const pvShapes = hover && hover !== region && regs.includes(hover) ? body.regions[hover] : null;
              const pv = female ? 8 : 0;
              const origin = { head: '210px 96px', torso: '210px 200px', armL: `${160 + pv}px 132px`, armR: `${260 - pv}px 132px` }[g];
              return (
                <g key={g} className={`bm-part bm-p-${g}`} style={origin ? { transformOrigin: origin } : undefined}>
                  <clipPath id={`bmClip-${g}`}>{gShapes.map((x, i) => <path key={i} d={x.d} transform={x.t} />)}</clipPath>
                  <g className="bm-base">{gShapes.map((x, i) => <path key={i} d={x.d} transform={x.t} fill="url(#bmBody)" />)}</g>
                  {pvShapes && <g className="bm-prev">{pvShapes.map((x, i) => <path key={i} d={x.d} transform={x.t} fill="url(#bmHi)" />)}</g>}
                  {hiShapes && <g className="bm-hi" key={region + female}>{hiShapes.map((x, i) => <path key={i} d={x.d} transform={x.t} fill="url(#bmHi)" />)}</g>}
                  <g className="bm-lines" clipPath={`url(#bmClip-${g})`}>{(body.lines[g] || []).map((x, i) => <path key={i} d={x.d} transform={x.t} />)}</g>
                </g>
              );
            })}
          </g>

          {Object.entries(PARTS).map(([name, [side, ly, dx, dy, reg]]) => {
            const left = side === 'l';
            const pick = () => pickPart(name);
            return (
              <g
                key={name}
                className={`bm-lbl ${regionDepts[reg]?.length ? 'has' : 'off'} ${reg === region ? 'on' : ''}`}
                role="button" tabIndex={0} aria-pressed={reg === region}
                aria-label={name}
                onClick={pick}
                onMouseEnter={() => setHover(reg)}
                onMouseLeave={() => setHover(null)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }}
              >
                <rect className="hit" x={left ? 0 : 322} y={ly - 12} width="98" height="24" />
                <line x1={left ? 94 : 326} y1={ly} x2={dx} y2={dy} />
                <circle className="ring" cx={dx} cy={dy} r="3" />
                <circle className="dot" cx={dx} cy={dy} r="3" />
                <text x={left ? 90 : 330} y={ly + 6} textAnchor={left ? 'end' : 'start'}>{name}</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 2) DEPARTMENTS */}
      <div className="bm-col" ref={depRef} aria-live="polite">
        <h3 className="bm-h">Departments{part && <em>{part}</em>}</h3>
        <p className="bm-sub">
          {depts.length > 0
            ? <>{depts.length} department{depts.length > 1 ? 's' : ''} for <b>{partsOf(region).join(' · ')}</b></>
            : <>Related area: <b>{partsOf(region).join(' · ')}</b></>}
        </p>
        {depts.length === 0 && <div className="bm-empty">No specialist is listed for this area yet. Please select another area.</div>}
        {depts.length > 0 && (
          <ul className="bm-depts bm-scroll" key={region}>
            {depts.map((d, i) => (
              <li key={d.department} style={{ '--i': i }}>
                <button type="button" className={`bm-dept ${dept === d.department ? 'on' : ''}`} onClick={() => loadDocs(region, d.department)} aria-pressed={dept === d.department}>
                  <span className="bm-ico"><Icon name="steth" size={26} /></span>
                  <span className="bm-dn"><b>{d.department}</b><small>Medical Department</small></span>
                  <span className="bm-cnt"><strong>{d.count}</strong><i>{d.count > 1 ? 'Doctors' : 'Doctor'}</i></span>
                  <span className="bm-go"><Icon name="chevron" size={15} /></span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 3) DOCTORS */}
      <div className="bm-col" ref={docRef} aria-live="polite">
        <h3 className="bm-h">{dept ? 'Available Specialists' : 'Select a Department'}{dept && <em>{dept}</em>}</h3>
        {dept && docs && docs.length > 0 && <p className="bm-sub"><b>{docs.length}</b> specialist{docs.length > 1 ? 's' : ''} available</p>}
        {!dept && <div className="bm-empty dashed"><Icon name="steth" size={30} /><span>Click a department to view doctors.</span></div>}
        {err && <p className="bm-err">{err}</p>}
        {dept && loading && <div className="bm-scroll"><div className="bm-skel" /><div className="bm-skel" /></div>}
        {dept && docs && docs.length === 0 && <div className="bm-empty">No doctor found in this department.</div>}
        {docs && docs.length > 0 && (
          <div className="bm-docs bm-scroll">
            {docs.map((d, i) => {
              const profile = `/doctors/${d._id}`;
              const nameBn = d.nameBn || d.bnName; // DoctorCard.js e je field ache sheta rakho
              if (phone) return (
                <article className="dc-card bm-mdoc" key={d._id} style={{ '--i': i }}>
                  <Link href={profile} className="dc-media" aria-label={`${d.name} - view profile`}>
                    {d.photo ? <img src={cld(d.photo, 'w_600,h_440,c_fill,g_face,q_auto:best,f_auto')} alt={d.name} loading="lazy" /> : <span className="dc-ini">{initials(d.name)}</span>}
                    <span className="dc-dept">{dept}</span>
                    {d.fee > 0 && <span className="dc-fee">Fee ৳{d.fee}</span>}
                  </Link>
                  <div className="dc-body">
                    <h4 className="dc-name"><Link href={profile}>{d.name}</Link></h4>
                    {nameBn && <p className="dc-bn">{nameBn}</p>}
                    {d.designation && <p className="dc-desig">{d.designation}</p>}
                    {d.degrees && <p className="dc-deg">{d.degrees}</p>}
                    <ul className="dc-meta">
                      {d.experience && <li>{d.experience}</li>}
                      {d.days?.length > 0 && <li><Icon name="calendar" size={14} />{daysText(d.days)}</li>}
                      {d.startTime && <li><Icon name="clock" size={14} />{d.startTime} – {d.endTime}</li>}
                    </ul>
                    <div className="dc-actions">
                      <Link href={profile} className="btn bm-view">View Profile</Link>
                      <Link href={`/appointment?doctor=${d._id}`} className="btn bm-book">Book Now</Link>
                    </div>
                  </div>
                </article>
              );
              return (
                <article className="bm-doc" key={d._id} style={{ '--i': i }}>
                  <Link href={profile} className="bm-doc-ph" aria-label={`${d.name} - view profile`}>
                    {d.photo ? <img src={cld(d.photo, 'w_280,h_360,c_fill,g_face,q_auto:best,f_auto')} alt={d.name} loading="lazy" /> : <span>{initials(d.name)}</span>}
                  </Link>
                  <div className="bm-doc-b">
                    {brand && <span className="bm-chip"><Icon name="steth" size={12} />{brand}</span>}
                    <h4><Link href={profile}>{d.name}</Link></h4>
                    {d.designation && <p className="bm-desig">{d.designation}</p>}
                    {d.degrees && <p className="bm-deg">{d.degrees}</p>}
                    <ul className="bm-meta">
                      {d.experience && <li>{d.experience}</li>}
                      {d.days?.length > 0 && <li><Icon name="calendar" size={13} />{daysText(d.days)}</li>}
                      {d.startTime && <li><Icon name="clock" size={13} />{d.startTime} – {d.endTime}</li>}
                      {d.fee > 0 && <li className="fee">Fee ৳{d.fee}</li>}
                    </ul>
                    <div className="bm-act">
                      <Link href={`/appointment?doctor=${d._id}`} className="bm-btn pri">Book Appointment</Link>
                      <Link href={profile} className="bm-btn ghost">Profile</Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}