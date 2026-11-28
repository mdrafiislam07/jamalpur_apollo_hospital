'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Alert, Field } from '@/components/Ui';
import RichEditor from '@/components/RichEditor';
import ImageUpload from '@/components/ImageUpload';
import '@/styles/cms.css';

const TYPES = [
  ['content', 'Normal content page'],
  ['team', 'Management Team (dynamic)'],
  ['staff', 'All Staff (dynamic)'],
  ['faq', 'FAQ (dynamic)'],
  ['career', 'Career / Jobs (dynamic)'],
  ['blogs', 'Blogs / News (dynamic)']
];
const EMPTY = { group: 'about', title: '', subtitle: '', slug: '', desc: '', type: 'content', content: '', showInMenu: true, published: true };

export default function PagesManager({ token }) {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [bn, setBn] = useState(null);             // banner { url, publicId } | null
  const [im2, setIm2] = useState(null);           // 2nd image { url, publicId } | null
  const [editId, setEditId] = useState(null);
  const [ek, setEk] = useState(0);               // editor remount key
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setItems((await api('/pages', { token })).items); } catch (e) { setErr(e.message); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const groups = [...new Set(['about', 'services', 'admission', ...(items || []).map((p) => p.group)])];
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const top = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const reset = () => { setForm(EMPTY); setBn(null); setIm2(null); setEditId(null); setEk((k) => k + 1); };
  const edit = async (p) => {
    setErr(''); setOk('');
    try {
      const { item } = await api(`/pages/id/${p._id}`, { token });
      setForm({ group: item.group, title: item.title, subtitle: item.subtitle || '', slug: item.slug, desc: item.desc || '', type: item.type || 'content', content: item.content || '', showInMenu: item.showInMenu, published: item.published });
      setBn(item.banner ? { url: item.banner, publicId: item.bannerPublicId || '' } : null);
      setIm2(item.image2 ? { url: item.image2, publicId: item.image2PublicId || '' } : null);
      setEditId(p._id); setEk((k) => k + 1); top();
    } catch (e) { setErr(e.message); }
  };

  const save = async (e) => {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    try {
      const body = {
        group: form.group.trim().toLowerCase(), title: form.title, subtitle: form.subtitle.trim(), desc: form.desc, type: form.type, content: form.content,
        showInMenu: form.showInMenu, published: form.published,
        banner: bn?.url || '', bannerPublicId: bn?.publicId || '',     // empty = no banner
        image2: im2?.url || '', image2PublicId: im2?.publicId || ''
      };
      if (form.slug.trim()) body.slug = form.slug.trim().toLowerCase();
      if (editId) await api(`/pages/${editId}`, { method: 'PUT', token, body });
      else await api('/pages', { method: 'POST', token, body });
      setOk(editId ? 'Page updated' : 'Page created'); reset(); load(); top();
    } catch (e2) { setErr(e2.message); top(); }
    setBusy(false);
  };

  const patch = async (p, body) => { setErr(''); try { await api(`/pages/${p._id}`, { method: 'PUT', token, body }); load(); } catch (e) { setErr(e.message); } };
  const del = async (p) => {
    if (!confirm(`Delete "${p.title}"?`)) return;
    setErr(''); try { await api(`/pages/${p._id}`, { method: 'DELETE', token }); if (editId === p._id) reset(); setOk('Deleted'); load(); } catch (e) { setErr(e.message); }
  };
  const move = async (g, id, dir) => {
    const ids = items.filter((p) => p.group === g).map((p) => p._id);
    const i = ids.indexOf(id), j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    setErr(''); try { await api('/pages/reorder', { method: 'PUT', token, body: { ids } }); load(); } catch (e) { setErr(e.message); }
  };

  const isContent = form.type === 'content';
  const typeLabel = (t) => (TYPES.find((x) => x[0] === t) || TYPES[0])[1].replace(' (dynamic)', '');

  return (
    <>
      <Alert>{err}</Alert><Alert type="ok">{ok}</Alert>

      <form className="card cms-sec cms-form" onSubmit={save}>
        <h3>{editId ? 'Edit page' : 'New page'}</h3>
        <div className="cms-grid">
          <div className="full">
            <ImageUpload folder="banners" token={token} value={bn} onChange={setBn}
              label={isContent
                ? 'Banner image (first image, left column) - also the card photo on the group page (any size, shown uncropped)'
                : 'Page banner (optional) - size: 1920 x 560 px, JPG/WEBP, max 5MB'} />
            <small>{isContent
              ? 'Recommended: about 1000 px wide. If no image is uploaded, the page shows only the text.'
              : 'If no banner is uploaded, nothing is shown at the top of the page.'}</small>
          </div>
          {isContent && (
            <div className="full">
              <ImageUpload folder="banners" token={token} value={im2} onChange={setIm2} label="2nd image (shown below the banner, optional)" />
            </div>
          )}
          <Field label="Group *" hint="about / services / admission or a new group (English, lowercase)">
            <input required list="page-groups" value={form.group} onChange={set('group')} pattern="[a-z0-9-]{2,40}" />
            <datalist id="page-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
          </Field>
          <Field label="Title *"><input required value={form.title} onChange={set('title')} /></Field>
          <Field label="Slug (URL)" hint={editId ? 'Changing the URL breaks old links' : 'Leave empty to generate it from the title'}><input value={form.slug} onChange={set('slug')} pattern="[a-z0-9-]{1,80}" placeholder="auto" /></Field>
          <Field label="Page type" hint="For dynamic types the data is managed in the 'About Data' tab. Content here is only the intro text.">
            <select value={form.type} onChange={set('type')}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </Field>
          {isContent && (
            <Field label="Sub-heading (bold line under the title)"><input maxLength={200} value={form.subtitle} onChange={set('subtitle')} placeholder="e.g. Advanced Intensive Care & Ventilator Support" /></Field>
          )}
          <Field label="Short description (under the title)"><input value={form.desc} onChange={set('desc')} /></Field>
          <div className="full"><span className="field-label">Content</span><RichEditor key={ek} token={token} value={form.content} onChange={(html) => setForm((f) => ({ ...f, content: html }))} /></div>
          <label className="cms-check"><input type="checkbox" checked={form.showInMenu} onChange={(e) => setForm({ ...form, showInMenu: e.target.checked })} /> Show in menu</label>
          <label className="cms-check"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Published</label>
        </div>
        <div className="row-actions" style={{ marginTop: 12 }}>
          <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? 'Saving…' : editId ? 'Update page' : 'Create page'}</button>
          {editId && <button type="button" className="btn btn-outline btn-lg" onClick={reset}>Cancel</button>}
        </div>
      </form>

      {!items ? <p>Loading…</p> : groups.filter((g) => items.some((p) => p.group === g)).map((g) => {
        const list = items.filter((p) => p.group === g);
        return (
          <div key={g}>
            <h3 className="cms-group-title">{g} <span className="mini">{list.length}</span></h3>
            <div className="admin-list">
              {list.map((p, i) => (
                <div className="admin-row" key={p._id} style={{ flexWrap: 'wrap' }}>
                  <div className="grow"><b>{p.title}</b>
                    {p.type && p.type !== 'content' && <span className="mini">{typeLabel(p.type)}</span>}
                    {p.banner && <span className="mini">Banner ✓</span>}
                    {p.image2 && <span className="mini">2nd image ✓</span>}
                    {!p.published && <span className="mini warn">Draft</span>}{!p.showInMenu && <span className="mini">Not in menu</span>}
                    <small>/{p.group}/{p.slug}</small></div>
                  <div className="row-actions">
                    <button className="btn btn-sm btn-outline" aria-label="Move up" disabled={i === 0} onClick={() => move(g, p._id, -1)}>▲</button>
                    <button className="btn btn-sm btn-outline" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(g, p._id, 1)}>▼</button>
                    <button className="btn btn-sm btn-outline" onClick={() => patch(p, { showInMenu: !p.showInMenu })}>{p.showInMenu ? 'Hide menu' : 'Show menu'}</button>
                    <button className="btn btn-sm btn-outline" onClick={() => patch(p, { published: !p.published })}>{p.published ? 'Unpublish' : 'Publish'}</button>
                    <a className="btn btn-sm btn-outline" href={`/${p.group}/${p.slug}`} target="_blank" rel="noreferrer">View</a>
                    <button className="btn btn-sm btn-primary" onClick={() => edit(p)}>Edit</button>
                    <button className="btn btn-sm btn-del" onClick={() => del(p)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}