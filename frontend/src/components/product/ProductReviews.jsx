
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

const ProductReviews = ({
    productId,
    onRatingUpdate
}) => {
    return (
        <ReviewContent
            key={productId}
            productId={productId}
            onRatingUpdate={onRatingUpdate}
        />
    );
};

const ReviewContent = ({
    productId,
    onRatingUpdate
}) => {
    const user = useAuthStore(state => state.user);

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const [reviews, setReviews] = useState([]);
    const [average, setAverage] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);

    const [myReview, setMyReview] = useState(null);
    const [canReview, setCanReview] = useState(false);

    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [editing, setEditing] = useState(false);

    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [refresh, setRefresh] = useState(0);

    const [loading, setLoading] = useState(true);
    const [eligibilityLoading, setEligibilityLoading] =
        useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [eligibilityError, setEligibilityError] =
        useState("");

    // Fetch public product reviews
    useEffect(() => {
        if (!productId) return;

        const controller = new AbortController();

        const loadReviews = async () => {
            setLoading(true);
            setError("");

            try {
                const response = await api.get(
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

                const data = response.data;

                setReviews(data.reviews || []);
                setAverage(Number(data.rating) || 0);
                setTotalReviews(data.totalReviews || 0);
                setTotalPages(Math.max(1, data.totalPages || 1));

                if (
                    page > 1 &&
                    page > Math.max(1, data.totalPages || 1)
                ) {
                    setPage(Math.max(1, data.totalPages || 1));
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

    // Check verified purchase eligibility
    useEffect(() => {
        setMyReview(null);
        setCanReview(false);
        setEligibilityError("");
        setEditing(false);
        setRating(0);
        setComment("");

        if (
            !productId ||
            !isAuthenticated ||
            user?.role !== "customer"
        ) {
            setEligibilityLoading(false);
            return;
        }

        const controller = new AbortController();

        const loadEligibility = async () => {
            setEligibilityLoading(true);

            try {
                const response = await api.get(
                    `/reviews/product/${productId}/me`,
                    {
                        signal: controller.signal
                    }
                );

                if (controller.signal.aborted) return;

                setMyReview(response.data.review || null);
                setCanReview(Boolean(response.data.canReview));
            } catch (err) {
                if (!controller.signal.aborted) {
                    setEligibilityError(getErrorMessage(err));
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
        isAuthenticated,
        user?.id,
        user?.role,
        refresh
    ]);

    const refreshReviews = data => {
        setPage(1);
        setRefresh(value => value + 1);

        if (typeof onRatingUpdate === "function") {
            onRatingUpdate({
                rating: data.rating,
                numReviews: data.numReviews
            });
        }
    };

    // Submit or update a review
    const handleSubmit = async event => {
        event.preventDefault();

        if (submitting || eligibilityLoading) return;

        if (
            !isAuthenticated ||
            user?.role !== "customer" ||
            (!canReview && !(editing && myReview))
        ) {
            return;
        }

        if (rating < 1 || rating > 5) {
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

    // Edit own review
    const handleEdit = () => {
        if (!myReview || submitting) return;

        setRating(myReview.rating);
        setComment(myReview.comment);
        setEditing(true);
    };

    // Delete own review
    const handleDelete = async () => {
        if (!myReview || submitting) return;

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
        isAuthenticated &&
        user?.role === "customer" &&
        !eligibilityLoading &&
        !eligibilityError &&
        (canReview || (editing && myReview));

    return (
        <section className="ar-product-reviews">

            {/* Section heading */}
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

            {/* Rating summary */}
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

            {/* Login requirement */}
            {!isAuthenticated && (
                <div className="ar-review-notice">
                    <UserRound size={22} />

                    <div>
                        <h4>Want to share your experience?</h4>
                        <p>
                            Sign in to review your
                            delivered purchases.
                        </p>
                    </div>

                    <Link
                        to="/login"
                        state={{
                            from: `/product/${productId}`
                        }}
                        className="ar-review-login"
                    >
                        Sign In
                    </Link>
                </div>
            )}

            {/* Eligibility loading */}
            {eligibilityLoading && (
                <div className="ar-review-loading">
                    <Loader2 size={20} />
                    Checking review eligibility...
                </div>
            )}

            {/* Eligibility error */}
            {eligibilityError && (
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

            {/* Purchase requirement */}
            {isAuthenticated &&
                user?.role === "customer" &&
                !eligibilityLoading &&
                !eligibilityError &&
                !canReview &&
                !myReview && (
                    <div className="ar-review-notice">
                        <BadgeCheck size={24} />

                        <div>
                            <h4>Verified purchases only</h4>
                            <p>
                                You can review this product
                                once your order is delivered.
                            </p>
                        </div>

                        <Link
                            to="/account/orders"
                            className="ar-review-login"
                        >
                            My Orders
                        </Link>
                    </div>
                )}

            {/* Customer's own review */}
            {myReview && !editing && (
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

                    <p>{myReview.comment}</p>

                    {!myReview.isVisible && (
                        <span className="ar-review-hidden">
                            Hidden by administrator
                        </span>
                    )}
                </div>
            )}

            {/* Review form */}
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

                    <div className="ar-review-verified">
                        <BadgeCheck size={17} />
                        Verified Purchase
                    </div>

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
                        placeholder="Share your experience with this product..."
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

            {/* Public reviews */}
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
                            Be the first verified customer
                            to review this product.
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
