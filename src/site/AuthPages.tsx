import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { apiError } from "../api/axios";
import { siteApi, TENANT_SLUG } from "../api/siteApi";
import { useAuth } from "../hooks/useAuth";
import { Icon, Logo } from "./icons";
import { HOUSE_PHOTO } from "./listing";
import { accountHome } from "./Layout";

function AuthFrame({ title, subtitle, children, foot }: { title: string; subtitle?: string; children: ReactNode; foot: ReactNode }) {
  return (
    <main className="ss-auth">
      <div className="ss-auth-side">
        <div className="ss-auth-card">
          <Link to="/" className="ss-brand"><Logo /><span>Safe<b>Stay</b></span></Link>
          <div className="ss-auth-title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {children}
          <div className="ss-auth-foot">{foot}</div>
        </div>
      </div>
      <div className="ss-auth-art" aria-hidden="true">
        <img src={HOUSE_PHOTO} alt="" />
        <div className="ss-auth-copy">
          <span>Your next chapter starts here</span>
          <p>Find your space.<br />Make yourself at home.</p>
        </div>
        <ul className="ss-auth-points">
          <li><Icon.Verified size={18} />Every listing checked by our admin</li>
          <li><Icon.Calendar size={18} />Book viewings online</li>
          <li><Icon.Home size={18} />No finder fees</li>
        </ul>
      </div>
    </main>
  );
}

function useAfterLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  return (role: string) => navigate(from && !from.startsWith("/login") ? from : accountHome(role), { replace: true });
}

/** One-click test accounts from the demo seeder. Only in `npm run dev`, never in the live build. */
const TEST_ACCOUNTS = import.meta.env.DEV
  ? [
      { label: "Student", email: "student@daystar.test", password: "SafeStayDemo!2026" },
      { label: "Landlord", email: "landlord@daystar.test", password: "SafeStayDemo!2026" },
      { label: "Admin", email: "admin@daystar.test", password: "DaystarDemo!2026" },
    ]
  : [];

export function LoginPage() {
  const { user, login, error, clearError } = useAuth();
  const location = useLocation();
  const done = useAfterLogin();
  const note = (location.state as { note?: string } | null)?.note;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { clearError(); }, [clearError]);
  useEffect(() => { if (user && !busy) done(user.role.slug); }, [user, busy, done]);

  async function signIn(withEmail: string, withPassword: string) {
    setBusy(true);
    try {
      const current = await login({ email: withEmail, password: withPassword, tenant_slug: TENANT_SLUG, device_name: "SafeStay web" });
      done(current.role.slug);
    } catch { /* message comes from the auth context */ } finally { setBusy(false); }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void signIn(email, password);
  }

  return (
    <AuthFrame title="Welcome back" subtitle="Log in to see your saved places and viewings." foot={<>New to SafeStay? <Link to="/register">Create an account</Link></>}>
      {note && <p className="ss-note">{note}</p>}
      <form className="ss-form" onSubmit={submit}>
        {error && <p className="ss-alert">{error}</p>}
        <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<span className="ss-pass"><input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" onClick={() => setShow((value) => !value)}>{show ? "Hide" : "Show"}</button></span></label>
        <Link to="/forgot-password" className="ss-link ss-right">Forgot password?</Link>
        <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      {TEST_ACCOUNTS.length > 0 && (
        <div className="ss-testers">
          <span>Test as</span>
          {TEST_ACCOUNTS.map((account) => <button key={account.label} type="button" disabled={busy} onClick={() => void signIn(account.email, account.password)}>{account.label}</button>)}
        </div>
      )}
    </AuthFrame>
  );
}

export function RegisterPage() {
  const { signInWithToken } = useAuth();
  const [params] = useSearchParams();
  const done = useAfterLogin();
  const [role, setRole] = useState<"student" | "landlord">(params.get("role") === "landlord" ? "landlord" : "student");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    if (password !== String(form.get("password_confirmation"))) { setError("The two passwords do not match."); return; }
    setBusy(true); setError("");
    try {
      const result = await siteApi.register({
        name: String(form.get("name")).trim(),
        email: String(form.get("email")).trim(),
        phone: String(form.get("phone") || "").trim() || undefined,
        password,
        password_confirmation: password,
        role,
      });
      const current = await signInWithToken(result.token);
      done(current.role.slug);
    } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  return (
    <AuthFrame title="Create an account" subtitle="Free for students and landlords." foot={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <div className="ss-segment" role="tablist" aria-label="Account type">
        <button role="tab" aria-selected={role === "student"} className={role === "student" ? "is-on" : ""} onClick={() => setRole("student")}><Icon.User size={16} />Student</button>
        <button role="tab" aria-selected={role === "landlord"} className={role === "landlord" ? "is-on" : ""} onClick={() => setRole("landlord")}><Icon.Home size={16} />Landlord</button>
      </div>
      <form className="ss-form" onSubmit={submit}>
        {error && <p className="ss-alert">{error}</p>}
        <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Phone{role === "landlord" ? "" : " (optional)"}<input name="phone" type="tel" autoComplete="tel" required={role === "landlord"} placeholder="07XX XXX XXX" /></label>
        <div className="ss-form-row">
          <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
          <label>Confirm<input name="password_confirmation" type="password" autoComplete="new-password" minLength={8} required /></label>
        </div>
        <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Creating…" : role === "student" ? "Create student account" : "Create landlord account"}</button>
      </form>
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const { signInWithToken } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try { await siteApi.requestCode(email); setStep("code"); } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const result = await siteApi.verifyCode(email, code);
      const current = await signInWithToken(result.token);
      navigate(current.role.slug === "student" || current.role.slug === "landlord" ? "/dashboard?tab=profile&reset=1" : accountHome(current.role.slug), { replace: true });
    } catch (failure) { setError(apiError(failure)); } finally { setBusy(false); }
  }

  return (
    <AuthFrame title="Reset password" subtitle="We will email you a 6-digit code." foot={<Link to="/login">Back to log in</Link>}>
      {step === "email" ? (
        <form className="ss-form" onSubmit={sendCode}>
          {error && <p className="ss-alert">{error}</p>}
          <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Sending…" : "Email me a code"}</button>
        </form>
      ) : (
        <form className="ss-form" onSubmit={verify}>
          <p className="ss-note">If {email} has an account, a 6-digit code is on its way.</p>
          {error && <p className="ss-alert">{error}</p>}
          <label>Code<input inputMode="numeric" pattern="\d{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))} required className="ss-code" /></label>
          <button className="ss-btn ss-btn-primary ss-btn-block" disabled={busy}>{busy ? "Checking…" : "Continue"}</button>
          <button type="button" className="ss-link" onClick={() => setStep("email")}>Use another email</button>
        </form>
      )}
    </AuthFrame>
  );
}
