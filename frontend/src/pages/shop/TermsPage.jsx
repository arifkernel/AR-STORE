import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, UserRound, ShoppingBag, Wallet, Truck, ShieldCheck, ArrowUpRight } from 'lucide-react';
import './TermsPage.css';

const Instagram = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const sections = [
  { icon: UserRound, title: 'Your account', text: 'Provide accurate account information and keep your password secure. You are responsible for activity performed using your account. Contact support if you suspect unauthorized access.' },
  { icon: ShoppingBag, title: 'Products and pricing', text: 'Prices are displayed in Indian rupees (INR). Product availability and prices may change before an order is placed. Review the product details and final checkout total before ordering.' },
  { icon: Wallet, title: 'Orders and payments', text: 'Cash on Delivery (COD) is currently the available payment method. Online payments are coming soon. Placing an order does not guarantee dispatch; check your order status for updates.' },
  { icon: Truck, title: 'Shipping and cancellation', text: 'Shipping costs ₹49 for orders below ₹999 and is free for orders of ₹999 or more. Provide a correct delivery address. Eligible unpaid orders in Pending or Confirmed status may be cancelled through My Orders. Contact support for other order issues. Delivery dates are not guaranteed.' },
  { icon: ShieldCheck, title: 'Responsible use', text: 'Do not misuse the website, attempt unauthorized access, submit fraudulent orders or interfere with other users. Nothing in these terms removes rights available under applicable consumer protection law.' },
  { icon: FileText, title: 'Privacy and changes', text: 'Read our Privacy Policy for information about personal data. These terms may be updated as the service develops. Any changes remain subject to applicable law.' },
];

export default function TermsPage() {
  return (
    <main className="ar-terms-page">
      <div className="container ar-terms-container">
        <motion.header className="ar-terms-header" initial={{opacity:0,y:16}} animate={{opacity:1,y:0}}>
          <span className="ar-terms-kicker"><FileText size={16}/> STORE GUIDELINES</span>
          <h1>Terms &amp; <span>Conditions.</span></h1>
          <p>Understand the guidelines for using AR STORE.</p>
          <small>Draft terms — subject to review before commercial launch.</small>
        </motion.header>
        <div className="ar-terms-grid">
          {sections.map(({icon: Icon,title,text}, index) => (
            <motion.section key={title} className="ar-terms-card" initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:index*0.05}}>
              <div className="ar-terms-icon"><Icon size={23}/></div>
              <div><h2>{title}</h2><p>{text}</p></div>
            </motion.section>
          ))}
        </div>
        <section className="ar-terms-support">
          <h2>Have a question?</h2>
          <p>Contact us for order concerns or clarification. Never share your password or verification codes.</p>
          <div className="ar-terms-links">
            <a className="btn btn-primary" href="https://www.instagram.com/arif___rahaman/" target="_blank" rel="noopener noreferrer"><Instagram size={18}/> Instagram Support <ArrowUpRight size={16}/></a>
            <Link className="btn btn-outline" to="/privacy-policy">Privacy Policy</Link>
            <Link className="btn btn-outline" to="/shipping">Shipping Information</Link>
            <Link className="btn btn-outline" to="/contact">Contact Us</Link>
          </div>
        </section>
      </div>
    </main>
  );
}
