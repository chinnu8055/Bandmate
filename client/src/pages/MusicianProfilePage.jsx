import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, MapPin, Music2, Sparkles } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { EmptyState, Feedback, Spinner } from "../components/UI";

export default function MusicianProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    api.get(`/musicians/${id}`)
      .then(({ data }) => { if (active) setProfile(data.musician); })
      .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function invite(event) {
    event.preventDefault();
    setSending(true);
    setError("");
    setNotice("");
    try {
      await api.post("/collaborations/invitations", { musicianId: id, message });
      setNotice("Your invitation is on its way.");
      setMessage("");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSending(false);
    }
  }

  if (loading) return <Spinner label="Loading musician profile..." />;
  if (!profile) return <><Feedback error={error} /><EmptyState title="Profile not found" description="This musician profile may no longer be available." action={<Link className="text-link" to="/discover"><ArrowLeft size={14} /> Back to discovery</Link>} /></>;

  return (
    <div>
      <Link to="/discover" className="back-link-inline"><ArrowLeft size={15} /> Back to musicians</Link>
      <Feedback error={error} success={notice} />
      <section className="profile-hero panel">
        <div className="profile-cover"><span className="cover-wave"><Music2 size={75} strokeWidth={1} /></span><span className={`availability-pill availability-${profile.availability}`}>{profile.availability || "available"}</span></div>
        <div className="profile-main"><div className="profile-avatar">{profile.name?.slice(0, 1)?.toUpperCase()}</div><div className="profile-identity"><p className="eyebrow">MUSICIAN PROFILE</p><h1>{profile.name}</h1><p><MapPin size={14} />{profile.location || "Location not listed"} <span className="profile-divider">·</span> {profile.experience || 0} years experience</p></div></div>
        <div className="profile-bio"><h2>About</h2><p>{profile.bio || "This musician is letting their sound speak for itself."}</p></div>
      </section>
      <div className="profile-detail-grid">
        <section className="panel profile-detail"><p className="eyebrow">THE CRAFT</p><h2>Skills & instruments</h2><div className="tag-row">{profile.skills?.length ? profile.skills.map((skill) => <span className="tag" key={skill}>{skill}</span>) : <span className="subtle-copy">No skills added yet.</span>}</div><div className="detail-separator" /><p className="eyebrow">THE SOUND</p><h2>Genres</h2><div className="tag-row">{profile.genres?.length ? profile.genres.map((genre) => <span className="tag tag-muted" key={genre}>{genre}</span>) : <span className="subtle-copy">No genres added yet.</span>}</div></section>
        <section className="panel profile-detail"><p className="eyebrow">LISTEN & CONNECT</p><h2>Portfolio</h2>{profile.portfolioLinks?.length ? <div className="portfolio-list">{profile.portfolioLinks.map((link) => <a href={link} target="_blank" rel="noreferrer" key={link}><span><ArrowUpRight size={15} /></span>{link.replace(/^https?:\/\//, "")}<ArrowUpRight size={13} /></a>)}</div> : <p className="subtle-copy">Portfolio links haven’t been added yet.</p>}
          {user?.role === "band" && <form className="invite-form" onSubmit={invite}><label className="field-label">Send a collaboration invitation<textarea maxLength={2000} rows="3" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tell them what you have in mind..." /></label><button className="button button-primary" disabled={sending}>{sending ? "Sending..." : "Invite to collaborate"} <Sparkles size={15} /></button></form>}
        </section>
      </div>
    </div>
  );
}
