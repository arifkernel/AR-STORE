import { Link } from 'react-router-dom';
import { Truck, Package, MapPin, Wallet, ShieldCheck, ArrowRight, Clock } from 'lucide-react';
import './ShippingPage.css';

const Instagram = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const steps = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
export default function ShippingPage() {
  return (
    <section className="ar-shipping-page">
      <div className="container">
        <header className="ar-shipping-hero">
          <span className="ar-shipping-kicker"><Truck size={18}/> DELIVERY INFORMATION</span>
          <h1>Shipping <span className="gradient-text">Information.</span></h1>
          <p>Everything you need to know about getting your AR STORE order delivered.</p>
        </header>
        <div className="ar-shipping-grid">
          <article className="ar-shipping-card"><Truck/><h2>Free Shipping</h2><strong>₹999 & above</strong><p>Eligible orders receive free standard shipping.</p></article>
          <article className="ar-shipping-card"><Package/><h2>Standard Shipping</h2><strong>₹49</strong><p>Applies to orders with a subtotal below ₹999.</p></article>
          <article className="ar-shipping-card"><Wallet/><h2>Payment Options</h2><strong>Cash on Delivery</strong><p>Pay when your order arrives. Online payment is coming soon.</p></article>
        </div>
        <article className="ar-shipping-card ar-shipping-tracking">
          <h2><Package/> Your order journey</h2><p>Follow the latest status of your purchase from your account.</p>
          <ol>{steps.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}</ol>
          <Link className="btn btn-primary" to="/account/orders">Track My Orders <ArrowRight size={18}/></Link>
        </article>
        <div className="ar-shipping-grid ar-shipping-info">
          <article className="ar-shipping-card"><MapPin/><h2>Delivery Address</h2><p>Enter your full name, valid mobile number, complete address, city, state and six-digit Indian PIN code at checkout. Delivery availability may vary by location.</p><Link to="/account/addresses">Manage addresses <ArrowRight size={16}/></Link></article>
          <article className="ar-shipping-card"><Clock/><h2>Delivery Times</h2><p>Delivery timing depends on product availability and destination. No guaranteed delivery window is currently published. Check My Orders for updates.</p></article>
          <article className="ar-shipping-card"><ShieldCheck/><h2>Order Support</h2><p>Need help with a shipment or delivery? Contact us with your order number. Never share your password.</p><Link to="/contact">Contact Us <ArrowRight size={16}/></Link></article>
        </div>
        <div className="ar-shipping-support"><div><h2>Need a little help?</h2><p>Reach out to AR STORE on Instagram.</p></div><a className="btn btn-outline" href="https://www.instagram.com/arif___rahaman/" target="_blank" rel="noopener noreferrer"><Instagram size={19}/> @arif___rahaman</a></div>
      </div>
    </section>
  );
}
