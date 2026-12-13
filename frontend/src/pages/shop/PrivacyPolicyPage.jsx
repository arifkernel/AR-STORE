import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, UserRound, Database, LockKeyhole, Truck, Globe, Settings } from 'lucide-react';
import './PrivacyPolicyPage.css';

const Instagram = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const sections = [
  { icon: UserRound, title: 'Information we collect', text: 'When you register or use AR STORE, we process your name, email, account credentials, optional profile photo and phone number. Checkout requires a delivery address and order information.' },
  { icon: Database, title: 'How information is used', text: 'Information supports account authentication, cart and wishlist features, order processing, customer support, inventory management and store administration.' },
  { icon: LockKeyhole, title: 'Account security', text: 'Passwords are designed to be stored as hashes rather than plain text. Authentication tokens help protect account access. No online service can guarantee absolute security. Keep your password private and sign out on shared devices.' },
  { icon: Truck, title: 'Orders and payments', text: 'Order records contain purchased items, delivery details and payment status. Cash on Delivery is currently offered. Online payments are coming soon; do not send card or banking credentials through support messages.' },
  { icon: Globe, title: 'Storage and third-party services', text: 'AR STORE uses database and image hosting services to operate its features. Hosting providers may process technical information. Instagram is an external service with its own privacy practices. Browser storage keeps your login session and may retain checkout information.' },
  { icon: Settings, title: 'Your information and choices', text: 'You can edit your profile, manage saved addresses and change your password in account settings. For access, correction or deletion requests, contact support. Some order records may need to be retained for legitimate operational or legal requirements.' },
  { icon: ShieldCheck, title: 'Retention and policy updates', text: 'Information should be retained only as necessary for the purposes described above and applicable obligations. This draft will need to be updated with confirmed retention periods, service providers and contact details before public commercial operation.' },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="ar-privacy-page">
      <div className="container ar-privacy-inner">
        <motion.header className="ar-privacy-hero" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}}>
          <span className="ar-privacy-kicker"><ShieldCheck size={16}/> TRUST & PRIVACY</span>
          <h1>Privacy <span>Policy.</span></h1>
          <p>Understand how AR STORE handles your information.</p>
          <small>Draft policy · Pending review before public launch</small>
        </motion.header>
        <div className="ar-privacy-layout">
          <nav className="ar-privacy-nav" aria-label="Privacy policy sections">
            <h2>On this page</h2>
            {sections.map((section,i)=><a key={section.title} href={`#privacy-${i+1}`}>{String(i+1).padStart(2,'0')} · {section.title}</a>)}
          </nav>
          <div className="ar-privacy-content">
            {sections.map(({icon:Icon,title,text},i)=>(
              <section className="ar-privacy-card" id={`privacy-${i+1}`} key={title}>
                <div className="ar-privacy-icon"><Icon size={23}/></div>
                <div><h2>{title}</h2><p>{text}</p></div>
              </section>
            ))}
            <section className="ar-privacy-support">
              <h2>Privacy questions?</h2><p>Contact us without sharing passwords, payment credentials or sensitive documents in direct messages.</p>
              <div className="ar-privacy-actions"><a className="btn btn-primary" href="https://www.instagram.com/arif___rahaman/" target="_blank" rel="noopener noreferrer"><Instagram size={18}/> Instagram Support</a><Link className="btn btn-outline" to="/contact">Contact Us</Link></div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
