
import {
    motion,
    useReducedMotion
} from "framer-motion";

import Logo from "./Logo";

import "./LoadingScreen.css";

// ========================================
// BACKGROUND PARTICLES
// ========================================

const particles = Array.from(
    { length: 24 },
    (_, index) => ({
        id: index,
        left: `${(index * 37 + 11) % 100}%`,
        top: `${(index * 53 + 17) % 100}%`,
        size: 2 + (index % 4),
        duration: 3 + (index % 5),
        delay: (index % 6) * 0.4
    })
);

// ========================================
// LOADING SCREEN COMPONENT
// ========================================

const LoadingScreen = ({
    message = "Preparing your experience"
}) => {
    const reduceMotion = useReducedMotion();

    return (
        <motion.div
            className="ar-loading-screen"
            role="status"
            aria-live="polite"
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
                duration: reduceMotion ? 0 : 0.5
            }}
        >
            {/* Background Effects */}

            <div
                className="ar-loading-background"
                aria-hidden="true"
            >
                <div className="ar-loading-grid" />

                <div className="ar-loading-glow ar-glow-one" />

                <div className="ar-loading-glow ar-glow-two" />

                <div className="ar-loading-particles">
                    {particles.map(particle => (
                        <motion.span
                            key={particle.id}
                            className="ar-loading-particle"
                            style={{
                                left: particle.left,
                                top: particle.top,
                                width: particle.size,
                                height: particle.size
                            }}
                            animate={
                                reduceMotion
                                    ? { opacity: 0.5 }
                                    : {
                                        y: [0, -25, 0],
                                        opacity: [0.2, 0.9, 0.2]
                                    }
                            }
                            transition={{
                                duration: particle.duration,
                                delay: particle.delay,
                                repeat: reduceMotion
                                    ? 0
                                    : Infinity,
                                ease: "easeInOut"
                            }}
                        />
                    ))}
                </div>
            </div>

            {/* Main Loading Content */}

            <div className="ar-loading-content">

                <div
                    className="ar-loading-orbits"
                    aria-hidden="true"
                >
                    <div className="ar-orbit ar-orbit-one" />

                    <div className="ar-orbit ar-orbit-two" />

                    <div className="ar-orbit ar-orbit-three" />
                </div>

                <motion.div
                    className="ar-loading-brand"
                    initial={
                        reduceMotion
                            ? false
                            : {
                                opacity: 0,
                                scale: 0.85
                            }
                    }
                    animate={{
                        opacity: 1,
                        scale: 1
                    }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.8,
                        ease: "easeOut"
                    }}
                >
                    <Logo
                        size="xl"
                        showText={true}
                        showTagline={true}
                        animated={!reduceMotion}
                        linkTo={null}
                    />
                </motion.div>

                {/* Animated Loading Indicator */}

                <div
                    className="ar-loading-progress"
                    aria-hidden="true"
                >
                    <div className="ar-loading-progress-bar" />
                </div>

                {/* Loading Message */}

                <motion.p
                    className="ar-loading-message"
                    animate={
                        reduceMotion
                            ? { opacity: 1 }
                            : {
                                opacity: [0.5, 1, 0.5]
                            }
                    }
                    transition={{
                        duration: 2,
                        repeat: reduceMotion
                            ? 0
                            : Infinity
                    }}
                >
                    {message}
                </motion.p>

                {/* Animated Dots */}

                <div
                    className="ar-loading-dots"
                    aria-hidden="true"
                >
                    {[0, 1, 2].map(index => (
                        <motion.span
                            key={index}
                            animate={
                                reduceMotion
                                    ? { opacity: 1 }
                                    : {
                                        y: [0, -6, 0],
                                        opacity: [0.4, 1, 0.4]
                                    }
                            }
                            transition={{
                                duration: 1,
                                delay: index * 0.15,
                                repeat: reduceMotion
                                    ? 0
                                    : Infinity
                            }}
                        />
                    ))}
                </div>

            </div>

            {/* Bottom Branding */}

            <div className="ar-loading-footer">
                <span className="ar-loading-footer-line" />

                <p>
                    The next generation of shopping
                </p>

                <span className="ar-loading-footer-line" />
            </div>

        </motion.div>
    );
};

export default LoadingScreen;
