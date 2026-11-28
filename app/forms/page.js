import PatientView from '../../components/PatientView';
import { getPatientPage } from '../../lib/patientApi';

export const metadata = { title: 'Patient Forms | Jamalpur Apollo Hospital' };
export const revalidate = 30;

export default async function Page() {
  const { meta, items } = await getPatientPage('form');
  return <PatientView kind="form" meta={meta} items={items} />;
}