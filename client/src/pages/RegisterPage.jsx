import { useState } from "react";
import { ArrowLeft, AudioLines, Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { getErrorMessage } from "../api/client";
import { Feedback } from "../components/UI";

export default function RegisterPage() {
  const [params] = useSearchParams();
  const initialRole = params.get("role") === "band" ? "band" : "musician";
  const [form, setForm] = useState({ name: "", email: "", password: "", role: initialRole });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (new TextEncoder().encode(form.password).length > 72) {
      setError("Password must not exceed 72 bytes.");
      return;
    }
    setBusy(true);
    try {
      await register(form);
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual auth-visual-register">
        <img src="https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1000&q=85" alt="Live musician on stage" />
        <div className="auth-visual-overlay" />
        <Link to="/" className="brand-lockup"><span className="brand-mark"><AudioLines size={22} /></span><span>bandmate<span className="brand-period">.</span></span></Link>
        <div className="auth-quote"><span className="eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><p>Find your people.<br />Make your sound.</p><span>MEET YOUR MUSIC COMMUNITY</span></div>
      </section>
      <section className="auth-panel auth-panel-register">
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to home</Link>
        <div className="auth-form-wrap">
          <p className="eyebrow">JOIN THE COMMUNITY</p>
          <h1>Make some noise.</h1>
          <p className="auth-subtitle">Create your account and find your people.</p>
          <Feedback error={error} />
          <form onSubmit={submit} className="form-stack">
            <fieldset className="role-picker"><legend>I’m here as a...</legend><div className="role-options">
              <button type="button" className={`role-option ${form.role === "musician" ? "role-option-active" : ""}`} onClick={() => setForm({ ...form, role: "musician" })}><span>🎸</span><strong>Musician</strong><small>Find a band or collaborators</small></button>
              <button type="button" className={`role-option ${form.role === "band" ? "role-option-active" : ""}`} onClick={() => setForm({ ...form, role: "band" })}><span>🎤</span><strong>Band</strong><small>Find your missing piece</small></button>
            </div></fieldset>
            <label className="field-label">Your name<input required maxLength={100} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={form.role === "band" ? "Band name" : "Your name"} /></label>
            <label className="field-label">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
            <label className="field-label">Password <span className="field-hint">8–72 bytes</span><span className="password-field"><input required minLength={8} type={showPassword ? "text" : "password"} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Create a strong password" /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            <button className="button button-primary button-full" disabled={busy}>{busy ? "Creating your account..." : "Create account"} <ArrowLeft className="button-arrow" size={16} /></button>
          </form>
          <p className="auth-switch">Already part of the band? <Link to="/login">Log in</Link></p>
        </div>
        <span className="auth-footer">By joining, you’re one step closer to your next great sound.</span>
      </section>
    </div>
  );
}
