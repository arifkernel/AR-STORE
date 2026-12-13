
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from "lucide-react";

import "./ProductPagination.css";

// ========================================
// GENERATE PAGE NUMBERS
// ========================================

const generatePageNumbers = (
    currentPage,
    totalPages
) => {

    if (totalPages <= 7) {

        return Array.from(
            { length: totalPages },
            (_, index) => index + 1
        );
    }

    if (currentPage <= 4) {

        return [
            1,
            2,
            3,
            4,
            5,
            "right-dots",
            totalPages
        ];
    }

    if (currentPage >= totalPages - 3) {

        return [
            1,
            "left-dots",
            totalPages - 4,
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages
        ];
    }

    return [
        1,
        "left-dots",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "right-dots",
        totalPages
    ];
};

// ========================================
// PRODUCT PAGINATION COMPONENT
// ========================================

const ProductPagination = ({
    currentPage = 1,
    totalPages = 0,
    totalProducts = 0,
    limit = 12,
    isLoading = false,
    onPageChange
}) => {

    if (totalProducts === 0) {
        return null;
    }

    const pageNumbers = generatePageNumbers(
        currentPage,
        totalPages
    );

    const firstProduct =
        (currentPage - 1) * limit + 1;

    const lastProduct = Math.min(
        currentPage * limit,
        totalProducts
    );

    const isFirstPage = currentPage <= 1;

    const isLastPage = currentPage >= totalPages;

    // ====================================
    // HANDLE PAGE CHANGE
    // ====================================

    const handlePageChange = page => {

        if (
            isLoading ||
            page < 1 ||
            page > totalPages ||
            page === currentPage
        ) {
            return;
        }

        onPageChange(page);
    };

    // ====================================
    // PAGINATION RENDER
    // ====================================

    return (
        <nav
            className="ar-product-pagination"
            aria-label="Product pagination"
        >

            {/* PRODUCT RANGE */}

            <div
                className="ar-pagination-info"
                aria-live="polite"
            >

                Showing{" "}

                <strong>
                    {firstProduct.toLocaleString("en-IN")}
                    {" – "}
                    {lastProduct.toLocaleString("en-IN")}
                </strong>

                {" "}of{" "}

                <strong>
                    {totalProducts.toLocaleString("en-IN")}
                </strong>

                {" "}products

            </div>

            {totalPages > 1 && (

                <div className="ar-pagination-controls">

                    {/* FIRST PAGE */}

                    <button
                        type="button"
                        className="ar-pagination-button ar-pagination-edge"
                        aria-label="Go to first page"
                        title="First page"
                        disabled={isFirstPage || isLoading}
                        onClick={() => handlePageChange(1)}
                    >

                        <ChevronsLeft size={18} />

                    </button>

                    {/* PREVIOUS PAGE */}

                    <button
                        type="button"
                        className="ar-pagination-button ar-pagination-direction"
                        aria-label="Go to previous page"
                        disabled={isFirstPage || isLoading}
                        onClick={() =>
                            handlePageChange(currentPage - 1)
                        }
                    >

                        <ChevronLeft size={18} />

                        <span>Previous</span>

                    </button>

                    {/* PAGE NUMBERS */}

                    <div className="ar-pagination-numbers">

                        {pageNumbers.map(page => {

                            if (typeof page === "string") {

                                return (

                                    <span
                                        key={page}
                                        className="ar-pagination-dots"
                                        aria-hidden="true"
                                    >
                                        ...
                                    </span>

                                );
                            }

                            const isActive =
                                page === currentPage;

                            return (

                                <button
                                    key={page}
                                    type="button"
                                    className={`ar-pagination-button ar-pagination-number ${
                                        isActive ? "active" : ""
                                    }`}
                                    aria-label={`Page ${page}`}
                                    aria-current={
                                        isActive
                                            ? "page"
                                            : undefined
                                    }
                                    disabled={isLoading}
                                    onClick={() =>
                                        handlePageChange(page)
                                    }
                                >

                                    {page}

                                </button>

                            );
                        })}

                    </div>

                    {/* MOBILE PAGE INDICATOR */}

                    <div className="ar-pagination-mobile-info">

                        Page{" "}

                        <strong>{currentPage}</strong>

                        {" "}of{" "}

                        <strong>{totalPages}</strong>

                    </div>

                    {/* NEXT PAGE */}

                    <button
                        type="button"
                        className="ar-pagination-button ar-pagination-direction"
                        aria-label="Go to next page"
                        disabled={isLastPage || isLoading}
                        onClick={() =>
                            handlePageChange(currentPage + 1)
                        }
                    >

                        <span>Next</span>

                        <ChevronRight size={18} />

                    </button>

                    {/* LAST PAGE */}

                    <button
                        type="button"
                        className="ar-pagination-button ar-pagination-edge"
                        aria-label="Go to last page"
                        title="Last page"
                        disabled={isLastPage || isLoading}
                        onClick={() =>
                            handlePageChange(totalPages)
                        }
                    >

                        <ChevronsRight size={18} />

                    </button>

                </div>

            )}

        </nav>
    );
};

export default ProductPagination;
