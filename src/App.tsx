import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, ArrowUpRight, BadgeCheck, BookOpen, GraduationCap, ShieldCheck } from 'lucide-react';
import { supabase } from './lib/supabase';
import './styles.css';

type Verification = {
  certificate_number: string;
  student_name: string;
  course_name: string;
  qualification: string;
  start_date: string;
  end_date: string;
  issue_date: string;
  certificate_status: 'valid' | 'revoked';
  revoked_reason: string | null;
};

function Brand() {
  return <Link className="brand" to="/" aria-label="GIH certificate verification home">
    <span className="brand-mark"><GraduationCap size={23} strokeWidth={1.7} /></span>
    <span><strong>GIH</strong><small>GLOBAL INSTITUTE OF HOSPITALITY</small></span>
  </Link>;
}

function VerifyPage() {
  const { token } = useParams<{ token: string }>();
  const [record, setRecord] = useState<Verification | null>(null);
  const [state, setState] = useState<'loading' | 'found' | 'missing' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)) {
        setState('missing');
        return;
      }
      const { data, error } = await supabase.rpc('verify_certificate', { p_token: token });
      if (!active) return;
      if (error) {
        console.error('Certificate verification request failed:', error.message);
        setState('error');
        return;
      }
      const row = Array.isArray(data) ? data[0] : null;
      if (!row) {
        setState('missing');
        return;
      }
      setRecord(row as Verification);
      setState('found');
    }
    void verify();
    return () => { active = false; };
  }, [token]);

  const valid = record?.certificate_status === 'valid';
  return <main className="verification-page">
    <header className="public-header"><Brand /><Link className="header-link" to="/login">Administrator portal <ArrowUpRight size={15} /></Link></header>
    <section className="verify-wrap">
      <div className="eyebrow"><ShieldCheck size={15} /> OFFICIAL CREDENTIAL CHECK</div>
      <h1>Certificate<br /><span>verification</span></h1>
      <p className="lead">Confirm the authenticity and current status of a credential issued by the Global Institute of Hospitality.</p>
      {state === 'loading' && <div className="status-card loading"><span className="spinner" />Securely checking certificate…</div>}
      {state === 'error' && <div className="status-card"><strong>Verification temporarily unavailable</strong><p>Please try again shortly. If the issue continues, contact the institute.</p></div>}
      {state === 'missing' && <div className="status-card status-invalid"><span className="status-icon">!</span><div><strong>Certificate not found</strong><p>This verification link is invalid or does not match an issued certificate.</p></div></div>}
      {state === 'found' && record && <article className={`certificate-card ${valid ? 'is-valid' : 'is-revoked'}`}>
        <div className="certificate-status"><span className="status-icon">{valid ? <BadgeCheck size={21} /> : '!'}</span><div><strong>{valid ? 'Verified certificate' : 'Certificate revoked'}</strong><small>{valid ? 'This credential is recorded in the institute register.' : 'This credential is no longer valid.'}</small></div></div>
        <div className="record-number"><span>CERTIFICATE NUMBER</span><strong>{record.certificate_number}</strong></div>
        <div className="record-grid">
          <div className="record-field"><span>AWARDED TO</span><strong>{record.student_name}</strong></div>
          <div className="record-field"><span>COURSE</span><strong>{record.course_name}</strong></div>
          <div className="record-field"><span>QUALIFICATION</span><strong>{record.qualification}</strong></div>
          <div className="record-field"><span>COURSE PERIOD</span><strong>{formatDate(record.start_date)} – {formatDate(record.end_date)}</strong></div>
          <div className="record-field"><span>ISSUE DATE</span><strong>{formatDate(record.issue_date)}</strong></div>
          {!valid && record.revoked_reason && <div className="record-field"><span>REVOCATION REASON</span><strong>{record.revoked_reason}</strong></div>}
        </div>
        <p className="privacy-note">This result confirms the certificate record only. Personal contact information is never displayed.</p>
      </article>}
      <div className="verify-foot"><span>GLOBAL INSTITUTE OF HOSPITALITY</span><span>Secure public verification</span></div>
    </section>
  </main>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      setMessage('Sign-in failed. Check your email and password.');
      setBusy(false);
      return;
    }
    const { data: admin, error: adminError } = await supabase.from('admins').select('user_id').eq('user_id', data.user.id).maybeSingle();
    if (adminError || !admin) {
      await supabase.auth.signOut();
      setMessage('This account is not authorized for the administrator portal.');
      setBusy(false);
      return;
    }
    navigate('/admin');
  }

  return <main className="login-page"><div className="login-brand"><Brand /></div><section className="login-panel">
    <div className="eyebrow"><ShieldCheck size={15} /> ADMINISTRATOR ACCESS</div><h1>Welcome back.</h1><p>Sign in to manage student records and certificates.</p>
    <form onSubmit={submit} className="login-form"><label>Email address<input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>{message && <div className="form-error" role="alert">{message}</div>}<button className="button-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in securely'}</button></form>
    <Link className="back-link" to="/"><ArrowLeft size={15} /> Back to public verification</Link>
  </section><div className="login-note">Access is limited to authorized institute administrators.</div></main>;
}

function AdminPage({ session }: { session: Session | null }) {
  const [name, setName] = useState('Administrator');
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    async function checkAdmin() {
      if (!session) { navigate('/login', { replace: true }); return; }
      const { data, error } = await supabase.from('admins').select('full_name').eq('user_id', session.user.id).maybeSingle();
      if (!active) return;
      if (error || !data) {
        await supabase.auth.signOut();
        navigate('/login', { replace: true });
        return;
      }
      setName(data.full_name);
      setReady(true);
    }
    void checkAdmin();
    return () => { active = false; };
  }, [session, navigate]);

  async function signOut() { await supabase.auth.signOut(); navigate('/login', { replace: true }); }
  if (!ready) return <div className="page-loading"><span className="spinner" />Loading secure workspace…</div>;
  return <main className="admin-page"><header className="admin-header"><Brand /><button className="button-quiet" onClick={signOut}>Sign out</button></header><section className="admin-content"><div className="eyebrow">INSTITUTE WORKSPACE</div><h1>Good day, {name.split(' ')[0]}.</h1><p className="lead">Your certificate system is connected. Build the record-management workflow in the next phase.</p><div className="setup-banner"><ShieldCheck size={22} /><div><strong>Secure connection established</strong><p>Signed in with Supabase Auth and verified against the administrator register.</p></div></div><div className="module-grid"><div className="module-card"><span><GraduationCap /></span><small>PHASE 3</small><h2>Students</h2><p>Register students and manage their profile details.</p><span className="coming-soon">Coming next</span></div><div className="module-card"><span><BookOpen /></span><small>PHASE 3</small><h2>Courses</h2><p>Maintain available courses and qualifications.</p><span className="coming-soon">Coming next</span></div><div className="module-card"><span><BadgeCheck /></span><small>PHASE 4</small><h2>Certificates</h2><p>Issue, verify, and revoke institute credentials.</p><span className="coming-soon">Coming soon</span></div></div></section></main>;
}

function AppRoutes() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => setSession(currentSession));
    return () => subscription.unsubscribe();
  }, []);
  return <Routes><Route path="/" element={<Navigate to="/verify" replace />} /><Route path="/verify" element={<VerifyPage />} /><Route path="/verify/:token" element={<VerifyPage />} /><Route path="/login" element={<LoginPage />} /><Route path="/admin" element={<AdminPage session={session} />} /><Route path="*" element={<Navigate to="/verify" replace />} /></Routes>;
}

export default function App() { return <BrowserRouter><AppRoutes /></BrowserRouter>; }
