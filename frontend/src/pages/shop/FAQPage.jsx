import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Search, ChevronDown, HelpCircle } from 'lucide-react';
import './FAQPage.css';

const Instagram = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const questions = [
 ['Orders','How do I place an order?','Browse the shop, add available products to your cart, sign in and complete checkout with your delivery address.'],
 ['Orders','How can I track my order?','Open My Orders in your account and select an order to see its current delivery status.'],
 ['Orders','Can I cancel my order?','Unpaid orders in Pending or Confirmed status may be eligible for cancellation. Open the order details to check availability.'],
 ['Orders','Can I download my receipt again?','Yes. Open My Orders or the order details page to download your PNG order receipt.'],
 ['Shipping','How much does shipping cost?','Shipping is free on orders of ₹999 or more. Orders below ₹999 have a ₹49 shipping charge.'],
 ['Shipping','When will my order arrive?','Delivery estimates are not currently guaranteed. Check your order status for updates.'],
 ['Shipping','Can I save multiple delivery addresses?','Yes. You can manage up to ten saved addresses in your account.'],
 ['Payments','Which payment methods are available?','Cash on Delivery (COD) is currently available. Online payment is coming soon.'],
 ['Payments','When do I pay for my order?','With COD, payment is collected upon delivery.'],
 ['Account','How do I update my profile?','Open My Account and select Edit Profile to update your name, phone number or profile picture.'],
 ['Account','How do I change my password?','Open Account Settings and enter your current and new passwords. You will need to sign in again after changing your password.'],
 ['Support','How can I contact AR STORE?','Visit the Contact Us page or message us on Instagram at @arif___rahaman.'],
 ['Support','What if my product arrives damaged?','Contact support with your order number and a description of the issue. A formal returns policy has not yet been published.']
];
const categories = ['All', ...new Set(questions.map(q => q[0]))];
export default function FAQPage() {
 const [query,setQuery] = useState('');
 const [category,setCategory] = useState('All');
 const [open,setOpen] = useState(null);
 const reduced = useReducedMotion();
 const filtered = questions.filter(([c,q,a]) => (category === 'All' || c === category) && `${c} ${q} ${a}`.toLowerCase().includes(query.trim().toLowerCase()));
 return <section className="ar-faq-page"><div className="container ar-faq-inner">
 <header className="ar-faq-heading"><span className="ar-faq-eyebrow"><HelpCircle size={18}/> HELP CENTER</span><h1>Frequently Asked <span className="gradient-text">Questions.</span></h1><p>Find answers to common questions about your shopping experience.</p></header>
 <div className="ar-faq-search"><Search size={20}/><input aria-label="Search frequently asked questions" placeholder="Search questions..." value={query} onChange={e=>{setQuery(e.target.value);setOpen(null);}}/></div>
 <div className="ar-faq-tabs" aria-label="FAQ categories">{categories.map(c=><button type="button" key={c} aria-pressed={category===c} onClick={()=>{setCategory(c);setOpen(null);}}>{c}</button>)}</div>
 <p className="ar-faq-count" aria-live="polite">{filtered.length} questions found</p>
 <div className="ar-faq-list">{filtered.map(([c,q,a])=>{const id=questions.findIndex(item=>item[1]===q);const expanded=open===id;return <article className="ar-faq-item" key={id}><button type="button" className="ar-faq-question" aria-expanded={expanded} aria-controls={`faq-answer-${id}`} onClick={()=>setOpen(expanded?null:id)}><span><small>{c}</small>{q}</span><ChevronDown size={20} className={expanded?'ar-faq-rotated':''}/></button><div id={`faq-answer-${id}`}><AnimatePresence initial={false}>{expanded&&<motion.div initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={{duration:reduced?0:0.22}} className="ar-faq-answer"><p>{a}</p></motion.div>}</AnimatePresence></div></article>})}{!filtered.length&&<div className="ar-faq-empty"><HelpCircle size={36}/><h3>No matching questions</h3><p>Try another search or category.</p><button className="btn btn-secondary" onClick={()=>{setQuery('');setCategory('All');}}>Clear filters</button></div>}</div>
 <aside className="ar-faq-support"><div><h2>Still need help?</h2><p>Get in touch with AR STORE.</p></div><div className="ar-faq-actions"><Link className="btn btn-primary" to="/contact">Contact Us</Link><a className="btn btn-secondary" href="https://www.instagram.com/arif___rahaman/" target="_blank" rel="noopener noreferrer"><Instagram size={18}/> Instagram</a></div></aside>
 </div></section>;
}
