import PatientView from '../../components/PatientView';
import { getPatientPage } from '../../lib/patientApi';

export const metadata = { title: 'Medical Equipment | Jamalpur Apollo Hospital' };
export const revalidate = 30;

export default async function Page() {
  const { meta, items } = await getPatientPage('equipment');
  return <PatientView kind="equipment" meta={meta} items={items} />;
}