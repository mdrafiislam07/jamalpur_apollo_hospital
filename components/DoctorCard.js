import Link from 'next/link';
import Icon from './Icons';
import { cld } from '@/lib/img';
import { rowsOf, daysLabel, t12 } from '@/lib/schedule';
import '@/styles/doctors.css';

const initials = (n = '') => n.replace(/^(Prof\.|Dr\.|Dr)\s*/i, '').split(' ').slice(0, 2).map((w) => w[0]).join('');

export default function DoctorCard({ d }) {
  const real = /^[a-f\d]{24}$/i.test(String(d._id || ''));
  const profile = real ? `/doctors/${d._id}` : '/doctors';
  const book = real ? `/appointment?doctor=${d._id}` : '/appointment';
  const rows = rowsOf(d);
  return (
    <article className="dc-card">
      <Link href={profile} className="dc-media" aria-label={`${d.name} - view profile`}>
        {d.photo
          ? <img src={cld(d.photo, 'w_800,c_limit,e_sharpen:60')} alt={d.name} loading="lazy" />
          : <span className="dc-ini" aria-hidden="true">{initials(d.name)}</span>}
        {d.fee ? <span className="dc-fee">Fee ৳{d.fee}</span> : null}
      </Link>
      <div className="dc-body">
        <h3 className="dc-name"><Link href={profile}>{d.name}</Link></h3>
        {d.nameBn && <p className="bn dc-bn">{d.nameBn}</p>}
        {d.designation && <p className="dc-desig" title={d.designation}>{d.designation}</p>}
        {d.degrees && <p className="dc-deg" title={d.degrees}>{d.degrees}</p>}
        {d.department && <span className="dc-tag">{d.department}</span>}
        <div className="dc-sch">
          <b><Icon name="calendar" size={14} /> Chamber Schedule</b>
          {rows.length === 0
            ? <p className="dc-none">No schedule available at this time</p>
            : <ul>{rows.map((r, i) => <li key={i}><span>{daysLabel(r.days)}</span><span>{t12(r.start)} – {t12(r.end)}</span></li>)}</ul>}
        </div>
        <div className="dc-actions">
          <Link href={profile} className="btn btn-primary">View Profile</Link>
          {rows.length > 0
            ? <Link href={book} className="btn btn-outline">Book Appointment</Link>
            : <Link href="/contact" className="btn btn-outline">Call Hotline</Link>}
        </div>
      </div>
    </article>
  );
}