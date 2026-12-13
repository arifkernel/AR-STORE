
import { useState } from "react";

import { motion, useReducedMotion } from "framer-motion";

import { Link, useNavigate, useLocation } from "react-router-dom";

import {
    Heart,
    ShoppingCart,
    Zap,
    Star,
    Package,
    Check,
    Loader2,
    ArrowUpRight
} from "lucide-react";

import toast from "react-hot-toast";

import useAuthStore from "../../store/authStore";
import useCartStore from "../../store/cartStore";
import useWishlistStore from "../../store/wishlistStore";

import "./ProductCard.css";

// ========================================
// CURRENCY FORMATTER
// ========================================

const formatPrice = price =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(price);

// ========================================
// PRODUCT CARD
// ========================================

const ProductCard = ({ product, index = 0 }) => {

    const navigate = useNavigate();
    const location = useLocation();
    const reduceMotion = useReducedMotion();

    const [imageFailed, setImageFailed] =
        useState(false);

    const [pendingAction, setPendingAction] =
        useState(null);

    // ====================================
    // GLOBAL STORES
    // ====================================

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const addToCart = useCartStore(
        state => state.addToCart
    );

    const isCartUpdating = useCartStore(
        state => state.isUpdating
    );

    const cartQuantity = useCartStore(
        state =>
            state.items.find(
                item => item.product?._id === product._id
            )?.quantity || 0
    );

    const toggleWishlist = useWishlistStore(
        state => state.toggleWishlist
    );

    const isWishlistUpdating = useWishlistStore(
        state => state.isUpdating
    );

    const isWishlisted = useWishlistStore(
        state =>
            state.items.some(
                item => item.product?._id === product._id
            )
    );

    // ====================================
    // PRODUCT INFORMATION
    // ====================================

    const productId = product._id;

    const price = Number(product.price) || 0;

    const originalPrice =
        Number(product.originalPrice) || 0;

    const stock = Number(product.stock) || 0;

    const rating = Math.min(
        5,
        Math.max(0, Number(product.rating) || 0)
    );

    const reviewCount =
        Number(product.numReviews) || 0;

    const image = product.images?.[0]?.url;

    const isAvailable =
        stock > 0 && product.isActive !== false;

    const hasDiscount = originalPrice > price;

    const discount = hasDiscount
        ? Math.round(
            ((originalPrice - price) / originalPrice) * 100
        )
        : 0;

    const canAddMore =
        cartQuantity < Math.min(stock, 99);

    const productLink = `/product/${productId}`;

    // ====================================
    // AUTHENTICATION CHECK
    // ====================================

    const requireAuthentication = () => {

        if (isAuthenticated) return true;

        toast.error("Please sign in to continue");

        navigate("/login", {
            state: {
                from: location.pathname + location.search
            }
        });

        return false;
    };

    // ====================================
    // ADD TO CART
    // ====================================

    const handleAddToCart = async () => {

        if (
            pendingAction ||
            isCartUpdating ||
            !isAvailable
        ) return;

        if (!requireAuthentication()) return;

        if (!canAddMore) {
            toast.error("Maximum available quantity reached");
            return;
        }

        setPendingAction("cart");

        try {

            const result = await addToCart(productId, 1);

            if (result.success) {

                toast.success(
                    result.message || "Added to cart"
                );

                if (result.needsRefresh) {
                    toast.error(
                        "Please refresh your cart to view the latest items"
                    );
                }

            } else {

                toast.error(
                    result.message || "Unable to add product"
                );
            }

        } catch {

            toast.error("Something went wrong");

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // BUY NOW
    // ====================================

    const handleBuyNow = async () => {

        if (
            pendingAction ||
            isCartUpdating ||
            !isAvailable
        ) return;

        if (!requireAuthentication()) return;

        setPendingAction("buy");

        try {

            if (cartQuantity === 0) {

                const result = await addToCart(productId, 1);

                if (!result.success) {

                    toast.error(
                        result.message || "Unable to continue"
                    );

                    return;
                }

                if (result.needsRefresh) {

                    toast.error(
                        "Please review your cart before checkout"
                    );

                    navigate("/cart");
                    return;
                }
            }

            navigate("/checkout");

        } catch {

            toast.error("Unable to proceed to checkout");

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // WISHLIST
    // ====================================

    const handleWishlist = async () => {

        if (
            pendingAction ||
            isWishlistUpdating
        ) return;

        if (!requireAuthentication()) return;

        setPendingAction("wishlist");

        try {

            const result = await toggleWishlist(productId);

            if (result.success) {

                toast.success(
                    result.message ||
                    (
                        isWishlisted
                            ? "Removed from wishlist"
                            : "Added to wishlist"
                    )
                );

                if (result.needsRefresh) {
                    toast.error(
                        "Please refresh your wishlist"
                    );
                }

            } else {

                toast.error(
                    result.message || "Unable to update wishlist"
                );
            }

        } catch {

            toast.error("Something went wrong");

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // PRODUCT CARD RENDER
    // ====================================

    return (
        <motion.article
            className="ar-product-card"
            initial={
                reduceMotion
                    ? false
                    : { opacity: 0, y: 20 }
            }
            animate={{
                opacity: 1,
                y: 0
            }}
            transition={{
                duration: reduceMotion ? 0 : 0.4,
                delay: reduceMotion
                    ? 0
                    : Math.min(index * 0.05, 0.3)
            }}
        >

            {/* PRODUCT IMAGE */}

            <div className="ar-product-image-wrapper">

                <div className="ar-product-image-glow" />

                <Link
                    to={productLink}
                    className="ar-product-image-link"
                    aria-label={`View ${product.name}`}
                >

                    {image && !imageFailed ? (

                        <img
                            src={image}
                            alt={product.name}
                            className="ar-product-image"
                            loading="lazy"
                            draggable={false}
                            onError={() =>
                                setImageFailed(true)
                            }
                        />

                    ) : (

                        <div className="ar-product-image-fallback">

                            <Package size={65} strokeWidth={1} />

                            <span>No image available</span>

                        </div>

                    )}

                </Link>

                {/* PRODUCT BADGES */}

                <div className="ar-product-badges">

                    {discount > 0 && (
                        <span className="ar-product-discount">
                            {discount}% OFF
                        </span>
                    )}

                    {product.isFeatured && (
                        <span className="ar-product-featured">
                            <Zap size={11} />
                            Featured
                        </span>
                    )}

                </div>

                {/* WISHLIST BUTTON */}

                <button
                    type="button"
                    className={`ar-product-wishlist ${
                        isWishlisted ? "active" : ""
                    }`}
                    aria-label={
                        isWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                    }
                    aria-pressed={isWishlisted}
                    disabled={
                        isWishlistUpdating ||
                        Boolean(pendingAction)
                    }
                    onClick={handleWishlist}
                >

                    {pendingAction === "wishlist" ? (

                        <Loader2
                            size={19}
                            className="ar-product-spinner"
                        />

                    ) : (

                        <Heart
                            size={19}
                            fill={
                                isWishlisted
                                    ? "currentColor"
                                    : "none"
                            }
                        />

                    )}

                </button>

                {/* QUICK VIEW LINK */}

                <Link
                    to={productLink}
                    className="ar-product-quick-view"
                >
                    View Details

                    <ArrowUpRight size={15} />
                </Link>

            </div>

            {/* PRODUCT CONTENT */}

            <div className="ar-product-content">

                <div className="ar-product-meta">

                    <span className="ar-product-brand">
                        {product.brand || "AR STORE"}
                    </span>

                    <span className="ar-product-category">
                        {product.category}
                    </span>

                </div>

                {/* PRODUCT NAME */}

                <Link
                    to={productLink}
                    className="ar-product-name"
                >
                    <h3>{product.name}</h3>
                </Link>

                {/* PRODUCT RATING */}

                <div className="ar-product-rating">

                    <div
                        className="ar-product-stars"
                        aria-label={
                            `${rating.toFixed(1)} out of 5 stars`
                        }
                    >

                        {Array.from(
                            { length: 5 },
                            (_, starIndex) => (

                                <Star
                                    key={starIndex}
                                    size={14}
                                    fill={
                                        starIndex + 1 <= rating
                                            ? "currentColor"
                                            : "none"
                                    }
                                    className={
                                        starIndex + 1 <= rating
                                            ? "filled"
                                            : "empty"
                                    }
                                />

                            )
                        )}

                    </div>

                    {reviewCount > 0 ? (

                        <>
                            <span className="ar-product-rating-value">
                                {rating.toFixed(1)}
                            </span>

                            <span className="ar-product-review-count">
                                ({reviewCount.toLocaleString("en-IN")})
                            </span>
                        </>

                    ) : (

                        <span className="ar-product-review-count">
                            No reviews yet
                        </span>

                    )}

                </div>

                {/* PRODUCT PRICE */}

                <div className="ar-product-pricing">

                    <span className="ar-product-price">
                        {formatPrice(price)}
                    </span>

                    {hasDiscount && (

                        <span className="ar-product-original-price">
                            {formatPrice(originalPrice)}
                        </span>

                    )}

                </div>

                {hasDiscount && (

                    <div className="ar-product-savings">

                        You save {formatPrice(originalPrice - price)}

                    </div>

                )}

                {/* STOCK INFORMATION */}

                <div
                    className={`ar-product-stock ${
                        !isAvailable
                            ? "out-of-stock"
                            : stock <= 5
                                ? "low-stock"
                                : "in-stock"
                    }`}
                >

                    <span className="ar-product-stock-dot" />

                    {!isAvailable
                        ? "Out of Stock"
                        : stock <= 5
                            ? `Only ${stock} left in stock`
                            : "In Stock"
                    }

                </div>

                {/* PRODUCT ACTIONS */}

                <div className="ar-product-actions">

                    <button
                        type="button"
                        className="ar-product-cart-button"
                        disabled={
                            !isAvailable ||
                            !canAddMore ||
                            isCartUpdating ||
                            Boolean(pendingAction)
                        }
                        onClick={handleAddToCart}
                    >

                        {pendingAction === "cart" ? (

                            <Loader2
                                size={17}
                                className="ar-product-spinner"
                            />

                        ) : cartQuantity > 0 ? (

                            <Check size={17} />

                        ) : (

                            <ShoppingCart size={17} />

                        )}

                        {pendingAction === "cart"
                            ? "Adding..."
                            : !isAvailable
                                ? "Unavailable"
                                : !canAddMore
                                    ? "Quantity Limit"
                                    : cartQuantity > 0
                                        ? "Add More"
                                        : "Add to Cart"
                        }

                    </button>

                    <button
                        type="button"
                        className="ar-product-buy-button"
                        disabled={
                            !isAvailable ||
                            isCartUpdating ||
                            Boolean(pendingAction)
                        }
                        onClick={handleBuyNow}
                    >

                        {pendingAction === "buy" ? (

                            <Loader2
                                size={17}
                                className="ar-product-spinner"
                            />

                        ) : (

                            <Zap size={17} />

                        )}

                        {pendingAction === "buy"
                            ? "Processing..."
                            : "Buy Now"
                        }

                    </button>

                </div>

            </div>

        </motion.article>
    );
};

export default ProductCard;
