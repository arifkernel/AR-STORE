import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, UserRound, ShieldCheck, Settings } from 'lucide-react';
import EditProfilePage from '../customer/EditProfilePage';
import AccountSettingsPage from '../customer/AccountSettingsPage';
import './AdminSettingsPage.css';

export default function AdminSettingsPage() {
  const [section, setSection] = useState('profile');
  return (
    <section className="ar-admin-settings">
      <Link className="ar-as-back" to="/admin"><ArrowLeft size={17}/> Dashboard</Link>
      <header className="ar-as-header">
        <span><Settings size={16}/> ADMIN ACCOUNT</span>
        <h1>Admin <em>Settings.</em></h1>
        <p>Manage your administrator profile and account security.</p>
      </header>
      <nav className="ar-as-nav" aria-label="Settings sections">
        <button type="button" aria-pressed={section === 'profile'} onClick={() => setSection('profile')}><UserRound size={19}/> Personal profile</button>
        <button type="button" aria-pressed={section === 'security'} onClick={() => setSection('security')}><ShieldCheck size={19}/> Password & security</button>
      </nav>
      <div className="ar-as-panel">
        {section === 'profile' ? <EditProfilePage/> : <AccountSettingsPage/>}
      </div>
    </section>
  );
}
