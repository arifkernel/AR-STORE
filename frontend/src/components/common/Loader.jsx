
import "./Loader.css";

// ========================================
// SPINNER
// ========================================

export const Spinner = ({
    size = "medium",
    className = ""
}) => {
    return (
        <span
            className={`ar-spinner ar-spinner-${size} ${className}`}
            aria-hidden="true"
        />
    );
};

// ========================================
// GENERAL LOADER
// ========================================

const Loader = ({
    size = "medium",
    message = "Loading...",
    fullPage = false
}) => {
    return (
        <div
            className={`ar-loader ${
                fullPage ? "ar-loader-full-page" : ""
            }`}
            role="status"
            aria-live="polite"
        >
            <Spinner size={size} />

            <span className="ar-loader-message">
                {message}
            </span>
        </div>
    );
};

// ========================================
// BUTTON LOADER
// ========================================

export const ButtonLoader = ({
    message = "Please wait..."
}) => {
    return (
        <span
            className="ar-button-loader"
            role="status"
        >
            <Spinner size="small" />

            <span>{message}</span>
        </span>
    );
};

// ========================================
// BASE SKELETON
// ========================================

export const Skeleton = ({
    width = "100%",
    height = "16px",
    radius = "8px",
    className = ""
}) => {
    return (
        <div
            className={`ar-skeleton ${className}`}
            style={{
                width,
                height,
                borderRadius: radius
            }}
            aria-hidden="true"
        />
    );
};

// ========================================
// PRODUCT CARD SKELETON
// ========================================

export const ProductSkeleton = () => {
    return (
        <div
            className="ar-product-skeleton"
            aria-hidden="true"
        >
            <div className="ar-product-skeleton-image">
                <Skeleton height="100%" radius="12px" />

                <div className="ar-skeleton-heart">
                    <Skeleton
                        width="36px"
                        height="36px"
                        radius="50%"
                    />
                </div>
            </div>

            <div className="ar-product-skeleton-content">

                <Skeleton
                    width="40%"
                    height="11px"
                />

                <Skeleton
                    width="90%"
                    height="18px"
                />

                <Skeleton
                    width="65%"
                    height="15px"
                />

                <Skeleton
                    width="45%"
                    height="12px"
                />

                <div className="ar-skeleton-price-row">
                    <Skeleton
                        width="35%"
                        height="24px"
                    />

                    <Skeleton
                        width="25%"
                        height="15px"
                    />
                </div>

                <Skeleton
                    height="42px"
                    radius="10px"
                />

            </div>
        </div>
    );
};

// ========================================
// PRODUCT GRID SKELETON
// ========================================

export const ProductGridSkeleton = ({
    count = 8
}) => {
    return (
        <div
            className="ar-skeleton-product-grid"
            role="status"
            aria-label="Loading products"
        >
            {Array.from(
                { length: count },
                (_, index) => (
                    <ProductSkeleton key={index} />
                )
            )}
        </div>
    );
};

// ========================================
// PRODUCT DETAILS SKELETON
// ========================================

export const ProductDetailsSkeleton = () => {
    return (
        <div
            className="ar-product-details-skeleton"
            role="status"
            aria-label="Loading product details"
        >
            <div className="ar-details-skeleton-gallery">

                <div className="ar-details-main-image">
                    <Skeleton
                        height="100%"
                        radius="20px"
                    />
                </div>

                <div className="ar-details-thumbnails">
                    {Array.from(
                        { length: 4 },
                        (_, index) => (
                            <Skeleton
                                key={index}
                                width="70px"
                                height="70px"
                                radius="10px"
                            />
                        )
                    )}
                </div>

            </div>

            <div className="ar-details-skeleton-content">

                <Skeleton width="30%" height="15px" />

                <Skeleton width="90%" height="36px" />

                <Skeleton width="65%" height="30px" />

                <Skeleton width="40%" height="18px" />

                <Skeleton width="45%" height="35px" />

                <Skeleton height="14px" />

                <Skeleton height="14px" />

                <Skeleton width="75%" height="14px" />

                <Skeleton width="35%" height="45px" />

                <Skeleton height="50px" radius="12px" />

                <Skeleton height="50px" radius="12px" />

            </div>
        </div>
    );
};

// ========================================
// CART ITEM SKELETON
// ========================================

export const CartSkeleton = ({
    count = 3
}) => {
    return (
        <div
            className="ar-cart-skeleton-list"
            role="status"
            aria-label="Loading shopping cart"
        >
            {Array.from(
                { length: count },
                (_, index) => (
                    <div
                        className="ar-cart-skeleton-item"
                        key={index}
                        aria-hidden="true"
                    >
                        <Skeleton
                            width="90px"
                            height="90px"
                            radius="12px"
                            className="ar-cart-skeleton-image"
                        />

                        <div className="ar-cart-skeleton-info">

                            <Skeleton
                                width="85%"
                                height="18px"
                            />

                            <Skeleton
                                width="40%"
                                height="14px"
                            />

                            <Skeleton
                                width="100px"
                                height="32px"
                            />

                        </div>

                        <div className="ar-cart-skeleton-price">

                            <Skeleton
                                width="75px"
                                height="20px"
                            />

                            <Skeleton
                                width="30px"
                                height="30px"
                                radius="8px"
                            />

                        </div>
                    </div>
                )
            )}
        </div>
    );
};

// ========================================
// DASHBOARD STATISTICS SKELETON
// ========================================

export const DashboardSkeleton = ({
    count = 4
}) => {
    return (
        <div
            className="ar-dashboard-skeleton-grid"
            role="status"
            aria-label="Loading dashboard statistics"
        >
            {Array.from(
                { length: count },
                (_, index) => (
                    <div
                        className="ar-stat-skeleton"
                        key={index}
                        aria-hidden="true"
                    >
                        <div className="ar-stat-skeleton-header">

                            <Skeleton
                                width="55%"
                                height="14px"
                            />

                            <Skeleton
                                width="42px"
                                height="42px"
                                radius="12px"
                            />

                        </div>

                        <Skeleton
                            width="65%"
                            height="32px"
                        />

                        <Skeleton
                            width="45%"
                            height="12px"
                        />

                    </div>
                )
            )}
        </div>
    );
};

// ========================================
// TABLE SKELETON
// ========================================

export const TableSkeleton = ({
    rows = 5,
    columns = 5
}) => {
    return (
        <div
            className="ar-table-skeleton"
            role="status"
            aria-label="Loading table data"
        >
            {Array.from(
                { length: rows + 1 },
                (_, rowIndex) => (
                    <div
                        key={rowIndex}
                        className={`ar-table-skeleton-row ${
                            rowIndex === 0
                                ? "ar-table-skeleton-header"
                                : ""
                        }`}
                        style={{
                            gridTemplateColumns:
                                `repeat(${columns}, minmax(0, 1fr))`
                        }}
                        aria-hidden="true"
                    >
                        {Array.from(
                            { length: columns },
                            (_, columnIndex) => (
                                <Skeleton
                                    key={columnIndex}
                                    width={
                                        columnIndex === 0
                                            ? "90%"
                                            : "75%"
                                    }
                                    height="14px"
                                />
                            )
                        )}
                    </div>
                )
            )}
        </div>
    );
};

// ========================================
// CHART SKELETON
// ========================================

export const ChartSkeleton = () => {
    const barHeights = [
        35, 55, 42, 75, 60, 90, 70,
        85, 52, 95, 78, 100
    ];

    return (
        <div
            className="ar-chart-skeleton"
            role="status"
            aria-label="Loading chart"
        >
            <Skeleton
                width="40%"
                height="22px"
            />

            <Skeleton
                width="25%"
                height="12px"
            />

            <div
                className="ar-chart-skeleton-bars"
                aria-hidden="true"
            >
                {barHeights.map((height, index) => (
                    <Skeleton
                        key={index}
                        width="100%"
                        height={`${height}%`}
                        radius="6px"
                    />
                ))}
            </div>

            <div className="ar-chart-skeleton-labels">
                {Array.from(
                    { length: 6 },
                    (_, index) => (
                        <Skeleton
                            key={index}
                            width="35px"
                            height="10px"
                        />
                    )
                )}
            </div>
        </div>
    );
};

export default Loader;
