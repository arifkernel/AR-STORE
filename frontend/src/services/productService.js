
import api from "./api";

// ========================================
// GET ALL PRODUCTS
// ========================================

export const getProducts = async (
    filters = {},
    signal
) => {

    const params = {
        page: filters.page || 1,
        limit: filters.limit || 12,
        sort: filters.sort || "newest"
    };

    // Search

    if (filters.search?.trim()) {
        params.search = filters.search.trim();
    }

    // Category

    if (
        filters.category &&
        filters.category !== "All"
    ) {
        params.category = filters.category;
    }

    // Brand

    if (
        filters.brand &&
        filters.brand !== "All"
    ) {
        params.brand = filters.brand;
    }

    // Minimum price

    if (
        filters.minPrice !== undefined &&
        filters.minPrice !== null &&
        filters.minPrice !== ""
    ) {
        params.minPrice = filters.minPrice;
    }

    // Maximum price

    if (
        filters.maxPrice !== undefined &&
        filters.maxPrice !== null &&
        filters.maxPrice !== ""
    ) {
        params.maxPrice = filters.maxPrice;
    }

    // Featured products

    if (filters.featured === true) {
        params.featured = true;
    }

    const response = await api.get("/products", {
        params,
        signal
    });

    return response.data;
};

// ========================================
// GET SINGLE PRODUCT
// ========================================

export const getProductById = async (
    productId,
    signal
) => {

    const response = await api.get(
        `/products/${productId}`,
        { signal }
    );

    return response.data;
};

// ========================================
// GET FEATURED PRODUCTS
// ========================================

export const getFeaturedProducts = async (
    limit = 8,
    signal
) => {

    return getProducts(
        {
            featured: true,
            limit,
            sort: "newest"
        },
        signal
    );
};

// ========================================
// GET NEW ARRIVALS
// ========================================

export const getNewArrivals = async (
    limit = 12,
    signal
) => {

    return getProducts(
        {
            limit,
            sort: "newest"
        },
        signal
    );
};

// ========================================
// GET PRODUCTS BY CATEGORY
// ========================================

export const getProductsByCategory = async (
    category,
    filters = {},
    signal
) => {

    return getProducts(
        {
            ...filters,
            category
        },
        signal
    );
};

// ========================================
// GET RELATED PRODUCTS
// ========================================

export const getRelatedProducts = async (
    category,
    currentProductId,
    limit = 4,
    signal
) => {

    const data = await getProducts(
        {
            category,
            limit: Math.min(limit + 1, 50),
            sort: "rating"
        },
        signal
    );

    return (data.products || [])
        .filter(
            product => product._id !== currentProductId
        )
        .slice(0, limit);
};

// ========================================
// EXPORT PRODUCT SERVICE
// ========================================

const productService = {
    getProducts,
    getProductById,
    getFeaturedProducts,
    getNewArrivals,
    getProductsByCategory,
    getRelatedProducts
};

export default productService;
