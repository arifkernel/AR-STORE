import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Package, CheckCircle2, Truck, MapPin, Wallet, Download, Loader2, AlertCircle, XCircle, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import { downloadOrderReceipt } from "../../utils/receiptGenerator";
import "./OrderDetailsPage.css";

const stages = ["Pending", "Confirmed", "Processing", "Shipped", "Out for Delivery", "Delivered"];
const money = v => v != null && Number.isFinite(Number(v)) ? new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR"}).format(Number(v)) : "Unavailable";
const dateLabel = v => v && Number.isFinite(new Date(v).getTime()) ? new Date(v).toLocaleString("en-IN", {timeZone:"Asia/Kolkata"}) : "Unavailable";
function ProductImage({item}) {
    const src = typeof item.image === "string" ? item.image : item.image?.url;
    const [failed,setFailed] = useState(false);
    useEffect(() => setFailed(false), [src]);
    return <div className="ar-od-image">{src && !failed ? <img src={src} alt={item.name || "Purchased product"} onError={() => setFailed(true)}/> : <Package size={32}/>}</div>;
}
export default function OrderDetailsPage() {
    const {id} = useParams();
    const [order,setOrder] = useState(null);
    const [loading,setLoading] = useState(true);
    const [error,setError] = useState("");
    const [retry,setRetry] = useState(0);
    const [busy,setBusy] = useState("");
    const [confirm,setConfirm] = useState(false);
    const [reason,setReason] = useState("");
    const lock = useRef(false);
    const currentId = useRef(id);
    useEffect(() => {
        currentId.current = id;
        const controller = new AbortController();
        let active = true;
        setLoading(true); setError(""); setOrder(null); setConfirm(false); setReason("");
        api.get(`/orders/${encodeURIComponent(id)}`, {signal:controller.signal}).then(({data}) => {
            if (!data.order || data.success === false) throw new Error("Order details unavailable.");
            if (active) setOrder(data.order);
        }).catch(err => {if(active) setError(getErrorMessage(err));}).finally(() => {if(active) setLoading(false);});
        return () => {active=false; controller.abort();};
    },[id,retry]);
    const refresh = () => {setLoading(true); setRetry(n=>n+1);};
    const canCancel = order && ["Pending","Confirmed"].includes(order.orderStatus) && ["Pending","Failed"].includes(order.paymentStatus);
    async function download() {
        if(lock.current || !order) return;
        lock.current=true; setBusy("download");
        try {await downloadOrderReceipt(order); toast.success("Receipt download requested.");}
        catch(err){toast.error(getErrorMessage(err));}
        finally{lock.current=false;setBusy("");}
    }
    async function cancel(e) {
        e.preventDefault();
        if(lock.current || !canCancel || !confirm) return;
        lock.current=true;setBusy("cancel");
        try {
            const {data}=await api.put(`/orders/${encodeURIComponent(id)}/cancel`, reason.trim()?{reason:reason.trim()}:{});
            if(data.success===false) throw new Error(data.message || "Cancellation failed.");
            toast.success("Order cancellation accepted.");
        } catch(err){toast.error(getErrorMessage(err));}
        finally {lock.current=false;setBusy("");if(currentId.current===id){setConfirm(false);refresh();}}
    }
    const items = order?.items ?? order?.orderItems ?? [];
    const address = order?.shippingAddress;
    const stage = stages.indexOf(order?.orderStatus);
    return <section className="ar-od-page"><div className="container">
        <Link className="ar-od-back" to="/account/orders"><ArrowLeft size={18}/> My Orders</Link>
        <header className="ar-od-header"><div><span className="ar-od-eyebrow"><Package size={16}/> YOUR ORDER JOURNEY</span><h1>Order <span className="gradient-text">Details.</span></h1><p>Track your purchase and manage your order.</p></div><button className="btn btn-outline" onClick={refresh} disabled={loading || Boolean(busy)}><RefreshCw size={18}/> Refresh</button></header>
        {loading ? <div className="ar-od-state" role="status"><Loader2 className="ar-od-spin" size={40}/> Loading order...</div> : error || !order ? <div className="ar-od-state" role="alert"><AlertCircle size={40}/><h2>Unable to load order</h2><p>{error}</p><button className="btn btn-primary" onClick={refresh}>Try Again</button></div> : <>
        <div className="ar-od-card ar-od-summary"><div><span>ORDER NUMBER</span><h2>{order.orderNumber || order._id}</h2><p>Placed on {dateLabel(order.createdAt)}</p></div><strong className="ar-od-status">{order.orderStatus || "Unknown"}</strong></div>
        <div className="ar-od-card"><h2><Truck size={23}/> Delivery Tracking</h2>{order.orderStatus === "Cancelled" ? <p className="ar-od-cancelled"><XCircle size={22}/> This order has been cancelled.</p> : stage < 0 ? <p>Tracking status unavailable.</p> : <ol className="ar-od-track">{stages.map((s,i)=><li key={s} className={i<stage?"done":i===stage?"current":"waiting"} aria-current={i===stage?"step":undefined}><span>{i<stage?<CheckCircle2 size={22}/>:i+1}</span><strong>{s}</strong></li>)}</ol>}{order.trackingNumber && <p>Tracking number: <strong>{order.trackingNumber}</strong></p>}<p className="ar-od-muted">Tracking reflects the latest recorded order status, not live courier location.</p></div>
        <div className="ar-od-grid"><div className="ar-od-card"><h2><Package size={23}/> Purchased Products</h2>{items.length?items.map((item,i)=><div className="ar-od-product" key={item._id || i}><ProductImage item={item}/><div><h3>{item.name || "Purchased product"}</h3><p>Quantity: {item.quantity} · {money(item.price)} / unit</p></div><strong>{item.price != null && item.quantity != null ? money(Math.round(Number(item.price)*100)*Number(item.quantity)/100):"Unavailable"}</strong></div>):<p>Product details unavailable.</p>}</div>
        <div className="ar-od-card"><h2><Wallet size={23}/> Payment Summary</h2>{[["Subtotal",money(order.subtotal ?? order.itemsPrice)],["Shipping",money(order.shippingPrice ?? order.shippingCharge ?? order.shippingFee ?? order.shippingCost)],["Tax",money(order.taxPrice ?? order.tax)],["Payment Method",order.paymentMethod === "COD"?"Cash on Delivery":order.paymentMethod || "Unavailable"],["Payment Status",order.paymentStatus || "Unknown"]].map(([label,value])=><div className="ar-od-line" key={label}><span>{label}</span><strong>{value}</strong></div>)}<div className="ar-od-line ar-od-total"><span>Order Total</span><strong>{money(order.totalPrice ?? order.totalAmount ?? order.total)}</strong></div></div>
        <div className="ar-od-card"><h2><MapPin size={23}/> Delivery Address</h2>{address?<address>{[address.fullName,address.address,address.landmark,[address.city,address.state,address.postalCode].filter(Boolean).join(", "),address.country,address.phone].filter(Boolean).map((v,i)=><div key={i}>{v}</div>)}</address>:<p>Address unavailable.</p>}</div>
        <div className="ar-od-card"><h2>Order Actions</h2><div className="ar-od-actions"><button className="btn btn-primary" disabled={Boolean(busy)} onClick={download}>{busy==="download"?<Loader2 className="ar-od-spin" size={18}/>:<Download size={18}/>} Download Receipt</button>{canCancel && !confirm && <button className="btn btn-outline ar-od-danger" disabled={Boolean(busy)} onClick={()=>setConfirm(true)}>Cancel Order</button>}</div>{confirm && canCancel && <form className="ar-od-confirm" onSubmit={cancel}><h3>Cancel this order?</h3><p>This action cannot be undone.</p><label htmlFor="cancel-reason">Reason (optional)</label><textarea id="cancel-reason" maxLength={200} value={reason} onChange={e=>setReason(e.target.value)} disabled={Boolean(busy)}/><div className="ar-od-actions"><button type="submit" className="btn btn-danger" disabled={Boolean(busy)}>{busy==="cancel"?"Cancelling...":"Confirm Cancellation"}</button><button type="button" className="btn btn-outline" disabled={Boolean(busy)} onClick={()=>setConfirm(false)}>Keep Order</button></div></form>}</div></div>
        </>}
    </div></section>;
}
