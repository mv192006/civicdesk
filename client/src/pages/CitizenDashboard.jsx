import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import DashboardView from '../components/DashboardView';
import { PageHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function CitizenDashboard() {
  const { user } = useAuth();
  return (
    <>
      <PageHeader
        title={`Welcome, ${user.name.split(' ')[0]}`}
        subtitle="Here is where your complaints stand."
        actions={<Link to="/citizen/submit" className="btn btn-primary"><FilePlus2 className="h-4 w-4" /> Submit complaint</Link>}
      />
      <DashboardView role="citizen" />
    </>
  );
}
