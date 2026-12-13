
import { useEffect, useRef, useCallback } from "react";

import {
    useSearchParams,
    useLocation
} from "react-router-dom";

import {
    ShoppingBag,
    Sparkles
} from "lucide-react";

import HeroBanner from "../../components/home/HeroBanner";

import ProductGrid from "../../components/product/ProductGrid";
import ProductFilters from "../../components/product/ProductFilters";
import ProductPagination from "../../components/product/ProductPagination";

import useProducts from "../../hooks/useProducts";

import "./ShopPage.css";

// ========================================
// READ URL FILTERS
// ========================================

const readUrlFilters = params => {

    const category = params.get("category") || "All";

    return {
        search: (params.get("search") || "").slice(0, 100),

        category:
            category === "Gaming"
                ? "Gaming Consoles"
                : category
    };
};

// ========================================
// AR STORE — SHOP PAGE
// ========================================

const ShopPage = () => {

    const location = useLocation();

    const [searchParams, setSearchParams] =
        useSearchParams();

    const catalogueRef = useRef(null);

    const {
        products,
        filters,
        isLoading,
        error,
        hasFilters,
        totalProducts,
        currentPage,
        totalPages,

        updateFilter,
        updateFilters,
        searchProducts,
        selectCategory,
        selectBrand,
        setPriceRange,
        sortProducts,
        goToPage,
        clearFilters,
        refreshProducts

    } = useProducts(
        readUrlFilters(searchParams)
    );

    // ====================================
    // SCROLL TO PRODUCT CATALOGUE
    // ====================================

    const scrollToCatalogue = useCallback(() => {

        const reduceMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        catalogueRef.current?.scrollIntoView({
            behavior: reduceMotion ? "instant" : "smooth",
            block: "start"
        });

    }, []);

    // ====================================
    // SYNCHRONIZE URL FILTERS
    // ====================================

    useEffect(() => {

        const urlFilters = readUrlFilters(searchParams);

        updateFilters(urlFilters);

    }, [searchParams, updateFilters]);

    // ====================================
    // HANDLE CATEGORY AND HASH NAVIGATION
    // ====================================

    useEffect(() => {

        const urlFilters = readUrlFilters(searchParams);

        const shouldScroll =
            Boolean(urlFilters.search) ||
            urlFilters.category !== "All" ||
            location.hash === "#products";

        if (!shouldScroll) return;

        const timer = window.setTimeout(() => {

            scrollToCatalogue();

        }, 150);

        return () => {

            window.clearTimeout(timer);

        };

    }, [
        searchParams,
        location.hash,
        location.key,
        scrollToCatalogue
    ]);

    // ====================================
    // UPDATE SEARCH
    // ====================================

    const handleSearch = query => {

        searchProducts(query);

    };

    // ====================================
    // UPDATE CATEGORY
    // ====================================

    const handleCategoryChange = category => {

        selectCategory(category);

    };

    // ====================================
    // CLEAR ALL FILTERS
    // ====================================

    const handleClearFilters = () => {

        clearFilters();

        setSearchParams({}, {
            replace: true
        });

    };

    // ====================================
    // PAGE NAVIGATION
    // ====================================

    const handlePageChange = page => {

        goToPage(page);

        scrollToCatalogue();

    };

    // ====================================
    // SHOP PAGE RENDER
    // ====================================

    return (
        <div className="ar-shop-page">

            {/* EXISTING ANIMATED HERO BANNER */}

            <HeroBanner />

            {/* PRODUCT CATALOGUE */}

            <section
                className="section ar-shop-catalogue"
                id="products"
                ref={catalogueRef}
            >

                <div className="container">

                    {/* CATALOGUE HEADER */}

                    <div className="ar-shop-catalogue-header">

                        <div className="ar-shop-heading-content">

                            <div className="ar-shop-section-badge">

                                <Sparkles size={15} />

                                PREMIUM COLLECTION

                            </div>

                            <h2 className="section-title">

                                Explore Our{" "}

                                <span className="gradient-text">

                                    Products

                                </span>

                            </h2>

                            <p className="section-description">

                                Discover premium technology,
                                gaming consoles, smartphones,
                                headphones and more.

                            </p>

                        </div>

                        <div className="ar-shop-collection-icon">

                            <ShoppingBag
                                size={36}
                                strokeWidth={1.5}
                            />

                        </div>

                    </div>

                    {/* PRODUCT FILTERS */}

                    <ProductFilters

                        filters={filters}

                        totalProducts={totalProducts}

                        isLoading={isLoading}

                        hasFilters={hasFilters}

                        onSearch={handleSearch}

                        onCategoryChange={
                            handleCategoryChange
                        }

                        onBrandChange={selectBrand}

                        onSortChange={sortProducts}

                        onPriceChange={setPriceRange}

                        onFeaturedChange={value =>
                            updateFilter("featured", value)
                        }

                        onClearFilters={handleClearFilters}

                    />

                    {/* PRODUCT GRID */}

                    <ProductGrid

                        products={products}

                        isLoading={isLoading}

                        error={error}

                        hasFilters={hasFilters}

                        onRetry={refreshProducts}

                        onClearFilters={handleClearFilters}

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

        </div>
    );
};

export default ShopPage;
