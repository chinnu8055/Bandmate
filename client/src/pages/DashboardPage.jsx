import { useEffect, useState } from "react";
import { ArrowRight, CalendarDays, Clock3, Music2, Plus, Users } from "lucide-react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { EmptyState, Feedback, PageHeader, Spinner, StatusBadge } from "../components/UI";

function shortDate(value) {
  if (!value) return "Date to be confirmed";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/collaborations/me")
      .then(({ data }) => setItems(data.collaborations || []))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const isBand = user?.role === "band";
  const pending = items.filter((item) => item.status === "pending");
  const accepted = items.filter((item) => item.status === "accepted");
  const auditions = accepted.filter((item) => item.audition?.status === "scheduled");
  const recent = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);

  return (
    <div>
      <PageHeader eyebrow={`${isBand ? "BAND" : "MUSICIAN"} WORKSPACE`} title={`Good to see you, ${user?.name?.split(" ")[0] || "there"}.`} description={isBand ? "Build your lineup, keep track of requests, and get ready for your next session." : "Your next great collaboration could be just around the corner."} action={<Link className="button button-primary" to={isBand ? "/openings?create=1" : "/openings"}><Plus size={16} />{isBand ? "Post an opening" : "Find a band"}</Link>} />
      <Feedback error={error} />
      {loading ? <Spinner label="Gathering your activity..." /> : (
        <>
          <section className="welcome-panel">
            <div className="welcome-copy"><span className="welcome-kicker"><span className="status-dot" /> YOUR MUSIC JOURNEY</span><h2>{isBand ? "Your next great sound starts with the right people." : "Keep showing up. Your next band is out there."}</h2><p>{isBand ? "Meet musicians who fit your sound and find the missing piece for your next chapter." : "Explore open positions and connect with bands looking for your sound."}</p><Link to={isBand ? "/discover" : "/openings"} className="text-link">{isBand ? "Discover musicians" : "Explore openings"} <ArrowRight size={15} /></Link></div>
            <div className="welcome-art"><img src="https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=800&q=80" alt="" /><span className="welcome-art-tag"><Music2 size={15} /> MAKE YOUR SOUND</span></div>
          </section>
          <section className="stat-grid" aria-label="Activity summary">
            <article className="stat-card"><span className="stat-icon"><Users size={18} /></span><span className="stat-label">COLLABORATIONS</span><strong>{items.length}</strong><small>Across your network</small></article>
            <article className="stat-card"><span className="stat-icon"><Clock3 size={18} /></span><span className="stat-label">AWAITING RESPONSE</span><strong>{pending.length}</strong><small>Requests in progress</small></article>
            <article className="stat-card"><span className="stat-icon"><CalendarDays size={18} /></span><span className="stat-label">UPCOMING AUDITIONS</span><strong>{auditions.length}</strong><small>Scheduled sessions</small></article>
            <article className="stat-card"><span className="stat-icon"><Music2 size={18} /></span><span className="stat-label">ACCEPTED</span><strong>{accepted.length}</strong><small>Collaborations moving</small></article>
          </section>
          <div className="dashboard-columns">
            <section className="panel activity-panel">
              <div className="section-heading"><div><p className="eyebrow">KEEP THE MOMENTUM</p><h2>Recent activity</h2></div><Link to="/collaborations" className="text-link">View all <ArrowRight size={14} /></Link></div>
              {recent.length ? <div className="activity-list">{recent.map((item) => {
                const counterpart = isBand ? item.musician?.name : item.band?.name;
                const headline = item.type === "application" ? "Application" : "Invitation";
                return <div className="activity-row" key={item._id}><span className="activity-avatar">{counterpart?.slice(0, 1)?.toUpperCase() || "B"}</span><div className="activity-main"><strong>{headline}{counterpart ? ` · ${counterpart}` : ""}</strong><small>{item.opening?.title || (item.type === "invitation" ? "Band collaboration invitation" : "Position application")} · {shortDate(item.createdAt)}</small></div><StatusBadge status={item.status} /></div>;
              })}</div> : <EmptyState title="Your next connection starts here" description="Explore musicians and openings to start building your collaboration history." action={<Link className="text-link" to={isBand ? "/discover" : "/openings"}>Explore now <ArrowRight size={14} /></Link>} />}
            </section>
            <section className="panel auditions-panel">
              <div className="section-heading"><div><p className="eyebrow">ON THE CALENDAR</p><h2>Next auditions</h2></div><Link to="/auditions" className="icon-link" aria-label="View all auditions"><ArrowRight size={17} /></Link></div>
              {auditions.length ? <div className="mini-audition-list">{auditions.slice(0, 4).map((item) => <Link className="mini-audition" to="/auditions" key={item._id}><span className="calendar-tile"><small>{new Date(item.audition.scheduledAt).toLocaleString(undefined, { month: "short" }).toUpperCase()}</small><strong>{new Date(item.audition.scheduledAt).getDate()}</strong></span><span className="mini-audition-copy"><strong>{item.opening?.title || "Collaboration audition"}</strong><small>{shortDate(item.audition.scheduledAt)} · {item.audition.location || "Location TBD"}</small></span><ArrowRight size={14} /></Link>)}</div> : <EmptyState title="No auditions scheduled" description="Accepted collaborations with a scheduled session will appear here." />}
            </section>
          </div>
          <section className="quick-actions"><div><p className="eyebrow">MAKE YOUR NEXT MOVE</p><h2>Keep the music moving.</h2></div><Link to="/discover" className="quick-action"><span className="quick-action-icon"><Users size={18} /></span><span><strong>Find your next collaborator</strong><small>Discover musicians in your scene</small></span><ArrowRight size={16} /></Link><Link to="/collaborations" className="quick-action"><span className="quick-action-icon"><Music2 size={18} /></span><span><strong>Check your requests</strong><small>{pending.length ? `${pending.length} waiting for a response` : "Keep up with your connections"}</small></span><ArrowRight size={16} /></Link></section>
        </>
      )}
    </div>
  );
}
