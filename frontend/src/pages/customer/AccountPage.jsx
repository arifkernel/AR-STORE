import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { UserRound, LayoutDashboard, Package, PackageCheck, Heart, MapPin, Settings, LogOut, ChevronRight, ArrowRight, RefreshCw, AlertCircle, Sparkles } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import useAuthStore from "../../store/authStore";
import useWishlistStore from "../../store/wishlistStore";
import useUIStore from "../../store/uiStore";
import "./AccountPage.css";

const money = value => value == null || !Number.isFinite(Number(value)) ? "Unavailable" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value));
const dateLabel = value => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleDateString("en-IN") : "Date unavailable";
const navigation = [
    { label: "Overview", to: "/account", icon: LayoutDashboard },
    { label: "My Orders", to: "/account/orders", icon: Package },
    { label: "Wishlist", to: "/wishlist", icon: Heart },
    { label: "Addresses", to: "/account/settings?tab=addresses", icon: MapPin },
    { label: "Edit Profile", to: "/account/settings?tab=profile", icon: UserRound },
    { label: "Settings", to: "/account/settings", icon: Settings }
];

export default function AccountPage() {
    const user = useAuthStore(state => state.user);
    const logout = useAuthStore(state => state.logout);
    const wishlistCount = useWishlistStore(state => state.totalItems);
    const wishlistError = useWishlistStore(state => state.error);
    const wishlistLoading = useWishlistStore(state => state.isLoading);
    const showConfirmation = useUIStore(state => state.showConfirmation);
    const navigate = useNavigate();
    const reduceMotion = useReducedMotion();
    const [data, setData] = useState({ orders: [], total: null, delivered: null, addresses: null });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const avatar = typeof user?.avatar === "string" ? user.avatar : user?.avatar?.url;
    useEffect(() => setAvatarFailed(false), [avatar]);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        setLoading(true);
        setError("");
        setData({ orders: [], total: null, delivered: null, addresses: null });
        async function load() {
            const results = await Promise.allSettled([
                api.get("/orders/my-orders", { params: { page: 1, limit: 5 }, signal: controller.signal }),
                api.get("/profile/addresses", { signal: controller.signal })
            ]);
            if (!active) return;
            const next = { orders: [], total: null, delivered: null, addresses: null };
            const problems = [];
            const [ordersResult, addressResult] = results;
            if (ordersResult.status === "fulfilled" && Array.isArray(ordersResult.value.data.orders)) {
                const response = ordersResult.value.data;
                next.orders = response.orders;
                const total = response.totalOrders ?? response.pagination?.totalOrders ?? response.pagination?.total;
                if (total != null && Number.isInteger(Number(total)) && Number(total) >= next.orders.length) next.total = Number(total);
                // Count delivered orders only when the entire order history is present.
                if (next.total === next.orders.length) next.delivered = next.orders.filter(order => order.orderStatus === "Delivered").length;
            } else {
                problems.push(ordersResult.status === "rejected" ? getErrorMessage(ordersResult.reason) : "Unexpected order response.");
            }
            if (addressResult.status === "fulfilled" && Array.isArray(addressResult.value.data.addresses)) {
                next.addresses = addressResult.value.data.addresses.length;
            } else {
                problems.push(addressResult.status === "rejected" ? getErrorMessage(addressResult.reason) : "Unexpected address response.");
            }
            setData(next);
            setError(problems.join(" • "));
            setLoading(false);
        }
        load();
        return () => { active = false; controller.abort(); };
    }, [user?.id, retry]);

    const name = user?.name || "Customer";
    const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase();
    const stats = [
        { label: "Total Orders", value: data.total, icon: Package, to: "/account/orders", color: "#A78BFA" },
        { label: "Delivered", value: data.delivered, icon: PackageCheck, to: "/account/orders", color: "#4ADE80" },
        { label: "Wishlist", value: wishlistError || wishlistLoading ? null : wishlistCount, icon: Heart, to: "/wishlist", color: "#D946EF" },
        { label: "Saved Addresses", value: data.addresses, icon: MapPin, to: "/account/settings?tab=addresses", color: "#38BDF8" }
    ];
    const handleLogout = () => showConfirmation({ title: "Log out?", message: "You can sign in again whenever you want.", confirmText: "Log out", cancelText: "Stay signed in", variant: "danger", onConfirm: () => { logout(); navigate("/login", { replace: true }); } });

    return (
        <div className="ar-account-page">
            <div className="container">
                <header className="ar-account-header">
                    <span className="ar-account-label"><Sparkles size={16} /> YOUR PERSONAL SPACE</span>
                    <h1>My <span className="gradient-text">Account.</span></h1>
                    <p>Manage your profile, purchases and shopping preferences.</p>
                </header>
                <div className="ar-account-layout">
                    <aside className="ar-account-sidebar">
                        <div className="ar-account-profile">
                            <div className="ar-account-avatar">
                                {avatar && !avatarFailed ? <img src={avatar} alt="Profile" onError={() => setAvatarFailed(true)} /> : <span>{initials}</span>}
                            </div>
                            <h2>{name}</h2>
                            <p>{user?.email}</p>
                            <span className="ar-account-role">{user?.role === "admin" ? "Administrator" : "Customer"}</span>
                        </div>
                        <nav className="ar-account-nav" aria-label="Account navigation">
                            {navigation.map(({ label, to, icon: Icon }, index) => <Link key={label} to={to} className={index === 0 ? "active" : ""} aria-current={index === 0 ? "page" : undefined}><Icon size={19} /><span>{label}</span><ChevronRight size={16} /></Link>)}
                            <button type="button" className="ar-account-logout" onClick={handleLogout}><LogOut size={19} /> Log out</button>
                        </nav>
                    </aside>
                    <motion.main className="ar-account-content" initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                        <section className="ar-account-welcome">
                            <span className="ar-account-label">ACCOUNT OVERVIEW</span>
                            <h2>Welcome back, {name.split(/\s+/)[0]}!</h2>
                            <p>Everything you need for your shopping journey, in one place.</p>
                            <Link to="/shop" className="btn btn-primary">Explore Products <ArrowRight size={18} /></Link>
                        </section>
                        {error && <div className="ar-account-error" role="alert"><AlertCircle size={20} /><span>{error}</span><button type="button" onClick={() => setRetry(value => value + 1)}><RefreshCw size={16} /> Retry</button></div>}
                        <div className="ar-account-stats" aria-busy={loading}>
                            {stats.map(({ label, value, icon: Icon, to, color }) => <Link key={label} to={to} className="ar-account-stat" style={{ "--stat-color": color }}><div className="ar-account-stat-icon"><Icon size={24} /></div><strong>{loading ? "…" : value ?? "—"}</strong><span>{label}</span><ChevronRight size={17} /></Link>)}
                        </div>
                        <section className="ar-account-orders">
                            <div className="ar-account-section-header"><h2>Recent Orders</h2><Link to="/account/orders">View All <ArrowRight size={16} /></Link></div>
                            {loading ? <p role="status">Loading your orders…</p> : data.orders.length ? <div className="ar-account-order-list">
                                {data.orders.map(order => {
                                    const items = order.items ?? order.orderItems ?? [];
                                    const first = items[0];
                                    const image = typeof first?.image === "string" ? first.image : first?.image?.url;
                                    return <Link key={order._id} to="/account/orders" className="ar-account-order">
                                        <div className="ar-account-order-image">{image ? <img src={image} alt="" onError={event => { event.currentTarget.style.display = "none"; }} /> : <Package size={25} />}</div>
                                        <div className="ar-account-order-info"><strong>{first?.name || "Order"}{items.length > 1 ? ` +${items.length - 1} more` : ""}</strong><span>{order.orderNumber || order._id}</span><small>{dateLabel(order.createdAt)}</small></div>
                                        <div className="ar-account-order-end"><strong>{money(order.totalPrice ?? order.totalAmount ?? order.total)}</strong><span className="ar-account-order-status" data-status={order.orderStatus}>{order.orderStatus || "Unavailable"}</span></div><ChevronRight size={18} />
                                    </Link>;
                                })}
                            </div> : data.total === 0 ? <div className="ar-account-empty"><Package size={44} /><h3>No orders yet</h3><p>Your purchases will appear here.</p><Link to="/shop" className="btn btn-outline">Start Shopping</Link></div> : <p>Order history is currently unavailable or empty. <Link to="/account/orders">View My Orders</Link></p>}
                        </section>
                    </motion.main>
                </div>
            </div>
        </div>
    );
}
