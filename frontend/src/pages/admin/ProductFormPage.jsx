import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Plus, Trash2, Save, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import './ProductFormPage.css';

const blank = {name:'', description:'', brand:'', category:'', price:'', originalPrice:'', stock:'0'};
const categories = ['Headphones','Smartphones','Gaming Consoles','Smartwatches','Laptops','Accessories'];
export default function ProductFormPage(){
  const {id} = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [form,setForm] = useState(blank);
  const [images,setImages] = useState([]);
  const [specs,setSpecs] = useState([]);
  const [loading,setLoading] = useState(editing);
  const [loadError,setLoadError] = useState('');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const [retry,setRetry] = useState(0);
  const lock = useRef(false);
  useEffect(()=>{
    const controller = new AbortController();
    setForm({...blank}); setImages([]); setSpecs([]); setLoadError(''); setError('');
    if(!id){setLoading(false);return ()=>controller.abort();}
    setLoading(true);
    api.get(`/admin/products/${id}`,{signal:controller.signal}).then(({data})=>{
      if(controller.signal.aborted)return;
      const p=data.product;
      if(!p?._id)throw new Error('Product response is missing.');
      setForm(Object.fromEntries(Object.keys(blank).map(k=>[k,String(p[k]??blank[k])])));
      setImages(Array.isArray(p.images)?p.images:[]);
      setSpecs(Object.entries(p.specifications||{}).map(([key,value])=>({key,value:String(value)})));
    }).catch(e=>{if(!controller.signal.aborted)setLoadError(getErrorMessage(e));}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[id,retry]);
  const change=(key,value)=>{setForm(f=>({...f,[key]:value}));setError('');};
  async function upload(e){
    const files=Array.from(e.target.files||[]); e.target.value='';
    if(!files.length||lock.current)return;
    if(files.length+images.length>5){setError('Maximum five images.');return;}
    if(files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5*1024*1024)){setError('Choose JPG, PNG or WebP images up to 5 MB each.');return;}
    lock.current=true;setBusy(true);setError('');
    try{
      const body=new FormData();files.forEach(f=>body.append('images',f));
      const {data}=await api.post('/upload',body);
      if(!Array.isArray(data.images)||data.images.length!==files.length||data.images.some(i=>!i.url||!i.publicId))throw new Error('Unexpected upload response.');
      setImages(prev=>[...prev,...data.images]);toast.success('Images uploaded');
    }catch(e){setError(getErrorMessage(e));}finally{lock.current=false;setBusy(false);}
  }
  function updateSpec(index,field,value){setSpecs(prev=>prev.map((s,i)=>i===index?{...s,[field]:value}:s));}
  async function save(e){
    e.preventDefault();if(lock.current||loading||loadError)return;
    setError('');
    const name=form.name.trim(),description=form.description.trim(),brand=form.brand.trim(),category=form.category.trim();
    const validMoney=v=>/^\d+(\.\d{1,2})?$/.test(v)&&Number(v)<=100000000;
    if(name.length<2||name.length>200||description.length<10||description.length>5000||!brand||brand.length>100||category.length<2||category.length>100){setError('Check product name, description, brand and category.');return;}
    if(!validMoney(form.price)||(form.originalPrice!==''&&(!validMoney(form.originalPrice)||Number(form.originalPrice)<Number(form.price)))){setError('Enter valid prices. Original price must not be lower than selling price.');return;}
    if(!editing&&(!/^\d+$/.test(form.stock)||Number(form.stock)>100000)){setError('Enter stock between 0 and 100000.');return;}
    if(!images.length){setError('Upload at least one product image.');return;}
    const entries=specs.map(s=>[s.key.trim(),s.value.trim()]);
    if(entries.some(([k,v])=>!k||!v||/[.$]/.test(k)||['__proto__','constructor','prototype'].includes(k))||new Set(entries.map(([k])=>k)).size!==entries.length){setError('Specifications need unique, valid names and nonempty values.');return;}
    const payload={name,description,brand,category,price:Number(form.price),originalPrice:form.originalPrice===''?Number(form.price):Number(form.originalPrice),images:images.map(({url,publicId})=>({url,publicId})),specifications:Object.fromEntries(entries)};
    if(!editing)payload.stock=Number(form.stock);
    lock.current=true;setBusy(true);
    try{if(editing)await api.put(`/products/${id}`,payload);else await api.post('/products',payload);toast.success(editing?'Product updated':'Product created');navigate('/admin/products',{replace:true});}
    catch(e){setError(getErrorMessage(e));}finally{lock.current=false;setBusy(false);}
  }
  return <section className="arpf-page">
    <Link className="arpf-back" to="/admin/products"><ArrowLeft size={18}/> Back to products</Link>
    <header><span>CATALOGUE MANAGEMENT</span><h1>{editing?'Edit':'Add'} <em>Product.</em></h1><p>Manage product information, images and pricing.</p></header>
    {loading?<div className="arpf-panel" role="status">Loading product…</div>:loadError?<div className="arpf-panel" role="alert">{loadError}<button className="btn btn-secondary" onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:<form onSubmit={save}>
      <fieldset disabled={busy} className="arpf-grid">
        <div className="arpf-column">
          <div className="arpf-panel"><h2>Product information</h2><label>Product name<input required minLength={2} maxLength={200} value={form.name} onChange={e=>change('name',e.target.value)}/></label><label>Description<textarea required minLength={10} maxLength={5000} rows={6} value={form.description} onChange={e=>change('description',e.target.value)}/></label><div className="arpf-fields"><label>Brand<input required maxLength={100} value={form.brand} onChange={e=>change('brand',e.target.value)}/></label><label>Category<input required list="arpf-categories" maxLength={100} value={form.category} onChange={e=>change('category',e.target.value)}/><datalist id="arpf-categories">{categories.map(c=><option key={c} value={c}/>)}</datalist></label></div></div>
          <div className="arpf-panel"><h2>Pricing & inventory</h2><div className="arpf-fields"><label>Selling price (₹)<input required type="number" min="0" max="100000000" step="0.01" value={form.price} onChange={e=>change('price',e.target.value)}/></label><label>Original price (₹)<input type="number" min="0" max="100000000" step="0.01" value={form.originalPrice} onChange={e=>change('originalPrice',e.target.value)}/></label></div><label>Stock quantity<input required type="number" min="0" step="1" max={editing?undefined:100000} readOnly={editing} value={form.stock} onChange={e=>change('stock',e.target.value)}/></label>{editing&&<p>Use Inventory to adjust existing stock.</p>}</div>
          <div className="arpf-panel"><h2>Specifications</h2>{specs.map((s,i)=><div className="arpf-spec" key={i}><input aria-label="Specification name" placeholder="e.g. Battery" value={s.key} onChange={e=>updateSpec(i,'key',e.target.value)}/><input aria-label="Specification value" placeholder="e.g. 30 hours" value={s.value} onChange={e=>updateSpec(i,'value',e.target.value)}/><button type="button" className="arpf-remove" aria-label="Remove specification" onClick={()=>setSpecs(prev=>prev.filter((_,j)=>i!==j))}><Trash2 size={18}/></button></div>)}<button type="button" className="btn btn-secondary" disabled={specs.length>=30} onClick={()=>setSpecs(prev=>[...prev,{key:'',value:''}])}><Plus size={17}/> Add specification</button></div>
        </div>
        <div className="arpf-column"><div className="arpf-panel"><h2>Product images</h2><p>{images.length}/5 images · JPG, PNG, WebP · 5 MB each</p><div className="arpf-images">{images.map((img,i)=><div className="arpf-image" key={img.publicId+'-'+i}><img src={img.url} alt={`Product image ${i+1}`}/>{i===0&&<span>Cover</span>}<button type="button" aria-label={`Remove image ${i+1}`} onClick={()=>setImages(prev=>prev.filter((_,j)=>i!==j))}><Trash2 size={16}/></button></div>)}</div>{!images.length&&<div className="arpf-empty"><Package size={40}/><p>No images yet</p></div>}<label className="arpf-upload"><ImagePlus size={24}/> Upload images<input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={images.length>=5||busy} onChange={upload}/></label><p>First image is the cover. Removing an image here does not delete its Cloudinary file.</p></div><div className="arpf-panel">{error&&<p className="arpf-error" role="alert">{error}</p>}<button type="submit" className="btn btn-primary arpf-save"><Save size={18}/>{busy?'Please wait…':editing?'Save changes':'Create product'}</button><Link className="arpf-back" to="/admin/products">Cancel</Link></div></div>
      </fieldset>
    </form>}
  </section>;
}
