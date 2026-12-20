import { useState } from "react";
import { ArrowLeft, AudioLines, Eye, EyeOff, Music2 } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { getErrorMessage } from "../api/client";
import { Feedback } from "../components/UI";

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form);
      navigate(location.state?.from?.pathname || "/dashboard", { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-visual">
        <img src="https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1000&q=85" alt="Singer performing on stage" />
        <div className="auth-visual-overlay" />
        <Link to="/" className="brand-lockup"><span className="brand-mark"><AudioLines size={22} /></span><span>bandmate<span className="brand-period">.</span></span></Link>
        <div className="auth-quote"><Music2 size={21} /><p>“The best music happens when the right people find each other.”</p><span>FIND YOUR SOUND</span></div>
      </section>
      <section className="auth-panel">
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to home</Link>
        <div className="auth-form-wrap">
          <p className="eyebrow">GOOD TO HAVE YOU BACK</p>
          <h1>Welcome back.</h1>
          <p className="auth-subtitle">Pick up where the music left off.</p>
          <Feedback error={error} />
          <form onSubmit={submit} className="form-stack">
            <label className="field-label">Email address<input required type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
            <label className="field-label">Password<span className="password-field"><input required type={showPassword ? "text" : "password"} autoComplete="current-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your password" /><button type="button" className="password-toggle" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            <button className="button button-primary button-full" disabled={busy}>{busy ? "Signing you in..." : "Log in"} <ArrowLeft className="button-arrow" size={16} /></button>
          </form>
          <p className="auth-switch">New to BandMate? <Link to="/register">Create an account</Link></p>
        </div>
        <span className="auth-footer">A place for your next great collaboration.</span>
      </section>
    </div>
  );
}
