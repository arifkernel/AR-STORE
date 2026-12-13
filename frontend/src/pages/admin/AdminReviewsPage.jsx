
import { useEffect, useState } from "react";

import {
    Star,
    Search,
    MessageSquare,
    Eye,
    EyeOff,
    BadgeCheck,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Loader2,
    AlertCircle,
    UserRound,
    Package,
    ShieldCheck,
    Filter
} from "lucide-react";

import toast from "react-hot-toast";

import api, {
    getErrorMessage
} from "../../services/api";

import "./AdminReviewsPage.css";

const PAGE_SIZE = 10;

const RatingStars = ({ rating }) => (
    <div
        className="ar-admin-review-stars"
        aria-label={`${rating} out of 5 stars`}
    >
        {[1, 2, 3, 4, 5].map(star => (
            <Star
                key={star}
                size={16}
                fill={star <= rating ? "currentColor" : "none"}
                className={star <= rating ? "active" : ""}
            />
        ))}

        <span>{rating}/5</span>
    </div>
);

const formatDate = value => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const AdminReviewsPage = () => {
    const [reviews, setReviews] = useState([]);

    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] =
        useState("");

    const [visibility, setVisibility] = useState("all");
    const [rating, setRating] = useState("all");

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalReviews, setTotalReviews] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [refresh, setRefresh] = useState(0);
    const [pendingReview, setPendingReview] =
        useState(null);

    const [confirmation, setConfirmation] =
        useState(null);

    // ========================================
    // DEBOUNCED SEARCH
    // ========================================

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 350);

        return () => clearTimeout(timer);
    }, [search]);

    // ========================================
    // FETCH REVIEWS
    // ========================================

    useEffect(() => {
        const controller = new AbortController();

        const fetchReviews = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get(
                    "/reviews/admin/all",
                    {
                        params: {
                            search: debouncedSearch,
                            visibility,
                            rating,
                            page,
                            limit: PAGE_SIZE
                        },
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;

                const data = response.data;

                const pages = Math.max(
                    1,
                    Number(data.totalPages) || 1
                );

                setReviews(
                    Array.isArray(data.reviews)
                        ? data.reviews
                        : []
                );

                setTotalReviews(
                    Number(data.totalReviews) || 0
                );

                setTotalPages(pages);

                if (page > pages) {
                    setPage(pages);
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchReviews();

        return () => controller.abort();
    }, [
        debouncedSearch,
        visibility,
        rating,
        page,
        refresh
    ]);

    // ========================================
    // REVIEW MODERATION
    // ========================================

    const requestModeration = review => {
        if (pendingReview) return;

        setConfirmation({
            id: review._id,
            isVisible: !review.isVisible
        });
    };

    const handleModeration = async () => {
        if (!confirmation || pendingReview) return;

        const { id, isVisible } = confirmation;

        setPendingReview(id);

        try {
            await api.patch(
                `/reviews/admin/${id}/visibility`,
                { isVisible }
            );

            toast.success(
                isVisible
                    ? "Review restored successfully."
                    : "Review hidden successfully."
            );

            setConfirmation(null);

            setRefresh(previous => previous + 1);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setPendingReview(null);
        }
    };

    // Close confirmation with Escape
    useEffect(() => {
        if (!confirmation) return;

        const handleKeyDown = event => {
            if (
                event.key === "Escape" &&
                !pendingReview
            ) {
                setConfirmation(null);
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [confirmation, pendingReview]);

    // ========================================
    // FILTER CONTROLS
    // ========================================

    const clearFilters = () => {
        setSearch("");
        setDebouncedSearch("");
        setVisibility("all");
        setRating("all");
        setPage(1);
    };

    const hasFilters =
        search !== "" ||
        visibility !== "all" ||
        rating !== "all";

    const visibleOnPage = reviews.filter(
        review => review.isVisible
    ).length;

    const hiddenOnPage = reviews.filter(
        review => !review.isVisible
    ).length;

    const averageOnPage = reviews.length
        ? (
            reviews.reduce(
                (sum, review) =>
                    sum + (Number(review.rating) || 0),
                0
            ) / reviews.length
        ).toFixed(1)
        : "—";

    // ========================================
    // PAGE RENDER
    // ========================================

    return (
        <div className="ar-admin-reviews-page">

            {/* PAGE HEADER */}

            <header className="ar-admin-review-header">
                <div>
                    <span className="ar-admin-review-eyebrow">
                        CUSTOMER EXPERIENCE
                    </span>

                    <h1>
                        Review <span>Management</span>
                    </h1>

                    <p>
                        Monitor customer feedback and
                        manage product review visibility.
                    </p>
                </div>

                <button
                    type="button"
                    className="ar-admin-review-refresh"
                    disabled={loading || Boolean(pendingReview)}
                    onClick={() =>
                        setRefresh(previous => previous + 1)
                    }
                >
                    <RefreshCw
                        size={17}
                        className={loading ? "spinning" : ""}
                    />

                    Refresh
                </button>
            </header>

            {/* STATISTICS */}

            <div className="ar-admin-review-stats">

                <div className="ar-admin-review-stat">
                    <div className="ar-admin-review-stat-icon purple">
                        <MessageSquare size={23} />
                    </div>

                    <span>Matching Reviews</span>

                    <strong>
                        {loading || error ? "—" : totalReviews}
                    </strong>

                    <small>Across all matching pages</small>
                </div>

                <div className="ar-admin-review-stat">
                    <div className="ar-admin-review-stat-icon green">
                        <Eye size={23} />
                    </div>

                    <span>Visible Reviews</span>

                    <strong>
                        {loading || error ? "—" : visibleOnPage}
                    </strong>

                    <small>On this page</small>
                </div>

                <div className="ar-admin-review-stat">
                    <div className="ar-admin-review-stat-icon red">
                        <EyeOff size={23} />
                    </div>

                    <span>Hidden Reviews</span>

                    <strong>
                        {loading || error ? "—" : hiddenOnPage}
                    </strong>

                    <small>On this page</small>
                </div>

                <div className="ar-admin-review-stat">
                    <div className="ar-admin-review-stat-icon gold">
                        <Star size={23} />
                    </div>

                    <span>Average Rating</span>

                    <strong>
                        {loading || error ? "—" : averageOnPage}
                    </strong>

                    <small>On this page, out of 5</small>
                </div>

            </div>

            {/* FILTERS */}

            <section className="ar-admin-review-filters">

                <div className="ar-admin-review-filter-title">
                    <Filter size={18} />

                    <h3>Filter Reviews</h3>

                    {hasFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="ar-admin-review-clear"
                        >
                            Clear Filters
                        </button>
                    )}
                </div>

                <div className="ar-admin-review-filter-grid">

                    <div className="ar-admin-review-search">
                        <Search size={19} />

                        <input
                            type="search"
                            value={search}
                            maxLength={100}
                            onChange={event =>
                                setSearch(event.target.value)
                            }
                            placeholder="Search product, customer or comment..."
                            aria-label="Search reviews"
                        />
                    </div>

                    <select
                        value={visibility}
                        aria-label="Filter by visibility"
                        onChange={event => {
                            setVisibility(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="all">
                            All Visibility
                        </option>

                        <option value="visible">
                            Visible Reviews
                        </option>

                        <option value="hidden">
                            Hidden Reviews
                        </option>
                    </select>

                    <select
                        value={rating}
                        aria-label="Filter by rating"
                        onChange={event => {
                            setRating(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="all">
                            All Ratings
                        </option>

                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                    </select>

                </div>

            </section>

            {/* REVIEW LIST */}

            <section className="ar-admin-review-list">

                <div className="ar-admin-review-list-heading">
                    <h2>Customer Reviews</h2>

                    <span>
                        {loading || error
                            ? "—"
                            : `${totalReviews} results`}
                    </span>
                </div>

                {loading ? (

                    <div className="ar-admin-review-state">
                        <Loader2
                            size={35}
                            className="spinning"
                        />

                        <h3>Loading Reviews</h3>

                        <p>
                            Fetching customer feedback...
                        </p>
                    </div>

                ) : error ? (

                    <div className="ar-admin-review-state error">
                        <AlertCircle size={40} />

                        <h3>Unable to Load Reviews</h3>

                        <p>{error}</p>

                        <button
                            type="button"
                            className="ar-admin-review-primary"
                            onClick={() =>
                                setRefresh(previous => previous + 1)
                            }
                        >
                            <RefreshCw size={16} />
                            Try Again
                        </button>
                    </div>

                ) : reviews.length === 0 ? (

                    <div className="ar-admin-review-state">
                        <MessageSquare size={48} />

                        <h3>No Reviews Found</h3>

                        <p>
                            {hasFilters
                                ? "Try changing your search or filters."
                                : "Customer reviews will appear here."}
                        </p>

                        {hasFilters && (
                            <button
                                type="button"
                                className="ar-admin-review-primary"
                                onClick={clearFilters}
                            >
                                Clear Filters
                            </button>
                        )}
                    </div>

                ) : (

                    <div className="ar-admin-review-cards">

                        {reviews.map(review => (

                            <article
                                key={review._id}
                                className={`ar-admin-review-card ${
                                    !review.isVisible
                                        ? "hidden-review"
                                        : ""
                                }`}
                            >

                                {/* CUSTOMER */}

                                <div className="ar-admin-review-card-top">

                                    <div className="ar-admin-review-customer">

                                        <div className="ar-admin-review-avatar">
                                            <UserRound size={22} />

                                            {review.user?.avatar && (
                                                <img
                                                    src={review.user.avatar}
                                                    alt=""
                                                    loading="lazy"
                                                    onError={event => {
                                                        event.currentTarget.style.display =
                                                            "none";
                                                    }}
                                                />
                                            )}
                                        </div>

                                        <div className="ar-admin-review-customer-info">

                                            <h4>
                                                {review.user?.name ||
                                                    "Unknown Customer"}
                                            </h4>

                                            {review.isVerifiedPurchase && (
                                                <span className="ar-admin-review-verified">
                                                    <BadgeCheck size={14} />

                                                    Verified Purchase
                                                </span>
                                            )}

                                        </div>

                                    </div>

                                    <div
                                        className={`ar-admin-review-status ${
                                            review.isVisible
                                                ? "visible"
                                                : "hidden"
                                        }`}
                                    >
                                        {review.isVisible ? (
                                            <Eye size={14} />
                                        ) : (
                                            <EyeOff size={14} />
                                        )}

                                        {review.isVisible
                                            ? "Visible"
                                            : "Hidden"}
                                    </div>

                                </div>

                                {/* PRODUCT */}

                                <div className="ar-admin-review-product">
                                    <Package size={18} />

                                    <div>
                                        <small>PRODUCT</small>

                                        <strong>
                                            {review.product?.name ||
                                                "Unavailable Product"}
                                        </strong>
                                    </div>
                                </div>

                                {/* RATING */}

                                <RatingStars
                                    rating={review.rating}
                                />

                                {/* COMMENT */}

                                <p className="ar-admin-review-comment">
                                    {review.comment}
                                </p>

                                {/* FOOTER */}

                                <div className="ar-admin-review-card-footer">

                                    <time>
                                        {formatDate(review.createdAt)}
                                    </time>

                                    <button
                                        type="button"
                                        disabled={Boolean(pendingReview)}
                                        onClick={() =>
                                            requestModeration(review)
                                        }
                                        className={`ar-admin-review-moderate ${
                                            review.isVisible
                                                ? "hide"
                                                : "restore"
                                        }`}
                                    >

                                        {pendingReview === review._id ? (

                                            <Loader2
                                                size={16}
                                                className="spinning"
                                            />

                                        ) : review.isVisible ? (

                                            <EyeOff size={16} />

                                        ) : (

                                            <Eye size={16} />

                                        )}

                                        {review.isVisible
                                            ? "Hide Review"
                                            : "Restore Review"}

                                    </button>

                                </div>

                            </article>

                        ))}

                    </div>

                )}

                {/* PAGINATION */}

                {!loading &&
                    !error &&
                    totalPages > 1 && (

                    <div className="ar-admin-review-pagination">

                        <span>
                            Showing{" "}
                            {(page - 1) * PAGE_SIZE + 1}
                            {" – "}
                            {Math.min(
                                page * PAGE_SIZE,
                                totalReviews
                            )}
                            {" of "}
                            {totalReviews} reviews
                        </span>

                        <div className="ar-admin-review-page-controls">

                            <button
                                type="button"
                                disabled={
                                    page <= 1 ||
                                    Boolean(pendingReview)
                                }
                                aria-label="Previous page"
                                onClick={() =>
                                    setPage(previous => previous - 1)
                                }
                            >
                                <ChevronLeft size={19} />
                            </button>

                            <span>
                                {page} / {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={
                                    page >= totalPages ||
                                    Boolean(pendingReview)
                                }
                                aria-label="Next page"
                                onClick={() =>
                                    setPage(previous => previous + 1)
                                }
                            >
                                <ChevronRight size={19} />
                            </button>

                        </div>

                    </div>

                )}

            </section>

            {/* MODERATION INFORMATION */}

            <div className="ar-admin-review-information">

                <ShieldCheck size={23} />

                <div>
                    <h4>Review Moderation Policy</h4>

                    <p>
                        Hide reviews containing spam,
                        abusive language or inappropriate
                        content. Hidden reviews are removed
                        from public view and excluded from
                        product ratings. Restoring a review
                        makes it visible again.
                    </p>
                </div>

            </div>

            {/* CONFIRMATION DIALOG */}

            {confirmation && (

                <div
                    className="ar-admin-review-overlay"
                    onClick={event => {
                        if (
                            event.target === event.currentTarget &&
                            !pendingReview
                        ) {
                            setConfirmation(null);
                        }
                    }}
                >

                    <div
                        className="ar-admin-review-dialog"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="ar-review-dialog-title"
                    >

                        <div
                            className={`ar-admin-review-dialog-icon ${
                                confirmation.isVisible
                                    ? "restore"
                                    : "hide"
                            }`}
                        >
                            {confirmation.isVisible ? (
                                <Eye size={30} />
                            ) : (
                                <EyeOff size={30} />
                            )}
                        </div>

                        <h2 id="ar-review-dialog-title">
                            {confirmation.isVisible
                                ? "Restore Review?"
                                : "Hide Review?"}
                        </h2>

                        <p>
                            {confirmation.isVisible
                                ? "This review will become publicly visible and contribute to the product's average rating again."
                                : "This review will no longer appear on the product page and will be excluded from the average rating. You can restore it later."}
                        </p>

                        <div className="ar-admin-review-dialog-actions">

                            <button
                                type="button"
                                autoFocus
                                className="ar-admin-review-cancel"
                                disabled={Boolean(pendingReview)}
                                onClick={() =>
                                    setConfirmation(null)
                                }
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                disabled={Boolean(pendingReview)}
                                className={`ar-admin-review-confirm ${
                                    confirmation.isVisible
                                        ? "restore"
                                        : "hide"
                                }`}
                                onClick={handleModeration}
                            >

                                {pendingReview && (
                                    <Loader2
                                        size={17}
                                        className="spinning"
                                    />
                                )}

                                {pendingReview
                                    ? "Updating..."
                                    : confirmation.isVisible
                                        ? "Restore Review"
                                        : "Hide Review"}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
};

export default AdminReviewsPage;
