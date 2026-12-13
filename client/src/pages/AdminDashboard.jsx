import DashboardView from '../components/DashboardView';
import { PageHeader } from '../components/ui';

export default function AdminDashboard() {
  return (
    <>
      <PageHeader title="Admin dashboard" subtitle="Complaint activity across all departments." />
      <DashboardView role="admin" />
    </>
  );
}
