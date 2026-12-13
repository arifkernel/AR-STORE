
import { useEffect, useState } from "react";

import {
    Link,
    useNavigate
} from "react-router-dom";

import {
    motion,
    useReducedMotion
} from "framer-motion";

import {
    ShoppingCart,
    ShoppingBag,
    ArrowLeft,
    ArrowRight,
    Plus,
    Minus,
    Trash2,
    Heart,
    Package,
    Truck,
    ShieldCheck,
    AlertCircle,
    RefreshCw,
    Loader2,
    CheckCircle2,
    Sparkles
} from "lucide-react";

import toast from "react-hot-toast";

import useCartStore from "../../store/cartStore";
import useWishlistStore from "../../store/wishlistStore";
import useUIStore from "../../store/uiStore";

import {
    CartSkeleton
} from "../../components/common/Loader";

import "./CartPage.css";

// ========================================
// SHIPPING CONFIGURATION
// ========================================

const FREE_SHIPPING_THRESHOLD = 999;

const SHIPPING_CHARGE = 49;

// ========================================
// PRICE FORMATTER
// ========================================

const formatPrice = value => {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

// ========================================
// CART PRODUCT IMAGE
// ========================================

const CartProductImage = ({ product }) => {

    const [imageFailed, setImageFailed] =
        useState(false);

    const image = product?.images?.[0]?.url;

    useEffect(() => {

        setImageFailed(false);

    }, [image]);

    return (

        <div className="ar-cart-product-image">

            {image && !imageFailed ? (

                <img
                    src={image}
                    alt={product.name}
                    loading="lazy"
                    onError={() => setImageFailed(true)}
                />

            ) : (

                <Package size={42} />

            )}

        </div>
    );
};

// ========================================
// SHOPPING CART PAGE
// ========================================

const CartPage = () => {

    const navigate = useNavigate();

    const reduceMotion = useReducedMotion();

    // ====================================
    // CART STORE
    // ====================================

    const items = useCartStore(
        state => state.items
    );

    const totalItems = useCartStore(
        state => state.totalItems
    );

    const isLoading = useCartStore(
        state => state.isLoading
    );

    const isUpdating = useCartStore(
        state => state.isUpdating
    );

    const error = useCartStore(
        state => state.error
    );

    const fetchCart = useCartStore(
        state => state.fetchCart
    );

    const updateQuantity = useCartStore(
        state => state.updateQuantity
    );

    const removeFromCart = useCartStore(
        state => state.removeFromCart
    );

    const clearCart = useCartStore(
        state => state.clearCart
    );

    // ====================================
    // WISHLIST STORE
    // ====================================

    const addToWishlist = useWishlistStore(
        state => state.addToWishlist
    );

    const isInWishlist = useWishlistStore(
        state => state.isInWishlist
    );

    const isWishlistUpdating = useWishlistStore(
        state => state.isUpdating
    );

    // ====================================
    // UI STORE
    // ====================================

    const showConfirmation = useUIStore(
        state => state.showConfirmation
    );

    // ====================================
    // LOCAL STATE
    // ====================================

    const [pendingAction, setPendingAction] =
        useState(null);

    const [initialLoading, setInitialLoading] =
        useState(true);

    const [requiresRefresh, setRequiresRefresh] =
        useState(false);

    const isBusy =
        isLoading ||
        isUpdating ||
        isWishlistUpdating ||
        Boolean(pendingAction);

    // ====================================
    // FETCH CART
    // ====================================

    useEffect(() => {

        let active = true;

        const loadCart = async () => {

            try {

                await fetchCart();

            } finally {

                if (active) {

                    setInitialLoading(false);
                }
            }
        };

        loadCart();

        return () => {

            active = false;
        };

    }, [fetchCart]);

    // ====================================
    // PRODUCT AVAILABILITY
    // ====================================

    const isItemAvailable = item => {

        const product = item.product;

        return Boolean(
            product &&
            product.isActive !== false &&
            item.available !== false &&
            Number(product.stock) >= item.quantity
        );
    };

    const availableItems = items.filter(
        isItemAvailable
    );

    const unavailableItems = items.filter(
        item => !isItemAvailable(item)
    );

    const hasUnavailableItems =
        unavailableItems.length > 0;

    // ====================================
    // PRICE CALCULATIONS
    // ====================================

    const subtotal = availableItems.reduce(
        (total, item) => {

            return total +
                Math.round(
                    Number(item.product.price) * 100
                ) * item.quantity;

        }, 0
    ) / 100;

    const originalTotal = availableItems.reduce(
        (total, item) => {

            const price = Number(
                item.product.price
            ) || 0;

            const originalPrice = Math.max(
                Number(item.product.originalPrice) || 0,
                price
            );

            return total +
                Math.round(originalPrice * 100) *
                item.quantity;

        }, 0
    ) / 100;

    const totalSavings = Math.max(
        0,
        originalTotal - subtotal
    );

    const shipping =
        availableItems.length === 0 ||
        subtotal >= FREE_SHIPPING_THRESHOLD
            ? 0
            : SHIPPING_CHARGE;

    const grandTotal = subtotal + shipping;

    const remainingForFreeShipping = Math.max(
        0,
        FREE_SHIPPING_THRESHOLD - subtotal
    );

    const shippingProgress = Math.min(
        100,
        subtotal / FREE_SHIPPING_THRESHOLD * 100
    );

    // ====================================
    // REFRESH CART
    // ====================================

    const handleRefresh = async () => {

        if (isBusy) return;

        setPendingAction("refresh");

        try {

            await fetchCart();

            if (!useCartStore.getState().error) {

                setRequiresRefresh(false);

                toast.success("Cart refreshed.");

            } else {

                toast.error("Unable to refresh cart.");
            }

        } catch {

            toast.error("Unable to refresh cart.");

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // HANDLE MUTATION RESULT
    // ====================================

    const handleResult = (
        result,
        successMessage
    ) => {

        if (result?.needsRefresh) {

            setRequiresRefresh(true);
        }

        if (!result?.success) {

            toast.error(
                result?.message ||
                "Unable to update your cart."
            );

            return false;
        }

        if (result.needsRefresh) {

            toast(
                "Changes saved. Please refresh your cart."
            );

        } else {

            toast.success(
                result.message || successMessage
            );
        }

        return true;
    };

    // ====================================
    // UPDATE PRODUCT QUANTITY
    // ====================================

    const handleQuantityChange = async (
        item,
        quantity
    ) => {

        if (
            isBusy ||
            requiresRefresh ||
            !item.product?._id
        ) return;

        const maxQuantity = Math.min(
            Number(item.product.stock) || 0,
            99
        );

        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > maxQuantity
        ) return;

        const productId = item.product._id;

        setPendingAction(
            `quantity-${productId}`
        );

        try {

            const result = await updateQuantity(
                productId,
                quantity
            );

            handleResult(
                result,
                "Quantity updated."
            );

        } catch {

            setRequiresRefresh(true);

            toast.error(
                "Unable to update quantity."
            );

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // REMOVE PRODUCT
    // ====================================

    const handleRemove = item => {

        if (
            isBusy ||
            requiresRefresh ||
            !item.product?._id
        ) return;

        const productId = item.product._id;

        showConfirmation({

            title: "Remove Product?",

            message:
                `Remove ${item.product.name} from your shopping cart?`,

            confirmText: "Remove",

            cancelText: "Keep Product",

            variant: "danger",

            onConfirm: async () => {

                if (
                    useCartStore.getState().isUpdating
                ) return;

                setPendingAction(
                    `remove-${productId}`
                );

                try {

                    const result =
                        await removeFromCart(productId);

                    handleResult(
                        result,
                        "Product removed from cart."
                    );

                } catch {

                    setRequiresRefresh(true);

                    toast.error(
                        "Unable to remove product."
                    );

                } finally {

                    setPendingAction(null);
                }
            }
        });
    };

    // ====================================
    // MOVE PRODUCT TO WISHLIST
    // ====================================

    const handleMoveToWishlist = async item => {

        if (
            isBusy ||
            requiresRefresh ||
            !item.product?._id
        ) return;

        const productId = item.product._id;

        if (item.product.isActive === false) {

            toast.error(
                "This product is no longer available."
            );

            return;
        }

        setPendingAction(
            `wishlist-${productId}`
        );

        try {

            if (!isInWishlist(productId)) {

                const wishlistResult =
                    await addToWishlist(productId);

                if (!wishlistResult?.success) {

                    toast.error(
                        wishlistResult?.message ||
                        "Unable to save product."
                    );

                    return;
                }

                if (wishlistResult.needsRefresh) {

                    toast(
                        "Product may have been saved. Check your wishlist before removing it."
                    );

                    return;
                }
            }

            const cartResult =
                await removeFromCart(productId);

            if (!cartResult?.success) {

                if (cartResult?.needsRefresh) {

                    setRequiresRefresh(true);
                }

                toast(
                    "Product saved to wishlist, but could not be removed from cart."
                );

                return;
            }

            handleResult(
                cartResult,
                "Product moved to wishlist."
            );

        } catch {

            setRequiresRefresh(true);

            toast.error(
                "Unable to complete the operation."
            );

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // CLEAR SHOPPING CART
    // ====================================

    const handleClearCart = () => {

        if (
            isBusy ||
            requiresRefresh ||
            items.length === 0
        ) return;

        showConfirmation({

            title: "Clear Shopping Cart?",

            message:
                "All products will be removed from your shopping cart.",

            confirmText: "Clear Cart",

            cancelText: "Cancel",

            variant: "danger",

            onConfirm: async () => {

                if (
                    useCartStore.getState().isUpdating
                ) return;

                setPendingAction("clear");

                try {

                    const result = await clearCart();

                    handleResult(
                        result,
                        "Shopping cart cleared."
                    );

                } catch {

                    setRequiresRefresh(true);

                    toast.error(
                        "Unable to clear cart."
                    );

                } finally {

                    setPendingAction(null);
                }
            }
        });
    };

    // ====================================
    // CHECKOUT
    // ====================================

    const handleCheckout = () => {

        if (
            isBusy ||
            requiresRefresh ||
            error ||
            items.length === 0
        ) return;

        if (hasUnavailableItems) {

            toast.error(
                "Remove unavailable products before checkout."
            );

            return;
        }

        navigate("/checkout");
    };

    // ====================================
    // LOADING STATE
    // ====================================

    if (
        initialLoading ||
        (isLoading && items.length === 0)
    ) {

        return (

            <div className="ar-cart-page">

                <div className="container">

                    <CartSkeleton count={3} />

                </div>

            </div>
        );
    }

    // ====================================
    // ERROR STATE
    // ====================================

    if (error && items.length === 0) {

        return (

            <div className="ar-cart-page">

                <div className="container">

                    <div
                        className="ar-cart-error"
                        role="alert"
                    >

                        <AlertCircle size={60} />

                        <h2>Unable to Load Cart</h2>

                        <p>{error}</p>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={handleRefresh}
                            disabled={isBusy}
                        >

                            <RefreshCw size={18} />

                            Try Again

                        </button>

                        <Link
                            to="/shop"
                            className="btn btn-outline"
                        >

                            <ArrowLeft size={18} />

                            Back to Shop

                        </Link>

                    </div>

                </div>

            </div>
        );
    }

    // ====================================
    // CART PAGE RENDER
    // ====================================

    return (

        <div className="ar-cart-page">

            <div className="ar-cart-background" />

            <div className="container">

                {/* PAGE HEADER */}

                <motion.div
                    className="ar-cart-header"
                    initial={
                        reduceMotion
                            ? false
                            : {
                                opacity: 0,
                                y: 15
                            }
                    }
                    animate={{
                        opacity: 1,
                        y: 0
                    }}
                >

                    <div>

                        <div className="ar-cart-label">

                            <Sparkles size={15} />

                            YOUR SHOPPING EXPERIENCE

                        </div>

                        <h1>

                            Shopping{" "}

                            <span className="gradient-text">

                                Cart.

                            </span>

                        </h1>

                        <p>

                            Review your products and
                            complete your purchase.

                        </p>

                    </div>

                    <Link
                        to="/shop"
                        className="btn btn-outline"
                    >

                        <ArrowLeft size={18} />

                        Continue Shopping

                    </Link>

                </motion.div>

                {/* REFRESH WARNING */}

                {(requiresRefresh || error) && (

                    <div
                        className="ar-cart-warning"
                        role="alert"
                    >

                        <AlertCircle size={21} />

                        <span>

                            {error ||
                                "Please refresh your cart to see the latest changes."}

                        </span>

                        <button
                            type="button"
                            onClick={handleRefresh}
                            disabled={isBusy}
                        >

                            <RefreshCw size={16} />

                            Refresh Cart

                        </button>

                    </div>
                )}

                {/* EMPTY CART */}

                {items.length === 0 ? (

                    <motion.div
                        className="ar-cart-empty"
                        initial={
                            reduceMotion
                                ? false
                                : {
                                    opacity: 0,
                                    scale: 0.96
                                }
                        }
                        animate={{
                            opacity: 1,
                            scale: 1
                        }}
                    >

                        <div className="ar-cart-empty-icon">

                            <div className="ar-cart-empty-orbit" />

                            <ShoppingCart size={70} />

                        </div>

                        <h2>

                            Your Cart is{" "}

                            <span className="gradient-text">

                                Empty.

                            </span>

                        </h2>

                        <p>

                            Discover our premium collection
                            and add your favourite products
                            to your shopping cart.

                        </p>

                        <Link
                            to="/shop"
                            className="btn btn-primary"
                        >

                            <ShoppingBag size={20} />

                            Explore Products

                            <ArrowRight size={18} />

                        </Link>

                        <Link
                            to="/wishlist"
                            className="ar-cart-empty-wishlist"
                        >

                            <Heart size={17} />

                            View Your Wishlist

                        </Link>

                    </motion.div>

                ) : (

                    <div className="ar-cart-layout">

                        {/* CART PRODUCTS */}

                        <div className="ar-cart-products">

                            {/* PRODUCTS HEADER */}

                            <div className="ar-cart-products-header">

                                <div>

                                    <ShoppingBag size={21} />

                                    <h2>

                                        Cart Items

                                    </h2>

                                    <span className="ar-cart-count">

                                        {totalItems}

                                    </span>

                                </div>

                                <button
                                    type="button"
                                    className="ar-cart-clear"
                                    onClick={handleClearCart}
                                    disabled={
                                        isBusy ||
                                        requiresRefresh
                                    }
                                >

                                    {pendingAction === "clear" ? (

                                        <Loader2
                                            size={16}
                                            className="ar-cart-spinner"
                                        />

                                    ) : (

                                        <Trash2 size={16} />

                                    )}

                                    Clear Cart

                                </button>

                            </div>

                            {/* UNAVAILABLE ITEMS WARNING */}

                            {hasUnavailableItems && (

                                <div
                                    className="ar-cart-warning"
                                    role="alert"
                                >

                                    <AlertCircle size={20} />

                                    <span>

                                        Some products are unavailable
                                        or exceed current stock.
                                        Update or remove them
                                        before checkout.

                                    </span>

                                </div>
                            )}

                            {/* PRODUCT LIST */}

                            <div className="ar-cart-items">

                                {items.map((item, index) => {

                                    const product = item.product;

                                    const productId =
                                        product?._id;

                                    const available =
                                        isItemAvailable(item);

                                    const stock =
                                        Number(product?.stock) || 0;

                                    const price =
                                        Number(product?.price) || 0;

                                    const originalPrice =
                                        Number(product?.originalPrice) || 0;

                                    const maxQuantity =
                                        Math.min(stock, 99);

                                    const itemTotal =
                                        Math.round(price * 100) *
                                        item.quantity / 100;

                                    const discount =
                                        originalPrice > price
                                            ? Math.round(
                                                (1 - price / originalPrice) * 100
                                            )
                                            : 0;

                                    const quantityPending =
                                        pendingAction ===
                                        `quantity-${productId}`;

                                    const removePending =
                                        pendingAction ===
                                        `remove-${productId}`;

                                    const wishlistPending =
                                        pendingAction ===
                                        `wishlist-${productId}`;

                                    return (

                                        <motion.article
                                            key={
                                                productId ||
                                                item._id ||
                                                index
                                            }
                                            className={`ar-cart-item ${
                                                !available
                                                    ? "unavailable"
                                                    : ""
                                            }`}
                                            initial={
                                                reduceMotion
                                                    ? false
                                                    : {
                                                        opacity: 0,
                                                        y: 15
                                                    }
                                            }
                                            animate={{
                                                opacity: 1,
                                                y: 0
                                            }}
                                            transition={{
                                                delay:
                                                    reduceMotion
                                                        ? 0
                                                        : Math.min(
                                                            index * 0.05,
                                                            0.25
                                                        )
                                            }}
                                        >

                                            {/* PRODUCT IMAGE */}

                                            {productId &&
                                            product.isActive !== false ? (

                                                <Link
                                                    to={`/product/${productId}`}
                                                    className="ar-cart-image-link"
                                                >

                                                    <CartProductImage
                                                        product={product}
                                                    />

                                                </Link>

                                            ) : (

                                                <CartProductImage
                                                    product={product}
                                                />

                                            )}

                                            {/* PRODUCT INFORMATION */}

                                            <div className="ar-cart-item-info">

                                                <div className="ar-cart-item-brand">

                                                    {product?.brand ||
                                                        "AR STORE"}

                                                    {product?.category && (

                                                        <>

                                                            <span>•</span>

                                                            {product.category}

                                                        </>
                                                    )}

                                                </div>

                                                {productId &&
                                                product.isActive !== false ? (

                                                    <Link
                                                        to={`/product/${productId}`}
                                                        className="ar-cart-item-name"
                                                    >

                                                        {product.name}

                                                    </Link>

                                                ) : (

                                                    <span className="ar-cart-item-name">

                                                        {product?.name ||
                                                            "Unavailable Product"}

                                                    </span>

                                                )}

                                                <div className="ar-cart-item-prices">

                                                    <strong>

                                                        {formatPrice(price)}

                                                    </strong>

                                                    {originalPrice > price && (

                                                        <>

                                                            <del>

                                                                {formatPrice(originalPrice)}

                                                            </del>

                                                            <span className="ar-cart-item-discount">

                                                                {discount}% OFF

                                                            </span>

                                                        </>
                                                    )}

                                                </div>

                                                <div
                                                    className={`ar-cart-item-stock ${
                                                        available
                                                            ? "available"
                                                            : "unavailable"
                                                    }`}
                                                >

                                                    {available ? (

                                                        <>

                                                            <CheckCircle2 size={14} />

                                                            In Stock

                                                        </>

                                                    ) : (

                                                        <>

                                                            <AlertCircle size={14} />

                                                            {
                                                                stock > 0 &&
                                                                product?.isActive !== false
                                                                    ? "Check available quantity"
                                                                    : "Currently unavailable"
                                                            }

                                                        </>
                                                    )}

                                                </div>

                                                {/* ITEM ACTIONS */}

                                                <div className="ar-cart-item-actions">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleMoveToWishlist(item)
                                                        }
                                                        disabled={
                                                            isBusy ||
                                                            requiresRefresh ||
                                                            !productId ||
                                                            product?.isActive === false
                                                        }
                                                    >

                                                        {wishlistPending ? (

                                                            <Loader2
                                                                size={15}
                                                                className="ar-cart-spinner"
                                                            />

                                                        ) : (

                                                            <Heart size={15} />

                                                        )}

                                                        Move to Wishlist

                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="remove"
                                                        onClick={() =>
                                                            handleRemove(item)
                                                        }
                                                        disabled={
                                                            isBusy ||
                                                            requiresRefresh ||
                                                            !productId
                                                        }
                                                    >

                                                        {removePending ? (

                                                            <Loader2
                                                                size={15}
                                                                className="ar-cart-spinner"
                                                            />

                                                        ) : (

                                                            <Trash2 size={15} />

                                                        )}

                                                        Remove

                                                    </button>

                                                </div>

                                            </div>

                                            {/* QUANTITY AND TOTAL */}

                                            <div className="ar-cart-item-end">

                                                <div className="ar-cart-quantity">

                                                    <button
                                                        type="button"
                                                        aria-label="Decrease quantity"
                                                        onClick={() =>
                                                            handleQuantityChange(
                                                                item,
                                                                Math.min(
                                                                    item.quantity - 1,
                                                                    maxQuantity
                                                                )
                                                            )
                                                        }
                                                        disabled={
                                                            isBusy ||
                                                            requiresRefresh ||
                                                            item.quantity <= 1 ||
                                                            stock === 0 ||
                                                            product?.isActive === false
                                                        }
                                                    >

                                                        <Minus size={16} />

                                                    </button>

                                                    <span aria-live="polite">

                                                        {quantityPending ? (

                                                            <Loader2
                                                                size={16}
                                                                className="ar-cart-spinner"
                                                            />

                                                        ) : (

                                                            item.quantity

                                                        )}

                                                    </span>

                                                    <button
                                                        type="button"
                                                        aria-label="Increase quantity"
                                                        onClick={() =>
                                                            handleQuantityChange(
                                                                item,
                                                                item.quantity + 1
                                                            )
                                                        }
                                                        disabled={
                                                            isBusy ||
                                                            requiresRefresh ||
                                                            !available ||
                                                            item.quantity >= maxQuantity
                                                        }
                                                    >

                                                        <Plus size={16} />

                                                    </button>

                                                </div>

                                                <div className="ar-cart-item-total">

                                                    <span>Item Total</span>

                                                    <strong>

                                                        {formatPrice(itemTotal)}

                                                    </strong>

                                                </div>

                                            </div>

                                        </motion.article>
                                    );
                                })}

                            </div>

                            {/* CONTINUE SHOPPING */}

                            <Link
                                to="/shop"
                                className="ar-cart-continue"
                            >

                                <ArrowLeft size={17} />

                                Continue Shopping

                            </Link>

                        </div>

                        {/* ORDER SUMMARY */}

                        <aside className="ar-cart-summary">

                            <div className="ar-cart-summary-header">

                                <div className="ar-cart-summary-icon">

                                    <ShoppingCart size={24} />

                                </div>

                                <h2>Order Summary</h2>

                            </div>

                            {/* FREE SHIPPING PROGRESS */}

                            <div className="ar-cart-shipping-progress">

                                <div className="ar-cart-shipping-message">

                                    <Truck size={21} />

                                    {remainingForFreeShipping === 0 ? (

                                        <span>

                                            You've unlocked{" "}

                                            <strong>

                                                FREE Shipping!

                                            </strong>

                                        </span>

                                    ) : (

                                        <span>

                                            Add{" "}

                                            <strong>

                                                {formatPrice(
                                                    remainingForFreeShipping
                                                )}

                                            </strong>

                                            {" "}more for free shipping.

                                        </span>

                                    )}

                                </div>

                                <div
                                    className="ar-cart-progress-track"
                                    role="progressbar"
                                    aria-label="Free shipping progress"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={
                                        Math.round(shippingProgress)
                                    }
                                >

                                    <motion.div
                                        className="ar-cart-progress-fill"
                                        initial={
                                            reduceMotion
                                                ? false
                                                : { width: 0 }
                                        }
                                        animate={{
                                            width: `${shippingProgress}%`
                                        }}
                                        transition={{
                                            duration:
                                                reduceMotion
                                                    ? 0
                                                    : 0.5
                                        }}
                                    />

                                </div>

                            </div>

                            {/* PRICE BREAKDOWN */}

                            <div className="ar-cart-summary-breakdown">

                                <div className="ar-cart-summary-row">

                                    <span>Original Price</span>

                                    <strong>

                                        {formatPrice(originalTotal)}

                                    </strong>

                                </div>

                                {totalSavings > 0 && (

                                    <div className="ar-cart-summary-row savings">

                                        <span>Product Discount</span>

                                        <strong>

                                            -{formatPrice(totalSavings)}

                                        </strong>

                                    </div>
                                )}

                                <div className="ar-cart-summary-row">

                                    <span>Subtotal</span>

                                    <strong>

                                        {formatPrice(subtotal)}

                                    </strong>

                                </div>

                                <div className="ar-cart-summary-row">

                                    <span>Shipping</span>

                                    {shipping === 0 &&
                                    availableItems.length > 0 ? (

                                        <strong className="free">

                                            FREE

                                        </strong>

                                    ) : (

                                        <strong>

                                            {formatPrice(shipping)}

                                        </strong>

                                    )}

                                </div>

                            </div>

                            {/* GRAND TOTAL */}

                            <div className="ar-cart-grand-total">

                                <span>Total Amount</span>

                                <strong>

                                    {formatPrice(grandTotal)}

                                </strong>

                            </div>

                            {hasUnavailableItems && (

                                <p className="ar-cart-summary-note">

                                    Total excludes unavailable products.

                                </p>
                            )}

                            {/* SAVINGS MESSAGE */}

                            {totalSavings > 0 && (

                                <div className="ar-cart-savings-message">

                                    <Sparkles size={17} />

                                    You save{" "}

                                    <strong>

                                        {formatPrice(totalSavings)}

                                    </strong>

                                    {" "}on this order!

                                </div>
                            )}

                            {/* CHECKOUT BUTTON */}

                            <button
                                type="button"
                                className="ar-cart-checkout"
                                onClick={handleCheckout}
                                disabled={
                                    isBusy ||
                                    requiresRefresh ||
                                    Boolean(error) ||
                                    hasUnavailableItems ||
                                    availableItems.length === 0
                                }
                            >

                                Proceed to Checkout

                                <ArrowRight size={21} />

                            </button>

                            {/* SECURITY NOTE */}

                            <div className="ar-cart-security">

                                <ShieldCheck size={19} />

                                <span>

                                    Protected account and
                                    authenticated checkout

                                </span>

                            </div>

                            {/* PAYMENT METHODS */}

                            <div className="ar-cart-payment-methods">

                                <span>PAYMENT METHOD</span>

                                <div>

                                    <span>Cash on Delivery (COD)</span>


                                </div>

                            </div>

                        </aside>

                    </div>
                )}

            </div>

        </div>
    );
};

export default CartPage;
