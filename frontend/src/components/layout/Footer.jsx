
import {
    useState,
    useEffect
} from "react";

import {
    Link,
    useNavigate
} from "react-router-dom";

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import {
    Mail,
    ArrowRight,
    ArrowUp,
    Truck,
    ShieldCheck,
    PackageCheck,
    Headphones,
    MapPin,
    ChevronRight,
    Banknote,
    Heart,
    Sparkles
} from "lucide-react";

import toast from "react-hot-toast";

import Logo from "../common/Logo";

import useAuthStore from "../../store/authStore";

import "./Footer.css";

// ========================================
// STORE FEATURES
// ========================================

const storeFeatures = [
    {
        icon: Truck,
        title: "Free Shipping",
        description: "On orders of ₹999 or more"
    },
    {
        icon: ShieldCheck,
        title: "Secure Checkout",
        description: "Server-validated orders"
    },
    {
        icon: PackageCheck,
        title: "Quality Products",
        description: "Discover our collection"
    },
    {
        icon: Headphones,
        title: "Customer Support",
        description: "Here to help you"
    }
];

// ========================================
// FOOTER NAVIGATION
// ========================================

const quickLinks = [
    { name: "Home", path: "/" },
    { name: "Shop All Products", path: "/shop" },
    { name: "Categories", path: "/categories" },
    { name: "New Arrivals", path: "/new-arrivals" }
];

const accountLinks = [
    { name: "My Account", path: "/account" },
    { name: "My Orders", path: "/account/orders" },
    { name: "My Wishlist", path: "/wishlist" },
    { name: "Shopping Cart", path: "/cart" },
    { name: "Account Settings", path: "/account/settings" }
];

const supportLinks = [
    { name: "Contact Us", path: "/contact" },
    { name: "Shipping Information", path: "/shipping" },
    { name: "Frequently Asked Questions", path: "/faq" },
    { name: "Privacy Policy", path: "/privacy-policy" },
    { name: "Terms & Conditions", path: "/terms" }
];

// ========================================
// SOCIAL LINKS
// ========================================

// Local brand icons: independent of lucide-react exports.
const Instagram = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
);

const Facebook = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M14 21v-8h3l.5-3H14V8c0-1 .4-2 2-2h2V3h-3c-3 0-5 2-5 5v2H7v3h3v8z" />
    </svg>
);

const Github = ({ size = 18 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 19c-4 1-4-2-6-2m12 5v-3.9a3.4 3.4 0 0 0-.9-2.6c3-.3 6.2-1.5 6.2-6.8a5.3 5.3 0 0 0-1.4-3.7 5 5 0 0 0-.1-3.7S17.7 1 15 2.8a13 13 0 0 0-6 0C6.3 1 5.2 1.3 5.2 1.3a5 5 0 0 0-.1 3.7A5.3 5.3 0 0 0 3.7 8.7c0 5.3 3.2 6.5 6.2 6.8A3.4 3.4 0 0 0 9 18.1V22" />
    </svg>
);

const socialLinks = [
    {
        name: "Instagram",
        icon: Instagram,
        url: "https://www.instagram.com/arif___rahaman/"
    },
    {
        name: "Facebook",
        icon: Facebook,
        url: ""
    },
    {
        name: "GitHub",
        icon: Github,
        url: "https://github.com/arifkernel"
    }
];

// ========================================
// FOOTER COMPONENT
// ========================================

const Footer = () => {
    const navigate = useNavigate();

    const reduceMotion = useReducedMotion();

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const [email, setEmail] = useState("");

    const [emailError, setEmailError] =
        useState("");

    const [showBackToTop, setShowBackToTop] =
        useState(false);

    const currentYear = new Date().getFullYear();

    // ====================================
    // SCROLL DETECTION
    // ====================================

    useEffect(() => {
        const handleScroll = () => {
            setShowBackToTop(
                window.scrollY > 500
            );
        };

        handleScroll();

        window.addEventListener(
            "scroll",
            handleScroll,
            { passive: true }
        );

        return () => {
            window.removeEventListener(
                "scroll",
                handleScroll
            );
        };
    }, []);

    // ====================================
    // BACK TO TOP
    // ====================================

    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: reduceMotion
                ? "instant"
                : "smooth"
        });
    };

    // ====================================
    // NEWSLETTER VALIDATION
    // ====================================

    const handleNewsletter = event => {
        event.preventDefault();

        const normalizedEmail =
            email.trim().toLowerCase();

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!normalizedEmail) {
            setEmailError(
                "Please enter your email address."
            );
            return;
        }

        if (
            normalizedEmail.length > 254 ||
            !emailPattern.test(normalizedEmail)
        ) {
            setEmailError(
                "Please enter a valid email address."
            );
            return;
        }

        setEmailError("");

        // Newsletter backend will be added later.
        // Do not claim a successful subscription
        // until the server supports it.

        toast(
            "Newsletter subscriptions are coming soon.",
            { icon: "✉️" }
        );
    };

    // ====================================
    // PROTECTED ACCOUNT NAVIGATION
    // ====================================

    const handleAccountNavigation = path => {
        if (!isAuthenticated) {
            toast.error(
                "Please sign in to continue"
            );

            navigate("/login", {
                state: { from: path }
            });

            return;
        }

        navigate(path);
    };

    // ====================================
    // SOCIAL LINK RENDERER
    // ====================================

    const renderSocialLink = social => {
        const Icon = social.icon;

        if (!social.url) {
            return (
                <button
                    key={social.name}
                    type="button"
                    className="ar-footer-social"
                    aria-label={`${social.name} — coming soon`}
                    title={`${social.name} — coming soon`}
                    onClick={() =>
                        toast(
                            `${social.name} page coming soon.`
                        )
                    }
                >
                    <Icon size={18} />
                </button>
            );
        }

        return (
            <a
                key={social.name}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ar-footer-social"
                aria-label={social.name}
                title={social.name}
            >
                <Icon size={18} />
            </a>
        );
    };

    // ====================================
    // RENDER FOOTER
    // ====================================

    return (
        <footer className="ar-footer">

            {/* Decorative Background */}

            <div
                className="ar-footer-effects"
                aria-hidden="true"
            >
                <div className="ar-footer-glow-one" />
                <div className="ar-footer-glow-two" />
                <div className="ar-footer-grid" />
            </div>

            <div className="container ar-footer-container">

                {/* Newsletter Section */}

                <motion.section
                    className="ar-footer-newsletter"
                    aria-labelledby="ar-newsletter-title"
                    initial={
                        reduceMotion
                            ? false
                            : { opacity: 0, y: 20 }
                    }
                    whileInView={{
                        opacity: 1,
                        y: 0
                    }}
                    viewport={{ once: true }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.5
                    }}
                >
                    <div
                        className="ar-newsletter-glow"
                        aria-hidden="true"
                    />

                    <div className="ar-newsletter-info">

                        <div className="ar-newsletter-icon">
                            <Mail size={28} />
                        </div>

                        <div className="ar-newsletter-text">

                            <span className="ar-newsletter-label">
                                <Sparkles size={13} />

                                THE AR STORE EXPERIENCE
                            </span>

                            <h2 id="ar-newsletter-title">
                                Stay Ahead of the
                                {" "}
                                <span className="gradient-text">
                                    Trend.
                                </span>
                            </h2>

                            <p>
                                Exclusive offers, new arrivals
                                and premium discoveries.
                            </p>

                        </div>

                    </div>

                    <form
                        className="ar-newsletter-form"
                        onSubmit={handleNewsletter}
                        noValidate
                    >
                        <div
                            className={`ar-newsletter-input-group ${
                                emailError
                                    ? "ar-newsletter-invalid"
                                    : ""
                            }`}
                        >
                            <Mail size={19} />

                            <input
                                type="email"
                                name="newsletterEmail"
                                placeholder="Enter your email address"
                                aria-label="Newsletter email address"
                                aria-invalid={Boolean(emailError)}
                                aria-describedby={
                                    emailError
                                        ? "ar-newsletter-error"
                                        : "ar-newsletter-note"
                                }
                                autoComplete="email"
                                maxLength={254}
                                value={email}
                                onChange={event => {
                                    setEmail(event.target.value);

                                    if (emailError) {
                                        setEmailError("");
                                    }
                                }}
                            />

                            <button type="submit">
                                Subscribe

                                <ArrowRight size={17} />
                            </button>

                        </div>

                        {emailError ? (
                            <p
                                id="ar-newsletter-error"
                                className="ar-newsletter-error"
                                role="alert"
                            >
                                {emailError}
                            </p>
                        ) : (
                            <p
                                id="ar-newsletter-note"
                                className="ar-newsletter-note"
                            >
                                Newsletter launching soon.
                            </p>
                        )}

                    </form>

                </motion.section>

                {/* Store Features */}

                <section
                    className="ar-footer-features"
                    aria-label="Store benefits"
                >
                    {storeFeatures.map((feature, index) => {
                        const Icon = feature.icon;

                        return (
                            <motion.div
                                key={feature.title}
                                className="ar-footer-feature"
                                initial={
                                    reduceMotion
                                        ? false
                                        : { opacity: 0, y: 15 }
                                }
                                whileInView={{
                                    opacity: 1,
                                    y: 0
                                }}
                                viewport={{ once: true }}
                                transition={{
                                    duration:
                                        reduceMotion ? 0 : 0.35,
                                    delay:
                                        reduceMotion ? 0 : index * 0.07
                                }}
                            >
                                <div className="ar-footer-feature-icon">
                                    <Icon size={25} />
                                </div>

                                <div>
                                    <h3>{feature.title}</h3>

                                    <p>{feature.description}</p>
                                </div>

                            </motion.div>
                        );
                    })}
                </section>

                {/* Main Footer */}

                <div className="ar-footer-main">

                    {/* Brand Information */}

                    <div className="ar-footer-brand">

                        <Logo
                            size="large"
                            animated={true}
                        />

                        <p className="ar-footer-tagline">
                            Discover. Shop. Elevate.
                        </p>

                        <p className="ar-footer-description">
                            Experience the next generation of
                            online shopping. Discover premium
                            products, modern technology and
                            exceptional style, all in one place.
                        </p>

                        <div className="ar-footer-location">
                            <MapPin size={16} />

                            <span>Made for shoppers in India</span>
                        </div>

                        <div className="ar-footer-socials">
                            {socialLinks.map(renderSocialLink)}
                        </div>

                    </div>

                    {/* Quick Links */}

                    <nav
                        className="ar-footer-column"
                        aria-label="Footer store navigation"
                    >
                        <h3>Quick Links</h3>

                        <ul>
                            {quickLinks.map(link => (
                                <li key={link.path}>
                                    <Link to={link.path}>
                                        <ChevronRight size={14} />

                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    {/* Customer Account */}

                    <nav
                        className="ar-footer-column"
                        aria-label="Footer account navigation"
                    >
                        <h3>Your Account</h3>

                        <ul>
                            {accountLinks.map(link => (
                                <li key={link.path}>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleAccountNavigation(
                                                link.path
                                            )
                                        }
                                    >
                                        <ChevronRight size={14} />

                                        {link.name}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </nav>

                    {/* Customer Support */}

                    <nav
                        className="ar-footer-column"
                        aria-label="Customer care"
                    >
                        <h3>Customer Care</h3>

                        <ul>
                            {supportLinks.map(link => (
                                <li key={link.path}>
                                    <Link to={link.path}>
                                        <ChevronRight size={14} />

                                        {link.name}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>

                </div>

                {/* Bottom Footer */}

                <div className="ar-footer-bottom">

                    <p className="ar-footer-copyright">
                        © {currentYear} AR STORE.
                        All rights reserved.
                    </p>

                    <div
                        className="ar-footer-payments"
                        aria-label="Supported payment method"
                    >
                        <span className="ar-footer-payment-label">
                            Payment Method
                        </span>

                        <div
                            className="ar-footer-payment"
                            title="Cash on delivery"
                        >
                            <Banknote size={19} />

                            Cash on Delivery (COD)
                        </div>


                    </div>

                </div>

                {/* Developer Credit */}

                <div className="ar-footer-credit">

                    <span>Designed & Developed with</span>

                    <Heart
                        size={13}
                        fill="currentColor"
                        aria-label="love"
                    />

                    <span>by</span>

                    <a
                        href="https://thearifrahaman.dpdns.org/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Arif Rahaman
                    </a>

                </div>

            </div>

            {/* Floating Back To Top Button */}

            <AnimatePresence>
                {showBackToTop && (
                    <motion.button
                        type="button"
                        className="ar-footer-back-to-top"
                        aria-label="Back to top"
                        title="Back to top"
                        onClick={scrollToTop}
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
                        exit={{
                            opacity: 0,
                            scale: reduceMotion ? 1 : 0.8
                        }}
                        transition={{
                            duration: reduceMotion ? 0 : 0.2
                        }}
                    >
                        <ArrowUp size={22} />
                    </motion.button>
                )}
            </AnimatePresence>

        </footer>
    );
};

export default Footer;
