import { useEffect, useState } from "react";
import { Check, Plus, Save, Trash2, UserRound } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../auth/useAuth";
import { Feedback, PageHeader, Spinner } from "../components/UI";

const csv = (value) => value.split(",").map((item) => item.trim()).filter(Boolean);

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState(null);
  const [skillsText, setSkillsText] = useState("");
  const [genresText, setGenresText] = useState("");
  const [links, setLinks] = useState([""]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api.get("/users/me")
      .then(({ data }) => {
        const profile = data.user;
        setForm({ name: profile.name || "", bio: profile.bio || "", location: profile.location || "", experience: profile.experience ?? 0, availability: profile.availability || "available" });
        setSkillsText((profile.skills || []).join(", "));
        setGenresText((profile.genres || []).join(", "));
        setLinks(profile.portfolioLinks?.length ? profile.portfolioLinks : [""]);
      })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      await api.put("/users/me", {
        ...form,
        experience: Number(form.experience),
        skills: csv(skillsText),
        genres: csv(genresText),
        portfolioLinks: links.map((link) => link.trim()).filter(Boolean),
      });
      await refreshUser();
      setSuccess("Your profile is up to date.");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading your profile..." />;

  return (
    <div>
      <PageHeader eyebrow="YOUR IDENTITY" title="Profile settings" description="Keep your profile current so the right people can find you." />
      <Feedback error={error} success={success} />
      <div className="settings-layout">
        <aside className="panel settings-card"><span className="settings-avatar"><UserRound size={27} /></span><h2>{user?.name}</h2><span className="role-label">{user?.role}</span><div className="settings-separator" /><p>Your email</p><strong>{user?.email}</strong><small>Your account email and role can’t be changed here.</small></aside>
        <form className="panel settings-form" onSubmit={save}>
          <div className="section-heading"><div><p className="eyebrow">YOUR PUBLIC PROFILE</p><h2>Tell your story</h2></div></div>
          <div className="settings-fields">
            <label className="field-label">Display name<input required maxLength={100} value={form?.name || ""} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label className="field-label">Location<input maxLength={200} value={form?.location || ""} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="City, region" /></label>
            <label className="field-label settings-wide">Bio<textarea rows="4" maxLength={2000} value={form?.bio || ""} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="A little about you and your sound..." /></label>
            <label className="field-label">Skills / instruments<input value={skillsText} onChange={(event) => setSkillsText(event.target.value)} placeholder="Guitar, vocals, songwriting" /><small className="input-help">Separate with commas</small></label>
            <label className="field-label">Genres<input value={genresText} onChange={(event) => setGenresText(event.target.value)} placeholder="Indie rock, soul, jazz" /><small className="input-help">Separate with commas</small></label>
            {user?.role === "musician" && <label className="field-label">Years of experience<input type="number" min="0" value={form?.experience ?? 0} onChange={(event) => setForm({ ...form, experience: event.target.value })} /></label>}
            <label className="field-label">Availability<select value={form?.availability || "available"} onChange={(event) => setForm({ ...form, availability: event.target.value })}><option value="available">Available</option><option value="busy">Busy</option><option value="unavailable">Unavailable</option></select></label>
            <div className="field-label settings-wide">Portfolio links<div className="links-editor">{links.map((link, index) => <div className="link-input-row" key={`link-${index}`}><input type="url" value={link} onChange={(event) => setLinks(links.map((value, i) => i === index ? event.target.value : value))} placeholder="https://your-music.com" aria-label={`Portfolio link ${index + 1}`} />{links.length > 1 && <button className="icon-button" type="button" aria-label="Remove portfolio link" onClick={() => setLinks(links.filter((_, i) => i !== index))}><Trash2 size={16} /></button>}</div>)}<button className="text-link" type="button" onClick={() => setLinks([...links, ""])}><Plus size={14} /> Add a link</button></div></div>
          </div>
          <div className="settings-actions"><span><Check size={14} /> Your profile details stay yours.</span><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : "Save changes"} <Save size={15} /></button></div>
        </form>
      </div>
    </div>
  );
}
