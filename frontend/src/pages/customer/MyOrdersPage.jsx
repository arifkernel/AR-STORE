import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Package, ArrowLeft, Download, Search, RefreshCw, AlertCircle, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import { downloadOrderReceipt } from "../../utils/receiptGenerator";
import "./MyOrdersPage.css";

const LIMIT = 10;
const statuses = ["All", "Pending", "Confirmed", "Processing", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
const itemsOf = order => order.items ?? order.orderItems ?? [];
const money = value => value == null || !Number.isFinite(Number(value)) ? "Unavailable" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(Number(value));
const dateLabel = value => value && Number.isFinite(new Date(value).getTime()) ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "Date unavailable";
function ProductImage({ item }) {
    const source = typeof item.image === "string" ? item.image : item.image?.url;
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [source]);
    return <div className="ar-orders-image">{source && !failed ? <img src={source} alt={item.name || "Purchased product"} loading="lazy" onError={() => setFailed(true)} /> : <Package size={28} />}</div>;
}
export default function MyOrdersPage() {
    const [page, setPage] = useState(1);
    const [orders, setOrders] = useState([]);
    const [pages, setPages] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("All");
    const [downloading, setDownloading] = useState(null);
    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        setLoading(true); setError(""); setOrders([]);
        async function load() {
            try {
                const { data } = await api.get("/orders/my-orders", { params: { page, limit: LIMIT }, signal: controller.signal });
                if (!Array.isArray(data.orders) || data.success === false) throw new Error("Unexpected order response.");
                if (!active) return;
                const total = data.totalOrders ?? data.pagination?.totalOrders ?? data.pagination?.total;
                const count = data.totalPages ?? data.pagination?.totalPages ?? (total != null ? Math.ceil(Number(total) / LIMIT) : null);
                setPages(count != null && Number.isFinite(Number(count)) ? Math.max(1, Number(count)) : null);
                setOrders(data.orders);
            } catch (err) { if (active) setError(getErrorMessage(err)); }
            finally { if (active) setLoading(false); }
        }
        load();
        return () => { active = false; controller.abort(); };
    }, [page, retry]);
    const visible = orders.filter(order => (status === "All" || order.orderStatus === status) && [order.orderNumber, order._id, ...itemsOf(order).map(item => item.name)].some(value => String(value ?? "").toLowerCase().includes(search.trim().toLowerCase())));
    async function download(order) {
        if (downloading) return;
        setDownloading(order._id);
        try {
            const { data } = await api.get(`/orders/${order._id}`);
            if (!data.order || data.success === false) throw new Error("Order details unavailable.");
            await downloadOrderReceipt(data.order);
            toast.success("Receipt download requested.");
        } catch (err) { toast.error(getErrorMessage(err)); }
        finally { setDownloading(null); }
    }
    const changePage = next => { setLoading(true); setPage(next); window.scrollTo({ top: 0, behavior: "instant" }); };
    return <main className="ar-orders-page"><div className="container">
        <Link className="ar-orders-back" to="/account"><ArrowLeft size={18}/> My Account</Link>
        <header className="ar-orders-header"><div><span className="ar-orders-eyebrow"><Package size={16}/> YOUR PURCHASE HISTORY</span><h1>My <span className="gradient-text">Orders.</span></h1><p>View your purchases, delivery status and order receipts.</p></div><Link className="btn btn-outline" to="/shop">Continue Shopping</Link></header>
        <div className="ar-orders-toolbar"><label className="ar-orders-search"><Search size={19}/><input aria-label="Search orders on this page" placeholder="Search orders on this page..." value={search} onChange={e => setSearch(e.target.value)}/></label><select aria-label="Filter orders on this page" value={status} onChange={e => setStatus(e.target.value)}>{statuses.map(s => <option key={s} value={s}>{s === "All" ? "All statuses" : s}</option>)}</select><button className="btn btn-outline" disabled={loading} onClick={() => setRetry(n => n+1)}><RefreshCw size={17}/> Refresh</button></div>
        <p className="ar-orders-hint">Search and status filters apply to the current page.</p>
        {loading ? <div className="ar-orders-state" role="status"><Loader2 className="ar-orders-spin" size={40}/> Loading orders...</div> : error ? <div className="ar-orders-state" role="alert"><AlertCircle size={40}/><h2>Unable to load orders</h2><p>{error}</p><button className="btn btn-primary" onClick={() => setRetry(n => n+1)}>Try Again</button></div> : <>
        {!visible.length ? <div className="ar-orders-state"><Package size={48}/><h2>{orders.length ? "No matching orders" : "No orders on this page"}</h2>{orders.length ? <button className="btn btn-outline" onClick={() => {setSearch("");setStatus("All");}}>Clear Filters</button> : <Link className="btn btn-primary" to="/shop">Explore Products</Link>}</div> : <div className="ar-orders-list">{visible.map(order => <article className="ar-orders-card" key={order._id}>
            <header className="ar-orders-card-header"><div><span>ORDER NUMBER</span><strong>{order.orderNumber || order._id}</strong></div><div><span>PLACED ON</span><strong>{dateLabel(order.createdAt)}</strong></div><div><span>ORDER TOTAL</span><strong>{money(order.totalPrice ?? order.totalAmount ?? order.total)}</strong></div><span className={`ar-orders-status ${order.orderStatus === "Delivered" ? "delivered" : order.orderStatus === "Cancelled" ? "cancelled" : "pending"}`}>{order.orderStatus || "Unknown"}</span></header>
            <div className="ar-orders-products">{itemsOf(order).map((item,i) => <div className="ar-orders-product" key={item._id || i}><ProductImage item={item}/><div><h3>{item.name || "Purchased product"}</h3><p>Quantity: {item.quantity} · {money(item.price)} / unit</p></div></div>)}</div>
            <footer className="ar-orders-card-footer"><div><span>{order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod || "Payment method unavailable"}</span><p>Payment: {order.paymentStatus || "Unknown"}</p></div><Link className="btn btn-outline" to={`/account/orders/${order._id}`}>View Details</Link><button className="btn btn-outline" disabled={Boolean(downloading)} onClick={() => download(order)}>{downloading === order._id ? <Loader2 className="ar-orders-spin" size={18}/> : <Download size={18}/>} Download Receipt</button></footer>
        </article>)}</div>}
        <nav className="ar-orders-pagination" aria-label="Order pages"><button className="btn btn-outline" disabled={page <= 1} onClick={() => changePage(page-1)}><ChevronLeft size={18}/> Previous</button><span>Page {page}{pages !== null ? ` of ${pages}` : ""}</span><button className="btn btn-outline" disabled={pages !== null ? page >= pages : orders.length < LIMIT} onClick={() => changePage(page+1)}>Next <ChevronRight size={18}/></button></nav>
        </>}
    </div></main>;
}
