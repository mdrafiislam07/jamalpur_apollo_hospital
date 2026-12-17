'use client';
import '@/styles/packages.css';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import Icon from './Icons';
import { Alert } from './Ui';
import PkgPager from './PkgPager';
import PackageBookingModal from './PackageBookingModal';
import { FlaskIcon, CartIcon, TagIcon, ShieldIcon, HomeIcon, PhoneIcon } from './PkgIcons';
import { money, finalPrice, normItem, cartTotals, KIND_LABEL } from '@/lib/packagePricing';

const CART_KEY = 'jah_test_cart_v1';
const MAX_ITEMS = 30;
const SORTS = [['featured', 'Featured'], ['name', 'Name (A to Z)'], ['price-asc', 'Price: low to high'], ['price-desc', 'Price: high to low']];
const SIZES = [9, 18, 36];

function Card({ p, added, onToggle }) {
  const [more, setMore] = useState(false);
  const fin = finalPrice(p.price, p.discountPercent);
  const shown = more ? p.tests : p.tests.slice(0, 4);
  const hasMore = p.tests.length > 4 || !!p.preparation;
  return (
    <article className={`pk-card${added ? ' is-added' : ''}`}>
      <div className="pk-card-top">
        <span className="pk-ico"><FlaskIcon /></span>
        <span className={`pk-chip ${p.kind}`}>{KIND_LABEL[p.kind]}</span>
        {p.badge && <span className="pk-ribbon">{p.badge}</span>}
      </div>
      <h3>{p.name}</h3>
      {p.department && <p className="pk-dept"><TagIcon width={14} height={14} />{p.department}</p>}
      {p.description && <p className="pk-desc">{p.description}</p>}
      {shown.length > 0 && (
        <ul className="pk-tests">{shown.map((t, i) => <li key={`${t}-${i}`}><Icon name="check" size={14} />{t}</li>)}</ul>
      )}
      {more && p.preparation && <p className="pk-prep"><b>Preparation:</b> {p.preparation}</p>}
      {hasMore && <button type="button" className="pk-more" onClick={() => setMore(!more)}>{more ? 'Show less' : 'View details'}</button>}
      {p.reportTime && <p className="pk-report"><Icon name="clock" size={14} />Report: {p.reportTime}</p>}
      <div className="pk-foot">
        <div className="pk-price">
          {p.discountPercent > 0 && <s>{money(p.price)}</s>}
          <b>{money(fin)}</b>
          {p.discountPercent > 0 && <em>{p.discountPercent}% off</em>}
        </div>
        <button type="button" className={`pk-add${added ? ' on' : ''}`} onClick={() => onToggle(p)} aria-pressed={added}>
          {added ? <><Icon name="check" size={16} />Added. Tap to remove</> : <><CartIcon width={16} height={16} />Add to booking</>}
        </button>
      </div>
    </article>
  );
}

export default function PackageCatalog({ initial, meta, waBase = '' }) {
  const [data, setData] = useState({ ...initial, items: (initial.items || []).map(normItem) });
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [dept, setDept] = useState('');
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(9);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');

  const [cart, setCart] = useState([]);
  const [cartReady, setCartReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);

  const topRef = useRef(null);
  const firstRun = useRef(true);
  const reqId = useRef(0);

  // Load the saved booking list (browser only)
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      if (Array.isArray(raw)) setCart(raw.filter((i) => i && i._id).slice(0, MAX_ITEMS).map(normItem));
    } catch { /* ignore */ }
    setCartReady(true);
  }, []);
  useEffect(() => {
    if (!cartReady) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* ignore */ }
  }, [cart, cartReady]);

  // Fetch whenever a filter changes (the first render uses the server data)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return undefined; }
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      setLoading(true); setErr('');
      try {
        const qs = new URLSearchParams({ page, limit, sort });
        if (q.trim()) qs.set('q', q.trim());
        if (kind) qs.set('kind', kind);
        if (dept) qs.set('department', dept);
        const d = await api(`/packages?${qs}`);
        if (id === reqId.current) setData({ ...d, items: (d.items || []).map(normItem) });
      } catch (e) {
        if (id === reqId.current) setErr(e.message);
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [q, kind, dept, sort, page, limit]);

  const change = (setter) => (v) => { setter(v); setPage(1); };
  const goPage = (n) => { setPage(n); topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const filtered = !!(q || kind || dept);
  const reset = () => { setQ(''); setKind(''); setDept(''); setSort('featured'); setPage(1); };

  const inCart = (id) => cart.some((i) => i._id === id);
  const toggle = (p) => {
    setNotice('');
    if (inCart(p._id)) return setCart(cart.filter((i) => i._id !== p._id));
    if (cart.length >= MAX_ITEMS) return setNotice(`You can book up to ${MAX_ITEMS} items at once.`);
    return setCart([...cart, p]);
  };

  const t = cartTotals(cart);
  const kc = Object.fromEntries((meta?.kinds || []).map((k) => [k.kind, k.count]));
  const allCount = (kc.package || 0) + (kc.test || 0);
  const from = data.total ? (data.page - 1) * limit + 1 : 0;
  const to = Math.min(data.total || 0, data.page * limit);

  return (
    <div className="pk">
      <section className="container section">
        <div className="pk-filters">
          <div className="pk-search">
            <Icon name="search" size={18} />
            <input type="search" value={q} onChange={(e) => change(setQ)(e.target.value)} placeholder="Search a test, package or department" aria-label="Search tests and packages" maxLength={80} />
            {q && <button type="button" onClick={() => change(setQ)('')} aria-label="Clear search"><Icon name="x" size={16} /></button>}
          </div>
          <div className="pk-seg" role="group" aria-label="Type">
            <button type="button" className={!kind ? 'on' : ''} onClick={() => change(setKind)('')}>All{allCount ? <small>{allCount}</small> : null}</button>
            <button type="button" className={kind === 'package' ? 'on' : ''} onClick={() => change(setKind)('package')}>Packages{kc.package ? <small>{kc.package}</small> : null}</button>
            <button type="button" className={kind === 'test' ? 'on' : ''} onClick={() => change(setKind)('test')}>Tests{kc.test ? <small>{kc.test}</small> : null}</button>
          </div>
          <select value={dept} onChange={(e) => change(setDept)(e.target.value)} aria-label="Department">
            <option value="">All departments</option>
            {(meta?.departments || []).map((d) => <option key={d.name} value={d.name}>{d.name} ({d.count})</option>)}
          </select>
          <select value={sort} onChange={(e) => change(setSort)(e.target.value)} aria-label="Sort by">
            {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>

        <div className="pk-layout">
          <div className="pk-main" ref={topRef}>
            <div className="pk-meta">
              <span>{data.total ? `Showing ${from} to ${to} of ${data.total.toLocaleString('en-US')} ${data.total === 1 ? 'item' : 'items'}` : 'No items to show'}</span>
              <span className="pk-meta-r">
                {filtered && <button type="button" className="pk-link" onClick={reset}>Clear filters</button>}
                <label>Show <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}>{SIZES.map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
              </span>
            </div>

            <Alert>{err}</Alert>
            <Alert>{notice}</Alert>

            {data.items.length === 0 && !loading ? (
              <div className="pk-empty">
                <FlaskIcon width={34} height={34} />
                <h3>{filtered ? 'No matching tests or packages' : 'Packages will be added soon'}</h3>
                <p>{filtered ? 'Try a different spelling or clear the filters.' : 'Please call our hotline to book a checkup.'}</p>
                {filtered && <button type="button" className="btn btn-primary" onClick={reset}>Clear filters</button>}
              </div>
            ) : (
              <div className={`pk-grid${loading ? ' loading' : ''}`} aria-busy={loading}>
                {data.items.map((p) => <Card key={p._id} p={p} added={inCart(p._id)} onToggle={toggle} />)}
              </div>
            )}

            <PkgPager page={data.page || 1} pages={data.pages || 1} onChange={goPage} />
            <p className="pk-note">Prices may change. Please contact us for the most up-to-date information.</p>
          </div>

          {drawer && <div className="pk-scrim" onClick={() => setDrawer(false)} />}
          <aside className={`pk-cart${drawer ? ' open' : ''}`} aria-label="Booking summary">
            <div className="pk-cart-head">
              <CartIcon />
              <h2>Booking summary</h2>
              <span className="pk-count">{cart.length}</span>
              <button type="button" className="pk-cart-close" onClick={() => setDrawer(false)} aria-label="Close summary"><Icon name="x" size={18} /></button>
            </div>
            <div className="pk-cart-body">
              {cart.length === 0 ? (
                <p className="pk-cart-empty">Your selected tests and packages will appear here.</p>
              ) : (
                <>
                  <ul className="pk-lines">
                    {cart.map((i) => (
                      <li key={i._id}>
                        <span className="nm">{i.name}</span>
                        <span className="pr">{money(finalPrice(i.price, i.discountPercent))}</span>
                        <button type="button" onClick={() => toggle(i)} aria-label={`Remove ${i.name}`}><Icon name="x" size={14} /></button>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="pk-link" onClick={() => setCart([])}>Remove all</button>
                </>
              )}
              <dl className="pk-sum">
                <div><dt>Subtotal</dt><dd>{money(t.subtotal)}</dd></div>
                <div><dt>Discount</dt><dd>{t.discount > 0 ? `- ${money(t.discount)}` : money(0)}</dd></div>
                <div className="total"><dt>Total</dt><dd>{money(t.total)}</dd></div>
              </dl>
              <button type="button" className="btn btn-primary btn-lg pk-confirm" disabled={cart.length === 0} onClick={() => { setDrawer(false); setModal(true); }}>Confirm booking</button>
              <ul className="pk-trust">
                <li><ShieldIcon width={16} height={16} />Pay at the center. No online payment needed.</li>
                <li><HomeIcon width={16} height={16} />Home sample collection is available.</li>
                <li><PhoneIcon width={16} height={16} />Our team confirms your booking by phone.</li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {cart.length > 0 && !drawer && (
        <div className="pk-bar">
          <div><b>{cart.length}</b> {cart.length === 1 ? 'item' : 'items'} <span>{money(t.total)}</span></div>
          <button type="button" className="btn btn-primary" onClick={() => setDrawer(true)}>View summary</button>
        </div>
      )}

      {modal && (
        <PackageBookingModal
          items={cart}
          waBase={waBase}
          onClose={() => setModal(false)}
          onDone={() => setCart([])}
        />
      )}
    </div>
  );
}