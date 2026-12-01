import { API_URL, SERVER_API } from './config';

// Client-side fetch helper (talks to the Cloudflare Worker API)
export async function api(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your internet connection and try again.');
  }
  let data = {};
  try { data = await res.json(); } catch { /* empty */ }
  // The backend sends a clear message for rate limits and temporary blocks, so show that one when it exists
  if (res.status === 429) throw new Error(data.message || 'Too many requests. Please try again in a minute.');
  if (!res.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
  return data;
}

// Server-side fetch (cached for 60s, so many visitors do not load the backend)
// tag 'site': after an admin saves, the revalidate API refreshes this tag
export async function serverGet(path, fallback) {
  try {
    const res = await fetch(SERVER_API + path, { next: { revalidate: 60, tags: ['site'] } });
    if (!res.ok) throw new Error('bad');
    return await res.json();
  } catch {
    return fallback;
  }
}

// Admin image upload -> Worker -> Cloudinary. Returns { url, publicId }
export async function uploadImage(file, folder, token) {
  const fd = new FormData();
  fd.append('image', file);
  let res;
  try {
    res = await fetch(`${API_URL}/upload/image?folder=${folder}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
  } catch { throw new Error('Cannot reach the server to upload the image'); }
  let data = {};
  try { data = await res.json(); } catch { /* empty */ }
  if (!res.ok) throw new Error(data.message || 'Upload failed');
  return data;
}