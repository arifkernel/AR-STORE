import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Heart, ShoppingCart, ShoppingBag, Trash2, Package, ArrowLeft, ArrowRight, AlertCircle, RefreshCw, Loader2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import useWishlistStore from "../../store/wishlistStore";
import useUIStore from "../../store/uiStore";
import { ProductGridSkeleton } from "../../components/common/Loader";
import "./WishlistPage.css";

const formatPrice = value => new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR"
}).format(value);

function ProductImage({ product }) {
    const url = product?.images?.[0]?.url;
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [url]);
    return <div className="ar-wishlist-image">
        {url && !failed ? <img src={url} alt={product.name} loading="lazy" onError={() => setFailed(true)} /> : <Package size={48} />}
    </div>;
}

export default function WishlistPage() {
    const { items, isLoading, isUpdating, error, fetchWishlist, removeFromWishlist, moveToCart, clearWishlist } = useWishlistStore();
    const showConfirmation = useUIStore(state => state.showConfirmation);
    const reduceMotion = useReducedMotion();
    const [initialLoading, setInitialLoading] = useState(true);
    const [pending, setPending] = useState(null);
    const [requiresRefresh, setRequiresRefresh] = useState(false);
    const lock = useRef(false);
    const busy = isLoading || isUpdating || Boolean(pending);

    useEffect(() => {
        let active = true;
        Promise.resolve().then(() => fetchWishlist()).catch(() => {}).finally(() => {
            if (active) setInitialLoading(false);
        });
        return () => { active = false; };
    }, [fetchWishlist]);

    const runAction = async (key, action, message) => {
        if (lock.current || useWishlistStore.getState().isUpdating) return;
        lock.current = true;
        setPending(key);
        try {
            const result = await action();
            if (result?.needsRefresh) setRequiresRefresh(true);
            if (!result?.success) toast.error(result?.message || "Unable to update wishlist.");
            else if (result.needsRefresh) toast("Changes saved. Please refresh your wishlist.");
            else toast.success(result.message || message);
        } catch {
            setRequiresRefresh(true);
            toast.error("Unable to complete the operation. Please refresh.");
        } finally {
            lock.current = false;
            setPending(null);
        }
    };

    const refresh = async () => {
        if (lock.current || busy) return;
        lock.current = true;
        setPending("refresh");
        try {
            await fetchWishlist();
            if (useWishlistStore.getState().error) throw new Error();
            setRequiresRefresh(false);
        } catch { toast.error("Unable to refresh wishlist."); }
        finally { lock.current = false; setPending(null); }
    };

    const remove = product => showConfirmation({
        title: "Remove Product?", message: `Remove ${product.name} from your wishlist?`,
        confirmText: "Remove", cancelText: "Keep Product", variant: "danger",
        onConfirm: () => runAction(`remove-${product._id}`, () => removeFromWishlist(product._id), "Product removed.")
    });

    const clear = () => showConfirmation({
        title: "Clear Wishlist?", message: "All saved products will be removed.",
        confirmText: "Clear Wishlist", cancelText: "Cancel", variant: "danger",
        onConfirm: () => runAction("clear", clearWishlist, "Wishlist cleared.")
    });

    return <main className="ar-wishlist-page">
        <div className="container">
            <motion.header className="ar-wishlist-header" initial={reduceMotion ? false : { opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
                <div>
                    <div className="ar-wishlist-label"><Sparkles size={15} /> YOUR PERSONAL COLLECTION</div>
                    <h1>My <span className="gradient-text">Wishlist.</span></h1>
                    <p>Save your favourite products and shop whenever you're ready.</p>
                </div>
                <Link to="/shop" className="btn btn-outline"><ArrowLeft size={18} /> Continue Shopping</Link>
            </motion.header>
            {initialLoading || (isLoading && !items.length) ? <ProductGridSkeleton count={4} /> : <>
                {(error || requiresRefresh) && <div className="ar-wishlist-warning" role="alert">
                    <AlertCircle size={20} /><span>{error || "Please refresh to see the latest changes."}</span>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={refresh}><RefreshCw size={16} /> Refresh</button>
                </div>}
                {!items.length ? (!error && !requiresRefresh && <motion.section className="ar-wishlist-empty" initial={reduceMotion ? false : { opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }}>
                    <div className="ar-wishlist-empty-icon"><Heart size={68} /></div>
                    <h2>Your Wishlist is <span className="gradient-text">Empty.</span></h2>
                    <p>Discover something you love and save it for later.</p>
                    <Link to="/shop" className="btn btn-primary"><ShoppingBag size={19} /> Explore Products <ArrowRight size={18} /></Link>
                </motion.section>) : <>
                    <div className="ar-wishlist-toolbar">
                        <h2><Heart size={21} /> Saved Products <span>({items.length})</span></h2>
                        <button type="button" className="ar-wishlist-clear" disabled={busy || requiresRefresh || Boolean(error)} onClick={clear}><Trash2 size={17} /> Clear Wishlist</button>
                    </div>
                    <div className="ar-wishlist-grid">
                        {items.map((item, index) => {
                            const product = item.product;
                            const id = product?._id;
                            const available = Boolean(id && product.isActive !== false && item.available !== false && Number(product.stock) > 0);
                            const price = Number(product?.price);
                            const original = Number(product?.originalPrice);
                            const validPrice = product?.price != null && Number.isFinite(price) && price >= 0;
                            const discount = validPrice && original > price ? Math.round((1 - price / original) * 100) : 0;
                            const disabled = busy || requiresRefresh || Boolean(error);
                            return <motion.article key={id || item._id || index} className="ar-wishlist-card" initial={reduceMotion ? false : { opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduceMotion ? 0 : Math.min(index * .05, .25) }}>
                                <div className="ar-wishlist-media">
                                    {id && product.isActive !== false ? <Link to={`/product/${id}`}><ProductImage product={product} /></Link> : <ProductImage product={product} />}
                                    {discount > 0 && <span className="ar-wishlist-discount">{discount}% OFF</span>}
                                    <Heart className="ar-wishlist-heart" size={21} fill="currentColor" />
                                </div>
                                <div className="ar-wishlist-info">
                                    <span className="ar-wishlist-brand">{product?.brand || "AR STORE"}{product?.category ? ` • ${product.category}` : ""}</span>
                                    {id && product.isActive !== false ? <Link className="ar-wishlist-name" to={`/product/${id}`}>{product.name}</Link> : <span className="ar-wishlist-name">{product?.name || "Unavailable Product"}</span>}
                                    <div className="ar-wishlist-price"><strong>{validPrice ? formatPrice(price) : "Unavailable"}</strong>{discount > 0 && <del>{formatPrice(original)}</del>}</div>
                                    <span className={`ar-wishlist-stock ${available ? "available" : "unavailable"}`}>{available ? "● In Stock" : "● Currently unavailable"}</span>
                                    <div className="ar-wishlist-actions">
                                        <button type="button" className="btn btn-primary" disabled={disabled || !available} onClick={() => runAction(`move-${id}`, () => moveToCart(id, 1), "Product moved to cart.")}>
                                            {pending === `move-${id}` ? <Loader2 size={18} className="ar-wishlist-spinner" /> : <ShoppingCart size={18} />} Move to Cart
                                        </button>
                                        <button type="button" className="ar-wishlist-remove" disabled={disabled || !id} onClick={() => remove(product)}>
                                            {pending === `remove-${id}` ? <Loader2 size={17} className="ar-wishlist-spinner" /> : <Trash2 size={17} />} Remove
                                        </button>
                                    </div>
                                </div>
                            </motion.article>;
                        })}
                    </div>
                    <Link to="/cart" className="btn btn-outline ar-wishlist-cart-link"><ShoppingCart size={18} /> View Shopping Cart <ArrowRight size={18} /></Link>
                </>}
            </>}
        </div>
    </main>;
}
