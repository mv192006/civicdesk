import { STATUS_STYLES } from '../utils/constants';
import { formatDateTime } from '../utils/constants';

// Vertical history of every status change, oldest first. The latest entry is highlighted.
export default function StatusTimeline({ history = [] }) {
  return (
    <ol className="relative space-y-5 border-l-2 border-slate-200 pl-6">
      {history.map((h, i) => {
        const latest = i === history.length - 1;
        const style = STATUS_STYLES[h.status] || STATUS_STYLES.Submitted;
        return (
          <li key={i} className="relative">
            <span className={`absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full ring-4 ring-white ${style.dot}`} aria-hidden="true" />
            <div className={`text-sm font-semibold ${latest ? 'text-navy' : 'text-slate-700'}`}>
              {h.status}
              {latest && <span className="ml-2 rounded bg-brand-50 px-1.5 py-0.5 text-xs font-medium text-brand-700">Current</span>}
            </div>
            {h.remarks && <p className="mt-0.5 text-sm text-slate-600">{h.remarks}</p>}
            <p className="mt-0.5 text-xs text-slate-500">
              {formatDateTime(h.at)}
              {h.updatedBy?.name && ` · ${h.updatedBy.name}`}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
