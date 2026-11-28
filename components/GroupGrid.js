'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Icon from './Icons';
import { cld } from '@/lib/img';
import '@/styles/group.css';

const pad = (n) => String(n).padStart(2, '0');
const T = 'c_fill,g_auto,q_auto,f_auto';

// Hero (admin banner ba default blue) + floating search bar + image card grid for /services, /about, /admission ...
export default function GroupGrid({
  group, label, intro, noun = 'pages', pages, hotline = '', banner = '',
  ctaTitle = 'Need any help?', ctaText = 'Our team is available 24/7. Call us or book a doctor appointment online.'
}) {
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? pages.filter((p) => `${p.title} ${p.desc || ''}`.toLowerCase().includes(s)) : pages;
  }, [q, pages]);
  const tel = String(hotline).replace(/[^\d+]/g, '');
  const clear = () => { setQ(''); inputRef.current?.focus(); };

  return (
    <>
      <section className={`gp-hero${banner ? ' has-img' : ''}`}>
        {banner && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="gp-hero-img"
              src={cld(banner, `w_1920,h_640,${T}`)}
              srcSet={`${cld(banner, `w_768,h_512,${T}`)} 768w, ${cld(banner, `w_1280,h_560,${T}`)} 1280w, ${cld(banner, `w_1920,h_640,${T}`)} 1920w`}
              sizes="100vw"
              alt=""
              fetchPriority="high"
            />
            <span className="gp-hero-veil" aria-hidden="true" />
          </>
        )}
        <span className="gp-orb gp-orb1" aria-hidden="true" />
        <span className="gp-orb gp-orb2" aria-hidden="true" />
        <div className="container gp-hero-in">
          <nav className="gp-crumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">{label}</span>
          </nav>
          <h1>{label}</h1>
          {intro && <p className="gp-intro">{intro}</p>}
        </div>
      </section>

      <section className="gp container">
        <div className="gp-bar">
          <label className="gp-search">
            <Icon name="search" size={20} />
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={`Search ${noun}...`}
              aria-label={`Search ${noun}`}
            />
            {q && <button type="button" className="gp-clear" onClick={clear} aria-label="Clear search"><Icon name="x" size={16} /></button>}
          </label>
          <span className="gp-count" aria-live="polite"><b>{list.length}</b> {noun}</span>
        </div>

        {list.length === 0 ? (
          <div className="gp-empty">
            <Icon name="search" size={34} />
            <p>No {noun} match &ldquo;{q}&rdquo;.</p>
            <button type="button" className="btn btn-outline btn-sm" onClick={clear}>Clear search</button>
          </div>
        ) : (
          <ul className="gp-grid">
            {list.map((p, i) => (
              <li key={p.slug} style={{ '--i': Math.min(i, 14) }}>
                <Link href={`/${group}/${p.slug}`} className="gp-card">
                  <span className="gp-media">
                    {p.banner ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        className="gp-img"
                        src={cld(p.banner, 'w_800,h_600,c_fill,g_auto,q_auto,f_auto')}
                        alt=""
                        width="800"
                        height="600"
                        loading={i < 4 ? 'eager' : 'lazy'}
                      />
                    ) : (
                      <span className="gp-ph" aria-hidden="true"><Icon name="steth" size={58} /></span>
                    )}
                    <span className="gp-shade" aria-hidden="true" />
                    <span className="gp-num" aria-hidden="true">{pad(i + 1)}</span>
                    <span className="gp-go" aria-hidden="true"><Icon name="right" size={18} /></span>
                    <h3 className="gp-name">{p.title}</h3>
                  </span>
                  {p.desc && (
                    <span className="gp-body">
                      <span className="gp-desc">{p.desc}</span>
                      <span className="gp-more">View details <Icon name="right" size={14} /></span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* Help panel: simple, clean, one accent colour */}
        <aside className="gp-help" aria-label="Contact">
          <span className="gp-help-ico" aria-hidden="true"><Icon name="phone" size={24} /></span>
          <div className="gp-help-txt">
            <h2>{ctaTitle}</h2>
            <p>{ctaText}</p>
          </div>
          <div className="gp-help-act">
            {tel && (
              <a className="gp-help-call" href={`tel:${tel}`}>
                <small>Call 24/7</small>
                <b>{hotline}</b>
              </a>
            )}
            <Link className="btn btn-primary" href="/appointment">Book Appointment</Link>
          </div>
        </aside>
      </section>
    </>
  );
}