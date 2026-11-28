'use client';
import '@/styles/patient.css';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { assetUrl, optImg } from '@/lib/patientApi';

/* ---------- default headings (admin e heading na dile eta dekhabe) ---------- */
const DEF = {
  policy: { eyebrow: 'Patient & Visitor Information', title: 'Visitors', accent: 'Policy', subtitle: 'Guidelines to help us provide a safe, comfortable environment for patients and visitors.', crumb: 'Visitors Policy', unit: 'sections' },
  room: { eyebrow: 'Patient Information', title: 'Room Rent', accent: '& Charges', subtitle: 'Find the room and ward options available at our hospital.', crumb: 'Room Rent', unit: 'rooms' },
  equipment: { eyebrow: 'Our Facilities', title: 'Medical', accent: 'Equipment', subtitle: 'Explore the equipment available at our hospital.', crumb: 'Equipments', unit: 'items' },
  form: { eyebrow: 'Downloads', title: 'Patient', accent: 'Forms', subtitle: 'Download the forms you need before your visit.', crumb: 'Forms', unit: 'forms' }
};

/* ---------- icons ---------- */
const ICON = {
  stethoscope: <><path d="M5 3v5a4 4 0 0 0 8 0V3" /><path d="M9 12v3a5 5 0 0 0 10 0v-2" /><circle cx="19" cy="11" r="2" /></>,
  bed: <><path d="M3 19V5" /><path d="M3 15h18v4" /><path d="M21 15v-3a3 3 0 0 0-3-3h-7v6" /><circle cx="7" cy="11.5" r="1.8" /></>,
  heart: <><path d="M12 20.5s-8-4.7-8.7-10.2A4.8 4.8 0 0 1 12 7.4a4.8 4.8 0 0 1 8.7 2.9C20 15.8 12 20.5 12 20.5z" /><path d="M7 12h2.5l1.5-2.5 2 5 1.5-2.5H17" /></>,
  shield: <><path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /><path d="M9 13h6M9 17h6" /></>,
  box: <><path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
  monitor: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4M7 11l2-2 2 3 2-4 2 3" /></>,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>
};
function Ico({ n, size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICON[n] || ICON.stethoscope}
    </svg>
  );
}

/* ---------- helpers ---------- */
const norm = (s) => String(s || '').toLowerCase();
const decode = (s) => String(s || '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
/* Admin e plain text lekha (Enter diye line, "1. Heading", "- bullet") ke sundor HTML e convert kore.
   HTML tag thakle (puran data) seta jemon ache temon-i dekhabe. */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const HAS_HTML = /<\/?(h[1-6]|p|ul|ol|li|strong|em|b|i|u|a|br|table|thead|tbody|tr|th|td|blockquote)[\s>/]/i;
function toHtml(raw) {
  const s = String(raw || '').replace(/\r\n?/g, '\n');
  if (HAS_HTML.test(s)) return s;
  const out = [];
  let para = [];
  let list = [];
  const flushP = () => { if (para.length) { out.push(`<p>${para.map(esc).join('<br>')}</p>`); para = []; } };
  const flushL = () => { if (list.length) { out.push(`<ul>${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`); list = []; } };
  decode(s).split('\n').forEach((ln) => {
    const t = ln.trim();
    if (!t) { flushP(); flushL(); return; }
    const b = t.match(/^[-•*–—]\s+(.+)/);
    if (b) { flushP(); list.push(b[1]); return; }
    if (/^\d{1,2}[.)]\s+\S/.test(t) && t.length <= 90 && !/[.:;,]$/.test(t)) { flushP(); flushL(); out.push(`<h3>${esc(t)}</h3>`); return; }
    flushL();
    para.push(t);
  });
  flushP();
  flushL();
  return out.join('');
}

function Hl({ t, q }) {
  const s = String(t || ''); const k = q.trim();
  if (!k) return s;
  const re = new RegExp(`(${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig');
  return s.split(re).map((p, i) => (p.toLowerCase() === k.toLowerCase() ? <mark key={i}>{p}</mark> : p));
}
function Price({ v }) {
  const raw = String(v || '').trim();
  if (/^[\d,.\s]+$/.test(raw) && /\d/.test(raw)) {
    const n = Number(raw.replace(/[,\s]/g, ''));
    if (Number.isFinite(n)) return <span className="pv-price"><small>BDT</small><b>{n.toLocaleString('en-US')}</b><small>/-</small></span>;
  }
  return <span className="pv-price"><b className="txt">{raw || '—'}</b></span>;
}

export default function PatientView({ kind = 'policy', meta, items = [] }) {
  const d = DEF[kind] || DEF.policy;
  const title = meta?.title ? meta.title : d.title;
  const accent = meta?.title ? meta.accent || '' : d.accent;
  const eyebrow = meta?.eyebrow || d.eyebrow;
  const subtitle = meta?.subtitle || d.subtitle;
  const note = meta?.note || '';

  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();

  /* ----- policy: plain text / HTML -> sundor HTML ----- */
  const docs = useMemo(() => {
    if (kind !== 'policy') return [];
    return items.map((it) => ({ ...it, html: toHtml(it.content) }));
  }, [items, kind]);

  /* ----- room ----- */
  const rooms = useMemo(() => {
    if (kind !== 'room') return [];
    return items.map((g, i) => {
      const gm = norm(`${g.title} ${g.badge} ${g.description}`).includes(term);
      const rows = term && !gm ? (g.items || []).filter((r) => norm(r.label).includes(term)) : g.items || [];
      return { ...g, _i: i, rows, show: !term || gm || rows.length > 0 };
    }).filter((g) => g.show);
  }, [items, kind, term]);

  /* ----- equipment ----- */
  const equip = useMemo(() => {
    if (kind !== 'equipment') return [];
    return items.map((g, i) => {
      const gm = norm(g.title).includes(term);
      const rows = term && !gm ? (g.items || []).filter((r) => norm(r.label).includes(term)) : g.items || [];
      return { ...g, _i: i, rows, show: !term || gm || rows.length > 0 };
    }).filter((g) => g.show);
  }, [items, kind, term]);

  /* ----- forms ----- */
  const forms = useMemo(() => {
    if (kind !== 'form') return [];
    return items.filter((f) => !term || norm(`${f.title} ${f.description} ${f.badge}`).includes(term));
  }, [items, kind, term]);

  const count = kind === 'room' ? rooms.reduce((s, g) => s + g.rows.length, 0)
    : kind === 'equipment' ? equip.reduce((s, g) => s + g.rows.length, 0)
      : kind === 'form' ? forms.length : docs.length;
  const hasItems = items.length > 0;
  const noMatch = hasItems && !!term && count === 0;
  const searchable = hasItems && kind !== 'policy';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  return (
    <div className={`pv pv-${kind}`}>
      <div className="pv-bg" aria-hidden="true" />
      <div className="pv-wrap">
        {/* ---------- heading (no blue panel) ---------- */}
        <header className="pv-head">
          <nav className="pv-crumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span>/</span><span>Visitors &amp; Patients</span><span>/</span><b>{d.crumb}</b>
          </nav>
          <span className="pv-eyebrow"><i />{eyebrow}</span>
          <h1>{title}{accent && <> <em>{accent}</em></>}</h1>
          {subtitle && <p>{subtitle}</p>}
          <div className="pv-rule" aria-hidden="true"><i /></div>
        </header>

        {/* ---------- search / quick jump ---------- */}
        {searchable && (
          <div className="pv-tools">
            <label className="pv-search">
              <Ico n="search" size={20} />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={kind === 'room' ? 'Search rooms, cabins, wards…' : kind === 'equipment' ? 'Search equipment…' : 'Search forms…'} aria-label="Search" />
              {q && <button type="button" className="pv-clear" onClick={() => setQ('')} aria-label="Clear search"><Ico n="x" size={16} /></button>}
            </label>
            <span className="pv-count"><b>{count}</b> {kind === 'room' ? (count === 1 ? 'room' : 'rooms') : kind === 'equipment' ? (count === 1 ? 'item' : 'items') : (count === 1 ? 'form' : 'forms')}</span>
            {kind === 'room' && rooms.length > 1 && (
              <div className="pv-jump">{rooms.map((g) => <a key={g._i} href={`#g${g._i}`}>{g.title}</a>)}</div>
            )}
          </div>
        )}

        {/* ---------- empty states ---------- */}
        {!hasItems && (
          <div className="pv-empty">
            <span className="pv-empty-ic"><Ico n="file" size={30} /></span>
            <b>Content will be available soon</b>
            <p>We are preparing this page. Please check back shortly, or contact our reception for help.</p>
            <Link className="pv-btn" href="/contact">Contact us</Link>
          </div>
        )}
        {noMatch && (
          <div className="pv-empty">
            <span className="pv-empty-ic"><Ico n="search" size={30} /></span>
            <b>No results for “{q.trim()}”</b>
            <p>Try a different keyword.</p>
            <button type="button" className="pv-btn" onClick={() => setQ('')}>Clear search</button>
          </div>
        )}

        {/* ---------- VISITORS POLICY ---------- */}
        {kind === 'policy' && hasItems && (
          <div className="pv-policy no-toc">
            <div className="pv-docs">
              {docs.map((x, i) => (
                <article className="pv-card pv-doc" key={x._id || i} style={{ '--i': i }}>
                  <header>
                    <span className="pv-num">{String(i + 1).padStart(2, '0')}</span>
                    <h2>{x.title || 'Policy'}</h2>
                    {x.badge && <span className="pv-chip">{x.badge}</span>}
                  </header>
                  <div className="pv-rich" dangerouslySetInnerHTML={{ __html: x.html }} />
                </article>
              ))}
            </div>
          </div>
        )}

        {/* ---------- ROOM RENT ---------- */}
        {kind === 'room' && rooms.length > 0 && (
          <div className="pv-stack">
            {rooms.map((g, k) => (
              <article id={`g${g._i}`} className="pv-card pv-room" key={g._id || g._i} style={{ '--i': k }}>
                <div className="pv-room-head">
                  <span className="pv-ico"><Ico n={g.icon} /></span>
                  <div>
                    <h2><Hl t={g.title} q={q} /></h2>
                    <small>{plural(g.rows.length, 'option')} available</small>
                  </div>
                  {g.badge && <span className="pv-chip">{g.badge}</span>}
                </div>
                {(g.image || g.description) && (
                  <div className={`pv-room-top${g.image ? '' : ' noimg'}`}>
                    {g.image && <img src={optImg(assetUrl(g.image))} alt={g.title || ''} loading="lazy" />}
                    {g.description && <p>{g.description}</p>}
                  </div>
                )}
                {g.rows.length > 0 && (
                  <div className="pv-scroll">
                    <table className="pv-tbl">
                      <thead><tr><th>SL</th><th>Bed / Room</th><th className="r">Charges</th></tr></thead>
                      <tbody>
                        {g.rows.map((r, n) => (
                          <tr key={n}>
                            <td><span className="pv-sl">{String(n + 1).padStart(2, '0')}</span></td>
                            <td><Hl t={r.label} q={q} /></td>
                            <td className="r"><Price v={r.value} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {/* ---------- EQUIPMENT ---------- */}
        {kind === 'equipment' && equip.length > 0 && (
          <div className="pv-grid">
            {equip.map((g, k) => (
              <article className="pv-card pv-eq" key={g._id || g._i} style={{ '--i': k }}>
                <div className="pv-eq-top">
                  <span className="pv-ico sm"><Ico n={g.icon} /></span>
                  {g.title && <h2><Hl t={g.title} q={q} /></h2>}
                  <span className="pv-chip">{plural(g.rows.length, 'item')}</span>
                </div>
                <ul>{g.rows.map((r, n) => <li key={n}><Hl t={r.label} q={q} /></li>)}</ul>
              </article>
            ))}
          </div>
        )}

        {/* ---------- FORMS ---------- */}
        {kind === 'form' && forms.length > 0 && (
          <div className="pv-grid pv-grid-fm">
            {forms.map((f, k) => (
              <article className="pv-card pv-fm" key={f._id || k} style={{ '--i': k }}>
                <span className="pv-ico"><Ico n="file" /></span>
                <div className="pv-fm-txt">
                  <h2><Hl t={f.title} q={q} /></h2>
                  {f.badge && <span className="pv-chip">{f.badge}</span>}
                  {f.description && <p><Hl t={f.description} q={q} /></p>}
                </div>
                {f.fileUrl
                  ? <a className="pv-btn" href={assetUrl(f.fileUrl)} target="_blank" rel="noopener noreferrer"><Ico n="download" size={18} />Download</a>
                  : <span className="pv-btn off">Coming soon</span>}
              </article>
            ))}
          </div>
        )}

        {/* ---------- note + help ---------- */}
        {hasItems && note && (
          <div className="pv-note"><Ico n="info" size={20} /><span>{note}</span></div>
        )}
        <section className="pv-cta">
          <div>
            <b>Need help or have a question?</b>
            <p>Our team is happy to assist you with admission, rooms and visiting guidelines.</p>
          </div>
          <div className="pv-cta-act">
            <Link className="pv-btn line" href="/contact">Contact us</Link>
            <Link className="pv-btn" href="/appointment">Book appointment</Link>
          </div>
        </section>
      </div>
    </div>
  );
}