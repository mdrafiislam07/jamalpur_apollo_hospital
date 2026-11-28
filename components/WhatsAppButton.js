import { getSettings } from '@/lib/content';
import { waLink } from '@/lib/whatsapp';
import '@/styles/whatsapp.css';

export default async function WhatsAppButton() {
  const s = await getSettings();
  const href = waLink(s?.whatsapp || s?.whatsApp || s?.whatsappNumber);
  if (!href) return null; // number na dile button dekhabe na
  return (
    <a className="wa-fab" href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp" title="Chat on WhatsApp">
      <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="currentColor">
        <path d="M16.04 3C8.84 3 3 8.8 3 15.95c0 2.28.6 4.5 1.74 6.46L3 29l6.78-1.7a13.1 13.1 0 0 0 6.26 1.6C23.2 28.9 29 23.1 29 15.95 29 8.8 23.2 3 16.04 3zm0 23.7c-1.96 0-3.88-.52-5.56-1.5l-.4-.24-4.02 1 1.08-3.9-.26-.4a10.6 10.6 0 0 1-1.64-5.7c0-5.88 4.82-10.66 10.8-10.66 5.9 0 10.7 4.78 10.7 10.66 0 5.88-4.8 10.74-10.7 10.74zm5.9-8c-.32-.16-1.9-.94-2.2-1.04-.3-.1-.5-.16-.72.16-.22.32-.84 1.04-1.02 1.26-.2.2-.38.24-.7.08-.32-.16-1.36-.5-2.58-1.6-.96-.84-1.6-1.9-1.8-2.2-.18-.32-.02-.5.14-.66.14-.14.32-.38.48-.56.16-.2.2-.32.32-.54.1-.2.06-.4-.02-.56-.08-.16-.72-1.72-1-2.36-.26-.62-.52-.54-.72-.54h-.6c-.2 0-.56.08-.84.4-.3.32-1.12 1.1-1.12 2.66s1.14 3.08 1.3 3.3c.16.2 2.24 3.4 5.42 4.76.76.32 1.34.52 1.8.66.76.24 1.44.2 2 .12.6-.1 1.9-.78 2.16-1.52.26-.76.26-1.4.18-1.54-.08-.14-.3-.22-.62-.38z" />
      </svg>
    </a>
  );
}