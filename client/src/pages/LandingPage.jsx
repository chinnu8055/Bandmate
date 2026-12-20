import { ArrowDownRight, ArrowRight, AudioLines, Guitar, Music2, Users } from "lucide-react";
import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <Link to="/" className="brand-lockup"><span className="brand-mark"><AudioLines size={22} /></span><span>bandmate<span className="brand-period">.</span></span></Link>
        <nav><a href="#how-it-works">How it works</a><Link to="/login">Log in</Link><Link className="button button-primary landing-signup" to="/register">Join BandMate <ArrowRight size={16} /></Link></nav>
      </header>
      <main>
        <section className="landing-hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="status-dot" /> YOUR NEXT GREAT COLLABORATION STARTS HERE</p>
            <h1>Find your people.<br /><span>Make your sound.</span></h1>
            <p className="hero-description">A home for musicians and bands to find their sound together. Meet your next collaborator, discover open spots, and get playing.</p>
            <div className="hero-actions">
              <Link to="/register?role=musician" className="button button-primary">Find musicians <ArrowRight size={17} /></Link>
              <Link to="/register?role=band" className="button button-secondary">Join a band <ArrowRight size={17} /></Link>
            </div>
            <div className="hero-proof"><span className="proof-avatars"><i>M</i><i>J</i><i>A</i></span><span>A space for every kind of musician</span></div>
          </div>
          <div className="hero-art">
            <img src="https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=1250&q=85" alt="Musicians performing together under stage lights" />
            <div className="hero-image-shade" />
            <div className="hero-art-label"><span className="live-indicator" /> FIND YOUR SOUND <span>01 — 03</span></div>
            <div className="floating-note"><span className="note-icon"><Music2 size={18} /></span><div><strong>Good things start with a jam.</strong><small>Make the first connection.</small></div><ArrowDownRight size={18} /></div>
            <div className="art-index">BM / 001</div>
          </div>
          <div className="hero-side-note">BUILT FOR THE MUSIC, AND THE PEOPLE BEHIND IT</div>
        </section>
        <section className="landing-intro" id="how-it-works">
          <div><p className="eyebrow">MORE THAN A MATCH</p><h2>Making music is better<br />when you find your people.</h2></div>
          <p>From first-time collaborators to bands looking for their missing piece, BandMate brings the local music community closer together.</p>
        </section>
        <section className="feature-strip">
          <article><span className="feature-icon"><Users size={20} /></span><span className="feature-number">01</span><h3>Find your people</h3><p>Meet musicians who share your sound, style, and ambition.</p></article>
          <article><span className="feature-icon"><Guitar size={20} /></span><span className="feature-number">02</span><h3>Find your place</h3><p>Discover open spots in bands looking for your kind of talent.</p></article>
          <article><span className="feature-icon"><AudioLines size={20} /></span><span className="feature-number">03</span><h3>Make it happen</h3><p>Apply, connect, and set up that first audition.</p></article>
        </section>
        <section className="landing-bottom"><div><p className="eyebrow">YOUR NEXT CHAPTER</p><h2>The right people change everything.</h2></div><Link to="/register" className="button button-primary">Get started <ArrowRight size={17} /></Link></section>
      </main>
      <footer className="landing-footer"><Link to="/" className="brand-lockup"><span className="brand-mark"><AudioLines size={18} /></span><span>bandmate<span className="brand-period">.</span></span></Link><span>Made for music people.</span><Link to="/login">Already a member? Log in <ArrowRight size={14} /></Link></footer>
    </div>
  );
}
