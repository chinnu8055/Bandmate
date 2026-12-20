import { AlertCircle, CheckCircle2, LoaderCircle, Music2 } from "lucide-react";

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="page-header">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description && <p className="page-description">{description}</p>}</div>
      {action && <div className="page-header-action">{action}</div>}
    </div>
  );
}

export function Spinner({ label = "Loading..." }) {
  return <div className="loading-state" role="status"><LoaderCircle className="spinner" size={20} />{label}</div>;
}

export function EmptyState({ title, description, action }) {
  return <div className="empty-state"><span className="empty-icon"><Music2 size={21} /></span><h3>{title}</h3><p>{description}</p>{action}</div>;
}

export function Feedback({ error, success }) {
  if (error) return <div className="feedback feedback-error" role="alert"><AlertCircle size={17} />{error}</div>;
  if (success) return <div className="feedback feedback-success" role="status"><CheckCircle2 size={17} />{success}</div>;
  return null;
}

export function StatusBadge({ status }) {
  const label = status?.replaceAll("_", " ") || "unknown";
  return <span className={`status-badge status-${status}`}>{label}</span>;
}
