
import {
    PackageSearch,
    AlertCircle,
    RefreshCw,
    ShoppingBag
} from "lucide-react";

import { motion, useReducedMotion } from "framer-motion";

import ProductCard from "./ProductCard";

import {
    ProductGridSkeleton
} from "../common/Loader";

import "./ProductGrid.css";

// ========================================
// AR STORE — PRODUCT GRID
// ========================================

const ProductGrid = ({
    products = [],
    isLoading = false,
    error = null,
    onRetry,
    onClearFilters,
    hasFilters = false,
    skeletonCount = 12
}) => {

    const reduceMotion = useReducedMotion();

    // ====================================
    // LOADING STATE
    // ====================================

    if (isLoading) {
        return (
            <div
                className="ar-product-grid-loading"
                role="status"
                aria-label="Loading products"
                aria-busy="true"
            >
                <ProductGridSkeleton
                    count={skeletonCount}
                />
            </div>
        );
    }

    // ====================================
    // ERROR STATE
    // ====================================

    if (error) {
        return (
            <motion.div
                className="ar-product-grid-state"
                initial={
                    reduceMotion
                        ? false
                        : { opacity: 0, y: 15 }
                }
                animate={{ opacity: 1, y: 0 }}
                role="alert"
            >

                <div className="ar-product-state-icon error">

                    <AlertCircle
                        size={42}
                        strokeWidth={1.5}
                    />

                </div>

                <h3>Unable to Load Products</h3>

                <p>
                    {typeof error === "string"
                        ? error
                        : "Something went wrong. Please try again."
                    }
                </p>

                {onRetry && (

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={onRetry}
                    >
                        <RefreshCw size={17} />

                        Try Again

                    </button>

                )}

            </motion.div>
        );
    }

    // ====================================
    // EMPTY STATE
    // ====================================

    if (!products.length) {
        return (
            <motion.div
                className="ar-product-grid-state"
                initial={
                    reduceMotion
                        ? false
                        : { opacity: 0, y: 15 }
                }
                animate={{ opacity: 1, y: 0 }}
                role="status"
            >

                <div className="ar-product-state-icon">

                    {hasFilters ? (

                        <PackageSearch
                            size={48}
                            strokeWidth={1.5}
                        />

                    ) : (

                        <ShoppingBag
                            size={48}
                            strokeWidth={1.5}
                        />

                    )}

                </div>

                <h3>
                    {hasFilters
                        ? "No Products Found"
                        : "Products Coming Soon"
                    }
                </h3>

                <p>
                    {hasFilters
                        ? "We couldn't find products matching your filters. Try a different search or category."
                        : "Our collection is currently being updated. Check back soon for exciting new products."
                    }
                </p>

                {hasFilters && onClearFilters && (

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={onClearFilters}
                    >
                        <RefreshCw size={17} />

                        Clear Filters

                    </button>

                )}

            </motion.div>
        );
    }

    // ====================================
    // PRODUCT GRID
    // ====================================

    return (
        <div
            className="ar-product-grid"
            aria-label="Product catalogue"
        >

            {products.map((product, index) => (

                <ProductCard
                    key={product._id}
                    product={product}
                    index={index}
                />

            ))}

        </div>
    );
};

export default ProductGrid;
