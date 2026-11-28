// Backend base URL. Tomar .env e NEXT_PUBLIC_API_URL "http://localhost:5000" ba ".../api" -- duita-i cholbe.
const RAW =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  process.env.API_URL ||
  'http://localhost:5000';
const BASE = RAW.replace(/\/+$/, '').replace(/\/api$/, '');

export const assetUrl = (u) => (!u ? '' : /^(https?:|data:)/.test(u) ? u : BASE + (u.startsWith('/') ? u : '/' + u));

// Cloudinary chobi optimize (q_auto,f_auto). Onno URL hole jemon ache temon.
export const optImg = (u) => (u && /res\.cloudinary\.com\/.+\/image\/upload\//.test(u) && !/\/upload\/[^/]*q_auto/.test(u) ? u.replace('/image/upload/', '/image/upload/q_auto,f_auto/') : u);

/* ---------- public (server components) ---------- */
export async function getPatientPage(type) {
  try {
    const r = await fetch(`${BASE}/api/patient-info/${type}`, { next: { revalidate: 30, tags: ['patient-info'] } });
    if (!r.ok) throw new Error('bad response');
    const d = await r.json();
    return { meta: d.meta || null, items: d.items || [] };
  } catch {
    return { meta: null, items: [] };
  }
}

/* ---------- admin (client components) ---------- */
// Login token auto-detect: localStorage/sessionStorage e JWT khuje ber kore (key name jai hok).
let manualToken = '';
export const setPatientToken = (t) => { manualToken = t || ''; };   // admin page theke token deya hole seta-i use hobe
const JWT = /^eyJ[\w-]+\.[\w-]+\.[\w-]+$/;
const unwrap = (v) => (v || '').replace(/^"|"$/g, '');
function token() {
  if (manualToken) return manualToken;
  try {
    for (const store of [localStorage, sessionStorage]) {
      for (let i = 0; i < store.length; i++) {
        const v = unwrap(store.getItem(store.key(i)));
        if (JWT.test(v)) return v;
        if (v.startsWith('{')) {
          try {
            const o = JSON.parse(v);
            const t = o.token || o.accessToken || o.state?.token;
            if (t && JWT.test(t)) return t;
          } catch {}
        }
      }
    }
  } catch {}
  return '';
}

async function send(url, { method = 'GET', body, form } = {}) {
  const headers = { Authorization: `Bearer ${token()}` };
  if (body) headers['Content-Type'] = 'application/json';
  const r = await fetch(url, { method, headers, body: form || (body ? JSON.stringify(body) : undefined), cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) throw new Error(d.message || `Request failed (${r.status})`);
  return d;
}
const call = (path, opt) => send(`${BASE}/api/patient-info${path}`, opt);

export const adminApi = {
  list: (type) => call(`/admin/${type}`),
  create: (b) => call('', { method: 'POST', body: b }),
  update: (id, b) => call(`/item/${id}`, { method: 'PUT', body: b }),
  remove: (id) => call(`/item/${id}`, { method: 'DELETE' }),
  saveMeta: (type, b) => call(`/meta/${type}`, { method: 'PUT', body: b }),
  uploadPdf: (file) => {
    const f = new FormData();
    f.append('file', file);
    return call('/upload/file', { method: 'POST', form: f });
  },
  // tomar existing image upload route (Cloudinary)
  uploadImage: (file) => {
    const f = new FormData();
    f.append('image', file);
    return send(`${BASE}/api/upload/image?folder=misc`, { method: 'POST', form: f });
  },
};