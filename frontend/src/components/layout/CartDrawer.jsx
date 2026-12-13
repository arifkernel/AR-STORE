
import {
    useEffect,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";

import {
    Link,
    useNavigate
} from "react-router-dom";

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import {
    X,
    ShoppingBag,
    ShoppingCart,
    Plus,
    Minus,
    Trash2,
    ArrowRight,
    ArrowLeft,
    Truck,
    LockKeyhole,
    Package,
    AlertCircle,
    RefreshCw,
    CheckCircle2
} from "lucide-react";

import toast from "react-hot-toast";

import useCartStore from "../../store/cartStore";
import useAuthStore from "../../store/authStore";
import useUIStore from "../../store/uiStore";

import {
    Spinner,
    CartSkeleton
} from "../common/Loader";

import "./CartDrawer.css";

// ========================================
// SHIPPING CONFIGURATION
// ========================================

const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING = 49;

// ========================================
// CURRENCY FORMATTER
// ========================================

const formatPrice = value =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);

// ========================================
// PRODUCT IMAGE
// ========================================

const CartProductImage = ({ product }) => {
    const [failed, setFailed] = useState(false);

    const image = product?.images?.[0]?.url;

    return (
        <div className="ar-cart-product-image">
            {image && !failed ? (
                <img
                    src={image}
                    alt={product?.name || "Product"}
                    onError={() => setFailed(true)}
                />
            ) : (
                <Package size={30} />
            )}
        </div>
    );
};

// ========================================
// CART DRAWER
// ========================================

const CartDrawer = () => {
    const navigate = useNavigate();

    const reduceMotion = useReducedMotion();

    const drawerRef = useRef(null);
    const closeButtonRef = useRef(null);

    const [pendingItem, setPendingItem] =
        useState(null);

    // ====================================
    // UI STORE
    // ====================================

    const isOpen = useUIStore(
        state => state.isCartDrawerOpen
    );

    const closeCart = useUIStore(
        state => state.closeCartDrawer
    );

    // ====================================
    // AUTH STORE
    // ====================================

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    // ====================================
    // CART STORE
    // ====================================

    const items = useCartStore(
        state => state.items
    );

    const totalItems = useCartStore(
        state => state.totalItems
    );

    const totalPrice = useCartStore(
        state => state.totalPrice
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

    // ====================================
    // CART CALCULATIONS
    // ====================================

    const subtotal = Number(totalPrice) || 0;

    const shipping =
        items.length === 0 ||
        subtotal >= FREE_SHIPPING_THRESHOLD
            ? 0
            : STANDARD_SHIPPING;

    const estimatedTotal = subtotal + shipping;

    const remainingForFreeShipping = Math.max(
        0,
        FREE_SHIPPING_THRESHOLD - subtotal
    );

    const shippingProgress = Math.min(
        100,
        (subtotal / FREE_SHIPPING_THRESHOLD) * 100
    );

    const hasUnavailableItems = items.some(
        item =>
            !item.product ||
            item.available === false ||
            item.product.isActive === false ||
            item.product.stock < item.quantity
    );

    const busy = isUpdating || pendingItem !== null;

    // ====================================
    // FETCH CART ON OPEN
    // ====================================

    useEffect(() => {
        if (!isOpen) return;

        if (!isAuthenticated) {
            closeCart();
            return;
        }

        fetchCart();
    }, [
        isOpen,
        isAuthenticated,
        fetchCart,
        closeCart
    ]);

    // ====================================
    // KEYBOARD AND FOCUS MANAGEMENT
    // ====================================

    useEffect(() => {
        if (!isOpen) return;

        const previousFocus =
            document.activeElement;

        const previousOverflow =
            document.body.style.overflow;

        const appRoot =
            document.getElementById("root");

        const previousInert =
            appRoot?.inert ?? false;

        document.body.style.overflow = "hidden";

        if (appRoot) {
            appRoot.inert = true;
        }

        const focusFrame = requestAnimationFrame(
            () => closeButtonRef.current?.focus()
        );

        const handleKeyDown = event => {
            if (event.key === "Escape") {
                event.preventDefault();
                closeCart();
                return;
            }

            if (
                event.key !== "Tab" ||
                !drawerRef.current
            ) {
                return;
            }

            const elements = Array.from(
                drawerRef.current.querySelectorAll(
                    'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]'
                )
            ).filter(
                element =>
                    element.getClientRects().length > 0
            );

            if (!elements.length) {
                event.preventDefault();
                drawerRef.current.focus();
                return;
            }

            const first = elements[0];
            const last = elements[elements.length - 1];

            if (
                !drawerRef.current.contains(
                    document.activeElement
                )
            ) {
                event.preventDefault();
                first.focus();
                return;
            }

            if (
                event.shiftKey &&
                document.activeElement === first
            ) {
                event.preventDefault();
                last.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            cancelAnimationFrame(focusFrame);

            document.body.style.overflow =
                previousOverflow;

            if (appRoot) {
                appRoot.inert = previousInert;
            }

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus({
                    preventScroll: true
                });
            }
        };
    }, [isOpen, closeCart]);

    // ====================================
    // QUANTITY UPDATE
    // ====================================

    const handleQuantity = async (
        productId,
        quantity
    ) => {
        if (
            busy ||
            !productId ||
            quantity < 1 ||
            quantity > 99
        ) {
            return;
        }

        setPendingItem(productId);

        try {
            const result = await updateQuantity(
                productId,
                quantity
            );

            if (!result?.success) {
                toast.error(
                    result?.message ||
                    "Unable to update quantity"
                );
            } else if (result.needsRefresh) {
                toast(
                    "Quantity updated. Refresh your cart.",
                    { icon: "⚠️" }
                );
            }
        } catch {
            toast.error(
                "Unable to update quantity"
            );
        } finally {
            setPendingItem(null);
        }
    };

    // ====================================
    // REMOVE PRODUCT
    // ====================================

    const handleRemove = async productId => {
        if (busy || !productId) return;

        setPendingItem(productId);

        try {
            const result = await removeFromCart(
                productId
            );

            if (result?.success) {
                toast.success(
                    "Product removed from cart"
                );

                if (result.needsRefresh) {
                    toast(
                        "Please refresh your cart.",
                        { icon: "⚠️" }
                    );
                }
            } else {
                toast.error(
                    result?.message ||
                    "Unable to remove product"
                );
            }
        } catch {
            toast.error(
                "Unable to remove product"
            );
        } finally {
            setPendingItem(null);
        }
    };

    // ====================================
    // NAVIGATION
    // ====================================

    const handleContinueShopping = () => {
        closeCart();
        navigate("/shop");
    };

    const handleCheckout = () => {
        if (!isAuthenticated) {
            closeCart();

            navigate("/login", {
                state: { from: "/checkout" }
            });

            return;
        }

        if (
            !items.length ||
            busy ||
            isLoading ||
            error
        ) {
            return;
        }

        if (hasUnavailableItems) {
            toast.error(
                "Please remove or update unavailable items"
            );

            return;
        }

        closeCart();
        navigate("/checkout");
    };

    // ====================================
    // ANIMATION
    // ====================================

    const drawerVariants = {
        hidden: {
            x: reduceMotion ? 0 : "105%",
            opacity: reduceMotion ? 0 : 1
        },

        visible: {
            x: 0,
            opacity: 1,

            transition: reduceMotion
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 300,
                    damping: 32
                }
        },

        exit: {
            x: reduceMotion ? 0 : "105%",
            opacity: reduceMotion ? 0 : 1,

            transition: {
                duration: reduceMotion ? 0 : 0.25,
                ease: "easeInOut"
            }
        }
    };

    // ====================================
    // RENDER
    // ====================================

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="ar-cart-drawer-root"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.2
                    }}
                >
                    {/* Backdrop */}

                    <div
                        className="ar-cart-backdrop"
                        onClick={closeCart}
                        aria-hidden="true"
                    />

                    <motion.aside
                        ref={drawerRef}
                        className="ar-cart-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ar-cart-title"
                        tabIndex={-1}
                        variants={drawerVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        {/* Decorative Effects */}

                        <div
                            className="ar-cart-glow"
                            aria-hidden="true"
                        />

                        {/* Header */}

                        <div className="ar-cart-header">

                            <div className="ar-cart-heading">

                                <div className="ar-cart-heading-icon">
                                    <ShoppingBag size={24} />
                                </div>

                                <div>
                                    <h2 id="ar-cart-title">
                                        Shopping Cart
                                    </h2>

                                    <p aria-live="polite">
                                        {totalItems}
                                        {" "}
                                        {totalItems === 1
                                            ? "item"
                                            : "items"}
                                        {" "}in your bag
                                    </p>
                                </div>

                            </div>

                            <button
                                ref={closeButtonRef}
                                type="button"
                                className="ar-cart-close"
                                aria-label="Close shopping cart"
                                onClick={closeCart}
                            >
                                <X size={23} />
                            </button>

                        </div>

                        {/* Free Shipping Progress */}

                        {items.length > 0 && (
                            <div className="ar-cart-shipping-card">

                                <div className="ar-cart-shipping-message">

                                    {remainingForFreeShipping === 0 ? (
                                        <>
                                            <CheckCircle2
                                                size={20}
                                                className="ar-cart-shipping-success"
                                            />

                                            <span>
                                                You've unlocked
                                                {" "}
                                                <strong>
                                                    free shipping!
                                                </strong>
                                            </span>
                                        </>
                                    ) : (
                                        <>
                                            <Truck size={20} />

                                            <span>
                                                You're
                                                {" "}
                                                <strong>
                                                    {formatPrice(
                                                        remainingForFreeShipping
                                                    )}
                                                </strong>
                                                {" "}
                                                away from free shipping.
                                            </span>
                                        </>
                                    )}

                                </div>

                                <div
                                    className="ar-cart-shipping-track"
                                    role="progressbar"
                                    aria-label="Free shipping progress"
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={
                                        Math.round(shippingProgress)
                                    }
                                >
                                    <motion.div
                                        className="ar-cart-shipping-fill"
                                        initial={false}
                                        animate={{
                                            width: `${shippingProgress}%`
                                        }}
                                        transition={{
                                            duration:
                                                reduceMotion ? 0 : 0.5
                                        }}
                                    />
                                </div>

                            </div>
                        )}

                        {/* Scrollable Content */}

                        <div
                            className="ar-cart-content"
                            aria-busy={isLoading || busy}
                        >
                            {/* Error State */}

                            {error && (
                                <div
                                    className="ar-cart-error"
                                    role="alert"
                                >
                                    <AlertCircle size={20} />

                                    <p>{error}</p>

                                    <button
                                        type="button"
                                        disabled={busy || isLoading}
                                        onClick={() => fetchCart()}
                                        aria-label="Refresh cart"
                                    >
                                        <RefreshCw size={17} />
                                    </button>
                                </div>
                            )}

                            {/* Loading State */}

                            {isLoading &&
                                items.length === 0 && (
                                    <CartSkeleton count={3} />
                                )}

                            {/* Empty Cart */}

                            {!isLoading &&
                                !error &&
                                items.length === 0 && (
                                    <motion.div
                                        className="ar-cart-empty"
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
                                        <div className="ar-cart-empty-icon">
                                            <ShoppingCart size={55} />
                                        </div>

                                        <h3>
                                            Your cart is empty
                                        </h3>

                                        <p>
                                            Discover something
                                            extraordinary and add
                                            your favorite products
                                            to your shopping bag.
                                        </p>

                                        <button
                                            type="button"
                                            className="ar-cart-checkout"
                                            onClick={
                                                handleContinueShopping
                                            }
                                        >
                                            Explore Products

                                            <ArrowRight size={18} />
                                        </button>
                                    </motion.div>
                                )}

                            {/* Product List */}

                            <div className="ar-cart-items">

                                <AnimatePresence initial={false}>
                                    {items.map((item, index) => {
                                        const product = item.product;

                                        const productId =
                                            product?._id;

                                        const quantity =
                                            item.quantity;

                                        const stock = Number(
                                            product?.stock || 0
                                        );

                                        const available =
                                            Boolean(product) &&
                                            item.available !== false &&
                                            product.isActive !== false &&
                                            stock >= quantity;

                                        const maxQuantity =
                                            Math.min(stock, 99);

                                        const itemTotal =
                                            Number(item.subtotal) || 0;

                                        const updating =
                                            pendingItem === productId &&
                                            pendingItem !== null;

                                        return (
                                            <motion.article
                                                key={
                                                    productId ||
                                                    item._id ||
                                                    `unavailable-${index}`
                                                }
                                                layout={!reduceMotion}
                                                className={`ar-cart-item ${
                                                    !available
                                                        ? "ar-cart-item-unavailable"
                                                        : ""
                                                }`}
                                                initial={
                                                    reduceMotion
                                                        ? false
                                                        : {
                                                            opacity: 0,
                                                            x: 15
                                                        }
                                                }
                                                animate={{
                                                    opacity: 1,
                                                    x: 0
                                                }}
                                                exit={{
                                                    opacity: 0,
                                                    x: reduceMotion ? 0 : 30
                                                }}
                                                transition={{
                                                    duration:
                                                        reduceMotion
                                                            ? 0
                                                            : 0.2
                                                }}
                                            >
                                                <CartProductImage
                                                    key={
                                                        product?.images?.[0]?.url ||
                                                        productId ||
                                                        index
                                                    }
                                                    product={product}
                                                />

                                                <div className="ar-cart-item-info">

                                                    {productId &&
                                                        product?.isActive !== false ? (
                                                            <Link
                                                                to={`/product/${productId}`}
                                                                className="ar-cart-product-name"
                                                                onClick={closeCart}
                                                            >
                                                                {product.name}
                                                            </Link>
                                                        ) : (
                                                            <strong className="ar-cart-product-name">
                                                                {product?.name ||
                                                                    "Unavailable product"}
                                                            </strong>
                                                        )}

                                                    <span className="ar-cart-product-brand">
                                                        {product?.brand ||
                                                            "AR STORE"}
                                                    </span>

                                                    <div className="ar-cart-product-price">

                                                        <strong>
                                                            {formatPrice(
                                                                product?.price
                                                            )}
                                                        </strong>

                                                        {product?.originalPrice >
                                                            product?.price && (
                                                                <del>
                                                                    {formatPrice(
                                                                        product.originalPrice
                                                                    )}
                                                                </del>
                                                            )}

                                                    </div>

                                                    {!available && (
                                                        <span className="ar-cart-unavailable-label">
                                                            {stock > 0 &&
                                                                product?.isActive !== false
                                                                ? `Only ${stock} available`
                                                                : "Product unavailable"}
                                                        </span>
                                                    )}

                                                    {available &&
                                                        stock <= 5 && (
                                                            <span className="ar-cart-low-stock">
                                                                Only {stock} left
                                                            </span>
                                                        )}

                                                    <div className="ar-cart-item-actions">

                                                        <div className="ar-cart-quantity">

                                                            <button
                                                                type="button"
                                                                aria-label={`Decrease quantity of ${product?.name || "product"}`}
                                                                disabled={
                                                                    busy ||
                                                                    isLoading ||
                                                                    !productId ||
                                                                    quantity <= 1 ||
                                                                    product?.isActive === false ||
                                                                    stock === 0
                                                                }
                                                                onClick={() =>
                                                                    handleQuantity(
                                                                        productId,
                                                                        Math.min(
                                                                            quantity - 1,
                                                                            maxQuantity
                                                                        )
                                                                    )
                                                                }
                                                            >
                                                                <Minus size={15} />
                                                            </button>

                                                            <span aria-live="polite">
                                                                {updating ? (
                                                                    <Spinner size="small" />
                                                                ) : (
                                                                    quantity
                                                                )}
                                                            </span>

                                                            <button
                                                                type="button"
                                                                aria-label={`Increase quantity of ${product?.name || "product"}`}
                                                                disabled={
                                                                    busy ||
                                                                    isLoading ||
                                                                    !available ||
                                                                    quantity >= maxQuantity
                                                                }
                                                                onClick={() =>
                                                                    handleQuantity(
                                                                        productId,
                                                                        quantity + 1
                                                                    )
                                                                }
                                                            >
                                                                <Plus size={15} />
                                                            </button>

                                                        </div>

                                                        <button
                                                            type="button"
                                                            className="ar-cart-remove"
                                                            aria-label={`Remove ${product?.name || "product"}`}
                                                            disabled={
                                                                busy ||
                                                                isLoading ||
                                                                !productId
                                                            }
                                                            onClick={() =>
                                                                handleRemove(
                                                                    productId
                                                                )
                                                            }
                                                        >
                                                            <Trash2 size={17} />
                                                        </button>

                                                    </div>

                                                    <div className="ar-cart-item-total">
                                                        Item total:
                                                        {" "}
                                                        <strong>
                                                            {formatPrice(itemTotal)}
                                                        </strong>
                                                    </div>

                                                </div>

                                            </motion.article>
                                        );
                                    })}
                                </AnimatePresence>

                            </div>

                            {hasUnavailableItems && (
                                <div className="ar-cart-warning">
                                    <AlertCircle size={19} />

                                    <p>
                                        Some products are unavailable.
                                        Update or remove them before
                                        proceeding to checkout.
                                    </p>
                                </div>
                            )}

                        </div>

                        {/* Order Summary */}

                        {items.length > 0 && (
                            <div className="ar-cart-footer">

                                <div className="ar-cart-summary">

                                    <div className="ar-cart-summary-row">
                                        <span>Subtotal</span>

                                        <strong>
                                            {formatPrice(subtotal)}
                                        </strong>
                                    </div>

                                    <div className="ar-cart-summary-row">
                                        <span>Shipping</span>

                                        <strong
                                            className={
                                                shipping === 0
                                                    ? "ar-cart-free-shipping"
                                                    : ""
                                            }
                                        >
                                            {shipping === 0
                                                ? "FREE"
                                                : formatPrice(shipping)}
                                        </strong>
                                    </div>

                                    <div className="ar-cart-summary-divider" />

                                    <div className="ar-cart-total">
                                        <span>Estimated Total</span>

                                        <strong>
                                            {formatPrice(estimatedTotal)}
                                        </strong>
                                    </div>

                                </div>

                                <button
                                    type="button"
                                    className="ar-cart-checkout"
                                    disabled={
                                        busy ||
                                        isLoading ||
                                        hasUnavailableItems ||
                                        Boolean(error)
                                    }
                                    onClick={handleCheckout}
                                >
                                    <LockKeyhole size={18} />

                                    Proceed to Checkout

                                    <ArrowRight size={19} />
                                </button>

                                <Link
                                    to="/cart"
                                    className="ar-cart-view"
                                    onClick={closeCart}
                                >
                                    <ShoppingBag size={18} />

                                    View Shopping Cart
                                </Link>

                                <button
                                    type="button"
                                    className="ar-cart-continue"
                                    onClick={handleContinueShopping}
                                >
                                    <ArrowLeft size={15} />

                                    Continue Shopping
                                </button>

                            </div>
                        )}

                    </motion.aside>

                </motion.div>
            )}
        </AnimatePresence>,

        document.body
    );
};

export default CartDrawer;
