import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Plus, Search, RefreshCw, Pencil, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import './AdminProductsPage.css';

const money = value => new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR'}).format(value);
const initial = {search:'',category:'',status:'all',stockStatus:'all',sort:'newest'};
export default function AdminProductsPage() {
  const [filters,setFilters] = useState(initial);
  const [page,setPage] = useState(1);
  const [data,setData] = useState({products:[],totalPages:1});
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [revision,refresh] = useState(0);
  const [confirm,setConfirm] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    const timer = setTimeout(async () => {
      try {
        const {data:result} = await api.get('/admin/products',{params:{...filters,page,limit:12},signal:controller.signal});
        if(controller.signal.aborted) return;
        if(!Array.isArray(result.products)) throw new Error('Unexpected product response');
        setData(result);
        if(page > Math.max(1,result.totalPages || 1)) setPage(Math.max(1,result.totalPages || 1));
      } catch(e) { if(!controller.signal.aborted) setError(getErrorMessage(e)); }
      finally { if(!controller.signal.aborted) setLoading(false); }
    },250);
    return () => { clearTimeout(timer); controller.abort(); };
  },[filters,page,revision]);
  const change = (key,value) => {setFilters(f=>({...f,[key]:value}));setPage(1);};
  async function mutate(product,field) {
    if(busy) return;
    setBusy(true);setConfirm(null);
    try {
      const featured = field==='featured';
      await api.patch(`/admin/products/${product._id}/${field}`,featured?{isFeatured:!product.isFeatured}:{isActive:!product.isActive});
      toast.success('Product updated');
    } catch(e) {toast.error(getErrorMessage(e));}
    finally {refresh(n=>n+1);setBusy(false);}
  }
  return <section className="arp-page">
    <header className="arp-header"><div><span className="arp-kicker">CATALOGUE MANAGEMENT</span><h1>Manage <em>Products.</em></h1><p>Control your catalogue, visibility and featured products.</p></div><Link className="btn btn-primary" to="/admin/products/new"><Plus size={18}/> Add Product</Link></header>
    <div className="arp-filters">
      <label><span>Search</span><div className="arp-search"><Search size={18}/><input value={filters.search} maxLength={100} onChange={e=>change('search',e.target.value)} placeholder="Name or brand"/></div></label>
      <label>Category<input value={filters.category} onChange={e=>change('category',e.target.value)} placeholder="All categories"/></label>
      <label>Visibility<select value={filters.status} onChange={e=>change('status',e.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
      <label>Stock<select value={filters.stockStatus} onChange={e=>change('stockStatus',e.target.value)}><option value="all">All stock</option><option value="in-stock">In stock</option><option value="low-stock">Low stock</option><option value="out-of-stock">Out of stock</option></select></label>
      <label>Sort<select value={filters.sort} onChange={e=>change('sort',e.target.value)}>{[['newest','Newest'],['oldest','Oldest'],['price-low','Price: low'],['price-high','Price: high'],['stock-low','Stock: low'],['stock-high','Stock: high'],['name','Name']].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
      <button className="btn btn-secondary" onClick={()=>{setFilters(initial);setPage(1);refresh(n=>n+1);}}><RefreshCw size={16}/> Reset</button>
    </div>
    {confirm && <div className="arp-confirm" role="alert"><p>{confirm.isActive?'Deactivate':'Activate'} {confirm.name}? {confirm.isActive?'It will be hidden from the store.':''}</p><button className="btn btn-primary" disabled={busy} onClick={()=>mutate(confirm,'status')}>Confirm</button><button className="btn btn-secondary" onClick={()=>setConfirm(null)}>Cancel</button></div>}
    {loading?<div className="arp-state" role="status">Loading products…</div>:error?<div className="arp-state" role="alert">{error}<button className="btn btn-secondary" onClick={()=>refresh(n=>n+1)}>Retry</button></div>:!data.products.length?<div className="arp-state"><Package size={36}/> No matching products.</div>:<div className="arp-table-wrap"><table><thead><tr>{['Product','Category','Price','Stock','Status','Featured','Actions'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{data.products.map(p=><tr key={p._id}><td><div className="arp-product">{p.images?.[0]?.url?<img src={p.images[0].url} alt="" loading="lazy"/>:<Package size={32}/>}<div><strong>{p.name}</strong><small>{p.brand}</small></div></div></td><td>{p.category}</td><td>{money(p.price)}</td><td><span className={p.stock<=5?'arp-low':''}>{p.stock}</span></td><td><span className={`arp-status ${p.isActive?'active':''}`}>{p.isActive?'Active':'Inactive'}</span></td><td><button className={`arp-icon ${p.isFeatured?'selected':''}`} aria-label={p.isFeatured?'Remove featured':'Mark featured'} aria-pressed={!!p.isFeatured} disabled={busy||(!p.isActive&&!p.isFeatured)} onClick={()=>mutate(p,'featured')}><Star size={19} fill={p.isFeatured?'currentColor':'none'}/></button></td><td><div className="arp-actions"><Link className="arp-icon" aria-label={`Edit ${p.name}`} to={`/admin/products/${p._id}/edit`}><Pencil size={17}/></Link><button disabled={busy} className="arp-toggle" onClick={()=>setConfirm(p)}>{p.isActive?'Deactivate':'Activate'}</button></div></td></tr>)}</tbody></table></div>}
    <footer className="arp-pagination"><button className="btn btn-secondary" disabled={loading||page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={18}/> Previous</button><span>Page {page} of {Math.max(1,data.totalPages||1)}</span><button className="btn btn-secondary" disabled={loading||page>=Math.max(1,data.totalPages||1)} onClick={()=>setPage(p=>p+1)}>Next <ChevronRight size={18}/></button></footer>
  </section>;
}
