import { useEffect, useRef, useState } from 'react';
import { ShoppingBag, Search, RefreshCw, ChevronLeft, ChevronRight, Truck, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import './AdminOrdersPage.css';

const statuses = ['Pending','Confirmed','Processing','Shipped','Out for Delivery','Delivered','Cancelled'];
const payments = ['Pending','Paid','Failed','Refunded'];
const next = {Pending:['Confirmed','Cancelled'],Confirmed:['Processing','Cancelled'],Processing:['Shipped','Cancelled'],Shipped:['Out for Delivery'], 'Out for Delivery':['Delivered']};
const money = n => n == null ? '—' : new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n);
const date = n => n && !Number.isNaN(new Date(n).getTime()) ? new Date(n).toLocaleDateString('en-IN') : '—';
const LIMIT=12;
export default function AdminOrdersPage(){
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('');
  const [payment,setPayment]=useState('');
  const [page,setPage]=useState(1);
  const [orders,setOrders]=useState([]);
  const [pages,setPages]=useState(null);
  const [revision,refresh]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [edit,setEdit]=useState(null);
  const [target,setTarget]=useState('');
  const [tracking,setTracking]=useState('');
  const [reason,setReason]=useState('');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    const c=new AbortController();setLoading(true);setError('');
    const timer=setTimeout(async()=>{
      try{
        const {data}=await api.get('/orders/admin/all',{params:{page,limit:LIMIT,...(search.trim()?{search:search.trim()}:{}),...(status?{status}:{}),...(payment?{paymentStatus:payment}:{})},signal:c.signal});
        if(c.signal.aborted)return;
        if(!Array.isArray(data.orders)||data.success===false)throw new Error('Unexpected orders response.');
        const total=data.totalOrders??data.pagination?.totalOrders??data.pagination?.total;
        const raw=data.totalPages??data.pagination?.totalPages??(total!=null?Math.ceil(total/LIMIT):null);
        const count=raw==null?null:Math.max(1,Number(raw));
        setOrders(data.orders);setPages(count);if(count&&page>count)setPage(count);
      }catch(e){if(!c.signal.aborted)setError(getErrorMessage(e));}
      finally{if(!c.signal.aborted)setLoading(false);}
    },300);
    return()=>{clearTimeout(timer);c.abort();};
  },[search,status,payment,page,revision]);
  const options=o=>(next[o.orderStatus]??[]).filter(s=>s!=='Cancelled'||o.paymentStatus!=='Paid');
  const paymentOptions=o=>o.paymentMethod==='COD'&&o.orderStatus==='Delivered'&&o.paymentStatus==='Pending'?['Paid','Failed']:[];
  function open(order,type){setEdit({order,type});setTarget('');setTracking(order.trackingNumber??'');setReason('');}
  async function save(e){
    e.preventDefault();if(!edit||lock.current)return;
    const {order,type}=edit;
    if(!(type==='status'?options(order):paymentOptions(order)).includes(target))return;
    if(target==='Shipped'&&!tracking.trim()){toast.error('Enter a tracking number.');return;}
    if(target==='Cancelled'&&!reason.trim()){toast.error('Enter a cancellation reason.');return;}
    lock.current=true;setBusy(true);
    try{
      const payload=type==='status'?{orderStatus:target,...(target==='Shipped'?{trackingNumber:tracking.trim()}:{}),...(target==='Cancelled'?{cancellationReason:reason.trim()}: {})}:{paymentStatus:target};
      await api.put(`/orders/admin/${order._id}/${type}`,payload);
      toast.success('Order updated');
    }catch(e){toast.error(getErrorMessage(e));}
    finally{setEdit(null);refresh(v=>v+1);setBusy(false);lock.current=false;}
  }
  return <section className="aro-page">
    <header className="aro-header"><div><span className="aro-kicker">ORDER MANAGEMENT</span><h1>Manage <em>Orders.</em></h1><p>Monitor purchases, fulfilment and COD payments.</p></div><button className="btn btn-secondary" disabled={loading||busy||!!edit} onClick={()=>refresh(v=>v+1)}><RefreshCw size={17}/> Refresh</button></header>
    <div className="aro-filters"><label>Search<div className="aro-search"><Search size={18}/><input disabled={!!edit} value={search} maxLength={100} placeholder="Order number or customer" onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div></label><label>Order status<select disabled={!!edit} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label><label>Payment status<select disabled={!!edit} value={payment} onChange={e=>{setPayment(e.target.value);setPage(1);}}><option value="">All payments</option>{payments.map(s=><option key={s}>{s}</option>)}</select></label></div>
    {edit&&<form className="aro-edit" onSubmit={save}><h2>{edit.type==='status'?'Update delivery status':'Record COD payment'}</h2><p>{edit.order.orderNumber??edit.order._id} · Current: {edit.type==='status'?edit.order.orderStatus:edit.order.paymentStatus}</p><label>New status<select required disabled={busy} value={target} onChange={e=>setTarget(e.target.value)}><option value="">Select status</option>{(edit.type==='status'?options(edit.order):paymentOptions(edit.order)).map(s=><option key={s}>{s}</option>)}</select></label>{target==='Shipped'&&<label>Tracking number<input required maxLength={100} disabled={busy} value={tracking} onChange={e=>setTracking(e.target.value)}/></label>}{target==='Cancelled'&&<label>Cancellation reason<textarea required maxLength={500} disabled={busy} value={reason} onChange={e=>setReason(e.target.value)}/></label>}{target==='Paid'&&<p>Confirm only after the COD amount has actually been collected.</p>}<div className="aro-actions"><button className="btn btn-primary" disabled={busy||!target}>{busy?'Saving…':'Confirm update'}</button><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>setEdit(null)}>Cancel</button></div></form>}
    {loading?<div className="aro-state" role="status">Loading orders…</div>:error?<div className="aro-state" role="alert">{error}<button className="btn btn-secondary" onClick={()=>refresh(v=>v+1)}>Retry</button></div>:!orders.length?<div className="aro-state"><ShoppingBag size={40}/> No matching orders.</div>:<div className="aro-table"><table><thead><tr>{['Order','Customer / delivery','Total','Order status','Payment','Actions'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{orders.map(o=><tr key={o._id}><td><strong>{o.orderNumber??o._id}</strong><small>{date(o.createdAt)}</small>{o.trackingNumber&&<small>Tracking: {o.trackingNumber}</small>}</td><td><strong>{o.shippingAddress?.fullName??o.user?.name??'—'}</strong><small>{o.shippingAddress?.phone}</small><small>{[o.shippingAddress?.address,o.shippingAddress?.landmark,o.shippingAddress?.city,o.shippingAddress?.state,o.shippingAddress?.postalCode].filter(Boolean).join(', ')}</small></td><td>{money(o.totalPrice??o.totalAmount??o.total)}</td><td><span className={`aro-status ${o.orderStatus==='Delivered'?'good':o.orderStatus==='Cancelled'?'bad':'waiting'}`}>{o.orderStatus??'Unknown'}</span></td><td><span>{o.paymentMethod==='COD'?'Cash on Delivery':o.paymentMethod??'—'}</span><small>{o.paymentStatus??'Unknown'}</small></td><td><div className="aro-actions"><button disabled={!!edit||busy||!options(o).length} onClick={()=>open(o,'status')}><Truck size={16}/> Status</button><button disabled={!!edit||busy||!paymentOptions(o).length} onClick={()=>open(o,'payment')}><Wallet size={16}/> Payment</button></div></td></tr>)}</tbody></table></div>}
    <footer className="aro-pagination"><button className="btn btn-secondary" disabled={loading||!!edit||page<=1} onClick={()=>setPage(v=>v-1)}><ChevronLeft size={17}/> Previous</button><span>Page {page}{pages!==null?` of ${pages}`:''}</span><button className="btn btn-secondary" disabled={loading||!!edit||(pages!==null?page>=pages:orders.length<LIMIT)} onClick={()=>setPage(v=>v+1)}>Next <ChevronRight size={17}/></button></footer>
  </section>;
}
