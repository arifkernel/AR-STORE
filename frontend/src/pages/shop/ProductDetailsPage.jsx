
import { useEffect, useState } from "react";

import {
    Link,
    useParams,
    useNavigate,
    useLocation
} from "react-router-dom";

import {
    motion,
    useReducedMotion
} from "framer-motion";

import {
    ChevronRight,
    ArrowLeft,
    Heart,
    ShoppingCart,
    Zap,
    Star,
    Plus,
    Minus,
    Package,
    Truck,
    ShieldCheck,
    CheckCircle2,
    AlertCircle,
    RefreshCw,
    Loader2
} from "lucide-react";

import toast from "react-hot-toast";

import {
    getProductById,
    getRelatedProducts
} from "../../services/productService";

import { getErrorMessage } from "../../services/api";

import useAuthStore from "../../store/authStore";
import useCartStore from "../../store/cartStore";
import useWishlistStore from "../../store/wishlistStore";

import ProductGrid from "../../components/product/ProductGrid";
import ProductReviews from "../../components/product/ProductReviews";

import {
    ProductDetailsSkeleton
} from "../../components/common/Loader";

import "./ProductDetailsPage.css";

// ========================================
// FORMAT PRICE
// ========================================

const formatPrice = value =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);

// ========================================
// PRODUCT DETAILS PAGE
// ========================================

const ProductDetailsPage = () => {

    const { id } = useParams();

    const navigate = useNavigate();

    const location = useLocation();

    const reduceMotion = useReducedMotion();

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
                item => item.product?._id === id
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
                item => item.product?._id === id
            )
    );

    // ====================================
    // LOCAL STATE
    // ====================================

    const [product, setProduct] = useState(null);

    const [relatedProducts, setRelatedProducts] =
        useState([]);

    const [isLoading, setIsLoading] =
        useState(true);

    const [isRelatedLoading, setIsRelatedLoading] =
        useState(false);

    const [error, setError] = useState(null);

    const [relatedError, setRelatedError] =
        useState(null);

    const [selectedImage, setSelectedImage] =
        useState(0);

    const [imageFailed, setImageFailed] =
        useState(false);

    const [quantity, setQuantity] = useState(1);

    const [activeTab, setActiveTab] =
        useState("description");

    const [pendingAction, setPendingAction] =
        useState(null);

    const [retryCount, setRetryCount] =
        useState(0);

    // ====================================
    // FETCH PRODUCT DETAILS
    // ====================================

    useEffect(() => {

        const controller = new AbortController();

        let isCurrent = true;

        const fetchProduct = async () => {

            setIsLoading(true);
            setError(null);
            setProduct(null);
            setRelatedProducts([]);
            setRelatedError(null);
            setIsRelatedLoading(false);
            setSelectedImage(0);
            setImageFailed(false);
            setQuantity(1);
            setActiveTab("description");

            try {

                const data = await getProductById(
                    id,
                    controller.signal
                );

                if (!isCurrent) return;

                if (!data?.product) {

                    throw new Error(
                        "Product not found."
                    );
                }

                setProduct(data.product);

                setIsLoading(false);

                setIsRelatedLoading(true);

                try {

                    const related =
                        await getRelatedProducts(
                            data.product.category,
                            id,
                            4,
                            controller.signal
                        );

                    if (!isCurrent) return;

                    setRelatedProducts(
                        Array.isArray(related)
                            ? related
                            : []
                    );

                } catch (err) {

                    if (!isCurrent) return;

                    setRelatedError(
                        getErrorMessage(err)
                    );

                } finally {

                    if (isCurrent) {

                        setIsRelatedLoading(false);
                    }
                }

            } catch (err) {

                if (!isCurrent) return;

                setError(getErrorMessage(err));

                setIsLoading(false);
            }
        };

        fetchProduct();

        return () => {

            isCurrent = false;

            controller.abort();
        };

    }, [id, retryCount]);

    // ====================================
    // PRODUCT INFORMATION
    // ====================================

    const images = Array.isArray(product?.images)
        ? product.images
        : [];

    const price = Number(product?.price) || 0;

    const originalPrice =
        Number(product?.originalPrice) || 0;

    const stock = Math.max(
        0,
        Number(product?.stock) || 0
    );

    const rating = Math.min(
        5,
        Math.max(0, Number(product?.rating) || 0)
    );

    const reviewCount =
        Number(product?.numReviews) || 0;

    const isAvailable =
        Boolean(product) &&
        product.isActive !== false &&
        stock > 0;

    const maxQuantity = Math.max(
        0,
        Math.min(stock, 99) - cartQuantity
    );

    const discount =
        originalPrice > price
            ? Math.round(
                ((originalPrice - price) /
                    originalPrice) * 100
            )
            : 0;

    const specifications = Object.entries(
        product?.specifications || {}
    );

    const currentImage =
        images[selectedImage]?.url;

    const isCurrentProduct =
        product?._id === id;

    // ====================================
    // AUTHENTICATION CHECK
    // ====================================

    const requireAuthentication = () => {

        if (isAuthenticated) return true;

        toast.error(
            "Please sign in to continue."
        );

        navigate("/login", {
            state: {
                from:
                    location.pathname +
                    location.search
            }
        });

        return false;
    };

    // ====================================
    // QUANTITY CONTROL
    // ====================================

    useEffect(() => {

        setQuantity(previous =>
            Math.max(
                1,
                Math.min(
                    previous,
                    maxQuantity || 1
                )
            )
        );

    }, [maxQuantity]);

    const increaseQuantity = () => {

        setQuantity(previous =>
            Math.min(
                previous + 1,
                maxQuantity || 1
            )
        );
    };

    const decreaseQuantity = () => {

        setQuantity(previous =>
            Math.max(1, previous - 1)
        );
    };

    // ====================================
    // ADD TO CART
    // ====================================

    const handleAddToCart = async () => {

        if (
            !isAvailable ||
            maxQuantity < quantity ||
            pendingAction ||
            isCartUpdating
        ) return;

        if (!requireAuthentication()) return;

        setPendingAction("cart");

        try {

            const result = await addToCart(
                id,
                quantity
            );

            if (result.success) {

                toast.success(
                    "Product added to your cart."
                );

                if (result.needsRefresh) {

                    toast(
                        "Please refresh your cart."
                    );
                }

            } else {

                toast.error(
                    result.message ||
                    "Unable to add product."
                );
            }

        } catch (err) {

            toast.error(getErrorMessage(err));

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // BUY NOW
    // ====================================

    const handleBuyNow = async () => {

        if (
            !isAvailable ||
            pendingAction ||
            isCartUpdating
        ) return;

        if (!requireAuthentication()) return;

        if (cartQuantity > stock) {

            toast.error(
                "Please update your cart quantity."
            );

            navigate("/cart");

            return;
        }

        if (
            cartQuantity === 0 &&
            quantity > maxQuantity
        ) return;

        setPendingAction("buy");

        try {

            if (cartQuantity === 0) {

                const result = await addToCart(
                    id,
                    quantity
                );

                if (!result.success) {

                    toast.error(
                        result.message ||
                        "Unable to continue."
                    );

                    return;
                }

                if (result.needsRefresh) {

                    navigate("/cart");

                    return;
                }
            }

            navigate("/checkout");

        } catch (err) {

            toast.error(getErrorMessage(err));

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

            const result =
                await toggleWishlist(id);

            if (result.success) {

                toast.success(
                    isWishlisted
                        ? "Removed from wishlist."
                        : "Added to your wishlist."
                );

                if (result.needsRefresh) {

                    toast(
                        "Please refresh your wishlist."
                    );
                }

            } else {

                toast.error(
                    result.message ||
                    "Unable to update wishlist."
                );
            }

        } catch (err) {

            toast.error(getErrorMessage(err));

        } finally {

            setPendingAction(null);
        }
    };

    // ====================================
    // LOADING STATE
    // ====================================

    if (
        isLoading ||
        (!error && !isCurrentProduct)
    ) {

        return (
            <div className="ar-product-details-page">

                <div className="container">

                    <ProductDetailsSkeleton />

                </div>

            </div>
        );
    }

    // ====================================
    // ERROR STATE
    // ====================================

    if (error || !product) {

        return (
            <div className="ar-product-details-page">

                <div className="container">

                    <div className="ar-details-error">

                        <AlertCircle size={60} />

                        <h2>Unable to Load Product</h2>

                        <p>
                            {error || "Product not found."}
                        </p>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() =>
                                setRetryCount(
                                    previous => previous + 1
                                )
                            }
                        >

                            <RefreshCw size={18} />

                            Try Again

                        </button>

                        <Link
                            to="/shop#products"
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
    // PRODUCT DETAILS RENDER
    // ====================================

    return (
        <div className="ar-product-details-page">

            <div className="container">

                {/* BREADCRUMB */}

                <nav
                    className="ar-details-breadcrumb"
                    aria-label="Breadcrumb"
                >

                    <Link to="/">Home</Link>

                    <ChevronRight size={14} />

                    <Link to="/shop">Shop</Link>

                    <ChevronRight size={14} />

                    <Link
                        to={`/shop?category=${encodeURIComponent(
                            product.category
                        )}`}
                    >

                        {product.category}

                    </Link>

                    <ChevronRight size={14} />

                    <span aria-current="page">
                        {product.name}
                    </span>

                </nav>

                {/* MAIN PRODUCT SECTION */}

                <motion.div
                    className="ar-details-main"
                    initial={
                        reduceMotion
                            ? false
                            : { opacity: 0, y: 20 }
                    }
                    animate={{
                        opacity: 1,
                        y: 0
                    }}
                    transition={{ duration: 0.4 }}
                >

                    {/* PRODUCT IMAGE GALLERY */}

                    <div className="ar-details-gallery">

                        <div className="ar-details-main-image">

                            <div className="ar-details-image-glow" />

                            <div className="ar-details-image-badges">

                                {discount > 0 && (

                                    <span className="ar-details-discount">

                                        -{discount}%

                                    </span>

                                )}

                                {product.isFeatured && (

                                    <span className="ar-details-featured">

                                        <Zap size={13} />

                                        Featured

                                    </span>

                                )}

                            </div>

                            <button
                                type="button"
                                className={`ar-details-wishlist ${
                                    isWishlisted ? "active" : ""
                                }`}
                                onClick={handleWishlist}
                                disabled={
                                    Boolean(pendingAction) ||
                                    isWishlistUpdating
                                }
                                aria-label={
                                    isWishlisted
                                        ? "Remove from wishlist"
                                        : "Add to wishlist"
                                }
                                aria-pressed={isWishlisted}
                            >

                                {pendingAction === "wishlist" ? (

                                    <Loader2
                                        size={22}
                                        className="ar-details-spinner"
                                    />

                                ) : (

                                    <Heart
                                        size={22}
                                        fill={
                                            isWishlisted
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />

                                )}

                            </button>

                            {currentImage && !imageFailed ? (

                                <img
                                    src={currentImage}
                                    alt={product.name}
                                    onError={() =>
                                        setImageFailed(true)
                                    }
                                />

                            ) : (

                                <div className="ar-details-image-fallback">

                                    <Package
                                        size={100}
                                        strokeWidth={1}
                                    />

                                    <span>
                                        Image unavailable
                                    </span>

                                </div>

                            )}

                        </div>

                        {/* IMAGE THUMBNAILS */}

                        {images.length > 1 && (

                            <div className="ar-details-thumbnails">

                                {images.map((image, index) => (

                                    <button
                                        type="button"
                                        key={`${image.publicId}-${index}`}
                                        className={`ar-details-thumbnail ${
                                            selectedImage === index
                                                ? "active"
                                                : ""
                                        }`}
                                        onClick={() => {

                                            setSelectedImage(index);

                                            setImageFailed(false);
                                        }}
                                        aria-label={`View product image ${index + 1}`}
                                        aria-pressed={
                                            selectedImage === index
                                        }
                                    >

                                        <img
                                            src={image.url}
                                            alt={`${product.name} ${index + 1}`}
                                            loading="lazy"
                                        />

                                    </button>

                                ))}

                            </div>

                        )}

                    </div>

                    {/* PRODUCT INFORMATION */}

                    <div className="ar-details-information">

                        <div className="ar-details-brand">

                            {product.brand}

                            <span>•</span>

                            {product.category}

                        </div>

                        <h1>{product.name}</h1>

                        {/* PRODUCT RATINGS */}

                        <div className="ar-details-rating">

                            <div
                                className="ar-details-stars"
                                aria-label={`${rating} out of 5 stars`}
                            >

                                {[1, 2, 3, 4, 5].map(star => (

                                    <Star
                                        key={star}
                                        size={18}
                                        fill={
                                            star <= Math.round(rating)
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />

                                ))}

                            </div>

                            <span>

                                {reviewCount > 0
                                    ? `${rating.toFixed(1)} (${reviewCount} reviews)`
                                    : "No reviews yet"}

                            </span>

                        </div>

                        {/* PRICE */}

                        <div className="ar-details-price-section">

                            <div className="ar-details-prices">

                                <span className="ar-details-price">

                                    {formatPrice(price)}

                                </span>

                                {originalPrice > price && (

                                    <del>

                                        {formatPrice(originalPrice)}

                                    </del>

                                )}

                            </div>

                            {discount > 0 && (

                                <div className="ar-details-savings">

                                    You save{" "}

                                    {formatPrice(
                                        originalPrice - price
                                    )}

                                    {" "}({discount}% OFF)

                                </div>

                            )}

                        </div>

                        {/* SHORT DESCRIPTION */}

                        <p className="ar-details-short-description">

                            {product.description?.length > 220
                                ? `${product.description.slice(0, 220)}...`
                                : product.description}

                        </p>

                        {/* STOCK STATUS */}

                        <div
                            className={`ar-details-stock ${
                                !isAvailable
                                    ? "unavailable"
                                    : stock <= 5
                                        ? "low-stock"
                                        : "available"
                            }`}
                        >

                            {isAvailable ? (

                                <CheckCircle2 size={18} />

                            ) : (

                                <AlertCircle size={18} />

                            )}

                            {isAvailable
                                ? stock <= 5
                                    ? `Only ${stock} left in stock`
                                    : "In Stock"
                                : "Out of Stock"}

                        </div>

                        {/* QUANTITY SELECTOR */}

                        <div className="ar-details-quantity-section">

                            <span>Quantity</span>

                            <div className="ar-details-quantity">

                                <button
                                    type="button"
                                    onClick={decreaseQuantity}
                                    disabled={
                                        quantity <= 1 ||
                                        Boolean(pendingAction)
                                    }
                                    aria-label="Decrease quantity"
                                >

                                    <Minus size={18} />

                                </button>

                                <span aria-live="polite">

                                    {quantity}

                                </span>

                                <button
                                    type="button"
                                    onClick={increaseQuantity}
                                    disabled={
                                        quantity >= maxQuantity ||
                                        Boolean(pendingAction)
                                    }
                                    aria-label="Increase quantity"
                                >

                                    <Plus size={18} />

                                </button>

                            </div>

                            {cartQuantity > 0 && (

                                <span className="ar-details-in-cart">

                                    {cartQuantity} already in cart

                                </span>

                            )}

                        </div>

                        {/* PURCHASE BUTTONS */}

                        <div className="ar-details-actions">

                            <button
                                type="button"
                                className="ar-details-add-cart"
                                onClick={handleAddToCart}
                                disabled={
                                    !isAvailable ||
                                    quantity > maxQuantity ||
                                    Boolean(pendingAction) ||
                                    isCartUpdating
                                }
                            >

                                {pendingAction === "cart" ? (

                                    <Loader2
                                        size={21}
                                        className="ar-details-spinner"
                                    />

                                ) : (

                                    <ShoppingCart size={21} />

                                )}

                                {pendingAction === "cart"
                                    ? "Adding..."
                                    : "Add to Cart"}

                            </button>

                            <button
                                type="button"
                                className="ar-details-buy-now"
                                onClick={handleBuyNow}
                                disabled={
                                    !isAvailable ||
                                    Boolean(pendingAction) ||
                                    isCartUpdating
                                }
                            >

                                {pendingAction === "buy" ? (

                                    <Loader2
                                        size={21}
                                        className="ar-details-spinner"
                                    />

                                ) : (

                                    <Zap size={21} />

                                )}

                                {pendingAction === "buy"
                                    ? "Please wait..."
                                    : "Buy Now"}

                            </button>

                        </div>

                        {/* SHOPPING INFORMATION */}

                        <div className="ar-details-benefits">

                            <div className="ar-details-benefit">

                                <Truck size={24} />

                                <div>

                                    <strong>Free Shipping</strong>

                                    <span>
                                        On orders of ₹999 or more
                                    </span>

                                </div>

                            </div>

                            <div className="ar-details-benefit">

                                <ShieldCheck size={24} />

                                <div>

                                    <strong>Protected Account</strong>

                                    <span>
                                        Sign in to place orders
                                    </span>

                                </div>

                            </div>

                            <div className="ar-details-benefit">

                                <Package size={24} />

                                <div>

                                    <strong>Order Tracking</strong>

                                    <span>
                                        View your order status
                                    </span>

                                </div>

                            </div>

                        </div>

                    </div>

                </motion.div>

                {/* PRODUCT INFORMATION TABS */}

                <section className="ar-details-tabs-section">

                    <div
                        className="ar-details-tabs"
                        aria-label="Product information"
                    >

                        {[
                            {
                                id: "description",
                                label: "Description"
                            },
                            {
                                id: "specifications",
                                label: "Specifications"
                            },
                            {
                                id: "reviews",
                                label: `Reviews (${reviewCount})`
                            }
                        ].map(tab => (

                            <button
                                type="button"
                                key={tab.id}
                                className={
                                    activeTab === tab.id
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveTab(tab.id)
                                }
                                aria-pressed={
                                    activeTab === tab.id
                                }
                            >

                                {tab.label}

                            </button>

                        ))}

                    </div>

                    <div className="ar-details-tab-content">

                        {activeTab === "description" && (

                            <div className="ar-details-description">

                                <h2>About This Product</h2>

                                <p>{product.description}</p>

                            </div>

                        )}

                        {activeTab === "specifications" && (

                            <div className="ar-details-specifications">

                                <h2>Technical Specifications</h2>

                                {specifications.length > 0 ? (

                                    <div className="ar-details-spec-table">

                                        {specifications.map(
                                            ([key, value]) => (

                                                <div
                                                    className="ar-details-spec-row"
                                                    key={key}
                                                >

                                                    <span>{key}</span>

                                                    <strong>
                                                        {String(value)}
                                                    </strong>

                                                </div>

                                            )
                                        )}

                                    </div>

                                ) : (

                                    <p>
                                        No additional specifications
                                        available.
                                    </p>

                                )}

                            </div>

                        )}

                        {activeTab === "reviews" && (

                            <ProductReviews
                                productId={product._id}
                                onRatingUpdate={({ rating, numReviews }) => {
                                    setProduct(previous =>
                                        previous?._id === id
                                            ? { ...previous, rating, numReviews }
                                            : previous
                                    );
                                }}
                            />

                        )}

                    </div>

                </section>

                {/* RELATED PRODUCTS */}

                <section className="ar-details-related">

                    <div className="ar-details-related-header">

                        <div>

                            <span className="ar-details-related-label">

                                YOU MAY ALSO LIKE

                            </span>

                            <h2>

                                Related{" "}

                                <span className="gradient-text">

                                    Products

                                </span>

                            </h2>

                        </div>

                        <Link
                            to={`/shop?category=${encodeURIComponent(
                                product.category
                            )}`}
                            className="btn btn-outline"
                        >

                            View Collection

                            <ChevronRight size={17} />

                        </Link>

                    </div>

                    {isRelatedLoading ||
                    relatedError ||
                    relatedProducts.length > 0 ? (

                        <ProductGrid
                            products={relatedProducts}
                            isLoading={isRelatedLoading}
                            error={relatedError}
                            skeletonCount={4}
                            onRetry={() =>
                                setRetryCount(
                                    previous => previous + 1
                                )
                            }
                        />

                    ) : (

                        <p className="ar-details-related-empty">

                            No related products available yet.

                        </p>

                    )}

                </section>

            </div>

        </div>
    );
};

export default ProductDetailsPage;
