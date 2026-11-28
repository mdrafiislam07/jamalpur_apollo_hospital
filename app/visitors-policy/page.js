import PatientView from '../../components/PatientView';
import { getPatientPage } from '../../lib/patientApi';

export const metadata = { title: 'Visitors Policy | Jamalpur Apollo Hospital' };
export const revalidate = 30;

export default async function Page() {
  const { meta, items } = await getPatientPage('policy');
  return <PatientView kind="policy" meta={meta} items={items} />;
}