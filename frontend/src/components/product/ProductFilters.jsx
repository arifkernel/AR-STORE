
import { useState, useEffect } from "react";

import {
    Search,
    SlidersHorizontal,
    X,
    ChevronDown,
    Headphones,
    Smartphone,
    Gamepad2,
    Watch,
    Laptop,
    Keyboard,
    LayoutGrid,
    RefreshCw
} from "lucide-react";

import "./ProductFilters.css";

// ========================================
// PRODUCT CATEGORIES
// ========================================

export const PRODUCT_CATEGORIES = [
    {
        name: "All",
        label: "All Products",
        icon: LayoutGrid
    },
    {
        name: "Headphones",
        label: "Headphones",
        icon: Headphones
    },
    {
        name: "Smartphones",
        label: "Smartphones",
        icon: Smartphone
    },
    {
        name: "Gaming Consoles",
        label: "Gaming Consoles",
        icon: Gamepad2
    },
    {
        name: "Smartwatches",
        label: "Smartwatches",
        icon: Watch
    },
    {
        name: "Laptops",
        label: "Laptops",
        icon: Laptop
    },
    {
        name: "Accessories",
        label: "Accessories",
        icon: Keyboard
    }
];

// ========================================
// PRODUCT BRANDS
// ========================================

const DEFAULT_BRANDS = [
    "Sony",
    "Apple",
    "Microsoft",
    "Samsung",
    "OnePlus",
    "ASUS",
    "HP",
    "Lenovo",
    "Dell",
    "JBL",
    "boAt",
    "Logitech",
    "Razer"
];

// ========================================
// SORT OPTIONS
// ========================================

const SORT_OPTIONS = [
    {
        value: "newest",
        label: "Newest Arrivals"
    },
    {
        value: "price-low",
        label: "Price: Low to High"
    },
    {
        value: "price-high",
        label: "Price: High to Low"
    },
    {
        value: "rating",
        label: "Highest Rated"
    },
    {
        value: "name",
        label: "Name: A to Z"
    },
    {
        value: "oldest",
        label: "Oldest Arrivals"
    }
];

// ========================================
// PRODUCT FILTER COMPONENT
// ========================================

const ProductFilters = ({
    filters,
    totalProducts = 0,
    isLoading = false,
    hasFilters = false,
    brands = DEFAULT_BRANDS,
    onSearch,
    onCategoryChange,
    onBrandChange,
    onSortChange,
    onPriceChange,
    onFeaturedChange,
    onClearFilters
}) => {

    const [showAdvanced, setShowAdvanced] =
        useState(false);

    const [minPrice, setMinPrice] =
        useState(filters.minPrice ?? "");

    const [maxPrice, setMaxPrice] =
        useState(filters.maxPrice ?? "");

    const [priceError, setPriceError] =
        useState("");

    // ====================================
    // SYNCHRONIZE PRICE INPUTS
    // ====================================

    useEffect(() => {

        setMinPrice(filters.minPrice ?? "");
        setMaxPrice(filters.maxPrice ?? "");
        setPriceError("");

    }, [filters.minPrice, filters.maxPrice]);

    // ====================================
    // APPLY PRICE FILTER
    // ====================================

    const handlePriceSubmit = event => {

        event.preventDefault();

        setPriceError("");

        const result = onPriceChange(
            minPrice,
            maxPrice
        );

        if (result?.success === false) {

            setPriceError(result.message);
        }
    };

    // ====================================
    // CLEAR ALL FILTERS
    // ====================================

    const handleClearFilters = () => {

        setMinPrice("");
        setMaxPrice("");
        setPriceError("");

        onClearFilters();
    };

    // ====================================
    // ACTIVE FILTER COUNT
    // ====================================

    const advancedFilterCount = [
        filters.brand !== "All",
        filters.minPrice !== "",
        filters.maxPrice !== "",
        filters.featured
    ].filter(Boolean).length;

    return (
        <div className="ar-product-filters">

            {/* SEARCH AND SORT TOOLBAR */}

            <div className="ar-filter-toolbar">

                <div className="ar-filter-search">

                    <Search size={20} />

                    <input
                        type="search"
                        placeholder="Search products, brands and more..."
                        aria-label="Search products"
                        value={filters.search}
                        maxLength={100}
                        onChange={event =>
                            onSearch(event.target.value)
                        }
                    />

                    {filters.search && (

                        <button
                            type="button"
                            className="ar-filter-search-clear"
                            aria-label="Clear search"
                            onClick={() => onSearch("")}
                        >
                            <X size={17} />
                        </button>

                    )}

                </div>

                <div className="ar-filter-toolbar-actions">

                    <div className="ar-filter-sort">

                        <select
                            aria-label="Sort products"
                            value={filters.sort}
                            onChange={event =>
                                onSortChange(event.target.value)
                            }
                        >

                            {SORT_OPTIONS.map(option => (

                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>

                            ))}

                        </select>

                        <ChevronDown size={16} />

                    </div>

                    <button
                        type="button"
                        className={`ar-filter-toggle ${
                            showAdvanced ? "active" : ""
                        }`}
                        aria-expanded={showAdvanced}
                        aria-controls="ar-advanced-filters"
                        onClick={() =>
                            setShowAdvanced(previous => !previous)
                        }
                    >

                        <SlidersHorizontal size={18} />

                        Filters

                        {advancedFilterCount > 0 && (

                            <span className="ar-filter-count">
                                {advancedFilterCount}
                            </span>

                        )}

                    </button>

                </div>

            </div>

            {/* CATEGORY FILTERS */}

            <div
                className="ar-filter-categories"
                aria-label="Product categories"
            >

                {PRODUCT_CATEGORIES.map(category => {

                    const Icon = category.icon;

                    const isActive =
                        filters.category === category.name;

                    return (

                        <button
                            key={category.name}
                            type="button"
                            className={`ar-filter-category ${
                                isActive ? "active" : ""
                            }`}
                            aria-pressed={isActive}
                            onClick={() =>
                                onCategoryChange(category.name)
                            }
                        >

                            <Icon size={18} />

                            <span>{category.label}</span>

                        </button>

                    );
                })}

            </div>

            {/* ADVANCED FILTER PANEL */}

            {showAdvanced && (

                <div
                    className="ar-filter-advanced"
                    id="ar-advanced-filters"
                >

                    <div className="ar-filter-advanced-header">

                        <h3>
                            <SlidersHorizontal size={19} />

                            Advanced Filters
                        </h3>

                        <button
                            type="button"
                            aria-label="Close advanced filters"
                            className="ar-filter-close"
                            onClick={() =>
                                setShowAdvanced(false)
                            }
                        >
                            <X size={19} />
                        </button>

                    </div>

                    <div className="ar-filter-advanced-grid">

                        {/* BRAND FILTER */}

                        <div className="ar-filter-group">

                            <label htmlFor="product-brand">
                                Brand
                            </label>

                            <select
                                id="product-brand"
                                value={filters.brand}
                                onChange={event =>
                                    onBrandChange(
                                        event.target.value
                                    )
                                }
                            >

                                <option value="All">
                                    All Brands
                                </option>

                                {Array.from(
                                    new Set([
                                        ...brands,
                                        ...(filters.brand !== "All"
                                            ? [filters.brand]
                                            : [])
                                    ])
                                ).map(brand => (

                                    <option
                                        key={brand}
                                        value={brand}
                                    >
                                        {brand}
                                    </option>

                                ))}

                            </select>

                        </div>

                        {/* PRICE RANGE */}

                        <form
                            className="ar-filter-group"
                            onSubmit={handlePriceSubmit}
                        >

                            <label>Price Range (₹)</label>

                            <div className="ar-filter-price-inputs">

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="Min price"
                                    aria-label="Minimum price"
                                    value={minPrice}
                                    onChange={event =>
                                        setMinPrice(
                                            event.target.value
                                        )
                                    }
                                />

                                <span>—</span>

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="Max price"
                                    aria-label="Maximum price"
                                    value={maxPrice}
                                    onChange={event =>
                                        setMaxPrice(
                                            event.target.value
                                        )
                                    }
                                />

                            </div>

                            {priceError && (

                                <p
                                    className="ar-filter-error"
                                    role="alert"
                                >
                                    {priceError}
                                </p>

                            )}

                            <button
                                type="submit"
                                className="ar-filter-apply"
                            >
                                Apply Price
                            </button>

                        </form>

                        {/* FEATURED PRODUCTS */}

                        <div className="ar-filter-group">

                            <label>Product Collection</label>

                            <label className="ar-filter-checkbox">

                                <input
                                    type="checkbox"
                                    checked={filters.featured}
                                    onChange={event =>
                                        onFeaturedChange(
                                            event.target.checked
                                        )
                                    }
                                />

                                <span>
                                    Featured Products Only
                                </span>

                            </label>

                        </div>

                    </div>

                    <button
                        type="button"
                        className="ar-filter-reset"
                        onClick={handleClearFilters}
                    >

                        <RefreshCw size={16} />

                        Reset All Filters

                    </button>

                </div>

            )}

            {/* ACTIVE FILTER TAGS */}

            {hasFilters && (

                <div className="ar-filter-active-tags">

                    {filters.search && (

                        <button
                            type="button"
                            className="ar-filter-tag"
                            onClick={() => onSearch("")}
                        >

                            Search: {filters.search}

                            <X size={13} />

                        </button>

                    )}

                    {filters.category !== "All" && (

                        <button
                            type="button"
                            className="ar-filter-tag"
                            onClick={() =>
                                onCategoryChange("All")
                            }
                        >

                            {filters.category}

                            <X size={13} />

                        </button>

                    )}

                    {filters.brand !== "All" && (

                        <button
                            type="button"
                            className="ar-filter-tag"
                            onClick={() =>
                                onBrandChange("All")
                            }
                        >

                            {filters.brand}

                            <X size={13} />

                        </button>

                    )}

                    {(filters.minPrice !== "" ||
                        filters.maxPrice !== "") && (

                        <button
                            type="button"
                            className="ar-filter-tag"
                            onClick={() =>
                                onPriceChange("", "")
                            }
                        >

                            Price: ₹{filters.minPrice || 0}
                            {" – "}
                            {filters.maxPrice === ""
                                ? "Any"
                                : `₹${filters.maxPrice}`
                            }

                            <X size={13} />

                        </button>

                    )}

                    {filters.featured && (

                        <button
                            type="button"
                            className="ar-filter-tag"
                            onClick={() =>
                                onFeaturedChange(false)
                            }
                        >

                            Featured

                            <X size={13} />

                        </button>

                    )}

                    <button
                        type="button"
                        className="ar-filter-clear-all"
                        onClick={handleClearFilters}
                    >
                        Clear All
                    </button>

                </div>

            )}

            {/* PRODUCT RESULT COUNT */}

            <div
                className="ar-filter-results"
                aria-live="polite"
            >

                {isLoading ? (

                    <span>Loading products...</span>

                ) : (

                    <span>
                        <strong>
                            {totalProducts.toLocaleString("en-IN")}
                        </strong>

                        {" "}

                        {totalProducts === 1
                            ? "product found"
                            : "products found"
                        }
                    </span>

                )}

            </div>

        </div>
    );
};

export default ProductFilters;
