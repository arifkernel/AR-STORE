
import {
    useEffect,
    useRef,
    useId
} from "react";

import { createPortal } from "react-dom";

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import {
    X,
    Trash2,
    AlertTriangle,
    CheckCircle2,
    Info,
    ArrowRight
} from "lucide-react";

import toast from "react-hot-toast";

import useUIStore from "../../store/uiStore";

import "./ConfirmationDialog.css";

// ========================================
// CONFIRMATION VARIANTS
// ========================================

const variants = {
    danger: {
        icon: Trash2,
        label: "IMPORTANT ACTION",
        notice: "Please review this action before continuing."
    },

    warning: {
        icon: AlertTriangle,
        label: "CONFIRM ACTION",
        notice: "Make sure you want to proceed."
    },

    success: {
        icon: CheckCircle2,
        label: "CONFIRM APPROVAL",
        notice: null
    },

    info: {
        icon: Info,
        label: "CONFIRMATION REQUIRED",
        notice: null
    }
};

// ========================================
// CONFIRMATION DIALOG
// ========================================

const ConfirmationDialog = () => {
    const reduceMotion = useReducedMotion();

    const titleId = useId();
    const descriptionId = useId();

    const dialogRef = useRef(null);
    const cancelButtonRef = useRef(null);
    const actionLock = useRef(false);

    // ====================================
    // UI STORE
    // ====================================

    const confirmation = useUIStore(
        state => state.confirmation
    );

    const closeConfirmation = useUIStore(
        state => state.closeConfirmation
    );

    const confirmAction = useUIStore(
        state => state.confirmAction
    );

    const isOpen = Boolean(confirmation);

    const variant = Object.hasOwn(
        variants,
        confirmation?.variant
    )
        ? confirmation.variant
        : "danger";

    const config = variants[variant];

    const Icon = config.icon;

    // ====================================
    // FOCUS AND KEYBOARD MANAGEMENT
    // ====================================

    useEffect(() => {
        if (!isOpen) return;

        actionLock.current = false;

        const previousFocus =
            document.activeElement;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        const focusFrame = requestAnimationFrame(
            () => cancelButtonRef.current?.focus()
        );

        const handleKeyDown = event => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();

                closeConfirmation();

                return;
            }

            if (
                event.key !== "Tab" ||
                !dialogRef.current
            ) {
                return;
            }

            const focusableElements = Array.from(
                dialogRef.current.querySelectorAll(
                    'button:not([disabled]), a[href], [tabindex="0"]'
                )
            ).filter(
                element =>
                    element.getClientRects().length > 0
            );

            if (!focusableElements.length) {
                event.preventDefault();

                dialogRef.current.focus();

                return;
            }

            const first = focusableElements[0];

            const last = focusableElements[
                focusableElements.length - 1
            ];

            if (
                !dialogRef.current.contains(
                    document.activeElement
                )
            ) {
                event.preventDefault();

                first.focus();

                return;
            }

            if (
                event.shiftKey &&
                document.activeElement === first
            ) {
                event.preventDefault();

                last.focus();
            } else if (
                !event.shiftKey &&
                document.activeElement === last
            ) {
                event.preventDefault();

                first.focus();
            }
        };

        document.addEventListener(
            "keydown",
            handleKeyDown,
            true
        );

        return () => {
            cancelAnimationFrame(focusFrame);

            document.body.style.overflow =
                previousOverflow;

            document.removeEventListener(
                "keydown",
                handleKeyDown,
                true
            );

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus({
                    preventScroll: true
                });
            }
        };
    }, [isOpen, closeConfirmation]);

    // ====================================
    // CONFIRM ACTION
    // ====================================

    const handleConfirm = async () => {
        if (
            actionLock.current ||
            !useUIStore.getState().confirmation
        ) {
            return;
        }

        actionLock.current = true;

        try {
            await confirmAction();
        } catch {
            toast.error(
                "Unable to complete the action. Please try again."
            );
        } finally {
            actionLock.current = false;
        }
    };

    // ====================================
    // CANCEL ACTION
    // ====================================

    const handleCancel = () => {
        closeConfirmation();
    };

    // ====================================
    // ANIMATION CONFIGURATION
    // ====================================

    const dialogVariants = {
        hidden: {
            opacity: 0,
            scale: reduceMotion ? 1 : 0.88,
            y: reduceMotion ? 0 : 20
        },

        visible: {
            opacity: 1,
            scale: 1,
            y: 0,

            transition: reduceMotion
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 320,
                    damping: 26
                }
        },

        exit: {
            opacity: 0,
            scale: reduceMotion ? 1 : 0.92,
            y: reduceMotion ? 0 : 12,

            transition: {
                duration: reduceMotion ? 0 : 0.18
            }
        }
    };

    // ====================================
    // RENDER
    // ====================================

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="ar-confirmation-root"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.2
                    }}
                >
                    {/* Backdrop */}

                    <div
                        className="ar-confirmation-backdrop"
                        onClick={handleCancel}
                        aria-hidden="true"
                    />

                    {/* Confirmation Card */}

                    <motion.div
                        ref={dialogRef}
                        className={`ar-confirmation-dialog ar-confirmation-${variant}`}
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby={titleId}
                        aria-describedby={descriptionId}
                        tabIndex={-1}
                        variants={dialogVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        {/* Decorative Glow */}

                        <div
                            className="ar-confirmation-glow"
                            aria-hidden="true"
                        />

                        {/* Close Button */}

                        <button
                            type="button"
                            className="ar-confirmation-close"
                            aria-label="Close confirmation dialog"
                            onClick={handleCancel}
                        >
                            <X size={22} />
                        </button>

                        {/* Animated Icon */}

                        <motion.div
                            className="ar-confirmation-icon"
                            initial={
                                reduceMotion
                                    ? false
                                    : {
                                        scale: 0.5,
                                        opacity: 0
                                    }
                            }
                            animate={{
                                scale: 1,
                                opacity: 1
                            }}
                            transition={{
                                type: "spring",
                                stiffness: 280,
                                damping: 20,
                                delay: reduceMotion ? 0 : 0.08
                            }}
                            aria-hidden="true"
                        >
                            <div className="ar-confirmation-icon-ring" />

                            <Icon
                                size={36}
                                strokeWidth={1.8}
                            />
                        </motion.div>

                        {/* Confirmation Content */}

                        <div className="ar-confirmation-content">

                            <span className="ar-confirmation-label">
                                {config.label}
                            </span>

                            <h2 id={titleId}>
                                {confirmation.title ||
                                    "Are you sure?"}
                            </h2>

                            <p id={descriptionId}>
                                {confirmation.message ||
                                    "Do you want to continue?"}
                            </p>

                        </div>

                        {/* Warning Notice */}

                        {config.notice && (
                            <div className="ar-confirmation-notice">

                                <AlertTriangle size={17} />

                                <span>
                                    {config.notice}
                                </span>

                            </div>
                        )}

                        {/* Action Buttons */}

                        <div className="ar-confirmation-actions">

                            <button
                                ref={cancelButtonRef}
                                type="button"
                                className="ar-confirmation-cancel"
                                onClick={handleCancel}
                            >
                                {confirmation.cancelText ||
                                    "Cancel"}
                            </button>

                            <button
                                type="button"
                                className="ar-confirmation-submit"
                                onClick={handleConfirm}
                            >
                                <Icon size={17} />

                                {confirmation.confirmText ||
                                    "Confirm"}

                                <ArrowRight
                                    size={15}
                                    className="ar-confirmation-arrow"
                                />
                            </button>

                        </div>

                    </motion.div>

                </motion.div>
            )}
        </AnimatePresence>,

        document.body
    );
};

export default ConfirmationDialog;
