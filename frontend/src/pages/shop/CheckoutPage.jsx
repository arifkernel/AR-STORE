import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ShoppingBag, ArrowLeft, ArrowRight, MapPin, User, Phone, Truck, Wallet, ShieldCheck, CheckCircle2, AlertCircle, Loader2, Package, Sparkles, RefreshCw, Download, FileImage, CreditCard } from "lucide-react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import useAuthStore from "../../store/authStore";
import useCartStore from "../../store/cartStore";
import { downloadOrderReceipt } from "../../utils/receiptGenerator";
import "./CheckoutPage.css";

const STATES = "Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal".split("|");
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);
const addressFields = a => ({ fullName: a?.fullName || "", phone: a?.phone || "", address: a?.address || "", landmark: a?.landmark || "", city: a?.city || "", state: a?.state || "", postalCode: a?.postalCode || "", country: "India" });

function ProductImage({ product }) {
    const [failed, setFailed] = useState(false);
    return <div className="ar-checkout-product-image">{product?.images?.[0]?.url && !failed ? <img src={product.images[0].url} alt={product.name} onError={() => setFailed(true)} /> : <Package size={26} />}</div>;
}
function CardHeader({ icon: Icon, title, description }) {
    return <div className="ar-checkout-card-header"><div className="ar-checkout-card-icon"><Icon size={24} /></div><div><h2>{title}</h2><p>{description}</p></div></div>;
}
export default function CheckoutPage() {
    const reduceMotion = useReducedMotion();
    const user = useAuthStore(s => s.user);
    const { items, isLoading, isUpdating, error: cartError, fetchCart } = useCartStore();
    const [address, setAddress] = useState(() => addressFields({ fullName: user?.name, phone: user?.phone }));
    const [savedAddresses, setSavedAddresses] = useState([]);
    const [selectedAddress, setSelectedAddress] = useState("");
    const [addressError, setAddressError] = useState("");
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState("");
    const [initialLoading, setInitialLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [confirmedOrder, setConfirmedOrder] = useState(null);
    const [accepted, setAccepted] = useState(false);
    const [receiptStatus, setReceiptStatus] = useState("idle");
    const submissionLock = useRef(false);
    const receiptLock = useRef(false);
    const orderAttempt = useRef(null);
    const storageKey = `ar-store-checkout-${user?.id || "customer"}`;

    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        async function load() {
            try {
                await fetchCart();
                const { data } = await api.get("/profile/addresses", { signal: controller.signal });
                if (!active) return;
                const addresses = Array.isArray(data.addresses) ? data.addresses : [];
                setSavedAddresses(addresses);
                const preferred = addresses.find(a => a.isDefault);
                if (preferred) { setSelectedAddress(preferred._id); setAddress(addressFields(preferred)); }
            } catch {
                if (active) setAddressError("Saved addresses could not be loaded. Enter your address manually.");
            } finally { if (active) setInitialLoading(false); }
        }
        load();
        return () => { active = false; controller.abort(); };
    }, [fetchCart]);

    const unavailable = items.some(i => !i.product || i.product.isActive === false || i.available === false || Number(i.product.stock) < i.quantity);
    const subtotal = items.reduce((sum, i) => sum + Math.round((Number(i.product?.price) || 0) * 100) * i.quantity, 0) / 100;
    const shipping = !items.length || subtotal >= 999 ? 0 : 49;
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const busy = initialLoading || isLoading || isUpdating || isSubmitting;

    async function downloadReceipt(order) {
        if (receiptLock.current) return;
        receiptLock.current = true;
        setReceiptStatus("loading");
        try {
            await downloadOrderReceipt(order);
            setReceiptStatus("requested");
            toast.success("Receipt download requested.");
        } catch {
            setReceiptStatus("error");
            toast.error("Order saved. Receipt could not be generated. Please retry.");
        } finally { receiptLock.current = false; }
    }
    function handleChange(e) {
        const { name, value } = e.target;
        setAddress(a => ({ ...a, [name]: value }));
        setErrors(a => ({ ...a, [name]: "" }));
        setSelectedAddress(""); setServerError("");
    }
    function validate() {
        const e = {};
        if (address.fullName.trim().length < 2) e.fullName = "Enter your full name.";
        if (!/^[6-9]\d{9}$/.test(address.phone.trim())) e.phone = "Enter a valid 10-digit mobile number.";
        if (address.address.trim().length < 10) e.address = "Enter your complete delivery address.";
        if (address.city.trim().length < 2) e.city = "Enter your city.";
        if (!STATES.includes(address.state)) e.state = "Select your state.";
        if (!/^[1-9]\d{5}$/.test(address.postalCode.trim())) e.postalCode = "Enter a valid 6-digit PIN code.";
        if (!accepted) e.accepted = "Please confirm your order details.";
        setErrors(e);
        return !Object.keys(e).length;
    }
    async function placeOrder(e) {
        e.preventDefault();
        if (submissionLock.current || busy || confirmedOrder || cartError || unavailable || !items.length) return;
        if (!validate()) { toast.error("Please check your delivery details."); return; }
        submissionLock.current = true; setIsSubmitting(true); setServerError("");
        try {
            const payload = { shippingAddress: Object.fromEntries(Object.entries(address).map(([k,v]) => [k,v.trim()])), paymentMethod: "COD" };
            const signature = JSON.stringify({ payload, items: items.map(i => ({ productId: i.product._id, quantity: i.quantity })) });
            if (!orderAttempt.current) {
                try { orderAttempt.current = JSON.parse(sessionStorage.getItem(storageKey) || "null"); } catch { orderAttempt.current = null; }
            }
            if (orderAttempt.current && orderAttempt.current.signature !== signature) throw new Error("A previous order attempt is unresolved. Check My Orders before placing a different order.");
            if (!orderAttempt.current) {
                orderAttempt.current = { signature, key: crypto.randomUUID() };
                sessionStorage.setItem(storageKey, JSON.stringify(orderAttempt.current));
            }
            const { data } = await api.post("/orders", payload, { headers: { "Idempotency-Key": orderAttempt.current.key } });
            if (data.success === false || !data.order?._id) throw new Error("Unable to verify order creation. Check My Orders.");
            const order = data.order;
            setConfirmedOrder(order);
            orderAttempt.current = null;
            try { sessionStorage.removeItem(storageKey); } catch { /* order already saved */ }
            toast.success("Your order has been placed successfully!");
            // Receipt and cart refresh are independent of order creation.
            void downloadReceipt(order);
            void Promise.resolve().then(() => fetchCart()).catch(() => {});
        } catch (error) {
            if ([400, 401, 403, 422].includes(error.response?.status)) {
                orderAttempt.current = null;
                try { sessionStorage.removeItem(storageKey); } catch { /* ignore */ }
            }
            const message = error.response ? getErrorMessage(error) : error.message || getErrorMessage(error);
            setServerError(message); toast.error(message);
        } finally { submissionLock.current = false; setIsSubmitting(false); }
    }
    const stateScreen = (icon, title, message, actions) => <div className="ar-checkout-page"><div className="container"><div className="ar-checkout-state">{icon}<h2>{title}</h2><p>{message}</p>{actions}</div></div></div>;
    if (confirmedOrder) return <div className="ar-checkout-page"><div className="container"><motion.div className="ar-checkout-success" initial={reduceMotion ? false : { opacity: 0, scale: .95 }} animate={{ opacity: 1, scale: 1 }}>
        <div className="ar-checkout-success-icon"><CheckCircle2 size={65} /></div><span className="ar-checkout-label">ORDER SUCCESSFUL</span><h1>Order <span className="gradient-text">Confirmed!</span></h1><p>Thank you for shopping with AR STORE. Your Cash on Delivery order has been placed successfully.</p>
        <div className="ar-checkout-success-details"><div><span>Order Number</span><strong>{confirmedOrder.orderNumber || confirmedOrder._id}</strong></div><div><span>Payment Method</span><strong>Cash on Delivery</strong></div><div><span>Payment Status</span><strong>{confirmedOrder.paymentStatus || "Pending"}</strong></div></div>
        <div className="ar-checkout-receipt"><FileImage size={30} /><strong>Your Order Receipt</strong><p role="status">{receiptStatus === "loading" ? "Generating your PNG receipt..." : receiptStatus === "error" ? "Your order is saved. Please retry the receipt download." : receiptStatus === "requested" ? "Download requested. If your browser blocked it, use the button below." : "Download your personalized AR STORE receipt."}</p><button type="button" className="ar-checkout-download" disabled={receiptStatus === "loading"} onClick={() => downloadReceipt(confirmedOrder)}>{receiptStatus === "loading" ? <Loader2 size={20} className="ar-checkout-spinner" /> : <Download size={20} />}{receiptStatus === "loading" ? "Generating Receipt..." : "Download Receipt"}</button></div>
        <div className="ar-checkout-success-actions"><Link to="/account/orders" className="btn btn-primary"><Package size={18} /> View My Orders</Link><Link to="/shop" className="btn btn-outline">Continue Shopping <ArrowRight size={18} /></Link></div>
    </motion.div></div></div>;
    if (initialLoading || (isLoading && !items.length)) return stateScreen(<Loader2 size={45} className="ar-checkout-spinner" />, "Preparing Checkout", "Loading your shopping cart and delivery details.");
    if (cartError) return stateScreen(<AlertCircle size={50} />, "Unable to Load Checkout", cartError, <><button className="btn btn-primary" onClick={() => fetchCart()} disabled={busy}><RefreshCw size={18} /> Refresh Cart</button><Link to="/cart" className="btn btn-outline">Back to Cart</Link></>);
    if (!items.length) return stateScreen(<ShoppingBag size={60} />, "Your Cart is Empty", "Add products before proceeding to checkout.", <Link to="/shop" className="btn btn-primary">Explore Products <ArrowRight size={18} /></Link>);
    function field(name, label, placeholder, options = {}) {
        const { full, icon: Icon, multiline, ...props } = options;
        const common = { id: `checkout-${name}`, name, value: address[name], onChange: handleChange, placeholder, disabled: busy, "aria-invalid": Boolean(errors[name]), ...props };
        const control = multiline ? <textarea {...common} rows={3} /> : <input {...common} />;
        return <div className={`ar-checkout-field${full ? " full" : ""}`}><label htmlFor={common.id}>{label}</label>{Icon ? <div className="ar-checkout-input"><Icon size={18} />{control}</div> : control}{errors[name] && <span className="ar-checkout-field-error">{errors[name]}</span>}</div>;
    }
    return <div className="ar-checkout-page"><div className="ar-checkout-background" /><div className="container">
        <div className="ar-checkout-header"><div><div className="ar-checkout-label"><Sparkles size={15} /> COMPLETE YOUR PURCHASE</div><h1>Secure <span className="gradient-text">Checkout.</span></h1><p>Enter your delivery details and confirm your order.</p></div><Link to="/cart" className="btn btn-outline"><ArrowLeft size={18} /> Back to Cart</Link></div>
        <div className="ar-checkout-steps"><div className="completed"><CheckCircle2 size={20} /> Shopping Cart</div><span /><div className="active"><MapPin size={20} /> Checkout</div><span /><div><Package size={20} /> Confirmation</div></div>
        {serverError && <div className="ar-checkout-error" role="alert"><AlertCircle size={20} /><span>{serverError}</span></div>}
        {unavailable && <div className="ar-checkout-error" role="alert"><AlertCircle size={20} /><span>Some products are unavailable.</span><Link to="/cart">Update Cart</Link></div>}
        <form className="ar-checkout-layout" onSubmit={placeOrder} noValidate aria-busy={isSubmitting}><div className="ar-checkout-main">
            <section className="ar-checkout-card"><CardHeader icon={MapPin} title="Delivery Address" description="Where should we deliver your order?" />
                {addressError && <p className="ar-checkout-address-note">{addressError}</p>}
                {!!savedAddresses.length && <div className="ar-checkout-saved-addresses"><h3>Saved Addresses</h3>{savedAddresses.map(a => <button type="button" key={a._id} disabled={busy} aria-pressed={selectedAddress === a._id} className={`ar-checkout-saved-address ${selectedAddress === a._id ? "selected" : ""}`} onClick={() => { setSelectedAddress(a._id); setAddress(addressFields(a)); setErrors({}); setServerError(""); }}><MapPin size={20} /><div><strong>{a.label || "Address"}</strong><span>{a.fullName}</span><p>{a.address}, {a.city}, {a.state} - {a.postalCode}</p></div>{selectedAddress === a._id && <CheckCircle2 size={20} />}</button>)}</div>}
                <div className="ar-checkout-fields">
                    {field("fullName", "Full Name *", "Enter full name", { icon: User, maxLength: 100, autoComplete: "name", required: true })}
                    {field("phone", "Mobile Number *", "10-digit mobile number", { icon: Phone, type: "tel", inputMode: "numeric", maxLength: 10, autoComplete: "tel-national", required: true })}
                    {field("address", "Complete Address *", "House number, building, street and area", { full: true, multiline: true, maxLength: 250, autoComplete: "street-address", required: true })}
                    {field("landmark", "Landmark (Optional)", "Nearby landmark", { full: true, maxLength: 100 })}
                    {field("city", "City *", "Enter city", { maxLength: 100, autoComplete: "address-level2", required: true })}
                    <div className="ar-checkout-field"><label htmlFor="checkout-state">State *</label><select id="checkout-state" name="state" value={address.state} onChange={handleChange} disabled={busy} required><option value="">Select State</option>{STATES.map(s => <option key={s} value={s}>{s}</option>)}</select>{errors.state && <span className="ar-checkout-field-error">{errors.state}</span>}</div>
                    {field("postalCode", "PIN Code *", "6-digit PIN code", { inputMode: "numeric", maxLength: 6, autoComplete: "postal-code", required: true })}
                    <div className="ar-checkout-field"><label htmlFor="checkout-country">Country</label><input id="checkout-country" value="India" readOnly /></div>
                </div>
            </section>
            <section className="ar-checkout-card"><CardHeader icon={Wallet} title="Payment Method" description="Choose your preferred payment option." /><label className="ar-checkout-payment selected"><input type="radio" name="paymentMethod" value="COD" checked readOnly /><div className="ar-checkout-payment-icon"><Wallet size={28} /></div><div><strong>Cash on Delivery</strong><p>Pay when your order is delivered.</p></div><CheckCircle2 size={22} /></label>
                <label className="ar-checkout-payment" style={{ opacity: 0.65, cursor: "not-allowed", background: "var(--bg-surface)", borderColor: "var(--border)" }}>
                    <input type="radio" name="paymentMethod" value="ONLINE" checked={false} disabled readOnly />
                    <div className="ar-checkout-payment-icon"><CreditCard size={28} /></div>
                    <div>
                        <strong>Online Payment</strong>
                        <p>UPI, Debit Card, Credit Card</p>
                        <p style={{ color: "#FBBF24", fontWeight: 600 }}>Coming Soon</p>
                    </div>
                </label>
                <div className="ar-checkout-payment-note"><ShieldCheck size={18} /><span>No online payment is required. Payment remains pending until collected.</span></div></section>
        </div><aside className="ar-checkout-summary"><CardHeader icon={ShoppingBag} title="Order Summary" description={`${totalItems} item(s)`} />
            <div className="ar-checkout-products">{items.map((i,index) => <div className="ar-checkout-product" key={i.product?._id || index}><ProductImage product={i.product} /><div className="ar-checkout-product-info"><strong>{i.product?.name || "Unavailable Product"}</strong><span>Quantity: {i.quantity}</span></div><strong>{money((i.product?.price || 0) * i.quantity)}</strong></div>)}</div>
            <div className="ar-checkout-delivery"><Truck size={21} /><div><strong>Standard Delivery</strong><span>{shipping ? `Shipping charge: ${money(shipping)}` : "Free shipping on this order"}</span></div></div>
            <div className="ar-checkout-breakdown"><div><span>Subtotal</span><strong>{money(subtotal)}</strong></div><div><span>Shipping</span><strong className={shipping ? "" : "free"}>{shipping ? money(shipping) : "FREE"}</strong></div><div><span>Payment Method</span><strong>COD</strong></div></div>
            <div className="ar-checkout-total"><span>Total Payable</span><strong>{money(subtotal + shipping)}</strong></div>
            <label className="ar-checkout-agreement"><input type="checkbox" checked={accepted} disabled={busy} onChange={e => { setAccepted(e.target.checked); setErrors(a => ({ ...a, accepted: "" })); }} /><span>I confirm my delivery details and agree to place this Cash on Delivery order.</span></label>{errors.accepted && <span className="ar-checkout-field-error">{errors.accepted}</span>}
            <button type="submit" className="ar-checkout-submit" disabled={busy || unavailable || Boolean(cartError)}>{isSubmitting ? <><Loader2 size={21} className="ar-checkout-spinner" /> Placing Order...</> : <>Continue &amp; Place Order <ArrowRight size={20} /></>}</button><div className="ar-checkout-security"><ShieldCheck size={18} /><span>Protected account checkout</span></div>
        </aside></form>
    </div></div>;
}
