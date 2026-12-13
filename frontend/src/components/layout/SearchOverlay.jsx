
import {
    useState,
    useEffect,
    useRef
} from "react";

import { createPortal } from "react-dom";

import { useNavigate } from "react-router-dom";

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import {
    Search,
    X,
    ArrowRight,
    ArrowUpRight,
    TrendingUp,
    Package,
    Sparkles,
    AlertCircle,
    CornerDownLeft,
    ArrowUp,
    ArrowDown
} from "lucide-react";

import api, {
    getErrorMessage
} from "../../services/api";

import useUIStore from "../../store/uiStore";

import {
    Spinner,
    Skeleton
} from "../common/Loader";

import "./SearchOverlay.css";

// ========================================
// POPULAR SEARCH SUGGESTIONS
// ========================================

const popularSearches = [
    "Headphones",
    "Smartphones",
    "Gaming",
    "Laptop",
    "Smartwatch",
    "Fashion",
    "Accessories"
];

// ========================================
// CURRENCY FORMATTER
// ========================================

const formatPrice = price => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(price);
};

// ========================================
// PRODUCT IMAGE COMPONENT
// ========================================

const ProductImage = ({ product }) => {
    const imageUrl = product.images?.[0]?.url;

    const [imageFailed, setImageFailed] =
        useState(false);

    return (
        <div className="ar-search-product-image">
            {imageUrl && !imageFailed ? (
                <img
                    src={imageUrl}
                    alt=""
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <Package size={25} />
            )}
        </div>
    );
};

// ========================================
// SEARCH SKELETON
// ========================================

const SearchSkeleton = () => {
    return (
        <div
            className="ar-search-skeleton-list"
            role="status"
            aria-label="Searching products"
        >
            {Array.from(
                { length: 4 },
                (_, index) => (
                    <div
                        key={index}
                        className="ar-search-skeleton-item"
                        aria-hidden="true"
                    >
                        <Skeleton
                            width="64px"
                            height="64px"
                            radius="12px"
                        />

                        <div className="ar-search-skeleton-info">
                            <Skeleton
                                width="80%"
                                height="16px"
                            />

                            <Skeleton
                                width="40%"
                                height="11px"
                            />

                            <Skeleton
                                width="30%"
                                height="15px"
                            />
                        </div>
                    </div>
                )
            )}
        </div>
    );
};

// ========================================
// SEARCH OVERLAY COMPONENT
// ========================================

const SearchOverlay = () => {
    const navigate = useNavigate();

    const reduceMotion = useReducedMotion();

    const inputRef = useRef(null);
    const dialogRef = useRef(null);
    const resultsRef = useRef(null);

    // ====================================
    // GLOBAL UI STATE
    // ====================================

    const isOpen = useUIStore(
        state => state.isSearchOpen
    );

    const closeSearch = useUIStore(
        state => state.closeSearch
    );

    const searchQuery = useUIStore(
        state => state.searchQuery
    );

    const setSearchQuery = useUIStore(
        state => state.setSearchQuery
    );

    const clearSearch = useUIStore(
        state => state.clearSearch
    );

    // ====================================
    // LOCAL SEARCH STATE
    // ====================================

    const [products, setProducts] =
        useState([]);

    const [totalResults, setTotalResults] =
        useState(0);

    const [isLoading, setIsLoading] =
        useState(false);

    const [error, setError] =
        useState("");

    const [activeIndex, setActiveIndex] =
        useState(-1);

    const [completedQuery, setCompletedQuery] =
        useState("");

    const [retryCount, setRetryCount] =
        useState(0);

    const trimmedQuery = searchQuery.trim();

    const hasQuery = trimmedQuery.length >= 2;

    const isPending =
        hasQuery &&
        (
            isLoading ||
            completedQuery !== trimmedQuery
        );

    const visibleProducts =
        hasQuery && !isPending && !error
            ? products
            : [];

    // ====================================
    // FOCUS MANAGEMENT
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

        const focusFrame = requestAnimationFrame(() => {
            inputRef.current?.focus();
        });

        const handleKeyDown = event => {
            if (event.key === "Escape") {
                event.preventDefault();
                closeSearch();
                return;
            }

            if (
                event.key !== "Tab" ||
                !dialogRef.current
            ) {
                return;
            }

            const focusable = Array.from(
                dialogRef.current.querySelectorAll(
                    'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]'
                )
            ).filter(element =>
                element.getClientRects().length > 0
            );

            if (!focusable.length) {
                event.preventDefault();
                dialogRef.current.focus();
                return;
            }

            const first = focusable[0];

            const last =
                focusable[focusable.length - 1];

            if (
                !dialogRef.current.contains(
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
    }, [isOpen, closeSearch]);

    // ====================================
    // DEBOUNCED PRODUCT SEARCH
    // ====================================

    useEffect(() => {
        if (!isOpen) return;

        setActiveIndex(-1);
        setError("");
        setProducts([]);
        setTotalResults(0);
        setCompletedQuery("");

        if (trimmedQuery.length < 2) {
            setIsLoading(false);
            return;
        }

        setIsLoading(true);

        const controller = new AbortController();

        let isCurrent = true;

        const searchTimer = setTimeout(
            async () => {
                try {
                    const { data } = await api.get(
                        "/products",
                        {
                            params: {
                                search: trimmedQuery,
                                page: 1,
                                limit: 6,
                                sort: "newest"
                            },
                            signal: controller.signal
                        }
                    );

                    if (!isCurrent) return;

                    const results =
                        Array.isArray(data.products)
                            ? data.products
                            : [];

                    setProducts(results);

                    setTotalResults(
                        Number(data.totalProducts) ||
                        results.length
                    );

                } catch (error) {
                    if (
                        !isCurrent ||
                        controller.signal.aborted ||
                        error.code === "ERR_CANCELED"
                    ) {
                        return;
                    }

                    setProducts([]);
                    setTotalResults(0);

                    setError(
                        getErrorMessage(error)
                    );

                } finally {
                    if (isCurrent) {
                        setCompletedQuery(
                            trimmedQuery
                        );

                        setIsLoading(false);
                    }
                }
            },
            350
        );

        return () => {
            isCurrent = false;

            clearTimeout(searchTimer);

            controller.abort();
        };
    }, [
        isOpen,
        trimmedQuery,
        retryCount
    ]);

    // ====================================
    // SCROLL TO KEYBOARD SELECTION
    // ====================================

    useEffect(() => {
        if (activeIndex < 0) return;

        const selected =
            resultsRef.current?.querySelector(
                `[data-result-index="${activeIndex}"]`
            );

        selected?.scrollIntoView({
            block: "nearest",
            behavior: "auto"
        });
    }, [activeIndex]);

    // ====================================
    // SEARCH NAVIGATION
    // ====================================

    const handleViewAll = () => {
        if (!trimmedQuery) return;

        closeSearch();

        navigate(
            `/shop?search=${encodeURIComponent(trimmedQuery)}`
        );
    };

    const handleProductClick = productId => {
        if (!productId) return;

        closeSearch();

        navigate(`/product/${productId}`);
    };

    // ====================================
    // POPULAR SEARCH HANDLER
    // ====================================

    const handlePopularSearch = query => {
        setSearchQuery(query);

        inputRef.current?.focus();
    };

    // ====================================
    // KEYBOARD NAVIGATION
    // ====================================

    const handleInputKeyDown = event => {
        if (
            event.nativeEvent?.isComposing
        ) {
            return;
        }

        if (event.key === "ArrowDown") {
            event.preventDefault();

            if (!visibleProducts.length) return;

            setActiveIndex(previous =>
                (previous + 1) %
                visibleProducts.length
            );
        }

        if (event.key === "ArrowUp") {
            event.preventDefault();

            if (!visibleProducts.length) return;

            setActiveIndex(previous =>
                previous <= 0
                    ? visibleProducts.length - 1
                    : previous - 1
            );
        }

        if (event.key === "Enter") {
            event.preventDefault();

            if (
                activeIndex >= 0 &&
                visibleProducts[activeIndex]
            ) {
                handleProductClick(
                    visibleProducts[activeIndex]._id
                );
            } else {
                handleViewAll();
            }
        }
    };

    // ====================================
    // CLEAR SEARCH
    // ====================================

    const handleClearSearch = () => {
        clearSearch();

        setActiveIndex(-1);

        inputRef.current?.focus();
    };

    // ====================================
    // RENDER SEARCH OVERLAY
    // ====================================

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="ar-search-root"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.2
                    }}
                >
                    {/* Background Overlay */}

                    <div
                        className="ar-search-backdrop"
                        onClick={closeSearch}
                        aria-hidden="true"
                    />

                    {/* Search Dialog */}

                    <motion.section
                        ref={dialogRef}
                        className="ar-search-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ar-search-title"
                        tabIndex={-1}
                        initial={
                            reduceMotion
                                ? false
                                : {
                                    opacity: 0,
                                    y: -25,
                                    scale: 0.97
                                }
                        }
                        animate={{
                            opacity: 1,
                            y: 0,
                            scale: 1
                        }}
                        exit={{
                            opacity: 0,
                            y: reduceMotion ? 0 : -15
                        }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.25,
                            ease: "easeOut"
                        }}
                    >
                        {/* Decorative Glow */}

                        <div
                            className="ar-search-glow"
                            aria-hidden="true"
                        />

                        {/* Search Header */}

                        <div className="ar-search-header">

                            <div className="ar-search-heading">
                                <div className="ar-search-heading-icon">
                                    <Sparkles size={20} />
                                </div>

                                <div>
                                    <h2 id="ar-search-title">
                                        Discover Products
                                    </h2>

                                    <p>
                                        Find something extraordinary.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="ar-search-close"
                                aria-label="Close search"
                                onClick={closeSearch}
                            >
                                <X size={22} />
                            </button>

                        </div>

                        {/* Search Input */}

                        <div className="ar-search-input-wrapper">

                            <Search
                                size={23}
                                className="ar-search-input-icon"
                            />

                            <input
                                ref={inputRef}
                                type="search"
                                className="ar-search-input"
                                placeholder="Search products, brands and more..."
                                value={searchQuery}
                                maxLength={100}
                                autoComplete="off"
                                spellCheck={false}
                                aria-label="Search products"
                                role="combobox"
                                aria-autocomplete="list"
                                aria-expanded={
                                    visibleProducts.length > 0
                                }
                                aria-controls="ar-search-results"
                                aria-activedescendant={
                                    activeIndex >= 0 &&
                                    visibleProducts[activeIndex]
                                        ? `ar-search-option-${activeIndex}`
                                        : undefined
                                }
                                onChange={event =>
                                    setSearchQuery(
                                        event.target.value
                                    )
                                }
                                onKeyDown={handleInputKeyDown}
                            />

                            {isPending && (
                                <Spinner size="small" />
                            )}

                            {searchQuery && (
                                <button
                                    type="button"
                                    className="ar-search-clear"
                                    aria-label="Clear search"
                                    onClick={handleClearSearch}
                                >
                                    <X size={18} />
                                </button>
                            )}

                        </div>

                        {/* Scrollable Search Content */}

                        <div
                            className="ar-search-content"
                            ref={resultsRef}
                            aria-busy={isPending}
                        >
                            {/* Popular Searches */}

                            {!trimmedQuery && (
                                <div className="ar-popular-searches">

                                    <div className="ar-search-section-heading">
                                        <TrendingUp size={17} />

                                        <h3>
                                            Popular Searches
                                        </h3>
                                    </div>

                                    <div className="ar-popular-search-grid">
                                        {popularSearches.map(query => (
                                            <button
                                                key={query}
                                                type="button"
                                                className="ar-popular-search-tag"
                                                onClick={() =>
                                                    handlePopularSearch(
                                                        query
                                                    )
                                                }
                                            >
                                                <Search size={14} />

                                                {query}

                                                <ArrowUpRight size={13} />
                                            </button>
                                        ))}
                                    </div>

                                    <div className="ar-search-tip">
                                        <Sparkles size={18} />

                                        <p>
                                            Search by product name,
                                            brand or description to
                                            discover your next favorite.
                                        </p>
                                    </div>

                                </div>
                            )}

                            {/* Minimum Search Length */}

                            {trimmedQuery &&
                                !hasQuery && (
                                    <div
                                        className="ar-search-empty"
                                        role="status"
                                    >
                                        <Search size={35} />

                                        <h3>
                                            Keep typing...
                                        </h3>

                                        <p>
                                            Enter at least 2 characters.
                                        </p>
                                    </div>
                                )}

                            {/* Loading State */}

                            {isPending && (
                                <SearchSkeleton />
                            )}

                            {/* Error State */}

                            {hasQuery &&
                                !isPending &&
                                error && (
                                    <div
                                        className="ar-search-empty ar-search-error"
                                        role="alert"
                                    >
                                        <AlertCircle size={36} />

                                        <h3>
                                            Search unavailable
                                        </h3>

                                        <p>{error}</p>

                                        <button
                                            type="button"
                                            className="ar-search-retry"
                                            onClick={() => {
                                                setIsLoading(true);

                                                setRetryCount(
                                                    previous => previous + 1
                                                );
                                            }}
                                        >
                                            Try Again
                                        </button>
                                    </div>
                                )}

                            {/* Empty Results */}

                            {hasQuery &&
                                !isPending &&
                                !error &&
                                products.length === 0 && (
                                    <div
                                        className="ar-search-empty"
                                        role="status"
                                    >
                                        <Package size={42} />

                                        <h3>
                                            No products found
                                        </h3>

                                        <p>
                                            No matches for
                                            {" "}
                                            "{trimmedQuery}".
                                            Try a different keyword.
                                        </p>

                                        <button
                                            type="button"
                                            className="ar-search-retry"
                                            onClick={handleClearSearch}
                                        >
                                            Clear Search
                                        </button>
                                    </div>
                                )}

                            {/* Product Search Results */}

                            {visibleProducts.length > 0 && (
                                <div className="ar-search-section-heading ar-search-results-heading">

                                    <h3>
                                        Search Results
                                    </h3>

                                    <span role="status">
                                        {totalResults}
                                        {" "}
                                        {totalResults === 1
                                            ? "product"
                                            : "products"} found
                                    </span>

                                </div>
                            )}

                            <div
                                id="ar-search-results"
                                className="ar-search-results"
                                role="listbox"
                                aria-label="Product search results"
                                hidden={
                                    visibleProducts.length === 0
                                }
                            >
                                {visibleProducts.map(
                                    (product, index) => (
                                        <motion.div
                                            key={product._id}
                                            id={`ar-search-option-${index}`}
                                            data-result-index={index}
                                            role="option"
                                            aria-selected={
                                                activeIndex === index
                                            }
                                            className={`ar-search-result ${
                                                activeIndex === index
                                                    ? "ar-search-result-active"
                                                    : ""
                                            }`}
                                            initial={
                                                reduceMotion
                                                    ? false
                                                    : {
                                                        opacity: 0,
                                                        y: 8
                                                    }
                                            }
                                            animate={{
                                                opacity: 1,
                                                y: 0
                                            }}
                                            transition={{
                                                duration:
                                                    reduceMotion
                                                        ? 0
                                                        : 0.2,
                                                delay:
                                                    reduceMotion
                                                        ? 0
                                                        : index * 0.035
                                            }}
                                            onMouseEnter={() =>
                                                setActiveIndex(index)
                                            }
                                            onMouseDown={event =>
                                                event.preventDefault()
                                            }
                                            onClick={() =>
                                                handleProductClick(
                                                    product._id
                                                )
                                            }
                                        >
                                            <ProductImage
                                                key={
                                                    product.images?.[0]?.url ||
                                                    product._id
                                                }
                                                product={product}
                                            />

                                            <div className="ar-search-product-info">

                                                <h4>
                                                    {product.name}
                                                </h4>

                                                <span className="ar-search-product-category">
                                                    {product.brand}
                                                    {" · "}
                                                    {product.category}
                                                </span>

                                                <div className="ar-search-product-pricing">

                                                    <strong>
                                                        {formatPrice(
                                                            product.price
                                                        )}
                                                    </strong>

                                                    {product.originalPrice >
                                                        product.price && (
                                                            <del>
                                                                {formatPrice(
                                                                    product.originalPrice
                                                                )}
                                                            </del>
                                                        )}

                                                    {product.stock === 0 && (
                                                        <span className="ar-search-out-of-stock">
                                                            Out of stock
                                                        </span>
                                                    )}

                                                </div>

                                            </div>

                                            <ArrowUpRight
                                                size={19}
                                                className="ar-search-result-arrow"
                                            />

                                        </motion.div>
                                    )
                                )}
                            </div>

                            {/* View All Results */}

                            {visibleProducts.length > 0 && (
                                <button
                                    type="button"
                                    className="ar-search-view-all"
                                    onClick={handleViewAll}
                                >
                                    View All Results

                                    <ArrowRight size={19} />
                                </button>
                            )}

                        </div>

                        {/* Keyboard Shortcuts */}

                        <div className="ar-search-footer">

                            <div className="ar-search-shortcut">
                                <kbd>
                                    <ArrowUp size={12} />
                                </kbd>

                                <kbd>
                                    <ArrowDown size={12} />
                                </kbd>

                                <span>Navigate</span>
                            </div>

                            <div className="ar-search-shortcut">
                                <kbd>
                                    <CornerDownLeft size={12} />
                                </kbd>

                                <span>Select</span>
                            </div>

                            <div className="ar-search-shortcut">
                                <kbd>Esc</kbd>

                                <span>Close</span>
                            </div>

                            <span className="ar-search-footer-brand">
                                AR STORE
                            </span>

                        </div>

                    </motion.section>
                </motion.div>
            )}
        </AnimatePresence>,

        document.body
    );
};

export default SearchOverlay;
