import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquareText, Trash2, Pencil, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PageHeader, PageLoader, ErrorBanner, EmptyState, StarRating, ConfirmDialog, StatCard } from '../components/ui';
import { FeedbackModal } from '../components/ComplaintActions';
import { formatDate } from '../utils/constants';

// Citizens: give, edit and delete feedback on resolved complaints. Admins: review and moderate all feedback.
export default function FeedbackPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [feedback, setFeedback] = useState(null);
  const [awaiting, setAwaiting] = useState([]);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(null); // { complaint, feedback }
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const fb = await api.get('/feedback');
      setFeedback(fb.data.feedback);
      if (!isAdmin) {
        const res = await api.get('/complaints', { params: { status: 'Resolved', limit: 100 } });
        const done = new Set(fb.data.feedback.map((f) => f.complaint?._id));
        setAwaiting(res.data.complaints.filter((c) => !done.has(c._id)));
      }
    } catch (e) {
      setError(errMsg(e));
    }
  }, [isAdmin]);
  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/feedback/${deleting._id}`);
      toast.success('Feedback deleted');
      setDeleting(null);
      load();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  if (error) return <ErrorBanner message={error} onRetry={load} />;
  if (!feedback) return <PageLoader />;
  const avg = feedback.length ? (feedback.reduce((a, f) => a + f.rating, 0) / feedback.length).toFixed(1) : '—';

  return (
    <>
      <PageHeader title="Feedback" subtitle={isAdmin ? 'What citizens say about resolved complaints.' : 'Tell us how well your resolved complaints were handled.'} />

      {isAdmin && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <StatCard icon={MessageSquareText} label="Feedback received" value={feedback.length} />
          <StatCard icon={Star} label="Average rating" value={avg === '—' ? avg : `${avg} / 5`} tone="bg-amber-50 text-amber-700" />
        </div>
      )}

      {!isAdmin && awaiting.length > 0 && (
        <section className="card mb-6" aria-label="Awaiting feedback">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-semibold">Awaiting your feedback</h2>
            <p className="text-sm text-slate-500">These complaints were resolved. How did we do?</p>
          </div>
          <ul className="divide-y divide-slate-100">
            {awaiting.map((c) => (
              <li key={c._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link to={`/complaints/${c._id}`} className="block truncate font-medium text-navy hover:underline">{c.title}</Link>
                  <div className="text-xs text-slate-500">{c.complaintId} · {c.category}</div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => setRating({ complaint: c, feedback: null })}><Star className="h-4 w-4" /> Rate</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Feedback list">
        <h2 className="mb-3 font-semibold">{isAdmin ? 'All feedback' : 'Your feedback'}</h2>
        {feedback.length === 0 ? (
          <div className="card"><EmptyState icon={MessageSquareText} title="No feedback yet" message={isAdmin ? 'Ratings appear here once citizens review resolved complaints.' : 'After a complaint is resolved you can rate it here.'} /></div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {feedback.map((f) => (
              <article key={f._id} className="card flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/complaints/${f.complaint?._id}`} className="block truncate font-medium text-navy hover:underline">{f.complaint?.title || 'Deleted complaint'}</Link>
                    <div className="text-xs text-slate-500">{f.complaint?.complaintId}{isAdmin && ` · ${f.citizen?.name}`} · {formatDate(f.createdAt)}</div>
                  </div>
                  <div className="flex shrink-0">
                    {!isAdmin && <button className="btn btn-ghost btn-sm" aria-label="Edit feedback" onClick={() => setRating({ complaint: f.complaint, feedback: f })}><Pencil className="h-4 w-4" /></button>}
                    <button className="btn btn-danger btn-sm" aria-label="Delete feedback" onClick={() => setDeleting(f)}><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="mt-3"><StarRating value={f.rating} size="h-5 w-5" /></div>
                <p className="mt-2 text-sm text-slate-700">{f.comment || <span className="text-slate-400">No comment</span>}</p>
              </article>
            ))}
          </div>
        )}
      </section>

      <FeedbackModal complaint={rating?.complaint || null} feedback={rating?.feedback} onClose={() => setRating(null)} onDone={() => { setRating(null); load(); }} />
      <ConfirmDialog open={Boolean(deleting)} title="Delete feedback?" message="This rating and comment will be permanently removed." onConfirm={remove} onClose={() => setDeleting(null)} loading={busy} />
    </>
  );
}
