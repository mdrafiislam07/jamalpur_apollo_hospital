'use client';
import { useCallback, useEffect, useState } from 'react';
import '@/styles/patient.css';
import { adminApi, setPatientToken } from '@/lib/patientApi';

const TABS = [
  { k: 'policy', label: 'Visitors Policy' },
  { k: 'room', label: 'Room Rent' },
  { k: 'equipment', label: 'Equipments' },
  { k: 'form', label: 'Forms' },
];
const ICONS = ['stethoscope', 'bed', 'heart', 'shield', 'star', 'file', 'box', 'monitor'];
const EMPTY = { title: '', badge: '', icon: 'stethoscope', image: '', imagePublicId: '', description: '', content: '', fileUrl: '', filePublicId: '', items: [], order: 0, active: true };
const ROW = { room: ['Bed / room name', 'Charges (BDT)'], equipment: ['Equipment name'] };
const META_KEYS = ['eyebrow', 'title', 'accent', 'subtitle', 'note'];

const F = ({ label, hint, wide, children }) => (
  <label className={'pa-f' + (wide ? ' wide' : '')}>
    <span>{label}</span>
    {children}
    {hint && <em>{hint}</em>}
  </label>
);

// token = admin dashboard theke ashe (useAuth). Na dile patientApi nijei browser storage theke khuje.
export default function PatientAdmin({ token }) {
  if (token) setPatientToken(token);

  const [tab, setTab] = useState('room');
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const say = (m) => {
    setToast(m);
    setTimeout(() => setToast(''), 3500);
  };

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const d = await adminApi.list(tab);
      setItems(d.items || []);
      setMeta(d.meta || {});
    } catch (e) {
      say(e.message);
    }
    setBusy(false);
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const has = (...t) => t.includes(tab);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setRow = (i, k, v) => setForm((f) => ({ ...f, items: f.items.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
  const addRow = () => setForm((f) => ({ ...f, items: [...(f.items || []), { label: '', value: '' }] }));
  const delRow = (i) => setForm((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }));

  const saveMeta = async () => {
    try {
      const body = META_KEYS.reduce((o, k) => ({ ...o, [k]: meta[k] || '' }), {});
      await adminApi.saveMeta(tab, body);
      say('Heading saved');
    } catch (e) {
      say(e.message);
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!has('equipment') && !(form.title || '').trim()) return say('Title is required');
    setSaving(true);
    try {
      const body = {
        title: form.title || '',
        badge: form.badge || '',
        icon: form.icon || 'stethoscope',
        image: form.image || '',
        imagePublicId: form.imagePublicId || '',
        description: form.description || '',
        content: form.content || '',
        fileUrl: form.fileUrl || '',
        filePublicId: form.filePublicId || '',
        items: (form.items || []).filter((r) => (r.label || '').trim()).map((r) => ({ label: r.label.trim(), value: (r.value || '').trim() })),
        order: parseInt(form.order, 10) || 0,
        active: !!form.active,
      };
      if (form._id) await adminApi.update(form._id, body);
      else await adminApi.create({ ...body, type: tab });
      setForm(null);
      say('Saved');
      load();
    } catch (err) {
      say(err.message);
    }
    setSaving(false);
  };

  const remove = async (it) => {
    if (!confirm(`Delete "${it.title || 'this item'}"? This cannot be undone.`)) return;
    try {
      await adminApi.remove(it._id);
      say('Deleted');
      load();
    } catch (e) {
      say(e.message);
    }
  };

  const toggle = async (it) => {
    try {
      await adminApi.update(it._id, { active: !it.active });
      load();
    } catch (e) {
      say(e.message);
    }
  };

  const onImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      say('Uploading image…');
      const d = await adminApi.uploadImage(file);
      setForm((f) => ({ ...f, image: d.url, imagePublicId: d.publicId || '' }));
      say('Image uploaded');
    } catch (err) {
      say(err.message);
    }
  };

  const onPdf = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      say('Uploading PDF…');
      const d = await adminApi.uploadPdf(file);
      setForm((f) => ({ ...f, fileUrl: d.url, filePublicId: d.publicId || '' }));
      say('PDF uploaded');
    } catch (err) {
      say(err.message);
    }
  };

  const label = TABS.find((t) => t.k === tab).label;
  const summary = (it) =>
    [has('room', 'equipment') && `${(it.items || []).length} rows`, it.fileUrl && 'file attached', it.badge].filter(Boolean).join(' · ');

  return (
    <div className="pa">
      <div className="pa-top">
        <h1>Visitors &amp; Patients</h1>
        <p>Manage every page under the “Visitors &amp; Patients” menu. Packages is managed from its own admin page.</p>
      </div>

      <div className="pa-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.k} role="tab" aria-selected={tab === t.k} className={tab === t.k ? 'on' : ''} onClick={() => setTab(t.k)}>
            {t.label}
          </button>
        ))}
      </div>

      <section className="pa-card">
        <h2>Page heading</h2>
        <div className="pa-grid">
          <F label="Small label (eyebrow)"><input value={meta.eyebrow || ''} onChange={(e) => setMeta({ ...meta, eyebrow: e.target.value })} placeholder="Patient Information" /></F>
          <F label="Title"><input value={meta.title || ''} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="Room Rent" /></F>
          <F label="Highlighted word" hint="Shown in light blue after the title"><input value={meta.accent || ''} onChange={(e) => setMeta({ ...meta, accent: e.target.value })} placeholder="& Charges" /></F>
          <F label="Subtitle" wide><input value={meta.subtitle || ''} onChange={(e) => setMeta({ ...meta, subtitle: e.target.value })} /></F>
          <F label="Footer note" wide><input value={meta.note || ''} onChange={(e) => setMeta({ ...meta, note: e.target.value })} placeholder="Shown at the bottom of the page" /></F>
        </div>
        <button className="pa-btn" onClick={saveMeta}>Save heading</button>
      </section>

      <section className="pa-card">
        <div className="pa-head">
          <h2>{label} <span>{items.length}</span></h2>
          <button className="pa-btn" onClick={() => setForm({ ...EMPTY, order: items.length + 1 })}>+ Add new</button>
        </div>
        {busy ? (
          <p className="pa-mut">Loading…</p>
        ) : !items.length ? (
          <p className="pa-mut">Nothing here yet. Click “Add new”.</p>
        ) : (
          <ul className="pa-list">
            {items.map((it) => (
              <li key={it._id} className={it.active ? '' : 'off'}>
                <span className="pa-ord">{it.order}</span>
                <div className="pa-info">
                  <b>{it.title || (it.items?.[0]?.label ? it.items[0].label + '…' : 'Untitled')}</b>
                  <small>{summary(it) || '—'}</small>
                </div>
                <span className={'pa-pill ' + (it.active ? 'on' : '')}>{it.active ? 'Visible' : 'Hidden'}</span>
                <div className="pa-acts">
                  <button onClick={() => toggle(it)}>{it.active ? 'Hide' : 'Show'}</button>
                  <button onClick={() => setForm({ ...EMPTY, ...it, items: it.items || [] })}>Edit</button>
                  <button className="del" onClick={() => remove(it)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {form && (
        <div className="pa-modal" onMouseDown={(e) => e.target === e.currentTarget && setForm(null)}>
          <form className="pa-dialog" onSubmit={save}>
            <h2>{form._id ? 'Edit' : 'Add'} — {label}</h2>
            <div className="pa-grid">
              <F label={has('equipment') ? 'Group title (optional)' : 'Title'} wide>
                <input value={form.title || ''} onChange={(e) => set('title', e.target.value)} placeholder={has('room') ? 'General Accommodation' : ''} />
              </F>

              {has('room', 'form') && (
                <F label={has('form') ? 'File type label' : 'Badge'}><input value={form.badge || ''} onChange={(e) => set('badge', e.target.value)} placeholder={has('form') ? 'PDF' : 'Medicine Ward'} /></F>
              )}
              {has('room', 'equipment') && (
                <F label="Icon">
                  <select value={form.icon} onChange={(e) => set('icon', e.target.value)}>{ICONS.map((i) => <option key={i}>{i}</option>)}</select>
                </F>
              )}

              {has('room', 'form') && (
                <F label="Description" wide><textarea rows={3} value={form.description || ''} onChange={(e) => set('description', e.target.value)} /></F>
              )}

              {has('policy') && (
                <F label="Content" wide hint="Just type or paste normally, no HTML needed. A line like “1. Visiting Hours” becomes a heading, lines starting with “-” become bullet points, and a blank line starts a new paragraph.">
                  <textarea className="pa-plain" rows={16} value={form.content || ''} onChange={(e) => set('content', e.target.value)} placeholder={'1. Visiting Hours\n\nVisitors should follow the hospital visiting hours.\n\n2. Visitor Guidelines\n\n- Maintain silence\n- Follow staff instructions'} />
                </F>
              )}

              {has('room') && (
                <div className="pa-f wide">
                  <span>Image (optional)</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={onImage} />
                  {form.image && (
                    <>
                      <img className="pa-prev" src={form.image} alt="" />
                      <button type="button" className="pa-link" onClick={() => setForm((f) => ({ ...f, image: '', imagePublicId: '' }))}>Remove image</button>
                    </>
                  )}
                </div>
              )}

              {has('form') && (
                <div className="pa-f wide">
                  <span>File (PDF)</span>
                  <div className="pa-up">
                    <input value={form.fileUrl || ''} onChange={(e) => setForm((f) => ({ ...f, fileUrl: e.target.value, filePublicId: '' }))} placeholder="Paste an https:// link, or upload a PDF →" />
                    <input type="file" accept="application/pdf" onChange={onPdf} />
                  </div>
                  {form.fileUrl && <div className="pa-file">Current: {form.fileUrl}</div>}
                </div>
              )}

              {has('room', 'equipment') && (
                <div className="pa-f wide">
                  <span>{has('room') ? 'Rooms & charges' : 'Equipment list'}</span>
                  {(form.items || []).map((r, i) => (
                    <div className="pa-row" key={i}>
                      <input value={r.label || ''} onChange={(e) => setRow(i, 'label', e.target.value)} placeholder={ROW[tab][0]} />
                      {has('room') && <input value={r.value || ''} onChange={(e) => setRow(i, 'value', e.target.value)} placeholder={ROW[tab][1]} />}
                      <button type="button" className="pa-x" onClick={() => delRow(i)} aria-label="Remove row">×</button>
                    </div>
                  ))}
                  <button type="button" className="pa-add" onClick={addRow}>+ Add row</button>
                </div>
              )}

              <F label="Order" hint="Smaller number shows first"><input type="number" min="0" value={form.order} onChange={(e) => set('order', e.target.value)} /></F>
              <div className="pa-f pa-checks">
                <label><input type="checkbox" checked={!!form.active} onChange={(e) => set('active', e.target.checked)} /> Visible on website</label>
              </div>
            </div>
            <div className="pa-foot">
              <button type="button" className="pa-btn ghost" onClick={() => setForm(null)}>Cancel</button>
              <button type="submit" className="pa-btn" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            </div>
          </form>
        </div>
      )}

      {toast && <div className="pa-toast" role="status">{toast}</div>}
    </div>
  );
}