import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boxes, Package, AlertTriangle, Search, RefreshCw, Plus, Minus, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import './AdminInventoryPage.css';

export default function AdminInventoryPage() {
  const [search,setSearch]=useState('');
  const [stockStatus,setStockStatus]=useState('all');
  const [page,setPage]=useState(1);
  const [data,setData]=useState({products:[],totalPages:1});
  const [summary,setSummary]=useState(null);
  const [summaryError,setSummaryError]=useState('');
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [revision,refresh]=useState(0);
  const [edit,setEdit]=useState(null);
  const [quantity,setQuantity]=useState('1');
  const [busy,setBusy]=useState(false);
  const lock=useRef(false);
  useEffect(()=>{
    const c=new AbortController();
    setLoading(true);setError('');
    const timer=setTimeout(async()=>{
      try {
        const {data:r}=await api.get('/admin/products',{params:{search,stockStatus,status:'all',sort:'stock-low',page,limit:12},signal:c.signal});
        if(c.signal.aborted)return;
        if(!Array.isArray(r.products))throw new Error('Unexpected inventory response');
        setData(r);if(page>Math.max(1,r.totalPages||1))setPage(Math.max(1,r.totalPages||1));
      }catch(e){if(!c.signal.aborted)setError(getErrorMessage(e));}
      finally{if(!c.signal.aborted)setLoading(false);}
    },250);
    return()=>{clearTimeout(timer);c.abort();};
  },[search,stockStatus,page,revision]);
  useEffect(()=>{
    const c=new AbortController();setSummaryError('');setSummary(null);
    api.get('/admin/products/inventory',{signal:c.signal}).then(({data:r})=>{if(!c.signal.aborted)setSummary(r.summary??r.inventory??r);}).catch(e=>{if(!c.signal.aborted)setSummaryError(getErrorMessage(e));});
    return()=>c.abort();
  },[revision]);
  function open(product,operation){setEdit({product,operation});setQuantity('1');}
  async function save(e){
    e.preventDefault();if(!edit||lock.current)return;
    const n=Number(quantity);
    if(!Number.isInteger(n)||n<1||n>100000||(edit.operation==='decrease'&&n>edit.product.stock)){toast.error('Enter a valid stock quantity.');return;}
    lock.current=true;setBusy(true);
    try{await api.patch(`/admin/products/${edit.product._id}/stock`,{operation:edit.operation,quantity:n});toast.success('Stock updated');}
    catch(e){toast.error(getErrorMessage(e));}
    finally{setEdit(null);refresh(v=>v+1);setBusy(false);lock.current=false;}
  }
  const stats=[['Total products',summary?.totalProducts,Package],['Low stock',summary?.lowStockCount??summary?.lowStockProducts,AlertTriangle],['Out of stock',summary?.outOfStockCount??summary?.outOfStockProducts,Boxes]];
  return <section className="ari-page">
    <header className="ari-header"><div><span className="ari-kicker">STOCK MANAGEMENT</span><h1>Manage <em>Inventory.</em></h1><p>Monitor availability and adjust product stock.</p></div><button className="btn btn-secondary" disabled={busy||loading} onClick={()=>refresh(v=>v+1)}><RefreshCw size={17}/> Refresh</button></header>
    <div className="ari-stats">{stats.map(([label,value,Icon])=><article key={label}><Icon size={24}/><span>{label}</span><strong>{typeof value==='number'?value.toLocaleString('en-IN'):'—'}</strong></article>)}</div>
    {summaryError&&<p role="alert">Inventory summary unavailable: {summaryError}</p>}
    <div className="ari-filters"><label>Search<div className="ari-search"><Search size={18}/><input value={search} maxLength={100} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Product name or brand"/></div></label><label>Stock status<select value={stockStatus} onChange={e=>{setStockStatus(e.target.value);setPage(1);}}><option value="all">All stock</option><option value="in-stock">In stock</option><option value="low-stock">Low stock (1–5)</option><option value="out-of-stock">Out of stock</option></select></label></div>
    {edit&&<form className="ari-edit" onSubmit={save}><h2>{edit.operation==='increase'?'Increase':'Decrease'} stock</h2><p>{edit.product.name} · Current stock: {edit.product.stock}</p><label>Quantity<input type="number" min="1" max={edit.operation==='decrease'?Math.min(100000,edit.product.stock):100000} step="1" required value={quantity} disabled={busy} onChange={e=>setQuantity(e.target.value)}/></label><div className="ari-actions"><button className="btn btn-primary" disabled={busy}>{busy?'Saving…':'Confirm adjustment'}</button><button type="button" className="btn btn-secondary" disabled={busy} onClick={()=>setEdit(null)}>Cancel</button></div></form>}
    {loading?<div className="ari-state" role="status">Loading inventory…</div>:error?<div className="ari-state" role="alert">{error}<button className="btn btn-secondary" onClick={()=>refresh(v=>v+1)}>Retry</button></div>:!data.products.length?<div className="ari-state"><Boxes size={36}/> No matching products.</div>:<div className="ari-table"><table><thead><tr>{['Product','Category','Stock','Availability','Visibility','Adjust stock'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data.products.map(p=><tr key={p._id}><td><div className="ari-product">{p.images?.[0]?.url?<img src={p.images[0].url} alt="" loading="lazy"/>:<Package size={30}/>}<div><Link to={`/admin/products/${p._id}/edit`}>{p.name}</Link><small>{p.brand}</small></div></div></td><td>{p.category}</td><td>{p.stock}</td><td><span className={`ari-status ${p.stock===0?'out':p.stock<=5?'low':'good'}`}>{p.stock===0?'Out of stock':p.stock<=5?'Low stock':'In stock'}</span></td><td>{p.isActive?'Active':'Inactive'}</td><td><div className="ari-actions"><button type="button" disabled={busy||!!edit} aria-label={`Increase stock for ${p.name}`} onClick={()=>open(p,'increase')}><Plus size={17}/> Add</button><button type="button" disabled={busy||!!edit||p.stock<=0} aria-label={`Decrease stock for ${p.name}`} onClick={()=>open(p,'decrease')}><Minus size={17}/> Remove</button></div></td></tr>)}</tbody></table></div>}
    <footer className="ari-pagination"><button className="btn btn-secondary" disabled={loading||busy||page<=1} onClick={()=>setPage(v=>v-1)}><ChevronLeft size={17}/> Previous</button><span>Page {page} of {Math.max(1,data.totalPages||1)}</span><button className="btn btn-secondary" disabled={loading||busy||page>=Math.max(1,data.totalPages||1)} onClick={()=>setPage(v=>v+1)}>Next <ChevronRight size={17}/></button></footer>
  </section>;
}
