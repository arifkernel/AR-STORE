
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    Star,
    MessageSquare,
    BadgeCheck,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
    UserRound
} from "lucide-react";

import toast from "react-hot-toast";
import api, { getErrorMessage } from "../../services/api";
import useAuthStore from "../../store/authStore";
import "./ProductReviews.css";

const ratingLabels = [
    "Select your rating",
    "Very Poor",
    "Poor",
    "Average",
    "Good",
    "Excellent"
];

// ========================================
// STAR RATING COMPONENT
// ========================================

const RatingStars = ({
    rating = 0,
    interactive = false,
    onChange,
    disabled = false
}) => {
    const [hover, setHover] = useState(0);

    return (
        <div
            className={`ar-review-stars ${
                interactive ? "ar-review-stars-interactive" : ""
            }`}
            onMouseLeave={() => setHover(0)}
            aria-label={`${rating} out of 5 stars`}
        >
            {[1, 2, 3, 4, 5].map(star => {
                const active = star <= (hover || rating);

                const icon = (
                    <Star
                        size={interactive ? 32 : 17}
                        fill={active ? "currentColor" : "none"}
                        className={active ? "active" : ""}
                    />
                );

                return interactive ? (
                    <button
                        key={star}
                        type="button"
                        disabled={disabled}
                        aria-label={`Rate ${star} out of 5`}
                        aria-pressed={rating === star}
                        onMouseEnter={() => setHover(star)}
                        onFocus={() => setHover(star)}
                        onBlur={() => setHover(0)}
                        onClick={() => onChange(star)}
                    >
                        {icon}
                    </button>
                ) : (
                    <span key={star}>{icon}</span>
                );
            })}
        </div>
    );
};

// ========================================
// PRODUCT REVIEWS
// ========================================

const ProductReviews = ({
    productId,
    onRatingUpdate
}) => {
    const user = useAuthStore(state => state.user);

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    return (
        <ReviewContent
            key={`${productId}-${isAuthenticated ? user?.id : "guest"}`}
            productId={productId}
            onRatingUpdate={onRatingUpdate}
        />
    );
};

const ReviewContent = ({
    productId,
    onRatingUpdate
}) => {
    const location = useLocation();

    const user = useAuthStore(state => state.user);

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const isInitializing = useAuthStore(
        state => state.isInitializing
    );

    const isCustomer =
        isAuthenticated &&
        user?.role === "customer";

    const [reviews, setReviews] = useState([]);
    const [average, setAverage] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);

    const [myReview, setMyReview] = useState(null);
    const [canReview, setCanReview] = useState(false);

    const [isVerifiedPurchase, setIsVerifiedPurchase] =
        useState(false);

    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [editing, setEditing] = useState(false);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [refresh, setRefresh] = useState(0);

    const [loading, setLoading] = useState(true);

    const [eligibilityLoading, setEligibilityLoading] =
        useState(true);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const [eligibilityError, setEligibilityError] =
        useState("");

    // ====================================
    // FETCH PUBLIC REVIEWS
    // ====================================

    useEffect(() => {
        if (!productId) return;

        const controller = new AbortController();

        const loadReviews = async () => {
            setLoading(true);
            setError("");

            try {
                const { data } = await api.get(
                    `/reviews/product/${productId}`,
                    {
                        params: {
                            page,
                            limit: 5
                        },
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;

                setReviews(data.reviews || []);
                setAverage(Number(data.rating) || 0);
                setTotalReviews(data.totalReviews || 0);

                const pages = Math.max(
                    1,
                    data.totalPages || 1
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

        loadReviews();

        return () => controller.abort();

    }, [productId, page, refresh]);

    // ====================================
    // CHECK CUSTOMER REVIEW ELIGIBILITY
    // ====================================

    useEffect(() => {
        setMyReview(null);
        setCanReview(false);
        setIsVerifiedPurchase(false);
        setEligibilityError("");
        setEditing(false);
        setRating(0);
        setComment("");

        if (isInitializing) {
            setEligibilityLoading(true);
            return;
        }

        if (!productId || !isCustomer) {
            setEligibilityLoading(false);
            return;
        }

        const controller = new AbortController();

        const loadEligibility = async () => {
            setEligibilityLoading(true);

            try {
                const { data } = await api.get(
                    `/reviews/product/${productId}/me`,
                    {
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;

                setMyReview(data.review || null);

                setCanReview(
                    data.canReview === true
                );

                setIsVerifiedPurchase(
                    data.isVerifiedPurchase === true
                );

            } catch (err) {
                if (!controller.signal.aborted) {
                    setEligibilityError(
                        getErrorMessage(err)
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setEligibilityLoading(false);
                }
            }
        };

        loadEligibility();

        return () => controller.abort();

    }, [
        productId,
        isCustomer,
        isInitializing,
        user?.id,
        refresh
    ]);

    // ====================================
    // REFRESH REVIEW DATA
    // ====================================

    const refreshReviews = data => {
        setPage(1);
        setCanReview(false);
        setEligibilityLoading(true);
        setRefresh(value => value + 1);

        if (
            typeof onRatingUpdate === "function" &&
            Number.isFinite(data.rating) &&
            Number.isFinite(data.numReviews)
        ) {
            onRatingUpdate({
                rating: data.rating,
                numReviews: data.numReviews
            });
        }
    };

    // ====================================
    // SUBMIT OR UPDATE REVIEW
    // ====================================

    const handleSubmit = async event => {
        event.preventDefault();

        if (
            submitting ||
            eligibilityLoading ||
            isInitializing ||
            !isCustomer
        ) {
            return;
        }

        if (!canReview && !(editing && myReview)) {
            toast.error("You cannot submit another review.");
            return;
        }

        if (
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            toast.error("Please select a star rating.");
            return;
        }

        const trimmedComment = comment.trim();

        if (
            trimmedComment.length < 3 ||
            trimmedComment.length > 1000
        ) {
            toast.error(
                "Review must contain 3 to 1000 characters."
            );
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                rating,
                comment: trimmedComment
            };

            const response = editing && myReview
                ? await api.put(
                    `/reviews/${myReview._id}`,
                    payload
                )
                : await api.post(
                    `/reviews/product/${productId}`,
                    payload
                );

            toast.success(
                editing
                    ? "Review updated successfully!"
                    : "Thank you for your review!"
            );

            setRating(0);
            setComment("");
            setEditing(false);

            refreshReviews(response.data);

        } catch (err) {
            toast.error(getErrorMessage(err));

        } finally {
            setSubmitting(false);
        }
    };

    // ====================================
    // EDIT OWN REVIEW
    // ====================================

    const handleEdit = () => {
        if (!myReview || submitting || !isCustomer) {
            return;
        }

        setRating(myReview.rating);
        setComment(myReview.comment);
        setEditing(true);
    };

    // ====================================
    // DELETE OWN REVIEW
    // ====================================

    const handleDelete = async () => {
        if (!myReview || submitting || !isCustomer) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to delete your review?"
        );

        if (!confirmed) return;

        setSubmitting(true);

        try {
            const response = await api.delete(
                `/reviews/${myReview._id}`
            );

            toast.success("Review deleted.");

            setMyReview(null);
            setEditing(false);
            setRating(0);
            setComment("");

            refreshReviews(response.data);

        } catch (err) {
            toast.error(getErrorMessage(err));

        } finally {
            setSubmitting(false);
        }
    };

    const cancelEditing = () => {
        setEditing(false);
        setRating(0);
        setComment("");
    };

    const formatDate = date => {
        if (!date) return "";

        return new Date(date).toLocaleDateString(
            "en-IN",
            {
                day: "numeric",
                month: "short",
                year: "numeric"
            }
        );
    };

    const showForm =
        isCustomer &&
        !isInitializing &&
        !eligibilityLoading &&
        !eligibilityError &&
        (canReview || (editing && myReview));

    // ====================================
    // RENDER
    // ====================================

    return (
        <section className="ar-product-reviews">

            {/* SECTION HEADING */}

            <div className="ar-review-heading">
                <div>
                    <span className="ar-review-eyebrow">
                        CUSTOMER EXPERIENCE
                    </span>

                    <h2>Ratings & Reviews</h2>

                    <p>
                        Discover what customers think
                        about this product.
                    </p>
                </div>

                <MessageSquare size={30} />
            </div>

            {/* RATING SUMMARY */}

            <div className="ar-review-summary">
                <div className="ar-review-score">
                    {loading ? "—" : average.toFixed(1)}
                    <span>/5</span>
                </div>

                <RatingStars rating={Math.round(average)} />

                <p>
                    {totalReviews} customer{" "}
                    {totalReviews === 1 ? "review" : "reviews"}
                </p>
            </div>

            {/* LOGIN REQUIREMENT */}

            {!isInitializing && !isAuthenticated && (
                <div className="ar-review-notice">
                    <UserRound size={22} />

                    <div>
                        <h4>Want to share your experience?</h4>

                        <p>
                            Sign in to rate and review
                            this product.
                        </p>
                    </div>

                    <Link
                        to="/login"
                        state={{
                            from:
                                location.pathname +
                                location.search
                        }}
                        className="ar-review-login"
                    >
                        Sign In
                    </Link>
                </div>
            )}

            {/* ADMIN NOTICE */}

            {!isInitializing &&
                isAuthenticated &&
                !isCustomer && (
                    <div className="ar-review-notice">
                        <UserRound size={22} />

                        <div>
                            <h4>Customer reviews</h4>

                            <p>
                                Only customer accounts can
                                submit product reviews.
                            </p>
                        </div>
                    </div>
                )}

            {/* ELIGIBILITY LOADING */}

            {(isInitializing ||
                (isCustomer && eligibilityLoading)) && (
                <div className="ar-review-loading">
                    <Loader2 size={20} />
                    Checking review availability...
                </div>
            )}

            {/* ELIGIBILITY ERROR */}

            {isCustomer && eligibilityError && (
                <div className="ar-review-error">
                    <AlertCircle size={20} />

                    <span>{eligibilityError}</span>

                    <button
                        type="button"
                        onClick={() => setRefresh(v => v + 1)}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* REVIEW UNAVAILABLE */}

            {isCustomer &&
                !isInitializing &&
                !eligibilityLoading &&
                !eligibilityError &&
                !canReview &&
                !myReview && (
                    <div className="ar-review-notice">
                        <AlertCircle size={22} />

                        <div>
                            <h4>Review unavailable</h4>

                            <p>
                                Reviews are currently unavailable
                                for this account or product.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="ar-review-login"
                            onClick={() => setRefresh(v => v + 1)}
                        >
                            Retry
                        </button>
                    </div>
                )}

            {/* CUSTOMER'S OWN REVIEW */}

            {isCustomer &&
                !isInitializing &&
                !eligibilityLoading &&
                myReview &&
                !editing && (
                    <div className="ar-review-own">
                        <div className="ar-review-own-header">
                            <h3>Your Review</h3>

                            <div className="ar-review-actions">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={handleEdit}
                                    aria-label="Edit review"
                                >
                                    <Pencil size={17} />
                                </button>

                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={handleDelete}
                                    className="ar-review-delete"
                                    aria-label="Delete review"
                                >
                                    <Trash2 size={17} />
                                </button>
                            </div>
                        </div>

                        <RatingStars rating={myReview.rating} />

                        {myReview.isVerifiedPurchase && (
                            <span className="ar-review-verified">
                                <BadgeCheck size={15} />
                                Verified Purchase
                            </span>
                        )}

                        <p>{myReview.comment}</p>

                        {!myReview.isVisible && (
                            <span className="ar-review-hidden">
                                Hidden by administrator
                            </span>
                        )}
                    </div>
                )}

            {/* REVIEW FORM */}

            {showForm && (
                <form
                    className="ar-review-form"
                    onSubmit={handleSubmit}
                >
                    <h3>
                        {editing
                            ? "Edit Your Review"
                            : "Write a Review"}
                    </h3>

                    {isVerifiedPurchase ? (
                        <div className="ar-review-verified">
                            <BadgeCheck size={17} />
                            Verified Purchase
                        </div>
                    ) : (
                        <p>
                            Share your honest opinion
                            about this product.
                        </p>
                    )}

                    <div className="ar-review-rating-input">
                        <p>Rate your experience</p>

                        <RatingStars
                            rating={rating}
                            interactive
                            disabled={submitting}
                            onChange={setRating}
                        />

                        <span>{ratingLabels[rating]}</span>
                    </div>

                    <label htmlFor="ar-review-comment">
                        Your Review
                    </label>

                    <textarea
                        id="ar-review-comment"
                        value={comment}
                        onChange={event =>
                            setComment(event.target.value)
                        }
                        placeholder="Share your opinion about this product..."
                        maxLength={1000}
                        rows={5}
                        disabled={submitting}
                        required
                    />

                    <div className="ar-review-counter">
                        {comment.length}/1000 characters
                    </div>

                    <div className="ar-review-form-actions">

                        {editing && (
                            <button
                                type="button"
                                className="ar-review-cancel"
                                onClick={cancelEditing}
                                disabled={submitting}
                            >
                                Cancel
                            </button>
                        )}

                        <button
                            type="submit"
                            className="ar-review-submit"
                            disabled={
                                submitting ||
                                rating === 0 ||
                                comment.trim().length < 3
                            }
                        >
                            {submitting && (
                                <Loader2 size={18} />
                            )}

                            {submitting
                                ? "Saving..."
                                : editing
                                    ? "Update Review"
                                    : "Submit Review"}
                        </button>
                    </div>
                </form>
            )}

            {/* PUBLIC REVIEWS */}

            <div className="ar-review-list">
                <h3>Customer Reviews</h3>

                {loading ? (
                    <div className="ar-review-loading">
                        <Loader2 size={22} />
                        Loading reviews...
                    </div>
                ) : error ? (
                    <div className="ar-review-error">
                        <AlertCircle size={22} />

                        <span>{error}</span>

                        <button
                            type="button"
                            onClick={() => setRefresh(v => v + 1)}
                        >
                            Retry
                        </button>
                    </div>
                ) : reviews.length === 0 ? (
                    <div className="ar-review-empty">
                        <MessageSquare size={42} />

                        <h3>No reviews yet</h3>

                        <p>
                            Be the first customer to
                            review this product.
                        </p>
                    </div>
                ) : (
                    reviews.map(review => (
                        <article
                            className="ar-review-card"
                            key={review._id}
                        >
                            <div className="ar-review-card-header">

                                <div className="ar-review-avatar">
                                    {review.user?.avatar ? (
                                        <img
                                            src={review.user.avatar}
                                            alt=""
                                            loading="lazy"
                                            onError={event => {
                                                event.currentTarget.style.display =
                                                    "none";
                                            }}
                                        />
                                    ) : null}

                                    <span>
                                        {(review.user?.name || "C")
                                            .charAt(0)
                                            .toUpperCase()}
                                    </span>
                                </div>

                                <div className="ar-review-author">
                                    <h4>
                                        {review.user?.name ||
                                            "Customer"}
                                    </h4>

                                    {review.isVerifiedPurchase && (
                                        <span className="ar-review-verified">
                                            <BadgeCheck size={14} />
                                            Verified Purchase
                                        </span>
                                    )}
                                </div>

                                <time>
                                    {formatDate(review.createdAt)}
                                </time>
                            </div>

                            <RatingStars rating={review.rating} />

                            <p className="ar-review-comment">
                                {review.comment}
                            </p>
                        </article>
                    ))
                )}

                {/* PAGINATION */}

                {!loading && !error && totalPages > 1 && (
                    <div className="ar-review-pagination">
                        <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage(p => p - 1)}
                            aria-label="Previous review page"
                        >
                            <ChevronLeft size={20} />
                        </button>

                        <span>
                            Page {page} of {totalPages}
                        </span>

                        <button
                            type="button"
                            disabled={page >= totalPages}
                            onClick={() => setPage(p => p + 1)}
                            aria-label="Next review page"
                        >
                            <ChevronRight size={20} />
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
};

export default ProductReviews;
