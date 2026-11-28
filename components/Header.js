import { getSettings, getMenu } from '@/lib/content';
import { NAV } from '@/lib/data';
import HeaderClient from './HeaderClient';

// "Visitors & Patients" menu: database menu te na thakle ei menu automatic add hoy.
// Admin > Menu theke nijer "Visitors & Patients" item banale (label e "visitors" thakle) ei auto menu ar dekhabe na.
const PATIENT_MENU = {
  label: 'Visitors & Patients',
  href: '/visitors-policy',
  children: [
    { label: 'Visitors Policy', href: '/visitors-policy' },
    { label: 'Packages', href: '/packages' },
    { label: 'Room Rent', href: '/room-rent' },
    { label: 'Equipments', href: '/equipments' },
    { label: 'Forms', href: '/forms' }
  ]
};

// Menu item shape: { label, href, group, children: [{ label, href }], visible }
function normalizeMenu(raw) {
  const list = Array.isArray(raw) ? raw : raw?.items || [];
  const out = list
    .filter((m) => m && m.visible !== false && m.label)
    .map((m) => {
      const own = (m.children || []).filter((c) => c?.label && c?.href).map((c) => ({ label: c.label, href: c.href }));
      // Menu items linked to a page group get an automatic "All ..." entry first (e.g. "All Services" -> /services)
      const children = m.group && own.length ? [{ label: `All ${m.label}`, href: `/${m.group}` }, ...own] : own;
      return { label: m.label, href: m.group ? `/${m.group}` : m.href || own[0]?.href || '/', children: children.length ? children : undefined };
    });
  const base = out.length ? out : NAV;   // fall back to the static menu when the menu is empty
  return base.some((m) => /visitors/i.test(m.label)) ? base : [...base, PATIENT_MENU];
}

export default async function Header() {
  const [s, menu] = await Promise.all([getSettings(), getMenu().catch(() => null)]);
  const site = {
    siteName: s.siteName || '',
    logo: s.logo || '',
    emergency: s.emergency || '',
    emergencyTel: s.emergencyTel || '',
    hotline: s.hotline || '',
    facebook: s.facebook || ''
  };
  return <HeaderClient site={site} nav={normalizeMenu(menu)} />;
}