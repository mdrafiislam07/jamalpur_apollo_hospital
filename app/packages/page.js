import { serverGet } from '@/lib/api';
import { getSettings } from '@/lib/content';
import { FALLBACK_PACKAGES } from '@/lib/data';
import { PageHero } from '@/components/Ui';
import PackageCatalog from '@/components/PackageCatalog';

export const metadata = { title: 'Checkup Packages & Test Booking' };
export const revalidate = 60;

export default async function Page() {
  const [list, meta, site] = await Promise.all([
    serverGet('/packages?limit=9', { items: FALLBACK_PACKAGES, total: FALLBACK_PACKAGES.length, page: 1, pages: 1 }),
    serverGet('/packages/meta', { departments: [], kinds: [] }),
    getSettings()
  ]);
  const items = list.items || [];
  return (
    <>
      <PageHero
        title="Packages & Test Booking"
        text="Pick a health package or individual tests, review your summary and confirm in a minute."
        banner={site.banners?.packages?.url}
      />
      <PackageCatalog
        initial={{ items, total: list.total ?? items.length, page: 1, pages: list.pages || 1 }}
        meta={meta}
        waBase=""
      />
    </>
  );
}