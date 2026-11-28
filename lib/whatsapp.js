// Admin > Settings e deya WhatsApp number (ba wa.me link) theke chat link banay.
// Server ar client duto jaygay-i use kora jay.
export function waLink(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  // admin e puro link dile (wa.me / whatsapp.com) shetai
  if (/^https:\/\/(wa\.me|(api\.|chat\.)?whatsapp\.com)\//i.test(raw)) return raw;
  // Bangla digit -> English, tarpor shudhu number
  let n = raw
    .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
    .replace(/\D/g, '')
    .replace(/^00/, '');
  if (/^01\d{9}$/.test(n)) n = `88${n}`; // 01XXXXXXXXX -> 8801XXXXXXXXX
  return n.length >= 10 ? `https://wa.me/${n}` : '';
}

// Link er sathe pre-filled message jog kore
export function waLinkWithText(base, text) {
  if (!base) return '';
  return `${base}${base.includes('?') ? '&' : '?'}text=${encodeURIComponent(text)}`;
}