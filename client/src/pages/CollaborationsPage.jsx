import { useEffect, useState } from "react";
import { CircleCheck, Inbox, Users } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { EmptyState, Feedback, PageHeader, Spinner, StatusBadge } from "../components/UI";

function RequestCard({ item, user, onRespond, busy }) {
  const band = user.role === "band";
  const isIncoming = item.type === "application" ? band : !band;
  const other = band ? item.musician : item.band;
  const actionText = item.type === "application" ? "applied to" : "invited";
  return <article className="request-card panel"><div className="request-avatar">{other?.name?.slice(0, 1)?.toUpperCase() || "B"}</div><div className="request-content"><div className="request-heading"><div><span className="request-type">{item.type}</span><h3>{other?.name || "BandMate member"}</h3></div><StatusBadge status={item.status} /></div><p className="request-summary">{item.type === "application" ? `${other?.name || "A musician"} applied to ${item.opening?.title || "your opening"}.` : `${other?.name || "A band"} ${actionText} you to collaborate.`}</p>{item.message && <blockquote className="request-message">“{item.message}”</blockquote>}<div className="request-footer"><span>{item.opening?.title || (item.type === "invitation" ? "Band collaboration" : "Position application")}</span><span>{new Date(item.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</span></div></div>
    {isIncoming && item.status === "pending" && <div className="request-actions"><button className="button button-secondary" disabled={busy} onClick={() => onRespond(item._id, "rejected")}>Decline</button><button className="button button-primary" disabled={busy} onClick={() => onRespond(item._id, "accepted")}>{busy ? "..." : "Accept"} <CircleCheck size={14} /></button></div>}
  </article>;
}

export default function CollaborationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;
    api.get("/collaborations/me")
      .then(({ data }) => { if (active) setItems(data.collaborations || []); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function respond(id, status) {
    setBusy(id);
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(`/collaborations/${id}/respond`, { status });
      setItems((current) => current.map((item) => item._id === id
        ? { ...item, status: data.collaboration.status }
        : item));
      setNotice(`Request ${status}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy("");
    }
  }

  const isBand = user?.role === "band";
  const filtered = items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "incoming") return item.type === "application" ? isBand : !isBand;
    if (filter === "outgoing") return item.type === "application" ? !isBand : isBand;
    return item.status === filter;
  });
  const incomingCount = items.filter((item) => item.status === "pending" && (item.type === "application" ? isBand : !isBand)).length;

  return (
    <div>
      <PageHeader eyebrow="YOUR MUSIC NETWORK" title="Collaborations" description="Keep up with the connections, conversations, and next steps that bring music to life." />
      <Feedback error={error} success={notice} />
      <section className="collab-summary"><div className="collab-summary-icon"><Inbox size={20} /></div><div><strong>{incomingCount} request{incomingCount === 1 ? "" : "s"} need your attention</strong><small>{isBand ? "Applications from musicians are ready for your review." : "Invitations from bands are waiting on you."}</small></div><span className="summary-count">{incomingCount}</span></section>
      <div className="collab-toolbar"><div className="collab-tabs" role="tablist" aria-label="Filter collaborations">{[["all", "All"], ["incoming", "Incoming"], ["outgoing", "Outgoing"], ["pending", "Pending"], ["accepted", "Accepted"], ["rejected", "Declined"]].map(([value, label]) => <button key={value} role="tab" aria-selected={filter === value} className={filter === value ? "collab-tab collab-tab-active" : "collab-tab"} onClick={() => setFilter(value)}>{label}</button>)}</div><span className="collab-total"><Users size={14} />{items.length} total</span></div>
      {loading ? <Spinner label="Loading your collaborations..." /> : filtered.length ? <div className="request-list">{filtered.map((item) => <RequestCard key={item._id} item={item} user={user} onRespond={respond} busy={busy === item._id} />)}</div> : <EmptyState title="No requests in this view" description="As you connect with musicians and bands, your applications and invitations will show up here." />}
    </div>
  );
}
