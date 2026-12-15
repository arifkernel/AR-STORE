
import { useState, useEffect } from "react";

import {
    motion,
    AnimatePresence,
    useReducedMotion,
    useMotionValue,
    useSpring,
    useTransform
} from "framer-motion";

import { Link } from "react-router-dom";

import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Sparkles,
    Headphones,
    Gamepad2,
    Smartphone,
    Watch,
    Pause,
    Play
} from "lucide-react";

import "./HeroBanner.css";

// ========================================
// HERO COLLECTIONS
// ========================================

const slides = [
    {
        id: 1,
        label: "NEXT GENERATION GAMING",
        title: "PlayStation 5.",
        highlight: "Play Beyond Limits.",
        description:
            "Enter extraordinary worlds. Discover immersive gaming and next-generation entertainment with PlayStation.",
        buttonText: "Explore PlayStation",
        link: "/shop?search=PlayStation",
        image: "/images/hero/ps5.png",
        imageAlt: "PlayStation 5 and DualSense controller",
        icon: Gamepad2,
        color: "#8b5cf6",
        glow: "rgba(139, 92, 246, 0.35)"
    },
    {
        id: 2,
        label: "POWER YOUR DREAMS",
        title: "Xbox Series X.",
        highlight: "Power Unleashed.",
        description:
            "Experience incredible gaming worlds, powerful performance and endless entertainment.",
        buttonText: "Explore Xbox",
        link: "/shop?search=Xbox",
        image: "/images/hero/xbox.png",
        imageAlt: "Xbox Series X and wireless controller",
        icon: Gamepad2,
        color: "#a78bfa",
        glow: "rgba(139, 92, 246, 0.30)"
    },
    {
        id: 3,
        label: "EXTRAORDINARY TECHNOLOGY",
        title: "Apple iPhone.",
        highlight: "Beyond Ordinary.",
        description:
            "Discover iconic design, incredible photography and powerful technology built around your everyday life.",
        buttonText: "Explore iPhone",
        link: "/shop?search=iPhone",
        image: "/images/hero/iphone.png",
        imageAlt: "Premium Apple iPhone",
        icon: Smartphone,
        color: "#c084fc",
        glow: "rgba(192, 132, 252, 0.30)"
    },
    {
        id: 4,
        label: "PREMIUM AUDIO COLLECTION",
        title: "Experience",
        highlight: "Premium Sound.",
        description:
            "Immerse yourself in exceptional sound. Discover premium headphones designed for every beat.",
        buttonText: "Explore Audio",
        link: "/shop?search=headphones",
        image: "/images/hero/headphones.webp",
        imageAlt: "Premium wireless headphones",
        icon: Headphones,
        color: "#8b5cf6",
        glow: "rgba(139, 92, 246, 0.30)"
    },
    {
        id: 5,
        label: "LEVEL UP YOUR GAME",
        title: "Ultimate Gaming.",
        highlight: "Built to Win.",
        description:
            "Upgrade your gaming setup with precision controls, premium accessories and immersive technology.",
        buttonText: "Explore Gaming",
        link: "/shop?category=Gaming",
        image: "/images/hero/gaming.webp",
        imageAlt: "Premium gaming controller",
        icon: Gamepad2,
        color: "#d946ef",
        glow: "rgba(217, 70, 239, 0.28)"
    },
    {
        id: 6,
        label: "SMART TECHNOLOGY",
        title: "Stay Ahead.",
        highlight: "Live Smarter.",
        description:
            "Discover intelligent technology that complements your lifestyle and keeps you connected.",
        buttonText: "Explore Smartwatches",
        link: "/shop?search=smartwatch",
        image: "/images/hero/smartwatch.webp",
        imageAlt: "Premium smartwatch",
        icon: Watch,
        color: "#a78bfa",
        glow: "rgba(167, 139, 250, 0.28)"
    }
];

const SLIDE_DURATION = 6500;

const formatNumber = number =>
    String(number).padStart(2, "0");

// ========================================
// BACKGROUND PARTICLES
// ========================================

const particles = Array.from(
    { length: 22 },
    (_, index) => ({
        id: index,
        left: `${(index * 37 + 11) % 100}%`,
        top: `${(index * 23 + 17) % 100}%`,
        size: index % 3 === 0 ? 4 : 2,
        duration: 4 + index % 5,
        delay: index * 0.17
    })
);

const HeroParticles = () => (
    <div
        className="ar-hero-particles"
        aria-hidden="true"
    >
        {particles.map(particle => (
            <span
                key={particle.id}
                className="ar-hero-particle"
                style={{
                    left: particle.left,
                    top: particle.top,
                    width: particle.size,
                    height: particle.size,
                    animationDuration:
                        `${particle.duration}s`,
                    animationDelay:
                        `${particle.delay}s`
                }}
            />
        ))}
    </div>
);

// ========================================
// INTERACTIVE 3D PRODUCT SHOWCASE
// ========================================

const HeroProduct = ({ slide, paused }) => {
    const reduceMotion = useReducedMotion();

    const [imageFailed, setImageFailed] =
        useState(false);

    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);

    const smoothX = useSpring(mouseX, {
        stiffness: 100,
        damping: 20
    });

    const smoothY = useSpring(mouseY, {
        stiffness: 100,
        damping: 20
    });

    const rotateX = useTransform(
        smoothY,
        [-0.5, 0.5],
        [16, -16]
    );

    const rotateY = useTransform(
        smoothX,
        [-0.5, 0.5],
        [-18, 18]
    );

    const moveX = useTransform(
        smoothX,
        [-0.5, 0.5],
        [-26, 26]
    );

    const moveY = useTransform(
        smoothY,
        [-0.5, 0.5],
        [-18, 18]
    );

    const Icon = slide.icon;

    const handlePointerMove = event => {
        if (
            reduceMotion ||
            paused ||
            event.pointerType !== "mouse"
        ) return;

        const bounds =
            event.currentTarget.getBoundingClientRect();

        if (!bounds.width || !bounds.height) return;

        mouseX.set(
            (event.clientX - bounds.left) /
            bounds.width - 0.5
        );

        mouseY.set(
            (event.clientY - bounds.top) /
            bounds.height - 0.5
        );
    };

    const resetPointer = () => {
        mouseX.set(0);
        mouseY.set(0);
    };

    return (
        <div
            className="ar-hero-product"
            onPointerMove={handlePointerMove}
            onPointerLeave={resetPointer}
            onPointerCancel={resetPointer}
        >
            <div
                className="ar-hero-product-glow"
                aria-hidden="true"
            />

            <div
                className="ar-hero-energy-core"
                aria-hidden="true"
            />

            <div
                className="ar-hero-orbit ar-hero-orbit-one"
                aria-hidden="true"
            />

            <div
                className="ar-hero-orbit ar-hero-orbit-two"
                aria-hidden="true"
            />

            <div
                className="ar-hero-orbit ar-hero-orbit-three"
                aria-hidden="true"
            />

            <div
                className="ar-hero-product-number"
                aria-hidden="true"
            >
                {formatNumber(slide.id)}
            </div>

            <div
                className="ar-hero-platform"
                aria-hidden="true"
            >
                <div className="ar-hero-platform-inner" />
                <div className="ar-hero-platform-light" />
            </div>

            <div
                className="ar-hero-product-shadow"
                aria-hidden="true"
            />

            <motion.div
                className="ar-hero-parallax"
                style={{
                    rotateX:
                        reduceMotion || paused ? 0 : rotateX,
                    rotateY:
                        reduceMotion || paused ? 0 : rotateY,
                    x: reduceMotion || paused ? 0 : moveX,
                    y: reduceMotion || paused ? 0 : moveY
                }}
            >
                <motion.div
                    className="ar-hero-product-reveal"
                    initial={
                        reduceMotion
                            ? false
                            : {
                                opacity: 0,
                                scale: 0.82,
                                y: 35
                            }
                    }
                    animate={{
                        opacity: 1,
                        scale: 1,
                        y: 0
                    }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.75,
                        ease: [0.22, 1, 0.36, 1]
                    }}
                >
                    <div
                        className={`ar-hero-product-floating ${
                            slide.image.endsWith(".png")
                                ? "ar-hero-transparent"
                                : ""
                        }`}
                    >
                        {!imageFailed ? (
                            <img
                                src={slide.image}
                                alt={slide.imageAlt}
                                draggable={false}
                                loading="eager"
                                onError={() =>
                                    setImageFailed(true)
                                }
                            />
                        ) : (
                            <div
                                className="ar-hero-product-fallback"
                                role="img"
                                aria-label={slide.imageAlt}
                            >
                                <Icon
                                    size={180}
                                    strokeWidth={1}
                                    aria-hidden="true"
                                />
                            </div>
                        )}
                    </div>
                </motion.div>
            </motion.div>

            <div
                className="ar-hero-hud ar-hero-hud-top"
                aria-hidden="true"
            >
                <span />
                FEATURED COLLECTION
            </div>

            <div
                className="ar-hero-hud ar-hero-hud-bottom"
                aria-hidden="true"
            >
                AR / {formatNumber(slide.id)}
            </div>
        </div>
    );
};

// ========================================
// MAIN HERO BANNER
// ========================================

const HeroBanner = () => {
    const reduceMotion = useReducedMotion();

    const [activeSlide, setActiveSlide] =
        useState(0);

    const [isPaused, setIsPaused] =
        useState(false);

    const [isHovered, setIsHovered] =
        useState(false);

    const [hasFocus, setHasFocus] =
        useState(false);

    const [pageVisible, setPageVisible] =
        useState(() => !document.hidden);

    const slide = slides[activeSlide];

    const animationsPaused =
        isPaused || !pageVisible;

    const canAutoPlay =
        !isPaused &&
        !isHovered &&
        !hasFocus &&
        !reduceMotion &&
        pageVisible;

    // Pause slideshow in background tabs

    useEffect(() => {
        const handleVisibility = () => {
            setPageVisible(!document.hidden);
        };

        document.addEventListener(
            "visibilitychange",
            handleVisibility
        );

        return () => {
            document.removeEventListener(
                "visibilitychange",
                handleVisibility
            );
        };
    }, []);

    // Automatic slideshow

    useEffect(() => {
        if (!canAutoPlay) return;

        const timer = window.setTimeout(() => {
            setActiveSlide(previous =>
                (previous + 1) % slides.length
            );
        }, SLIDE_DURATION);

        return () => window.clearTimeout(timer);
    }, [activeSlide, canAutoPlay]);

    // Preload next product image

    useEffect(() => {
        const nextIndex =
            (activeSlide + 1) % slides.length;

        const image = new Image();
        image.src = slides[nextIndex].image;
    }, [activeSlide]);

    const nextSlide = () => {
        setActiveSlide(previous =>
            (previous + 1) % slides.length
        );
    };

    const previousSlide = () => {
        setActiveSlide(previous =>
            (previous - 1 + slides.length) %
            slides.length
        );
    };

    const reveal = delay => ({
        initial: reduceMotion
            ? false
            : { opacity: 0, y: 24 },

        animate: {
            opacity: 1,
            y: 0
        },

        transition: {
            duration: reduceMotion ? 0 : 0.55,
            delay: reduceMotion ? 0 : delay,
            ease: [0.22, 1, 0.36, 1]
        }
    });

    return (
        <section
            className={`ar-hero-section ${
                animationsPaused
                    ? "ar-hero-paused"
                    : ""
            }`}
            aria-label="Featured collections"
            aria-roledescription="carousel"
            onPointerEnter={event => {
                if (event.pointerType === "mouse") {
                    setIsHovered(true);
                }
            }}
            onPointerLeave={() =>
                setIsHovered(false)
            }
            onFocusCapture={() =>
                setHasFocus(true)
            }
            onBlurCapture={event => {
                if (
                    !event.currentTarget.contains(
                        event.relatedTarget
                    )
                ) {
                    setHasFocus(false);
                }
            }}
            style={{
                "--hero-accent": slide.color,
                "--hero-glow": slide.glow
            }}
        >
            <div
                className="ar-hero-background-grid"
                aria-hidden="true"
            />

            <div
                className="ar-hero-background-glow"
                aria-hidden="true"
            />

            <div
                className="ar-hero-background-beam"
                aria-hidden="true"
            />

            {!reduceMotion && <HeroParticles />}

            <div className="container ar-hero-container">

                <AnimatePresence mode="wait">

                    <motion.div
                        key={slide.id}
                        className="ar-hero-slide"
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${activeSlide + 1} of ${slides.length}`}
                        initial={
                            reduceMotion
                                ? false
                                : { opacity: 0, y: 15 }
                        }
                        animate={{
                            opacity: 1,
                            y: 0
                        }}
                        exit={{
                            opacity: 0,
                            y: reduceMotion ? 0 : -15
                        }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.35
                        }}
                    >
                        <div className="ar-hero-content">

                            <motion.div
                                className="ar-hero-label"
                                {...reveal(0)}
                            >
                                <Sparkles size={15} />
                                {slide.label}
                            </motion.div>

                            <motion.h1
                                {...reveal(0.08)}
                            >
                                {slide.title}

                                <span className="ar-hero-highlight">
                                    {slide.highlight}
                                </span>
                            </motion.h1>

                            <motion.p
                                className="ar-hero-description"
                                {...reveal(0.16)}
                            >
                                {slide.description}
                            </motion.p>

                            <motion.div
                                className="ar-hero-actions"
                                {...reveal(0.24)}
                            >
                                <Link
                                    to={slide.link}
                                    className="ar-hero-primary-button"
                                >
                                    {slide.buttonText}
                                    <ArrowRight size={20} />
                                </Link>

                                <Link
                                    to="/shop"
                                    className="ar-hero-secondary-button"
                                >
                                    View Collection
                                </Link>
                            </motion.div>

                            <motion.div
                                className="ar-hero-brand-note"
                                {...reveal(0.32)}
                            >
                                <span className="ar-hero-live-dot" />

                                DISCOVER. SHOP. ELEVATE.
                            </motion.div>
                        </div>

                        <HeroProduct
                            key={slide.id}
                            slide={slide}
                            paused={animationsPaused}
                        />
                    </motion.div>

                </AnimatePresence>

                <div className="ar-hero-controls">

                    <div
                        className="ar-hero-pagination"
                        aria-label="Select a slide"
                    >
                        {slides.map((item, index) => (
                            <button
                                key={item.id}
                                type="button"
                                className={`ar-hero-dot ${
                                    activeSlide === index
                                        ? "active"
                                        : ""
                                }`}
                                aria-label={`Show ${item.label}`}
                                aria-current={
                                    activeSlide === index
                                        ? "true"
                                        : undefined
                                }
                                onClick={() =>
                                    setActiveSlide(index)
                                }
                            />
                        ))}
                    </div>

                    <div className="ar-hero-navigation">

                        <span className="ar-hero-slide-count">
                            {formatNumber(activeSlide + 1)}

                            <span>
                                {" / "}
                                {formatNumber(slides.length)}
                            </span>
                        </span>

                        {!reduceMotion && (
                            <button
                                type="button"
                                className="ar-hero-nav-button"
                                aria-label={
                                    isPaused
                                        ? "Play slideshow"
                                        : "Pause slideshow"
                                }
                                onClick={() =>
                                    setIsPaused(previous =>
                                        !previous
                                    )
                                }
                            >
                                {isPaused
                                    ? <Play size={17} />
                                    : <Pause size={17} />
                                }
                            </button>
                        )}

                        <button
                            type="button"
                            className="ar-hero-nav-button"
                            aria-label="Previous slide"
                            onClick={previousSlide}
                        >
                            <ChevronLeft size={22} />
                        </button>

                        <button
                            type="button"
                            className="ar-hero-nav-button"
                            aria-label="Next slide"
                            onClick={nextSlide}
                        >
                            <ChevronRight size={22} />
                        </button>

                    </div>
                </div>

                <div
                    className="ar-hero-timer"
                    aria-hidden="true"
                >
                    {canAutoPlay && (
                        <motion.div
                            key={activeSlide}
                            className="ar-hero-timer-fill"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                                duration: SLIDE_DURATION / 1000,
                                ease: "linear"
                            }}
                        />
                    )}
                </div>

            </div>
        </section>
    );
};

export default HeroBanner;
