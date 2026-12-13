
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
// PREMIUM HERO COLLECTIONS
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

const formatNumber = number =>
    String(number).padStart(2, "0");

// ========================================
// ANIMATED PRODUCT SHOWCASE
// ========================================

const HeroProduct = ({ slide }) => {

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
        [10, -10]
    );

    const rotateY = useTransform(
        smoothX,
        [-0.5, 0.5],
        [-12, 12]
    );

    const moveX = useTransform(
        smoothX,
        [-0.5, 0.5],
        [-18, 18]
    );

    const moveY = useTransform(
        smoothY,
        [-0.5, 0.5],
        [-12, 12]
    );

    const Icon = slide.icon;

    const handleMouseMove = event => {

        if (reduceMotion) return;

        const bounds =
            event.currentTarget.getBoundingClientRect();

        mouseX.set(
            (event.clientX - bounds.left) /
            bounds.width - 0.5
        );

        mouseY.set(
            (event.clientY - bounds.top) /
            bounds.height - 0.5
        );
    };

    const resetMouse = () => {
        mouseX.set(0);
        mouseY.set(0);
    };

    return (
        <div
            className="ar-hero-product"
            onMouseMove={handleMouseMove}
            onMouseLeave={resetMouse}
            style={{ perspective: 1000 }}
        >

            <div
                className="ar-hero-product-glow"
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

            <motion.div
                className="ar-hero-parallax"
                style={{
                    rotateX: reduceMotion ? 0 : rotateX,
                    rotateY: reduceMotion ? 0 : rotateY,
                    x: reduceMotion ? 0 : moveX,
                    y: reduceMotion ? 0 : moveY,
                    transformStyle: "preserve-3d",
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}
            >

                <div className="ar-hero-product-floating">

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
                        <div className="ar-hero-product-fallback">
                            <Icon
                                size={180}
                                strokeWidth={1}
                                aria-label={slide.imageAlt}
                            />
                        </div>
                    )}

                </div>

            </motion.div>

            {imageFailed && (
                <div
                    className="ar-hero-platform"
                    aria-hidden="true"
                />
            )}

            <div
                className="ar-hero-product-number"
                aria-hidden="true"
            >
                {formatNumber(slide.id)}
            </div>

        </div>
    );
};

// ========================================
// FLOATING BACKGROUND PARTICLES
// ========================================

const HeroParticles = () => {

    const reduceMotion = useReducedMotion();

    if (reduceMotion) return null;

    return (
        <div
            aria-hidden="true"
            style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                pointerEvents: "none",
                zIndex: -1
            }}
        >

            {Array.from({ length: 22 }, (_, index) => (

                <motion.span
                    key={index}
                    style={{
                        position: "absolute",
                        left: `${(index * 37 + 11) % 100}%`,
                        top: `${(index * 23 + 17) % 100}%`,
                        width: index % 3 === 0 ? 3 : 2,
                        height: index % 3 === 0 ? 3 : 2,
                        borderRadius: "50%",
                        background: "#a78bfa",
                        boxShadow: "0 0 10px #8b5cf6"
                    }}
                    animate={{
                        y: [0, -35, 0],
                        opacity: [0.1, 0.7, 0.1]
                    }}
                    transition={{
                        duration: 4 + index % 5,
                        delay: index * 0.17,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                />

            ))}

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

    const slide = slides[activeSlide];

    const canAutoPlay =
        !isPaused &&
        !isHovered &&
        !hasFocus &&
        !reduceMotion;

    // ====================================
    // AUTOMATIC SLIDESHOW
    // ====================================

    useEffect(() => {

        if (!canAutoPlay) return;

        const timer = setTimeout(() => {

            setActiveSlide(previous =>
                (previous + 1) % slides.length
            );

        }, 6500);

        return () => clearTimeout(timer);

    }, [activeSlide, canAutoPlay]);

    // ====================================
    // PRELOAD NEXT PRODUCT IMAGE
    // ====================================

    useEffect(() => {

        const nextIndex =
            (activeSlide + 1) % slides.length;

        const image = new Image();

        image.src = slides[nextIndex].image;

    }, [activeSlide]);

    // ====================================
    // SLIDER CONTROLS
    // ====================================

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

    return (
        <section
            className="ar-hero-section"
            aria-label="Featured collections"
            aria-roledescription="carousel"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onFocusCapture={() => setHasFocus(true)}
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

            <HeroParticles />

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
                            duration: reduceMotion ? 0 : 0.45
                        }}
                    >

                        <div className="ar-hero-content">

                            <motion.div
                                className="ar-hero-label"
                                initial={
                                    reduceMotion
                                        ? false
                                        : { opacity: 0, x: -20 }
                                }
                                animate={{
                                    opacity: 1,
                                    x: 0
                                }}
                            >
                                <Sparkles size={15} />

                                {slide.label}

                            </motion.div>

                            <motion.h1
                                initial={
                                    reduceMotion
                                        ? false
                                        : { opacity: 0, y: 25 }
                                }
                                animate={{
                                    opacity: 1,
                                    y: 0
                                }}
                                transition={{
                                    delay: reduceMotion ? 0 : 0.1
                                }}
                            >

                                {slide.title}

                                <span className="ar-hero-highlight">
                                    {slide.highlight}
                                </span>

                            </motion.h1>

                            <motion.p
                                className="ar-hero-description"
                                initial={
                                    reduceMotion
                                        ? false
                                        : { opacity: 0, y: 20 }
                                }
                                animate={{
                                    opacity: 1,
                                    y: 0
                                }}
                                transition={{
                                    delay: reduceMotion ? 0 : 0.2
                                }}
                            >
                                {slide.description}
                            </motion.p>

                            <motion.div
                                className="ar-hero-actions"
                                initial={
                                    reduceMotion
                                        ? false
                                        : { opacity: 0, y: 20 }
                                }
                                animate={{
                                    opacity: 1,
                                    y: 0
                                }}
                                transition={{
                                    delay: reduceMotion ? 0 : 0.3
                                }}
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

                            <div className="ar-hero-brand-note">

                                <span className="ar-hero-live-dot" />

                                DISCOVER. SHOP. ELEVATE.

                            </div>

                        </div>

                        <HeroProduct
                            key={slide.id}
                            slide={slide}
                        />

                    </motion.div>

                </AnimatePresence>

                {/* SLIDER NAVIGATION */}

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
                                    setIsPaused(previous => !previous)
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

            </div>

        </section>
    );
};

export default HeroBanner;
