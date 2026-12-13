import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Lock, Eye, EyeOff, KeyRound, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import useAuthStore from '../../store/authStore';
import './AccountSettingsPage.css';

const rules = [
  ['At least 8 characters', p => p.length >= 8],
  ['Uppercase letter', p => /[A-Z]/.test(p)],
  ['Lowercase letter', p => /[a-z]/.test(p)],
  ['Number', p => /[0-9]/.test(p)],
  ['Special character', p => /[^A-Za-z0-9\s]/.test(p)],
];
const fields = [['currentPassword', 'Current password'], ['newPassword', 'New password'], ['confirmPassword', 'Confirm new password']];
export default function AccountSettingsPage() {
  const navigate = useNavigate();
  const logout = useAuthStore(s => s.logout);
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [visible, setVisible] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const score = rules.filter(([, test]) => test(values.newPassword)).length;
  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    setError('');
    const { currentPassword, newPassword, confirmPassword } = values;
    if (!currentPassword || score !== rules.length || new TextEncoder().encode(newPassword).length > 72) return setError('Enter your current password and a new password meeting all requirements (maximum 72 UTF-8 bytes).');
    if (newPassword === currentPassword) return setError('Choose a different password.');
    if (newPassword !== confirmPassword) return setError('New passwords do not match.');
    lock.current = true; setBusy(true);
    try {
      const response = await api.put('/profile/password', values);
      if (response.data?.success === false) throw new Error(response.data.message || 'Password update failed.');
      setValues({ currentPassword: '', newPassword: '', confirmPassword: '' });
      logout();
      toast.success('Password changed. Please sign in again.');
      navigate('/login', { replace: true });
    } catch (err) { setError(getErrorMessage(err)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <section className="ar-security"><div className="container">
    <Link className="ar-security-back" to="/account"><ArrowLeft size={18}/> Back to Account</Link>
    <header><span className="ar-security-kicker"><ShieldCheck size={16}/> YOUR ACCOUNT SECURITY</span><h1>Account <span>Settings.</span></h1><p>Manage your password and keep your account secure.</p></header>
    <div className="ar-security-grid">
      <form className="ar-security-card" onSubmit={submit}>
        <h2><KeyRound size={24}/> Change password</h2><p>Choose a strong, unique password for your account.</p>
        {fields.map(([key, label]) => <div className="ar-security-field" key={key}><label htmlFor={key}>{label}</label><div className="ar-security-input"><Lock size={18}/><input id={key} required disabled={busy} type={visible[key] ? 'text' : 'password'} autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'} value={values[key]} onChange={e => {setValues(v => ({...v, [key]: e.target.value})); setError('');}}/><button type="button" aria-label={`${visible[key] ? 'Hide' : 'Show'} ${label.toLowerCase()}`} onClick={() => setVisible(v => ({...v, [key]: !v[key]}))}>{visible[key] ? <EyeOff size={19}/> : <Eye size={19}/>}</button></div>
        {key === 'newPassword' && <div className="ar-security-strength"><div className="ar-security-meter" aria-hidden="true">{rules.map((_, i) => <span key={i} className={i < score ? 'filled' : ''}/>)}</div><p aria-live="polite">Password requirements met: {score}/5</p>{rules.map(([text, test]) => <div key={text} className={test(values.newPassword) ? 'met' : ''}><CheckCircle2 size={15}/> {text}</div>)}</div>}</div>)}
        {error && <p className="ar-security-error" role="alert">{error}</p>}
        <button className="ar-security-submit" disabled={busy} type="submit">{busy ? 'Updating password…' : 'Update password'}</button>
        <p className="ar-security-note">You will need to sign in again after changing your password.</p>
      </form>
      <aside className="ar-security-card ar-security-tips"><ShieldCheck size={38}/><h2>Stay protected</h2><p>Use a unique password that you do not use on other websites.</p><p>Never share your password or account credentials with anyone.</p><p>Sign out when using a shared computer.</p><Link to="/account/profile">Manage personal information</Link></aside>
    </div>
  </div></section>;
}
