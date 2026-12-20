import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Guitar, MapPin, Pencil, Plus, Search, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { EmptyState, Feedback, PageHeader, Spinner } from "../components/UI";

const EMPTY_FORM = { title: "", description: "", skills: "", genres: "", location: "" };
const toArray = (value) => value.split(",").map((part) => part.trim()).filter(Boolean);

function visibleToUser(openings, user) {
  if (user?.role !== "band") return openings;
  return openings.filter((opening) => opening.band?._id === user._id);
}

export default function OpeningsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isBand = user?.role === "band";
  const [openings, setOpenings] = useState([]);
  const [filters, setFilters] = useState({ skill: "", genre: "", location: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(searchParams.get("create") === "1");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [applying, setApplying] = useState("");
  const [applied, setApplied] = useState({});
  const [applicationMessages, setApplicationMessages] = useState({});

  const loadOpenings = useCallback(async (queryFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(Object.entries(queryFilters).filter(([, value]) => value.trim()));
      const { data } = await api.get("/openings", { params });
      setOpenings(visibleToUser(data.openings || [], user));
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [filters, user]);

  useEffect(() => {
    let active = true;
    api.get("/openings")
      .then(({ data }) => { if (active) setOpenings(visibleToUser(data.openings || [], user)); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  function startCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  }

  function startEdit(opening) {
    setEditing(opening);
    setForm({ title: opening.title, description: opening.description, skills: (opening.skills || []).join(", "), genres: (opening.genres || []).join(", "), location: opening.location });
    setShowForm(true);
  }

  async function saveOpening(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setNotice("");
    const body = { title: form.title, description: form.description, skills: toArray(form.skills), genres: toArray(form.genres), location: form.location };
    try {
      if (editing) {
        await api.put(`/openings/${editing._id}`, body);
        setNotice("Opening updated.");
      } else {
        await api.post("/openings", body);
        setNotice("Your opening is live.");
      }
      setShowForm(false);
      setEditing(null);
      await loadOpenings();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  async function closeOpening(openingId) {
    setError("");
    setNotice("");
    try {
      await api.patch(`/openings/${openingId}/close`);
      setOpenings((current) => current.filter((opening) => opening._id !== openingId));
      setNotice("Opening closed. It will no longer accept applications.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function apply(openingId) {
    setApplying(openingId);
    setError("");
    setNotice("");
    try {
      await api.post(`/collaborations/openings/${openingId}/applications`, { message: applicationMessages[openingId] || "" });
      setApplied((current) => ({ ...current, [openingId]: true }));
      setNotice("Application sent to the band.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setApplying("");
    }
  }

  return (
    <div>
      <PageHeader eyebrow={isBand ? "BUILD YOUR LINEUP" : "FIND YOUR NEXT STAGE"} title={isBand ? "Band openings" : "Find a band."} description={isBand ? "Create a place for the right musician to find you." : "Open spots, new sounds, and the people you haven’t played with yet."} action={isBand && <button className="button button-primary" onClick={startCreate}><Plus size={16} />Post an opening</button>} />
      <Feedback error={error} success={notice} />
      {showForm && isBand && <section className="panel opening-form-panel"><div className="section-heading"><div><p className="eyebrow">{editing ? "EDIT YOUR OPPORTUNITY" : "MAKE SOME ROOM"}</p><h2>{editing ? "Update opening" : "Create a band opening"}</h2></div><button className="icon-button" aria-label="Close form" onClick={() => setShowForm(false)}><X size={18} /></button></div><form className="opening-form" onSubmit={saveOpening}>
        <label className="field-label">Position title<input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. Bassist for indie rock band" /></label>
        <label className="field-label">Location<input required maxLength={200} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="City or region" /></label>
        <label className="field-label opening-wide">Description<textarea required maxLength={3000} rows="3" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Tell musicians about the sound, the people, and what you’re looking for..." /></label>
        <label className="field-label">Skills / instruments<input value={form.skills} onChange={(event) => setForm({ ...form, skills: event.target.value })} placeholder="Bass, backing vocals" /><small className="input-help">Separate with commas</small></label>
        <label className="field-label">Genres<input value={form.genres} onChange={(event) => setForm({ ...form, genres: event.target.value })} placeholder="Indie, alternative" /><small className="input-help">Separate with commas</small></label>
        <div className="opening-form-actions"><button type="button" className="button button-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="button button-primary" disabled={submitting}>{submitting ? "Saving..." : editing ? "Save changes" : "Publish opening"} <ArrowRight size={15} /></button></div>
      </form></section>}
      {!isBand && <form className="filter-bar opening-filter" onSubmit={(event) => { event.preventDefault(); loadOpenings(); }}><label className="filter-control"><span>Skill</span><input value={filters.skill} onChange={(event) => setFilters({ ...filters, skill: event.target.value })} placeholder="e.g. guitar" /></label><label className="filter-control"><span>Genre</span><input value={filters.genre} onChange={(event) => setFilters({ ...filters, genre: event.target.value })} placeholder="e.g. soul" /></label><label className="filter-control"><span>Location</span><input value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} placeholder="City or region" /></label><button className="button button-primary filter-submit"><Search size={15} />Filter openings</button></form>}
      <div className="opening-results-heading"><div><p className="eyebrow">THE RIGHT PLACE TO PLAY</p><h2>{loading ? "Open opportunities" : `${openings.length} open opportunit${openings.length === 1 ? "y" : "ies"}`}</h2></div><span className="open-count"><span className="status-dot" /> LIVE</span></div>
      {loading ? <Spinner label="Finding open positions..." /> : openings.length ? <div className="opening-list">{openings.map((opening) => (
        <article className="opening-card panel" key={opening._id}>
          <div className="opening-symbol"><Guitar size={21} /></div><div className="opening-main"><div className="opening-heading"><div><span className="opening-band">{opening.band?.name || "Band"} is looking for</span><h3>{opening.title}</h3></div><span className="status-badge status-open">Open</span></div><p className="opening-description">{opening.description}</p><div className="tag-row">{(opening.skills || []).map((skill) => <span className="tag" key={skill}>{skill}</span>)}{(opening.genres || []).map((genre) => <span className="tag tag-muted" key={genre}>{genre}</span>)}</div><div className="opening-meta"><span><MapPin size={13} />{opening.location}</span><span>{opening.band?.name || "Band"}{opening.band?.bio ? ` · ${opening.band.bio.slice(0, 80)}` : ""}</span></div></div>
          <div className="opening-actions">{isBand ? <><button className="button button-secondary" onClick={() => startEdit(opening)}><Pencil size={14} />Edit</button><button className="button button-secondary close-opening" onClick={() => closeOpening(opening._id)}><X size={14} />Close</button></> : <><label className="apply-note">Note to the band<input maxLength={2000} value={applicationMessages[opening._id] || ""} onChange={(event) => setApplicationMessages({ ...applicationMessages, [opening._id]: event.target.value })} placeholder="Add a short message..." /></label><button className="button button-primary" disabled={Boolean(applying) || applied[opening._id]} onClick={() => apply(opening._id)}>{applying === opening._id ? "Applying..." : applied[opening._id] ? "Applied" : "Apply"} <ArrowRight size={14} /></button></>}</div>
        </article>
      ))}</div> : <EmptyState title={isBand ? "No open positions yet" : "No openings found"} description={isBand ? "Post your first opening and tell musicians who you’re looking for." : "Try changing the filters or check back when more bands are looking."} action={isBand ? <button className="button button-primary" onClick={startCreate}><Plus size={15} />Post an opening</button> : <button className="button button-secondary" onClick={() => { const clear = { skill: "", genre: "", location: "" }; setFilters(clear); loadOpenings(clear); }}>Clear filters</button>} />}
    </div>
  );
}
