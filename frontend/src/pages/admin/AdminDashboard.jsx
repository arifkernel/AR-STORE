import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IndianRupee, ShoppingBag, Users, Package, RefreshCw, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts';
import api, { getErrorMessage } from '../../services/api';
import useAuthStore from '../../store/authStore';
import './AdminDashboard.css';

const money = value => value == null ? '—' : new Intl.NumberFormat('en-IN', {style:'currency',currency:'INR',maximumFractionDigits:2}).format(value);
const count = value => value == null ? '—' : Number(value).toLocaleString('en-IN');
const periods = {daily:'Today',weekly:'Last 7 days',monthly:'Last 30 days',yearly:'Last 365 days'};

export default function AdminDashboard() {
  const user = useAuthStore(s => s.user);
  const [dashboard,setDashboard] = useState(null);
  const [sales,setSales] = useState(null);
  const [period,setPeriod] = useState('weekly');
  const [retry,setRetry] = useState(0);
  const [loading,setLoading] = useState(true);
  const [chartLoading,setChartLoading] = useState(true);
  const [error,setError] = useState('');
  const [chartError,setChartError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    api.get('/admin/dashboard',{signal:controller.signal}).then(({data}) => {
      if (!controller.signal.aborted) setDashboard(data.dashboard ?? data.data ?? data);
    }).catch(e => {if (!controller.signal.aborted) setError(getErrorMessage(e));}).finally(() => {if (!controller.signal.aborted) setLoading(false);});
    return () => controller.abort();
  },[retry]);
  useEffect(() => {
    const controller = new AbortController();
    setChartLoading(true); setChartError(''); setSales(null);
    api.get('/admin/analytics/sales',{params:{period},signal:controller.signal}).then(({data}) => {
      if (!controller.signal.aborted) setSales(data.analytics ?? data.data ?? data);
    }).catch(e => {if (!controller.signal.aborted) setChartError(getErrorMessage(e));}).finally(() => {if (!controller.signal.aborted) setChartLoading(false);});
    return () => controller.abort();
  },[period,retry]);
  const stats = dashboard?.stats ?? {};
  const rows = Array.isArray(sales?.chartData) ? sales.chartData : [];
  const orders = Array.isArray(dashboard?.recentOrders) ? dashboard.recentOrders : [];
  const stock = Array.isArray(dashboard?.lowStockProducts) ? dashboard.lowStockProducts : [];
  const cards = [ ['Total revenue',money(stats.totalRevenue),IndianRupee,'Paid, delivered orders'], ['Total orders',count(stats.totalOrders),ShoppingBag,`${count(stats.pendingOrders)} pending`], ['Customers',count(stats.totalCustomers),Users,`${count(stats.activeCustomers)} active`], ['Products',count(stats.totalProducts),Package,`${count(stats.activeProducts)} active`] ];
  const tooltip = {background:'#1c1c2b',border:'1px solid #493363',borderRadius:12,color:'#f8fafc'};
  return <section className="ardash">
    <header className="ardash-header"><div><span className="ardash-kicker">AR STORE / ADMIN OVERVIEW</span><h1>Dashboard <em>Overview.</em></h1><p>Welcome back, {user?.name || 'Admin'}. Monitor your store performance.</p></div><button className="btn btn-secondary" disabled={loading || chartLoading} onClick={()=>setRetry(n=>n+1)}><RefreshCw size={17}/> Refresh</button></header>
    {error && <div role="alert" className="ardash-error">{error} <button onClick={()=>setRetry(n=>n+1)}>Retry</button></div>}
    <div className="ardash-kpis">{cards.map(([label,value,Icon,detail],i)=><article className={`ardash-card ardash-kpi tone-${i}`} key={label}><span className="ardash-icon"><Icon size={23}/></span><p>{label}</p><strong>{loading?'…':value}</strong><small>{loading?'Loading…':detail}</small></article>)}</div>
    <div className="ardash-charthead"><h2>Sales performance</h2><select aria-label="Sales period" value={period} onChange={e=>setPeriod(e.target.value)}>{Object.entries(periods).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></div>
    {chartError && <p role="alert" className="ardash-error">{chartError}</p>}
    <div className="ardash-charts">
      <article className="ardash-card"><h3>Revenue</h3><p>Recognized sales revenue</p><strong className="ardash-total">{money(sales?.summary?.revenue)}</strong><div className="ardash-chart">{chartLoading?'Loading chart…':!rows.length?'No sales data available.':<ResponsiveContainer width="100%" height="100%"><AreaChart data={rows} margin={{top:12,right:12,left:8,bottom:0}}><defs><linearGradient id="ardashRevenue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={.6}/><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#303044" strokeDasharray="4 4" vertical={false}/><XAxis dataKey="date" stroke="#a1a1b5" fontSize={11} minTickGap={25}/><YAxis stroke="#a1a1b5" fontSize={11} tickFormatter={v=>`₹${v>=1000?`${(v/1000).toFixed(1)}k`:v}`}/><Tooltip contentStyle={tooltip} formatter={v=>money(v)}/><Area type="monotone" dataKey="revenue" name="Revenue" stroke="#a78bfa" strokeWidth={3} fill="url(#ardashRevenue)"/></AreaChart></ResponsiveContainer>}</div></article>
      <article className="ardash-card"><h3>Orders</h3><p>Order activity</p><strong className="ardash-total">{count(sales?.summary?.orders)}</strong><div className="ardash-chart">{chartLoading?'Loading chart…':!rows.length?'No order data available.':<ResponsiveContainer width="100%" height="100%"><BarChart data={rows}><CartesianGrid stroke="#303044" strokeDasharray="4 4" vertical={false}/><XAxis dataKey="date" stroke="#a1a1b5" fontSize={11} minTickGap={25}/><YAxis allowDecimals={false} stroke="#a1a1b5" fontSize={11}/><Tooltip contentStyle={tooltip}/><Bar dataKey="orders" name="Orders" fill="#a78bfa" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer>}</div></article>
    </div>
    <div className="ardash-bottom"><article className="ardash-card"><div className="ardash-cardhead"><h3>Recent orders</h3><Link to="/admin/orders">View all →</Link></div><div className="ardash-tablewrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr></thead><tbody>{orders.map((o,i)=><tr key={o._id??i}><td>{o.orderNumber??o._id}</td><td>{o.shippingAddress?.fullName??o.user?.name??'—'}</td><td>{money(o.totalPrice??o.totalAmount??o.total)}</td><td><span className="ardash-status" data-status={o.orderStatus}>{o.orderStatus??'—'}</span></td></tr>)}</tbody></table>{!orders.length&&<p className="ardash-empty">{loading?'Loading orders…':error?'Orders unavailable.':'No recent orders.'}</p>}</div></article>
    <article className="ardash-card"><div className="ardash-cardhead"><h3><AlertTriangle size={19}/> Low stock</h3><Link to="/admin/inventory">Inventory →</Link></div><p>{count(stats.lowStockCount)} low stock · {count(stats.outOfStockCount)} out of stock</p>{stock.map((p,i)=><div className="ardash-stock" key={p._id??i}><span>{p.name}</span><strong>{count(p.stock)} left</strong></div>)}{!stock.length&&<p className="ardash-empty">{loading?'Loading inventory…':error?'Inventory unavailable.':'No low-stock products listed.'}</p>}</article></div>
  </section>;
}
