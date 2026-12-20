import { useCallback, useEffect, useState } from "react";
import { ArrowRight, MapPin, Search, SlidersHorizontal, Sparkles, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { EmptyState, Feedback, PageHeader, Spinner } from "../components/UI";

const EMPTY_FILTERS = { skill: "", genre: "", location: "", availability: "" };

export default function DiscoverPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [musicians, setMusicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [inviting, setInviting] = useState("");
  const [messages, setMessages] = useState({});

  const search = useCallback(async (nextFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(Object.entries(nextFilters).filter(([, value]) => value.trim()));
      const { data } = await api.get("/musicians", { params });
      setMusicians(data.musicians || []);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let active = true;
    const params = Object.fromEntries(Object.entries(EMPTY_FILTERS).filter(([, value]) => value.trim()));
    api.get("/musicians", { params })
      .then(({ data }) => { if (active) setMusicians(data.musicians || []); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function invite(musicianId) {
    setInviting(musicianId);
    setError("");
    setNotice("");
    try {
      await api.post("/collaborations/invitations", { musicianId, message: messages[musicianId] || "" });
      setNotice("Invitation sent. They’ll see it in their collaboration requests.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setInviting("");
    }
  }

  return (
    <div>
      <PageHeader eyebrow="MEET YOUR MUSIC COMMUNITY" title="Find your sound." description="Discover musicians who share your style, your scene, and your next big idea." />
      <form className="filter-bar" onSubmit={(event) => { event.preventDefault(); search(); }}>
        <div className="filter-title"><SlidersHorizontal size={17} /><span>Find a fit</span></div>
        <label className="filter-control"><span>Skill</span><input value={filters.skill} onChange={(event) => setFilters({ ...filters, skill: event.target.value })} placeholder="e.g. guitar" /></label>
        <label className="filter-control"><span>Genre</span><input value={filters.genre} onChange={(event) => setFilters({ ...filters, genre: event.target.value })} placeholder="e.g. indie rock" /></label>
        <label className="filter-control"><span>Location</span><input value={filters.location} onChange={(event) => setFilters({ ...filters, location: event.target.value })} placeholder="City or area" /></label>
        <label className="filter-control"><span>Availability</span><select value={filters.availability} onChange={(event) => setFilters({ ...filters, availability: event.target.value })}><option value="">Any status</option><option value="available">Available</option><option value="busy">Busy</option><option value="unavailable">Unavailable</option></select></label>
        <button className="button button-primary filter-submit"><Search size={16} />Search</button>
      </form>
      <Feedback error={error} success={notice} />
      <div className="results-heading"><div><p className="eyebrow">YOUR NEXT COLLABORATOR</p><h2>Musicians <span>{!loading && musicians.length}</span></h2></div><span className="results-note"><Sparkles size={14} /> Real people. Real profiles.</span></div>
      {loading ? <Spinner label="Finding musicians..." /> : musicians.length ? <div className="musician-grid">{musicians.map((musician, index) => (
        <article className="musician-card" key={musician._id}>
          <div className={`musician-card-top musician-tone-${index % 4}`}><div className="musician-avatar">{musician.name?.slice(0, 1)?.toUpperCase()}</div><span className={`availability-pill availability-${musician.availability}`}>{musician.availability || "available"}</span><div className="card-monogram">{musician.name?.slice(0, 1)?.toUpperCase()}</div></div>
          <div className="musician-card-body"><div className="musician-title-row"><div><h3>{musician.name}</h3><span className="musician-location"><MapPin size={12} />{musician.location || "Location not listed"}</span></div><span className="experience">{musician.experience || 0}+ yrs</span></div>
            <p className="musician-bio">{musician.bio || "A musician ready to make something great."}</p>
            <div className="tag-row">{(musician.skills || []).slice(0, 3).map((skill) => <span className="tag" key={skill}>{skill}</span>)}{(musician.genres || []).slice(0, 2).map((genre) => <span className="tag tag-muted" key={genre}>{genre}</span>)}</div>
            <div className="musician-card-actions"><Link className="button button-secondary card-profile-link" to={`/musicians/${musician._id}`}><UserRound size={15} />Profile</Link>{user?.role === "band" && <button className="button button-primary" disabled={inviting === musician._id} onClick={() => invite(musician._id)}>{inviting === musician._id ? "Sending..." : "Invite"} <ArrowRight size={14} /></button>}</div>
            {user?.role === "band" && <label className="invite-message">Add a note <input maxLength={2000} value={messages[musician._id] || ""} onChange={(event) => setMessages({ ...messages, [musician._id]: event.target.value })} placeholder="Say hello..." /></label>}
          </div>
        </article>
      ))}</div> : <EmptyState title="No musicians found just yet" description="Try a broader search or remove a filter to discover more players." action={<button className="button button-secondary" onClick={() => { const cleared = { skill: "", genre: "", location: "", availability: "" }; setFilters(cleared); search(cleared); }}>Clear filters</button>} />}
    </div>
  );
}
