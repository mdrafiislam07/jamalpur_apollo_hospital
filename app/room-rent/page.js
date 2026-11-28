import PatientView from '../../components/PatientView';
import { getPatientPage } from '../../lib/patientApi';

export const metadata = { title: 'Room Rent & Charges | Jamalpur Apollo Hospital' };
export const revalidate = 30;

export default async function Page() {
  const { meta, items } = await getPatientPage('room');
  return <PatientView kind="room" meta={meta} items={items} />;
}