
import {
    useState,
    useEffect,
    useCallback
} from "react";

import { getProducts } from "../services/productService";
import { getErrorMessage } from "../services/api";

// ========================================
// DEFAULT FILTERS
// ========================================

const DEFAULT_FILTERS = {
    search: "",
    category: "All",
    brand: "All",
    minPrice: "",
    maxPrice: "",
    sort: "newest",
    featured: false,
    page: 1,
    limit: 12
};

// ========================================
// PRODUCT HOOK
// ========================================

const useProducts = (initialFilters = {}) => {

    const [filters, setFilters] = useState(() => ({
        ...DEFAULT_FILTERS,
        ...initialFilters
    }));

    const [products, setProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [retryCount, setRetryCount] = useState(0);

    const [pagination, setPagination] = useState({
        currentPage: 1,
        totalPages: 0,
        totalProducts: 0
    });

    // ====================================
    // FETCH PRODUCTS
    // ====================================

    useEffect(() => {

        const controller = new AbortController();

        let isCurrent = true;

        setIsLoading(true);
        setError(null);

        const fetchProducts = async () => {

            try {

                const data = await getProducts(
                    filters,
                    controller.signal
                );

                if (!isCurrent) return;

                if (
                    data.success === false ||
                    !Array.isArray(data.products)
                ) {
                    throw new Error(
                        "Invalid product response"
                    );
                }

                setProducts(data.products);

                setPagination({
                    currentPage:
                        data.currentPage || filters.page,

                    totalPages:
                        Number(data.totalPages) || 0,

                    totalProducts:
                        Number(data.totalProducts) || 0
                });

            } catch (err) {

                if (
                    !isCurrent ||
                    controller.signal.aborted
                ) return;

                setProducts([]);

                setPagination({
                    currentPage: filters.page,
                    totalPages: 0,
                    totalProducts: 0
                });

                setError(
                    getErrorMessage(err) ||
                    "Unable to load products"
                );

            } finally {

                if (isCurrent) {
                    setIsLoading(false);
                }
            }
        };

        const timer = setTimeout(
            fetchProducts,
            350
        );

        return () => {

            isCurrent = false;

            clearTimeout(timer);

            controller.abort();
        };

    }, [filters, retryCount]);

    // ====================================
    // UPDATE SINGLE FILTER
    // ====================================

    const updateFilter = useCallback((name, value) => {

        setFilters(previous => {

            if (previous[name] === value) {
                return previous;
            }

            return {
                ...previous,
                [name]: value,
                page: name === "page" ? value : 1
            };
        });

    }, []);

    // ====================================
    // UPDATE MULTIPLE FILTERS
    // ====================================

    const updateFilters = useCallback(values => {

        setFilters(previous => {

            const next = {
                ...previous,
                ...values,
                page: values.page ?? 1
            };

            const unchanged = Object.keys(next).every(
                key => next[key] === previous[key]
            );

            return unchanged ? previous : next;
        });

    }, []);

    // ====================================
    // SEARCH PRODUCTS
    // ====================================

    const searchProducts = useCallback(query => {

        updateFilter(
            "search",
            String(query || "").slice(0, 100)
        );

    }, [updateFilter]);

    // ====================================
    // CATEGORY FILTER
    // ====================================

    const selectCategory = useCallback(category => {

        updateFilter("category", category || "All");

    }, [updateFilter]);

    // ====================================
    // BRAND FILTER
    // ====================================

    const selectBrand = useCallback(brand => {

        updateFilter("brand", brand || "All");

    }, [updateFilter]);

    // ====================================
    // PRICE RANGE
    // ====================================

    const setPriceRange = useCallback((min, max) => {

        const minimum =
            min === "" || min == null
                ? ""
                : Number(min);

        const maximum =
            max === "" || max == null
                ? ""
                : Number(max);

        if (
            minimum !== "" &&
            (!Number.isFinite(minimum) || minimum < 0)
        ) {
            return {
                success: false,
                message: "Invalid minimum price"
            };
        }

        if (
            maximum !== "" &&
            (!Number.isFinite(maximum) || maximum < 0)
        ) {
            return {
                success: false,
                message: "Invalid maximum price"
            };
        }

        if (
            minimum !== "" &&
            maximum !== "" &&
            minimum > maximum
        ) {
            return {
                success: false,
                message:
                    "Minimum price cannot exceed maximum price"
            };
        }

        updateFilters({
            minPrice: minimum,
            maxPrice: maximum
        });

        return { success: true };

    }, [updateFilters]);

    // ====================================
    // SORT PRODUCTS
    // ====================================

    const sortProducts = useCallback(sort => {

        const allowedSorts = [
            "newest",
            "oldest",
            "price-low",
            "price-high",
            "rating",
            "name"
        ];

        updateFilter(
            "sort",
            allowedSorts.includes(sort)
                ? sort
                : "newest"
        );

    }, [updateFilter]);

    // ====================================
    // PAGINATION
    // ====================================

    const goToPage = useCallback(page => {

        const nextPage = Number(page);

        if (
            !Number.isInteger(nextPage) ||
            nextPage < 1 ||
            nextPage > pagination.totalPages
        ) return;

        updateFilter("page", nextPage);

    }, [pagination.totalPages, updateFilter]);

    const nextPage = useCallback(() => {

        goToPage(pagination.currentPage + 1);

    }, [goToPage, pagination.currentPage]);

    const previousPage = useCallback(() => {

        goToPage(pagination.currentPage - 1);

    }, [goToPage, pagination.currentPage]);

    // ====================================
    // CLEAR FILTERS
    // ====================================

    const clearFilters = useCallback(() => {

        setFilters({
            ...DEFAULT_FILTERS
        });

    }, []);

    // ====================================
    // REFRESH PRODUCTS
    // ====================================

    const refreshProducts = useCallback(() => {

        setRetryCount(previous => previous + 1);

    }, []);

    // ====================================
    // ACTIVE FILTER CHECK
    // ====================================

    const hasFilters = Boolean(
        filters.search.trim() ||
        filters.category !== "All" ||
        filters.brand !== "All" ||
        filters.minPrice !== "" ||
        filters.maxPrice !== "" ||
        filters.featured
    );

    // ====================================
    // RETURN HOOK DATA
    // ====================================

    return {
        products,
        filters,
        pagination,
        isLoading,
        error,
        hasFilters,

        totalProducts: pagination.totalProducts,
        currentPage: pagination.currentPage,
        totalPages: pagination.totalPages,

        hasNextPage:
            pagination.currentPage < pagination.totalPages,

        hasPreviousPage:
            pagination.currentPage > 1,

        updateFilter,
        updateFilters,
        searchProducts,
        selectCategory,
        selectBrand,
        setPriceRange,
        sortProducts,
        goToPage,
        nextPage,
        previousPage,
        clearFilters,
        refreshProducts
    };
};

export default useProducts;
