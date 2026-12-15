
import {
    motion,
    useReducedMotion
} from "framer-motion";

import Logo from "./Logo";
import "./LoadingScreen.css";

const particles = Array.from(
    { length: 24 },
    (_, index) => ({
        id: index,
        left: `${(index * 37 + 11) % 100}%`,
        top: `${(index * 53 + 17) % 100}%`,
        size: 2 + (index % 3),
        duration: 3 + (index % 5),
        delay: (index % 6) * 0.4
    })
);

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
                duration: reduceMotion ? 0 : 0.6
            }}
        >
            <div
                className="ar-loading-background"
                aria-hidden="true"
            >
                <div className="ar-loading-grid" />
                <div className="ar-loading-glow ar-glow-one" />
                <div className="ar-loading-glow ar-glow-two" />
                <div className="ar-loading-halo" />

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
                                        y: [0, -30, 0],
                                        opacity: [0.15, 0.8, 0.15]
                                    }
                            }
                            transition={{
                                duration: particle.duration,
                                delay: particle.delay,
                                repeat: reduceMotion ? 0 : Infinity,
                                ease: "easeInOut"
                            }}
                        />
                    ))}
                </div>
            </div>

            <div
                className="ar-loading-top"
                aria-hidden="true"
            >
                <span className="ar-loading-online-dot" />
                AR STORE
                <span className="ar-loading-top-divider" />
                EXPERIENCE
            </div>

            <div className="ar-loading-content">

                <div className="ar-loading-stage">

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
                                    scale: 0.8,
                                    y: 15
                                }
                        }
                        animate={{
                            opacity: 1,
                            scale: 1,
                            y: 0
                        }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.9,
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

                </div>

                <motion.div
                    className="ar-loading-indicator"
                    initial={
                        reduceMotion
                            ? false
                            : { opacity: 0, y: 10 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.5,
                        delay: reduceMotion ? 0 : 0.3
                    }}
                >
                    <div
                        className="ar-loading-progress"
                        aria-hidden="true"
                    >
                        <div className="ar-loading-progress-bar" />
                    </div>

                    <p className="ar-loading-message">
                        {message}
                    </p>

                    <div
                        className="ar-loading-dots"
                        aria-hidden="true"
                    >
                        <span />
                        <span />
                        <span />
                    </div>
                </motion.div>

            </div>

            <div className="ar-loading-footer">
                <div className="ar-loading-footer-line" />

                <div className="ar-loading-footer-text">
                    <p>The next generation of shopping</p>

                    <span>
                        Designed by Arif Rahaman
                    </span>
                </div>

                <div className="ar-loading-footer-line" />
            </div>
        </motion.div>
    );
};

export default LoadingScreen;
