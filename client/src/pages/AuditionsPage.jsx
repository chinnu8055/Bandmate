import { useEffect, useState } from "react";
import { CalendarDays, Clock3, MapPin, Music2, Pencil, Plus, X } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { EmptyState, Feedback, PageHeader, Spinner, StatusBadge } from "../components/UI";

function toLocalDateTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function AuditionsPage() {
  const { user } = useAuth();
  const [collaborations, setCollaborations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState("");
  const [form, setForm] = useState({ scheduledAt: "", location: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const isBand = user?.role === "band";

  useEffect(() => {
    let active = true;
    api.get("/collaborations/me")
      .then(({ data }) => { if (active) setCollaborations(data.collaborations || []); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const auditions = collaborations.filter((item) => item.audition);
  const eligible = collaborations.filter((item) => item.status === "accepted" && !item.audition);

  function beginEdit(item) {
    setEditing(item._id);
    setForm(item.audition ? { scheduledAt: toLocalDateTime(item.audition.scheduledAt), location: item.audition.location || "", notes: item.audition.notes || "" } : { scheduledAt: "", location: "", notes: "" });
  }

  async function saveAudition(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const item = collaborations.find((entry) => entry._id === editing);
    const body = { scheduledAt: new Date(form.scheduledAt).toISOString(), location: form.location, notes: form.notes };
    try {
      const { data } = item.audition
        ? await api.put(`/collaborations/${editing}/audition`, body)
        : await api.post(`/collaborations/${editing}/audition`, body);
      setCollaborations((current) => current.map((entry) => entry._id === editing
        ? { ...entry, audition: data.collaboration.audition }
        : entry));
      setNotice(item.audition ? "Audition rescheduled." : "Audition scheduled.");
      setEditing("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  async function setAuditionStatus(item, status) {
    setError("");
    setNotice("");
    try {
      const { data } = await api.patch(`/collaborations/${item._id}/audition/${status}`);
      setCollaborations((current) => current.map((entry) => entry._id === item._id
        ? { ...entry, audition: data.collaboration.audition }
        : entry));
      setNotice(`Audition ${status}.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <div>
      <PageHeader eyebrow="MAKE THE MEETUP" title="Auditions" description={isBand ? "Set a time, get together, and see what happens when you play." : "Your accepted collaborations and upcoming sessions, all in one place."} />
      <Feedback error={error} success={notice} />
      {isBand && eligible.length > 0 && <section className="panel eligible-panel"><div><p className="eyebrow">READY TO MEET</p><h2>{eligible.length} accepted collaboration{eligible.length === 1 ? "" : "s"} ready for an audition</h2><p>Choose an accepted request and set up a first session.</p></div><div className="eligible-actions">{eligible.slice(0, 3).map((item) => <button key={item._id} className="eligible-chip" onClick={() => beginEdit(item)}><span className="avatar avatar-small">{item.musician?.name?.slice(0, 1)?.toUpperCase() || "M"}</span><span>{item.musician?.name || "Musician"}</span><Plus size={14} /></button>)}</div></section>}
      <div className="audition-page-heading"><div><p className="eyebrow">YOUR SESSIONS</p><h2>Scheduled & past auditions</h2></div><span>{auditions.length} total</span></div>
      {loading ? <Spinner label="Loading audition schedule..." /> : auditions.length ? <div className="audition-grid">{auditions.map((item) => {
        const audition = item.audition;
        const date = new Date(audition.scheduledAt);
        const counterpart = isBand ? item.musician?.name : item.band?.name;
        return <article className="audition-card panel" key={item._id}><div className="audition-card-top"><div className="audition-date"><span>{date.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</span><strong>{date.getDate()}</strong></div><StatusBadge status={audition.status} /><span className="audition-wave"><Music2 size={38} /></span></div><div className="audition-card-body"><p className="eyebrow">{item.type === "application" ? "APPLICATION" : "INVITATION"}</p><h3>{item.opening?.title || "Collaboration session"}</h3><div className="audition-details"><span><Clock3 size={14} />{date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}</span><span><MapPin size={14} />{audition.location || "Location to be confirmed"}</span><span><CalendarDays size={14} />With {counterpart || "your collaborator"}</span></div>{audition.notes && <p className="audition-notes">{audition.notes}</p>}
          {isBand && audition.status === "scheduled" && <div className="audition-actions"><button className="button button-secondary" onClick={() => beginEdit(item)}><Pencil size={14} />Reschedule</button><button className="button button-secondary" onClick={() => setAuditionStatus(item, "cancelled")}><X size={14} />Cancel</button><button className="button button-primary" onClick={() => setAuditionStatus(item, "completed")}>Mark complete</button></div>}
        </div></article>;
      })}</div> : <EmptyState title="No auditions on the calendar" description={isBand && eligible.length ? "Choose an accepted collaboration above to schedule the first session." : "When a band schedules a session for an accepted collaboration, it will appear here."} />}
      {editing && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(""); }}><section className="panel audition-modal" role="dialog" aria-modal="true" aria-labelledby="audition-modal-title"><div className="section-heading"><div><p className="eyebrow">MAKE IT A DATE</p><h2 id="audition-modal-title">{collaborations.find((item) => item._id === editing)?.audition ? "Reschedule audition" : "Schedule an audition"}</h2></div><button className="icon-button" aria-label="Close audition form" onClick={() => setEditing("")}><X size={18} /></button></div><form className="form-stack" onSubmit={saveAudition}><label className="field-label">Date and time<input required type="datetime-local" min={toLocalDateTime(new Date())} value={form.scheduledAt} onChange={(event) => setForm({ ...form, scheduledAt: event.target.value })} /></label><label className="field-label">Location<input maxLength={300} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Studio, venue, or neighborhood" /></label><label className="field-label">Notes<textarea rows="3" maxLength={2000} value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Anything to bring or know beforehand?" /></label><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : "Save audition"} <CalendarDays size={15} /></button></form></section></div>}
    </div>
  );
}
