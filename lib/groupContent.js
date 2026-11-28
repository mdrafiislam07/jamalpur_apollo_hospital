// All pages in a group (e.g. /services => every service). ISR cache 60s, on-demand revalidate on admin save.
// Order: 1) /pages/group/:group  2) /menu (old backend without the group route)  3) lib/defaults.json seed data
import defaults from './defaults.json';

const BASE = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

async function api(path) {
  try {
    const r = await fetch(`${BASE}${path}`, { next: { revalidate: 60, tags: ['site'] }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

const seed = (group) => (defaults.pages || []).filter((p) => p.group === group).sort((a, b) => (a.order || 0) - (b.order || 0));

export async function getGroupPages(group) {
  // 1) dedicated endpoint (title, slug, desc, banner)
  const g = await api(`/pages/group/${encodeURIComponent(group)}`);
  if (Array.isArray(g?.items) && g.items.length) return g.items;

  // 2) backend restart hoyni / purono backend: menu theke ei group er page gulo ber kori
  const m = await api('/menu');
  const entry = (m?.items || []).find((x) => x.group === group);
  const prefix = `/${group}/`;
  const fromMenu = (entry?.children || [])
    .filter((c) => c?.label && String(c.href || '').startsWith(prefix))
    .map((c) => {
      const slug = String(c.href).slice(prefix.length).split(/[?#/]/)[0];
      const d = (defaults.pages || []).find((p) => p.group === group && p.slug === slug);
      return { title: c.label, slug, desc: d?.desc || '', banner: d?.banner || '', type: d?.type || 'content' };
    })
    .filter((p) => p.slug);
  if (fromMenu.length) return fromMenu;

  // 3) seed data
  return seed(group);
}