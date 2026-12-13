import ComplaintsBrowser from '../components/ComplaintsBrowser';
import { PageHeader } from '../components/ui';

export default function ManageComplaints() {
  return (
    <>
      <PageHeader title="Manage complaints" subtitle="Review, assign and update every complaint in the system." />
      <ComplaintsBrowser mode="admin" />
    </>
  );
}
