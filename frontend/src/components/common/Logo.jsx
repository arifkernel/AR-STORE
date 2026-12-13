
import { useId } from "react";

import { Link } from "react-router-dom";

import {
    motion,
    useReducedMotion
} from "framer-motion";

import "./Logo.css";

const Logo = ({
    size = "medium",
    showText = true,
    showTagline = false,
    animated = true,
    linkTo = "/"
}) => {
    const gradientId = useId();

    const reduceMotion = useReducedMotion();

    const shouldAnimate =
        animated && !reduceMotion;

    const logoContent = (
        <>
            <motion.div
                className="ar-logo-symbol"
                initial={
                    shouldAnimate
                        ? { opacity: 0, scale: 0.8 }
                        : false
                }
                animate={{
                    opacity: 1,
                    scale: 1
                }}
                transition={{
                    duration: shouldAnimate ? 0.6 : 0
                }}
            >
                <svg
                    viewBox="0 0 144 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient
                            id={gradientId}
                            x1="0%"
                            y1="0%"
                            x2="100%"
                            y2="100%"
                        >
                            <stop
                                offset="0%"
                                stopColor="#8B5CF6"
                            />

                            <stop
                                offset="50%"
                                stopColor="#A78BFA"
                            />

                            <stop
                                offset="100%"
                                stopColor="#D946EF"
                            />
                        </linearGradient>
                    </defs>

                    <motion.path
                        d="M10 80 L38 20 L66 80 M22 56 H54"
                        stroke={`url(#${gradientId})`}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={
                            shouldAnimate
                                ? { pathLength: 0 }
                                : false
                        }
                        animate={{ pathLength: 1 }}
                        transition={{
                            duration: shouldAnimate ? 1 : 0,
                            ease: "easeInOut"
                        }}
                    />

                    <motion.path
                        d="M82 80 V20 H105 Q132 20 132 40 Q132 60 82 60 M105 60 L134 80"
                        stroke={`url(#${gradientId})`}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={
                            shouldAnimate
                                ? { pathLength: 0 }
                                : false
                        }
                        animate={{ pathLength: 1 }}
                        transition={{
                            duration: shouldAnimate ? 1 : 0,
                            delay: shouldAnimate ? 0.2 : 0,
                            ease: "easeInOut"
                        }}
                    />
                </svg>
            </motion.div>

            {showText && (
                <motion.div
                    className="ar-logo-content"
                    initial={
                        shouldAnimate
                            ? { opacity: 0, x: -12 }
                            : false
                    }
                    animate={{
                        opacity: 1,
                        x: 0
                    }}
                    transition={{
                        duration: shouldAnimate ? 0.6 : 0,
                        delay: shouldAnimate ? 0.5 : 0
                    }}
                >
                    <span className="ar-logo-text">
                        STORE
                    </span>

                    <span
                        className="ar-logo-line"
                        aria-hidden="true"
                    />

                    {showTagline && (
                        <span className="ar-logo-tagline">
                            Discover. Shop. Elevate.
                        </span>
                    )}
                </motion.div>
            )}
        </>
    );

    const className = [
        "ar-logo",
        `ar-logo-${size}`,
        shouldAnimate ? "ar-logo-animated" : ""
    ].filter(Boolean).join(" ");

    if (!linkTo) {
        return (
            <div
                className={className}
                role="img"
                aria-label="AR STORE"
            >
                {logoContent}
            </div>
        );
    }

    return (
        <Link
            to={linkTo}
            className={className}
            aria-label="AR STORE Home"
        >
            {logoContent}
        </Link>
    );
};

export default Logo;
