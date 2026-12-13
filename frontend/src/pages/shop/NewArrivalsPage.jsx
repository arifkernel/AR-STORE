
import { useRef } from "react";

import { Link } from "react-router-dom";

import {
    motion,
    useReducedMotion
} from "framer-motion";

import {
    Sparkles,
    Zap,
    ArrowRight,
    ShoppingBag,
    Clock,
    Package
} from "lucide-react";

import ProductGrid from "../../components/product/ProductGrid";
import ProductPagination from "../../components/product/ProductPagination";

import useProducts from "../../hooks/useProducts";

import "./NewArrivalsPage.css";

// ========================================
// AR STORE — NEW ARRIVALS PAGE
// ========================================

const NewArrivalsPage = () => {

    const reduceMotion = useReducedMotion();

    const collectionRef = useRef(null);

    const {
        products,
        filters,
        isLoading,
        error,
        totalProducts,
        currentPage,
        totalPages,
        goToPage,
        refreshProducts

    } = useProducts({
        sort: "newest",
        limit: 12
    });

    // ====================================
    // HANDLE PAGINATION
    // ====================================

    const handlePageChange = page => {

        goToPage(page);

        collectionRef.current?.scrollIntoView({
            behavior: reduceMotion
                ? "instant"
                : "smooth",
            block: "start"
        });
    };

    // ====================================
    // PAGE RENDER
    // ====================================

    return (
        <div className="ar-new-arrivals-page">

            {/* HERO SECTION */}

            <section className="ar-arrivals-hero">

                <div className="ar-arrivals-background" />

                <div className="ar-arrivals-glow" />

                <div className="container">

                    <motion.div
                        className="ar-arrivals-hero-content"
                        initial={
                            reduceMotion
                                ? false
                                : {
                                    opacity: 0,
                                    y: 25
                                }
                        }
                        animate={{
                            opacity: 1,
                            y: 0
                        }}
                        transition={{
                            duration: 0.5
                        }}
                    >

                        <div className="ar-arrivals-badge">

                            <Sparkles size={16} />

                            THE LATEST INNOVATIONS

                        </div>

                        <div className="ar-arrivals-hero-icon">

                            <Zap
                                size={46}
                                strokeWidth={1.5}
                            />

                        </div>

                        <h1>

                            Fresh Drops.{" "}

                            <span className="gradient-text">

                                New Possibilities.

                            </span>

                        </h1>

                        <p>

                            Be among the first to discover
                            our latest technology, premium
                            gadgets and next-generation
                            innovations.

                        </p>

                        <div className="ar-arrivals-highlights">

                            <div className="ar-arrivals-highlight">

                                <Clock size={17} />

                                Latest Products

                            </div>

                            <div className="ar-arrivals-highlight">

                                <Package size={17} />

                                Premium Collection

                            </div>

                            <div className="ar-arrivals-highlight">

                                <Zap size={17} />

                                Discover What's New

                            </div>

                        </div>

                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() =>
                                collectionRef.current?.scrollIntoView({
                                    behavior: reduceMotion
                                        ? "instant"
                                        : "smooth",
                                    block: "start"
                                })
                            }
                        >

                            <ShoppingBag size={18} />

                            Explore New Arrivals

                            <ArrowRight size={18} />

                        </button>

                    </motion.div>

                </div>

            </section>

            {/* LATEST PRODUCT COLLECTION */}

            <section
                className="section ar-arrivals-collection"
                ref={collectionRef}
                id="new-products"
            >

                <div className="container">

                    <div className="ar-arrivals-collection-header">

                        <div>

                            <div className="ar-arrivals-section-label">

                                <Sparkles size={15} />

                                JUST LANDED

                            </div>

                            <h2 className="section-title">

                                New{" "}

                                <span className="gradient-text">

                                    Arrivals

                                </span>

                            </h2>

                            <p className="section-description">

                                Explore the latest additions
                                to our premium collection.

                            </p>

                        </div>

                        <Link
                            to="/shop#products"
                            className="btn btn-outline"
                        >

                            View All Products

                            <ArrowRight size={17} />

                        </Link>

                    </div>

                    {/* PRODUCT COUNT */}

                    <div
                        className="ar-arrivals-results"
                        aria-live="polite"
                    >

                        {isLoading ? (

                            <span>

                                Loading latest products...

                            </span>

                        ) : error ? (

                            <span>

                                Products temporarily unavailable

                            </span>

                        ) : (

                            <span>

                                <strong>
                                    {totalProducts.toLocaleString("en-IN")}
                                </strong>

                                {" "}

                                {totalProducts === 1
                                    ? "product"
                                    : "products"}

                                {" — Newest first"}

                            </span>

                        )}

                    </div>

                    {/* PRODUCT GRID */}

                    <ProductGrid

                        products={products}

                        isLoading={isLoading}

                        error={error}

                        onRetry={refreshProducts}

                        skeletonCount={filters.limit}

                    />

                    {/* PRODUCT PAGINATION */}

                    {!error && (

                        <ProductPagination

                            currentPage={currentPage}

                            totalPages={totalPages}

                            totalProducts={totalProducts}

                            limit={filters.limit}

                            isLoading={isLoading}

                            onPageChange={handlePageChange}

                        />

                    )}

                </div>

            </section>

            {/* EXPLORE MORE SECTION */}

            <section className="ar-arrivals-bottom">

                <div className="container">

                    <div className="ar-arrivals-bottom-card">

                        <div className="ar-arrivals-bottom-icon">

                            <ShoppingBag size={32} />

                        </div>

                        <h2>

                            There's Always{" "}

                            <span className="gradient-text">

                                More to Discover.

                            </span>

                        </h2>

                        <p>

                            Browse our complete collection
                            and discover products that
                            match your lifestyle.

                        </p>

                        <Link
                            to="/categories"
                            className="btn btn-primary"
                        >

                            Browse Categories

                            <ArrowRight size={18} />

                        </Link>

                    </div>

                </div>

            </section>

        </div>
    );
};

export default NewArrivalsPage;
