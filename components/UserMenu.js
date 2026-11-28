'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from './AuthProvider';

const Svg = ({ children, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const MailSvg = () => <Svg size={19}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3.5 7.5l8.5 6 8.5-6" /></Svg>;
const UserSvg = () => <Svg size={19}><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.8-3.6 3.9-5.5 7.5-5.5s6.7 1.9 7.5 5.5" /></Svg>;
const GridSvg = () => <Svg><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></Svg>;
const CalSvg = () => <Svg><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M8 3v4M16 3v4M3.5 10h17" /></Svg>;
const LogoutSvg = () => <Svg><path d="M15 4h2.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H15M10 16l-4-4 4-4M6 12h10" /></Svg>;
const ChevSvg = () => <svg className="ch" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>;

const initials = (name) => String(name || 'U').trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join('') || 'U';

// Contact icon button (header e)
export function ContactBtn() {
  return <Link href="/contact" className="hd-ico-btn hd-contact" aria-label="Contact us" data-tip="Contact us"><MailSvg /></Link>;
}

// Account: login na thakle "Sign in" pill, thakle avatar chip + dropdown (Dashboard / Appointment / Log out)
export default function UserMenu() {
  const { user, logout } = useAuth() || {};
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const path = usePathname();

  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', down); document.addEventListener('touchstart', down); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('touchstart', down); document.removeEventListener('keydown', key); };
  }, [open]);

  if (!user) {
    return (
      <Link className="um-signin" href="/login" aria-label="Sign in">
        <span className="um-signin-ic"><UserSvg /></span>
        <span className="um-signin-t">Sign in</span>
      </Link>
    );
  }

  const admin = user.role === 'admin';
  const init = initials(user.name);
  const first = String(user.name || '').split(' ')[0];

  return (
    <div className="um" ref={ref}>
      <button type="button" className="um-chip" aria-haspopup="menu" aria-expanded={open} aria-label="Account menu" onClick={() => setOpen(!open)}>
        <span className="um-av">{init}<i className="um-dot" /></span>
        <span className="um-name">{first}</span>
        <ChevSvg />
      </button>

      {open && (
        <div className="um-menu" role="menu">
          <div className="um-head">
            <span className="um-av lg">{init}</span>
            <span className="um-who">
              <b>{user.name}</b>
              <small>{user.email || (admin ? 'Administrator' : 'Patient account')}</small>
            </span>
            {admin && <span className="um-badge">Admin</span>}
          </div>

          <Link role="menuitem" className="um-item" href={admin ? '/admin' : '/dashboard'}>
            <span className="um-ii"><GridSvg /></span>{admin ? 'Admin dashboard' : 'My dashboard'}
          </Link>
          <Link role="menuitem" className="um-item" href="/appointment">
            <span className="um-ii"><CalSvg /></span>Book appointment
          </Link>

          <div className="um-sep" />
          <button type="button" role="menuitem" className="um-item out" onClick={() => { setOpen(false); logout && logout(); }}>
            <span className="um-ii"><LogoutSvg /></span>Log out
          </button>
        </div>
      )}
    </div>
  );
}