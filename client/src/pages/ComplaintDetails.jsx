import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Tag, User, Building2, UserCog, Pencil, Trash2, UserPlus, RefreshCw, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PageLoader, ErrorBanner, StatusBadge, PriorityBadge, DueDateBadge, ConfirmDialog, StarRating } from '../components/ui';
import StatusTimeline from '../components/StatusTimeline';
import { AssignModal, StatusModal, FeedbackModal } from '../components/ComplaintActions';
import { formatDate, formatDateTime, homeFor, imgUrl } from '../utils/constants';
import ComplaintMap from '../components/ComplaintMap';

const Meta = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-3">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    <div className="min-w-0">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="text-sm font-medium text-slate-800">{children}</div>
    </div>
  </div>
);

export default function ComplaintDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // 'assign' | 'status' | 'feedback' | 'delete'
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api.get(`/complaints/${id}`).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  }, [id]);
  useEffect(load, [load]);

  if (error) return <div className="space-y-4"><Link to={homeFor(user.role)} className="text-sm font-semibold text-brand-700">← Back to dashboard</Link><ErrorBanner message={error} /></div>;
  if (!data) return <PageLoader />;

  const { complaint: c, feedback } = data;
  const isCitizen = user.role === 'citizen';
  const isAdmin = user.role === 'admin';
  const isOfficer = user.role === 'officer';
  const listPath = `/${user.role}/complaints`;
  const closed = ['Resolved', 'Rejected'].includes(c.status);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/complaints/${c._id}`);
      toast.success('Complaint deleted');
      navigate(listPath);
    } catch (e) {
      toast.error(errMsg(e));
      setBusy(false);
    }
  };
  const refreshed = () => { setModal(null); load(); };

  return (
    <div>
      <Link to={listPath} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to complaints
      </Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-slate-500">{c.complaintId}</div>
          <h1 className="mt-0.5 text-2xl font-bold">{c.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={c.status} />
            <PriorityBadge priority={c.priority} />
            <DueDateBadge dueDate={c.dueDate} status={c.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {isCitizen && c.status === 'Submitted' && (
            <>
              <Link to={`/citizen/complaints/${c._id}/edit`} className="btn btn-secondary"><Pencil className="h-4 w-4" /> Edit</Link>
              <button className="btn btn-danger" onClick={() => setModal('delete')}><Trash2 className="h-4 w-4" /> Delete</button>
            </>
          )}
          {isAdmin && (
            <>
              {!closed && <button className="btn btn-primary" onClick={() => setModal('assign')}><UserPlus className="h-4 w-4" /> Assign</button>}
              <button className="btn btn-secondary" onClick={() => setModal('status')}><RefreshCw className="h-4 w-4" /> Update status</button>
              <button className="btn btn-danger" onClick={() => setModal('delete')}><Trash2 className="h-4 w-4" /> Delete</button>
            </>
          )}
          {isOfficer && !closed && <button className="btn btn-primary" onClick={() => setModal('status')}><RefreshCw className="h-4 w-4" /> Update progress</button>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-2 font-semibold">Description</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{c.description}</p>
            {c.image && (
              <a href={imgUrl(c.image)} target="_blank" rel="noreferrer" className="mt-5 block">
                <img src={imgUrl(c.image)} alt={`Photo submitted for ${c.title}`} className="max-h-96 w-full rounded-md border border-slate-200 object-cover sm:w-auto" />
              </a>
            )}
          </section>

          {c.status === 'Resolved' && c.resolutionRemarks && (
            <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
              <h2 className="mb-1 font-semibold text-emerald-900">Resolution</h2>
              <p className="text-sm text-emerald-900">{c.resolutionRemarks}</p>
              <p className="mt-2 text-xs text-emerald-800">Resolved on {formatDateTime(c.resolvedAt)}</p>
            </section>
          )}

          {(feedback || (isCitizen && c.status === 'Resolved')) && (
            <section className="card p-5 sm:p-6">
              <h2 className="mb-3 font-semibold">Citizen feedback</h2>
              {feedback ? (
                <>
                  <StarRating value={feedback.rating} size="h-5 w-5" />
                  {feedback.comment && <p className="mt-2 text-sm text-slate-700">{feedback.comment}</p>}
                  <p className="mt-2 text-xs text-slate-500">{feedback.citizen?.name} · {formatDate(feedback.createdAt)}</p>
                  {isCitizen && <button className="btn btn-secondary btn-sm mt-3" onClick={() => setModal('feedback')}>Edit feedback</button>}
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-slate-600">Was the issue fixed to your satisfaction?</p>
                  <button className="btn btn-primary" onClick={() => setModal('feedback')}><Star className="h-4 w-4" /> Rate this resolution</button>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className="card space-y-4 p-5">
            <h2 className="font-semibold">Details</h2>
            <Meta icon={Tag} label="Category">{c.category}</Meta>
            <Meta icon={MapPin} label="Location">{c.location}</Meta>
            {c.coordinates?.lat != null && c.coordinates?.lng != null && <div className="overflow-hidden rounded border border-slate-200"><ComplaintMap complaints={[c]} height="220px" /></div>}
            <Meta icon={Calendar} label="Submitted">{formatDateTime(c.createdAt)}</Meta>
            {!isCitizen && <Meta icon={User} label="Citizen">{c.citizen?.name}{c.citizen?.phone && <span className="block text-xs font-normal text-slate-500">{c.citizen.phone}</span>}</Meta>}
            <Meta icon={Building2} label="Department">{c.department?.name || <span className="font-normal text-slate-400">Not assigned yet</span>}</Meta>
            <Meta icon={UserCog} label="Officer">{c.officer ? <>{c.officer.name}<span className="block text-xs font-normal text-slate-500">{c.officer.designation}</span></> : <span className="font-normal text-slate-400">Not assigned yet</span>}</Meta>
          </section>

          <section className="card p-5">
            <h2 className="mb-4 font-semibold">Status history</h2>
            <StatusTimeline history={c.history} />
          </section>
        </div>
      </div>

      <AssignModal complaint={modal === 'assign' ? c : null} onClose={() => setModal(null)} onDone={refreshed} />
      <StatusModal complaint={modal === 'status' ? c : null} role={user.role} onClose={() => setModal(null)} onDone={refreshed} />
      <FeedbackModal complaint={modal === 'feedback' ? c : null} feedback={feedback} onClose={() => setModal(null)} onDone={refreshed} />
      <ConfirmDialog open={modal === 'delete'} title="Delete complaint?" message="This complaint and its feedback will be permanently removed." onConfirm={remove} onClose={() => setModal(null)} loading={busy} />
    </div>
  );
}
