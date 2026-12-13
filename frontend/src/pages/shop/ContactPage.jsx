import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MessageSquare, Package, HelpCircle, ArrowRight, Send, Headphones } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import './ContactPage.css';

const Instagram = () => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>;

export default function ContactPage() {
  const user = useAuthStore(s => s.user);
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', subject: 'General enquiry', message: '' });
  const [draft, setDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const change = e => { setForm(f => ({ ...f, [e.target.name]: e.target.value })); setDraft(''); setCopied(false); };
  const submit = e => {
    e.preventDefault();
    setCopied(false);
    setDraft(`Subject: ${form.subject}\nName: ${form.name.trim()}\nEmail: ${form.email.trim()}\n\n${form.message.trim()}`);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(draft); setCopied(true); }
    catch { setCopied(false); }
  };
  return <section className="ar-contact-page"><div className="container">
    <header className="ar-contact-heading"><span className="ar-contact-kicker"><Headphones size={16}/> CUSTOMER SUPPORT</span><h1>Let's <span className="gradient-text">Connect.</span></h1><p>Need help with your shopping experience? Find the right support option below.</p></header>
    <div className="ar-contact-grid"><aside className="ar-contact-options">
      <Link to="/account/orders" className="ar-contact-card"><Package/><div><h3>Order support</h3><p>View your purchases and delivery status.</p></div><ArrowRight size={18}/></Link>
      <Link to="/faq" className="ar-contact-card"><HelpCircle/><div><h3>Frequently asked questions</h3><p>Find answers to common questions.</p></div><ArrowRight size={18}/></Link>
      <Link to="/shipping" className="ar-contact-card"><MessageSquare/><div><h3>Shipping information</h3><p>Learn about delivery and shipping charges.</p></div><ArrowRight size={18}/></Link>
      <a href="https://www.instagram.com/arif___rahaman/" target="_blank" rel="noopener noreferrer" className="ar-contact-card ar-contact-instagram"><Instagram/><div><h3>Instagram</h3><p>@arif___rahaman · Message us on Instagram</p></div><ArrowRight size={18}/></a>
      <div className="ar-contact-card"><Mail/><div><h3>Direct support</h3><p>Support email and message delivery are coming soon.</p></div></div>
    </aside><form className="ar-contact-form" onSubmit={submit}>
      <h2>Prepare a message</h2><p>Draft your enquiry here. This form does not send messages yet.</p>
      <div className="ar-contact-fields"><label>Full name<input name="name" value={form.name} onChange={change} required minLength={2} maxLength={50}/></label><label>Email address<input name="email" type="email" value={form.email} onChange={change} required maxLength={254}/></label></div>
      <label>Subject<select name="subject" value={form.subject} onChange={change}>{['General enquiry','Order support','Shipping','Product enquiry','Account support','Other'].map(s => <option key={s}>{s}</option>)}</select></label>
      <label>Message<textarea name="message" value={form.message} onChange={change} required minLength={10} maxLength={2000} rows={6} placeholder="How can we help?"/></label><small>{form.message.length}/2000 characters. Never include passwords or payment details.</small>
      <button className="btn btn-primary" type="submit"><Send size={17}/> Prepare Message</button>
      {draft && <div className="ar-contact-draft" role="status"><strong>Draft ready — not sent</strong><textarea readOnly value={draft} rows={7} aria-label="Prepared message"/><button type="button" className="btn btn-outline" onClick={copy}>{copied ? 'Copied!' : 'Copy message'}</button></div>}
    </form></div>
  </div></section>;
}
