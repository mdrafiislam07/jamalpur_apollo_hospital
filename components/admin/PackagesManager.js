'use client';
import '@/styles/packages.css';
import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { Alert, Field } from '@/components/Ui';
import PkgPager from '@/components/PkgPager';
import PackageBookingsAdmin from './PackageBookingsAdmin';
import { money, finalPrice, KIND_LABEL } from '@/lib/packagePricing';

const blank = {
  name: '', price: '', kind: 'test', department: '', discountPercent: '', badge: '', reportTime: '',
  description: '', testsText: '', preparation: '', order: '', isActive: true
};
const toForm = (p) => ({
  name: p.name, price: p.price, kind: p.kind || 'package', department: p.department || '',
  discountPercent: p.discountPercent || '', badge: p.badge || '', reportTime: p.reportTime || '',
  description: p.description || '', testsText: (p.tests || []).join('\n'), preparation: p.preparation || '',
  order: p.order ?? 0, isActive: p.isActive !== false
});

// ---------------- Catalog tab: add / edit / delete / show-hide ----------------
function ItemsTab({ token }) {
  const [list, setList] = useState(null);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [dept, setDept] = useState('');
  const [page, setPage] = useState(1);
  const [depts, setDepts] = useState([]);
  const [form, setForm] = useState(blank);
  const [editId, setEditId] = useState(null);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ page, limit: 20 });
      if (q) qs.set('q', q);
      if (kind) qs.set('kind', kind);
      if (dept) qs.set('department', dept);
      setList(await api(`/packages/all?${qs}`, { token }));
    } catch (e) { setErr(e.message); }
  }, [token, page, q, kind, dept]);
  useEffect(() => { load(); }, [load]);

  const loadDepts = useCallback(async () => {
    try { setDepts((await api('/packages/meta')).departments || []); } catch { /* ignore */ }
  }, []);
  useEffect(() => { loadDepts(); }, [loadDepts]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const reset = () => { setForm(blank); setEditId(null); };

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try {
      const body = {
        name: form.name.trim(),
        price: Number(form.price),
        kind: form.kind,
        department: form.department.trim(),
        discountPercent: form.discountPercent === '' ? 0 : Number(form.discountPercent),
        badge: form.badge.trim(),
        reportTime: form.reportTime.trim(),
        preparation: form.preparation.trim(),
        description: form.description.trim(),
        tests: form.testsText.split('\n').map((t) => t.trim()).filter(Boolean),
        isActive: form.isActive
      };
      if (form.order !== '') body.order = Number(form.order);
      if (editId) await api(`/packages/${editId}`, { method: 'PUT', token, body });
      else await api('/packages', { method: 'POST', token, body });
      setOk(editId ? 'Item updated' : 'Item added');
      reset(); await Promise.all([load(), loadDepts()]);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const edit = (p) => {
    setEditId(p._id); setForm(toForm(p)); setOk(''); setErr('');
    document.getElementById('pkg-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggle = async (p) => {
    setErr(''); setOk('');
    try { await api(`/packages/${p._id}`, { method: 'PUT', token, body: { isActive: !p.isActive } }); await load(); }
    catch (x) { setErr(x.message); }
  };

  const del = async (p) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    setErr(''); setOk('');
    try {
      await api(`/packages/${p._id}`, { method: 'DELETE', token });
      setOk('Item deleted'); if (editId === p._id) reset();
      await Promise.all([load(), loadDepts()]);
    } catch (x) { setErr(x.message); }
  };

  return (
    <div>
      <Alert>{err}</Alert><Alert type="ok">{ok}</Alert>

      <form id="pkg-form" className="card form-grid" onSubmit={submit}>
        <h3 className="full">{editId ? 'Edit item' : 'Add a test or package'}</h3>
        <Field label="Name *"><input required value={form.name} onChange={set('name')} placeholder="e.g. HbA1c or Basic Health Checkup" maxLength={120} /></Field>
        <Field label="Price (৳) *"><input required type="number" min="0" value={form.price} onChange={set('price')} /></Field>
        <Field label="Type">
          <select value={form.kind} onChange={set('kind')}><option value="test">Single test</option><option value="package">Health package</option></select>
        </Field>
        <Field label="Department" hint="Pick an existing one or type a new one">
          <input list="pk-dept-list" value={form.department} onChange={set('department')} placeholder="e.g. Biochemistry" maxLength={80} />
          <datalist id="pk-dept-list">{depts.map((d) => <option key={d.name} value={d.name} />)}</datalist>
        </Field>
        <Field label="Discount (%)" hint="0 to 100, shown as a sale price"><input type="number" min="0" max="100" value={form.discountPercent} onChange={set('discountPercent')} /></Field>
        <Field label="Badge" hint="Short label such as Popular or New"><input value={form.badge} onChange={set('badge')} maxLength={24} /></Field>
        <Field label="Report time" hint="e.g. Same day, Next day"><input value={form.reportTime} onChange={set('reportTime')} maxLength={60} /></Field>
        <Field label="Order" hint="Smaller number shows first (empty = last)"><input type="number" min="0" value={form.order} onChange={set('order')} /></Field>
        <label className="cms-check"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Show on the website</label>
        <div className="full">
          <Field label="Included tests" hint="One per line. Mostly used for health packages."><textarea rows={6} value={form.testsText} onChange={set('testsText')} placeholder={'CBC\nBlood Sugar (F)\nECG'} /></Field>
        </div>
        <div className="full">
          <Field label="Patient preparation (optional)" hint="e.g. 8 to 10 hours fasting"><textarea rows={2} maxLength={500} value={form.preparation} onChange={set('preparation')} /></Field>
        </div>
        <div className="full">
          <Field label="Short description (optional)"><textarea rows={2} maxLength={1000} value={form.description} onChange={set('description')} /></Field>
        </div>
        <div className="row-actions full">
          <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Saving…' : editId ? 'Update item' : 'Add item'}</button>
          {editId && <button type="button" className="btn btn-outline btn-lg" onClick={reset}>Cancel</button>}
        </div>
      </form>

      <div className="pka-filters">
        <input type="search" placeholder="Search by name or department" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}>
          <option value="">All types</option><option value="package">Health packages</option><option value="test">Single tests</option>
        </select>
        <select value={dept} onChange={(e) => { setDept(e.target.value); setPage(1); }}>
          <option value="">All departments</option>
          {depts.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
        </select>
      </div>

      <div className="admin-list">
        {!list && <p>Loading…</p>}
        {list && <p className="muted">{list.total.toLocaleString('en-US')} {list.total === 1 ? 'item' : 'items'}</p>}
        {list?.items.length === 0 && <p className="muted">Nothing found. Add an item above or use Bulk import.</p>}
        {list?.items.map((p) => (
          <div className="admin-row" key={p._id} style={{ flexWrap: 'wrap' }}>
            <div className="grow">
              <b>{p.name}</b>
              <span className={`pk-chip ${p.kind}`} style={{ marginLeft: 8 }}>{KIND_LABEL[p.kind] || p.kind}</span>
              {!p.isActive && <span className="mini warn">Hidden</span>}
              {p.badge && <span className="mini">{p.badge}</span>}
              <small>
                {p.department || 'No department'} · {p.discountPercent > 0 ? `${money(finalPrice(p.price, p.discountPercent))} (was ${money(p.price)}, ${p.discountPercent}% off)` : money(p.price)}
                {p.tests?.length ? ` · ${p.tests.length} included tests` : ''}
              </small>
            </div>
            <div className="row-actions">
              <button type="button" className="btn btn-sm btn-outline" onClick={() => toggle(p)}>{p.isActive ? 'Hide' : 'Show'}</button>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => edit(p)}>Edit</button>
              <button type="button" className="btn btn-sm btn-del" onClick={() => del(p)}>Delete</button>
            </div>
          </div>
        ))}
        {list && <PkgPager page={list.page} pages={list.pages} onChange={setPage} />}
      </div>
    </div>
  );
}

// ---------------- Bulk import tab ----------------
const kindOf = (s) => (/pack/i.test(s || '') ? 'package' : 'test');

function parseLines(text, defKind, defDept) {
  const rows = [];
  const bad = [];
  text.split('\n').forEach((line, i) => {
    const raw = line.trim();
    if (!raw) return;
    const sep = raw.includes('\t') ? '\t' : raw.includes('|') ? '|' : ',';
    const [name, price, department, kind] = raw.split(sep).map((s) => s.trim());
    if (i === 0 && /^name$/i.test(name || '')) return;   // header row
    const p = Number(String(price || '').replace(/[^\d.]/g, ''));
    if (!name || name.length < 2 || name.length > 120 || !price || Number.isNaN(p)) { bad.push(i + 1); return; }
    rows.push({ name, price: p, department: (department || defDept || '').slice(0, 80), kind: kind ? kindOf(kind) : defKind });
  });
  return { rows, bad };
}

function ImportTab({ token }) {
  const [text, setText] = useState('');
  const [defKind, setDefKind] = useState('test');
  const [defDept, setDefDept] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const { rows, bad } = parseLines(text, defKind, defDept);

  const run = async () => {
    setErr(''); setOk(''); setBusy(true);
    try {
      let created = 0; let skipped = 0;
      for (let i = 0; i < rows.length; i += 400) {
        const r = await api('/packages/import', { method: 'POST', token, body: { rows: rows.slice(i, i + 400) } });
        created += r.created; skipped += r.skipped;
      }
      setOk(`Imported ${created} ${created === 1 ? 'item' : 'items'}${skipped ? `, skipped ${skipped} duplicates` : ''}.`);
      setText('');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  return (
    <div className="card form-grid">
      <h3 className="full">Bulk import tests</h3>
      <p className="muted full">Paste one item per line as <code>Name | Price | Department | Type</code>. Department and Type are optional. You can also paste rows copied from Excel or Google Sheets.</p>
      <Field label="Default type"><select value={defKind} onChange={(e) => setDefKind(e.target.value)}><option value="test">Single test</option><option value="package">Health package</option></select></Field>
      <Field label="Default department" hint="Used when a line has no department"><input value={defDept} onChange={(e) => setDefDept(e.target.value)} maxLength={80} /></Field>
      <div className="full">
        <Field label="Rows"><textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} placeholder={'CBC | 400 | Hematology\nHbA1c | 900 | Biochemistry\nBasic Health Checkup | 2500 | Health Package | package'} /></Field>
      </div>
      <div className="full">
        <Alert>{err}</Alert><Alert type="ok">{ok}</Alert>
        {text.trim() && <p className="muted">{rows.length} valid {rows.length === 1 ? 'row' : 'rows'}{bad.length ? `. Check line ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? '…' : ''} (needs a name and a price).` : '.'}</p>}
      </div>
      <div className="row-actions full">
        <button type="button" className="btn btn-primary btn-lg" disabled={busy || rows.length === 0 || bad.length > 0} onClick={run}>{busy ? 'Importing…' : `Import ${rows.length || ''} items`}</button>
      </div>
    </div>
  );
}

// Admin > Packages
export default function PackagesManager({ token }) {
  const [tab, setTab] = useState('items');
  const [pending, setPending] = useState(0);

  useEffect(() => {
    api('/packages/bookings?limit=1&status=pending', { token }).then((d) => setPending(d.total || 0)).catch(() => {});
  }, [token, tab]);

  return (
    <div className="pka">
      <div className="pka-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'items'} className={tab === 'items' ? 'on' : ''} onClick={() => setTab('items')}>Catalog</button>
        <button type="button" role="tab" aria-selected={tab === 'import'} className={tab === 'import' ? 'on' : ''} onClick={() => setTab('import')}>Bulk import</button>
        <button type="button" role="tab" aria-selected={tab === 'bookings'} className={tab === 'bookings' ? 'on' : ''} onClick={() => setTab('bookings')}>
          Bookings{pending > 0 && <span className="pka-badge">{pending}</span>}
        </button>
      </div>
      {tab === 'items' && <ItemsTab token={token} />}
      {tab === 'import' && <ImportTab token={token} />}
      {tab === 'bookings' && <PackageBookingsAdmin token={token} />}
    </div>
  );
}