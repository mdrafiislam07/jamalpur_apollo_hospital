'use client';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Icon from './Icons';
import SearchBox from './SearchBox';
import UserMenu, { ContactBtn } from './UserMenu';
import { NAV } from '@/lib/data';
import { cld } from '@/lib/img';
import { useAuth } from './AuthProvider';

// Premium emblem (admin e logo upload na thakle eta dekhabe)
const Emblem = () => (
  <svg viewBox="0 0 32 32" width="30" height="30" fill="none" aria-hidden="true">
    <path d="M13.5 3.5h5V10H25v5h-6.5v6.5h-5V15H7v-5h6.5z" fill="#fff" />
    <path d="M4.5 27h5.5l2.2-3.4 3.2 6.2 2.5-4.6 1.5 1.8h8" stroke="#fff" strokeOpacity=".92" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// "Apollo Hospital Jamalpur" -> main "Apollo Hospital", sub "Jamalpur"
function splitName(name) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (w.length >= 3) return { main: w.slice(0, -1).join(' '), sub: w[w.length - 1] };
  if (w.length === 2) return { main: w[0], sub: w[1] };
  return { main: w[0] || '', sub: '' };
}

export default function HeaderClient({ site, nav = NAV }) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState(null);
  const path = usePathname();
  const topRef = useRef(null);
  const { user, logout } = useAuth() || {};
  const callNo = site.hotline || site.emergency;
  const callTel = site.hotline || site.emergencyTel;
  const { main, sub: subName } = splitName(site.siteName);

  useEffect(() => { setOpen(false); setSub(null); }, [path]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    if (topRef.current) document.documentElement.style.setProperty('--hh', topRef.current.offsetHeight + 'px');
  }, [open]);

  return (
    <header className="site-header">
      <div className="topbar" ref={topRef}>
        <div className="container hd-in">
          <Link href="/" className="hb" aria-label={`${site.siteName} home`}>
            <span className={`hb-tile${site.logo ? ' img' : ''}`}>
              {site.logo
                ? <img src={cld(site.logo, 'h_120,c_limit,q_auto,f_auto')} alt="" />
                : <Emblem />}
            </span>
            <span className="hb-txt">
              <b>{main}</b>
              {subName && <small>{subName}</small>}
            </span>
          </Link>

          {/* search: desktop e pill, phone e icon (full-screen) */}
          <SearchBox />

          <div className="hd-right">
            {site.emergency && (
              <a className="hd-call" href={`tel:${site.emergencyTel}`}>
                <span className="hd-call-ico"><Icon name="phone" size={18} /></span>
                <span className="hd-call-txt"><small>Emergency 24/7</small><b>{site.emergency}</b></span>
              </a>
            )}
            {site.facebook && (
              <a className="hd-ico-btn hd-fb" href={site.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" data-tip="Facebook">
                <Icon name="fb" size={18} />
              </a>
            )}
            <ContactBtn />
            <UserMenu />
            <Link href="/appointment" className="btn btn-primary hd-appt">Doctor Appointment</Link>
          </div>

          <button className="burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'x' : 'menu'} size={26} />
          </button>
        </div>
      </div>

      <nav className={`mainnav ${open ? 'open' : ''}`} aria-label="Main">
        <ul className="container nav-list">
          {nav.map((item) => {
            const hs = [item.href, ...(item.children || []).map((c) => c.href)].map((h) => h.split('?')[0]);
            const active = item.href === '/' ? path === '/' : hs.some((h) => h !== '/' && (path === h || path.startsWith(h.split('/').slice(0, 2).join('/') + '/') || path === h.split('/').slice(0, 2).join('/')));
            const isOpen = sub === item.label;
            return (
              <li key={item.label} className={`nav-item ${active ? 'active' : ''} ${isOpen ? 'sub-open' : ''}`}>
                <div className="nav-row">
                  {/* Nam e click = sorasori page e jabe (All Services / All About ...). Phone menu o bondho hoye jabe */}
                  <Link href={item.href} onClick={() => { setOpen(false); setSub(null); }}>{item.label}</Link>
                  {/* Chhoto arrow e click = shudhu dropdown khulbe/bondho hobe */}
                  {item.children && (
                    <button
                      type="button"
                      className="chev"
                      aria-label={`${item.label} submenu`}
                      aria-expanded={isOpen}
                      onClick={() => setSub(isOpen ? null : item.label)}
                    >
                      <Icon name="down" size={16} />
                    </button>
                  )}
                </div>
                {item.children && (
                  <ul className="dropdown">
                    {item.children.map((c) => <li key={c.label}><Link href={c.href} onClick={() => { setOpen(false); setSub(null); }}>{c.label}</Link></li>)}
                  </ul>
                )}
              </li>
            );
          })}
          <li className="nav-mobile-extra">
            {callTel && <a className="btn btn-primary" href={`tel:${callTel}`}>Call {callNo}</a>}
            <Link className="btn btn-light" href="/appointment">Doctor Appointment</Link>
            <Link className="btn btn-light" href="/contact">Contact us</Link>
            {user
              ? <button type="button" className="btn btn-light" onClick={logout}>Log out</button>
              : <Link className="btn btn-light" href="/login">Sign in</Link>}
          </li>
        </ul>
      </nav>
    </header>
  );
}