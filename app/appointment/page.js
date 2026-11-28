import { Suspense } from 'react';
import BookingForm from '@/components/BookingForm';
import { PageHero } from '@/components/Ui';
import { getSettings } from '@/lib/content';
import { waLink } from '@/lib/whatsapp';

export const metadata = { title: 'Doctor Appointment' };

export default async function Page() {
  const s = await getSettings();
  const waBase = waLink(s?.whatsapp || s?.whatsApp || s?.whatsappNumber); // admin settings er WhatsApp number
  return (
    <>
      <PageHero title="Doctor Appointment" text="Book an online appointment by selecting your preferred doctor, date, and time slot. Contact: 01806-176500" />
      <section className="container section narrow"><Suspense fallback={<p>Loading…</p>}><BookingForm waBase={waBase} /></Suspense></section>
    </>
  );
}