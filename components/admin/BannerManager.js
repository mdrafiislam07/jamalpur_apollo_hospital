'use client';
import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import ImageUpload from '@/components/ImageUpload';
import { Alert } from '@/components/Ui';

const GROUP_LABEL = { services: 'All Services', about: 'All About', admission: 'All Admission' };
const labelOf = (g) => GROUP_LABEL[g] || `All ${g.replace(/-/g, ' ')}`;

// Admin > Banners
//  1) Prottek group (Services / About / Admission / custom) er "All ..." page er upore hero banner  -> settings.banners[group]
//  2) Prottek page er nijer banner (group page e card er chobi + detail page e bam pashe chobi)       -> page.banner
export default function BannerManager({ token }) {
  const [items, setItems] = useState(null);
  const [hero, setHero] = useState({});          // { services: {url, publicId}, ... }
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try { setItems((await api('/pages', { token })).items); }
    catch (e) { setErr(e.message); }
    try { setHero((await api('/settings/admin', { token })).item?.banners || {}); }
    catch (e) { setErr(e.message); }
  }, [token]);
  useEffect(() => { load(); }, [load]);

  // page er card / detail banner
  const save = async (p, img) => {
    setErr(''); setOk(''); setBusy(p._id);
    try {
      await api(`/pages/${p._id}`, { method: 'PUT', token, body: { banner: img?.url || '', bannerPublicId: img?.publicId || '' } });
      setOk(img ? `"${p.title}" banner save hoyeche` : `"${p.title}" banner remove hoyeche`);
      await load();
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  // "All ..." page er hero banner
  const saveHero = async (g, img) => {
    setErr(''); setOk(''); setBusy(`hero:${g}`);
    try {
      await api('/settings', { method: 'PUT', token, body: { banners: { [g]: { url: img?.url || '', publicId: img?.publicId || '' } } } });
      setOk(img ? `"${labelOf(g)}" hero banner save hoyeche` : `"${labelOf(g)}" hero banner remove hoyeche (default blue header dekhabe)`);
      await load();
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  if (!items) return <><Alert>{err}</Alert><p>Loading…</p></>;

  const groups = items.reduce((m, p) => { (m[p.group] ||= []).push(p); return m; }, {});

  return (
    <div>
      <Alert>{err}</Alert><Alert type="ok">{ok}</Alert>
      <p className="muted">
        Prottek section er prothome <b>Hero banner</b> (All ... page er upore blue header er jaygay, proshonsho: 1920×560 px, 5MB er choto). Na dile default blue header dekhabe.
        Tar niche prottek page er <b>Card / page photo</b>: eta group page e card er chobi ar page er bam pashe dekhabe.
      </p>
      {Object.entries(groups).map(([g, pages]) => (
        <section key={g}>
          <h3 className="cms-group-title">{g.replace(/-/g, ' ')}</h3>

          <div className="card cms-sec">
            <h3>{labelOf(g)} page — Hero banner <small className="muted">(/{g})</small></h3>
            <ImageUpload
              folder="banners"
              token={token}
              label="Hero banner image"
              value={hero?.[g]?.url ? { url: hero[g].url, publicId: hero[g].publicId } : null}
              onChange={(img) => saveHero(g, img)}
            />
            {busy === `hero:${g}` && <small>Saving…</small>}
          </div>

          {pages.map((p) => (
            <div className="card cms-sec" key={p._id}>
              <h3>{p.title}</h3>
              <ImageUpload
                folder="banners"
                token={token}
                label="Card / page photo"
                value={p.banner ? { url: p.banner, publicId: p.bannerPublicId } : null}
                onChange={(img) => save(p, img)}
              />
              {busy === p._id && <small>Saving…</small>}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}