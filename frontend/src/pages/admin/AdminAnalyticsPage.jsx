import { useEffect, useState } from 'react';
import { Download, RefreshCw, TrendingUp, ShoppingBag, Package, IndianRupee, Percent } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import './AdminAnalyticsPage.css';

const periods = {daily:'Today', weekly:'Last 7 days', monthly:'Last 30 days', yearly:'Last 365 days'};
const number = v => v == null ? '—' : Number(v).toLocaleString('en-IN');
const money = v => v == null ? '—' : new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(v);
const unwrap = data => data.analytics ?? data.data ?? data;
const tooltip = {background:'#1c1c2b',border:'1px solid #493363',borderRadius:12,color:'#f8fafc'};
const csvCell = value => { const s = String(value ?? ''); return '"' + (/^[\s]*[=+\-@\t\r]/.test(s) ? "'"+s : s).replaceAll('"','""') + '"'; };

export default function AdminAnalyticsPage(){
  const [period,setPeriod]=useState('weekly');
  const [productPeriod,setProductPeriod]=useState('weekly');
  const [retry,setRetry]=useState(0);
  const [sales,setSales]=useState(null);
  const [products,setProducts]=useState(null);
  const [loading,setLoading]=useState(true);
  const [productLoading,setProductLoading]=useState(true);
  const [error,setError]=useState('');
  const [productError,setProductError]=useState('');
  useEffect(()=>{
    const c=new AbortController(); setLoading(true);setSales(null);setError('');
    api.get('/admin/analytics/sales',{params:{period},signal:c.signal}).then(({data})=>{if(!c.signal.aborted)setSales(unwrap(data));}).catch(e=>{if(!c.signal.aborted)setError(getErrorMessage(e));}).finally(()=>{if(!c.signal.aborted)setLoading(false);});
    return ()=>c.abort();
  },[period,retry]);
  useEffect(()=>{
    const c=new AbortController();setProductLoading(true);setProducts(null);setProductError('');
    api.get('/admin/analytics/products',{params:{period:productPeriod,sort:'units',limit:10},signal:c.signal}).then(({data})=>{if(!c.signal.aborted)setProducts(unwrap(data));}).catch(e=>{if(!c.signal.aborted)setProductError(getErrorMessage(e));}).finally(()=>{if(!c.signal.aborted)setProductLoading(false);});
    return ()=>c.abort();
  },[productPeriod,retry]);
  const summary=sales?.summary??{};
  const rows=Array.isArray(sales?.chartData)?sales.chartData:[];
  const top=Array.isArray(products?.topProducts)?products.topProducts:[];
  const categories=Array.isArray(products?.categoryPerformance)?products.categoryPerformance:[];
  const cards=[['Revenue',money(summary.revenue),IndianRupee],['Orders',number(summary.orders),ShoppingBag],['Units sold',number(summary.unitsSold),Package],['Average order value',money(summary.averageOrderValue),TrendingUp],['Cancellation rate',summary.cancellationRate==null?'—':`${number(summary.cancellationRate)}%`,Percent]];
  function exportCSV(){
    const fields=['date','revenue','sales','unitsSold','orders','cancelledOrders'];
    const csv=[fields,...rows.map(r=>fields.map(f=>r[f]))].map(r=>r.map(csvCell).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8;'}));
    const a=document.createElement('a');a.href=url;a.download=`AR-STORE-sales-${period}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  return <section className="arana">
    <header className="arana-header"><div><span className="arana-kicker">AR STORE / PERFORMANCE</span><h1>Sales <em>Analytics.</em></h1><p>Understand your store performance with real sales data.</p></div><div className="arana-actions"><button className="btn btn-secondary" disabled={loading||productLoading} onClick={()=>setRetry(n=>n+1)}><RefreshCw size={17}/> Refresh</button><button className="btn btn-primary" disabled={loading||!!error||!rows.length} onClick={exportCSV}><Download size={17}/> Export CSV</button></div></header>
    <div className="arana-heading"><h2>Sales overview</h2><select aria-label="Sales period" value={period} onChange={e=>{setSales(null);setLoading(true);setPeriod(e.target.value);}}>{Object.entries(periods).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
    {error&&<p role="alert" className="arana-error">{error}</p>}
    <div className="arana-kpis">{cards.map(([label,value,Icon])=><article className="arana-card arana-kpi" key={label}><Icon size={24}/><p>{label}</p><strong>{loading?'…':value}</strong></article>)}</div>
    <div className="arana-charts">
      <article className="arana-card"><h3>Revenue trend</h3><p>Revenue reported by the backend</p><div className="arana-chart">{loading?'Loading…':!rows.length?'No revenue data available.':<ResponsiveContainer width="100%" height="100%"><AreaChart data={rows}><defs><linearGradient id="aranaRevenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={.65}/><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#303044" strokeDasharray="4 4" vertical={false}/><XAxis dataKey="date" stroke="#a1a1b5" fontSize={11} minTickGap={25}/><YAxis stroke="#a1a1b5" fontSize={11} tickFormatter={v=>`₹${v>=1000?`${(v/1000).toFixed(1)}k`:v}`}/><Tooltip contentStyle={tooltip} formatter={money}/><Area dataKey="revenue" name="Revenue" type="monotone" stroke="#a78bfa" strokeWidth={3} fill="url(#aranaRevenue)"/></AreaChart></ResponsiveContainer>}</div></article>
      <article className="arana-card"><h3>Order activity</h3><p>Orders and cancellations</p><div className="arana-chart">{loading?'Loading…':!rows.length?'No order data available.':<ResponsiveContainer width="100%" height="100%"><BarChart data={rows}><CartesianGrid stroke="#303044" strokeDasharray="4 4" vertical={false}/><XAxis dataKey="date" stroke="#a1a1b5" fontSize={11} minTickGap={25}/><YAxis allowDecimals={false} stroke="#a1a1b5" fontSize={11}/><Tooltip contentStyle={tooltip}/><Legend/><Bar dataKey="orders" name="Orders" fill="#8b5cf6" radius={[4,4,0,0]}/><Bar dataKey="cancelledOrders" name="Cancelled" fill="#f87171" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer>}</div></article>
    </div>
    <div className="arana-heading"><h2>Product performance</h2><select aria-label="Product analytics period" value={productPeriod} onChange={e=>{setProducts(null);setProductLoading(true);setProductPeriod(e.target.value);}}>{Object.entries({...periods,all:'All time'}).filter(([k])=>k!=='daily').map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
    {productError&&<p role="alert" className="arana-error">{productError}</p>}
    <div className="arana-charts"><article className="arana-card"><h3>Best-selling products</h3><div className="arana-table"><table><thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead><tbody>{top.map((p,i)=><tr key={p.productId??p._id??i}><td>{p.name??p.productName??p.product?.name??'—'}</td><td>{number(p.unitsSold??p.totalUnitsSold)}</td><td>{money(p.revenue??p.totalRevenue)}</td></tr>)}</tbody></table></div>{!top.length&&<p>{productLoading?'Loading…':'No product data available.'}</p>}</article>
    <article className="arana-card"><h3>Category performance</h3><div className="arana-table"><table><thead><tr><th>Category</th><th>Units</th><th>Revenue</th></tr></thead><tbody>{categories.map((p,i)=><tr key={i}><td>{p.category??p.name??p._id??'—'}</td><td>{number(p.unitsSold??p.totalUnitsSold)}</td><td>{money(p.revenue??p.totalRevenue)}</td></tr>)}</tbody></table></div>{!categories.length&&<p>{productLoading?'Loading…':'No category data available.'}</p>}</article></div>
  </section>;
}
