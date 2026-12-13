import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import CitizenDashboard from './pages/CitizenDashboard';
import SubmitComplaint from './pages/SubmitComplaint';
import MyComplaints from './pages/MyComplaints';
import ComplaintDetails from './pages/ComplaintDetails';
import AdminDashboard from './pages/AdminDashboard';
import ManageComplaints from './pages/ManageComplaints';
import ManageDepartments from './pages/ManageDepartments';
import ManageOfficers from './pages/ManageOfficers';
import ManageCitizens from './pages/ManageCitizens';
import OfficerDashboard from './pages/OfficerDashboard';
import AssignedComplaints from './pages/AssignedComplaints';
import FeedbackPage from './pages/FeedbackPage';
import Profile from './pages/Profile';
import ComplaintsMap from './pages/ComplaintsMap';
import PublicTrack from './pages/PublicTrack';
import Transparency from './pages/Transparency';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/track" element={<PublicTrack />} />
      <Route path="/transparency" element={<Transparency />} />

      {/* Citizen */}
      <Route element={<ProtectedRoute roles={['citizen']} />}>
        <Route element={<Layout />}>
          <Route path="/citizen" element={<CitizenDashboard />} />
          <Route path="/citizen/submit" element={<SubmitComplaint />} />
          <Route path="/citizen/complaints" element={<MyComplaints />} />
          <Route path="/citizen/complaints/:id/edit" element={<SubmitComplaint />} />
          <Route path="/citizen/feedback" element={<FeedbackPage />} />
        </Route>
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<Layout />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/complaints" element={<ManageComplaints />} />
          <Route path="/admin/map" element={<ComplaintsMap />} />
          <Route path="/admin/departments" element={<ManageDepartments />} />
          <Route path="/admin/officers" element={<ManageOfficers />} />
          <Route path="/admin/citizens" element={<ManageCitizens />} />
          <Route path="/admin/feedback" element={<FeedbackPage />} />
        </Route>
      </Route>

      {/* Officer */}
      <Route element={<ProtectedRoute roles={['officer']} />}>
        <Route element={<Layout />}>
          <Route path="/officer" element={<OfficerDashboard />} />
          <Route path="/officer/complaints" element={<AssignedComplaints />} />
        </Route>
      </Route>

      {/* Shared by every logged-in role */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/complaints/:id" element={<ComplaintDetails />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
