import { Link } from 'react-router-dom';
import { FilePlus2 } from 'lucide-react';
import ComplaintsBrowser from '../components/ComplaintsBrowser';
import { PageHeader } from '../components/ui';

export default function MyComplaints() {
  return (
    <>
      <PageHeader title="My complaints" subtitle="Search, filter and track everything you have reported." actions={<Link to="/citizen/submit" className="btn btn-primary"><FilePlus2 className="h-4 w-4" /> New complaint</Link>} />
      <ComplaintsBrowser mode="citizen" />
    </>
  );
}
