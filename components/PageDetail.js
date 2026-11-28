import Link from 'next/link';
import { cld } from '@/lib/img';
import '@/styles/detail.css';

const LABELS = { services: 'Services', about: 'About', admission: 'Admission' };
const labelOf = (g) => LABELS[g] || g.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

// Left: banner + 2nd image below it (natural size, no cropping). Right: all the information.
export default function PageDetail({ page, site, group, siblings = [] }) {
  const imgs = [[page.banner, 'banner'], [page.image2, 'image2']].filter(([u]) => u);
  const i = siblings.findIndex((s) => s.slug === page.slug);
  const prev = i > 0 ? siblings[i - 1] : null;
  const next = i >= 0 && i < siblings.length - 1 ? siblings[i + 1] : null;

  return (
    <>
      <nav className="dx-crumb container" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span>
        <Link href={`/${group}`}>{labelOf(group)}</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{page.title}</span>
      </nav>

      <section className={`dx container ${imgs.length ? '' : 'dx-solo'}`}>
        {imgs.length > 0 && (
          <aside className="dx-media" aria-label="Photos">
            {imgs.map(([url, k], n) => (
              <figure key={k}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cld(url, 'w_1000,c_limit')} alt={n === 0 ? page.title : `${page.title} - 2`} loading={n === 0 ? 'eager' : 'lazy'} fetchPriority={n === 0 ? 'high' : 'auto'} />
              </figure>
            ))}
          </aside>
        )}

        <article className="dx-main">
          <h1 className="dx-title">{page.title}</h1>
          {page.subtitle && <h2 className="dx-sub">{page.subtitle}</h2>}
          {page.desc && !page.content && <p>{page.desc}</p>}
          {/* content is sanitized on the server (sanitize-html) */}
          <div className="rich dx-body" dangerouslySetInnerHTML={{ __html: page.content || '' }} />

          <div className="dx-cta">
            <a className="btn btn-primary" href={`tel:${site.hotline}`}>Call {site.hotline}</a>
            <Link className="btn btn-outline" href="/appointment">Doctor Appointment</Link>
          </div>

          {(prev || next) && (
            <nav className="dx-pn" aria-label="Next and previous">
              {prev ? <Link href={`/${group}/${prev.slug}`}>← {prev.title}</Link> : <span />}
              {next ? <Link href={`/${group}/${next.slug}`}>{next.title} →</Link> : <span />}
            </nav>
          )}
        </article>
      </section>
    </>
  );
}