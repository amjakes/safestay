import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiError } from "../api/axios";
import { siteApi } from "../api/siteApi";
import { useAuth } from "../hooks/useAuth";
import { Icon } from "./icons";
import { SOCIAL } from "./Layout";

export function AboutPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.hash === "#contact") document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }, [location.hash]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await siteApi.sendEnquiry({
        name: String(form.get("name")),
        email: String(form.get("email")),
        phone: String(form.get("phone") || "") || undefined,
        subject: String(form.get("subject")),
        message: String(form.get("message")),
      });
      setSent(true);
    } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  return (
    <main className="ss-page">
      <section className="ss-about">
        <div>
          <span className="ss-kicker ss-kicker-dark">About SafeStay</span>
          <h1>One place for student housing around Athi River</h1>
          <p className="ss-lead">Finding a room near Daystar used to mean walking from hostel to hostel to ask about prices and vacancies, and sometimes paying someone to help. SafeStay puts that information online, for free.</p>
          <ul className="ss-about-points">
            <li><Icon.Search /><div><b>Search and compare</b><span>Prices, photos, facilities and free rooms in one list.</span></div></li>
            <li><Icon.Verified /><div><b>Checked listings</b><span>An admin reviews every listing before students see it.</span></div></li>
            <li><Icon.Calendar /><div><b>Viewings online</b><span>Request a time and track the landlord's answer.</span></div></li>
            <li><Icon.Download /><div><b>Works like an app</b><span>Add SafeStay to your home screen from the browser.</span></div></li>
          </ul>
          <div className="ss-about-links">
            <Link className="ss-btn ss-btn-primary" to="/find">Browse places</Link>
            <Link className="ss-btn ss-btn-outline" to="/register?role=landlord">List a property</Link>
          </div>
        </div>

        <div id="contact" className="ss-contact-card">
          <h2>Contact us</h2>
          <p className="ss-muted">Questions, feedback or a problem with a listing.</p>
          {sent ? <div className="ss-done"><Icon.Check size={28} /><p>Thank you. We will reply by email.</p><button className="ss-link" onClick={() => setSent(false)}>Send another</button></div> : (
            <form className="ss-form" onSubmit={submit}>
              {error && <p className="ss-alert">{error}</p>}
              <div className="ss-form-row">
                <label>Name<input name="name" defaultValue={user?.name ?? ""} required maxLength={120} /></label>
                <label>Email<input name="email" type="email" defaultValue={user?.email ?? ""} required /></label>
              </div>
              <div className="ss-form-row">
                <label>Phone<input name="phone" type="tel" defaultValue={user?.phone ?? ""} /></label>
                <label>Topic<select name="subject" defaultValue="General question"><option>General question</option><option>Listing problem</option><option>Landlord support</option><option>Feedback</option></select></label>
              </div>
              <label>Message<textarea name="message" rows={4} required maxLength={5000} /></label>
              <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
            </form>
          )}
          <div className="ss-social ss-social-dark">
            <a href={SOCIAL.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon.Instagram /></a>
            <a href={SOCIAL.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok"><Icon.TikTok /></a>
            <span>Daystar University, Athi River</span>
          </div>
        </div>
      </section>
    </main>
  );
}
