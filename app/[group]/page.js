import { notFound } from 'next/navigation';
import GroupGrid from '@/components/GroupGrid';
import { getGroupPages } from '@/lib/groupContent';
import { getSettings } from '@/lib/content';

export const revalidate = 60;
export const dynamicParams = true;
export function generateStaticParams() { return []; }

const HELP = 'Our team is available 24/7. Call us or book a doctor appointment online.';
const GROUPS = {
  services: { label: 'Our Services', noun: 'services', intro: 'Everything we offer, from 24/7 emergency care and ICU to diagnostics, pharmacy and patient support, all under one roof.', ctaTitle: 'Not sure which service you need?', ctaText: HELP },
  about: { label: 'About Us', noun: 'pages', intro: 'Learn about our hospital, our mission and the team behind your care.', ctaTitle: 'Have a question about our hospital?', ctaText: HELP },
  admission: { label: 'Admission', noun: 'pages', intro: 'Everything you need to know about admission, beds, billing and discharge.', ctaTitle: 'Need help with admission?', ctaText: HELP }
};
const OK = /^[a-z0-9-]{2,40}$/;
const metaOf = (g) => GROUPS[g] || { label: g.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase()), noun: 'pages', intro: '', ctaTitle: 'Need any help?', ctaText: HELP };

export async function generateMetadata({ params }) {
  const { group } = await params;
  if (!OK.test(group)) return { title: 'Page' };
  const m = metaOf(group);
  return { title: m.label, description: m.intro || undefined };
}

// /services, /about, /admission ...: premium card grid
export default async function GroupPage({ params }) {
  const { group } = await params;
  if (!OK.test(group)) notFound();
  const [pages, site] = await Promise.all([getGroupPages(group), getSettings()]);
  if (!pages.length) notFound();
  const m = metaOf(group);
  return (
    <GroupGrid
      group={group}
      label={m.label}
      intro={m.intro}
      noun={m.noun}
      pages={pages}
      hotline={site.hotline || site.emergency || ''}
      banner={site.banners?.[group]?.url || ''}      /* Admin > Banners tab theke; na thakle default blue hero */
      ctaTitle={m.ctaTitle}
      ctaText={m.ctaText}
    />
  );
}