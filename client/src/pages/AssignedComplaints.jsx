import ComplaintsBrowser from '../components/ComplaintsBrowser';
import { PageHeader } from '../components/ui';

export default function AssignedComplaints() {
  return (
    <>
      <PageHeader title="Assigned complaints" subtitle="Complaints assigned to you. Open one to see details or update its progress." />
      <ComplaintsBrowser mode="officer" />
    </>
  );
}
