
import {
    useState,
    useEffect,
    useRef
} from "react";

import { createPortal } from "react-dom";

import {
    Link,
    NavLink,
    useNavigate
} from "react-router-dom";

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import {
    X,
    House,
    ShoppingBag,
    LayoutGrid,
    Sparkles,
    Heart,
    ShoppingCart,
    Package,
    UserRound,
    Settings,
    LayoutDashboard,
    ChevronRight,
    ChevronDown,
    LogIn,
    LogOut,
    UserPlus,
    Search,
    Headphones,
    Shirt,
    Sofa,
    Gamepad2,
    Dumbbell,
    ArrowRight,
    Crown
} from "lucide-react";

import toast from "react-hot-toast";

import Logo from "../common/Logo";

import useAuthStore from "../../store/authStore";
import useCartStore from "../../store/cartStore";
import useWishlistStore from "../../store/wishlistStore";
import useUIStore from "../../store/uiStore";

import "./MobileMenu.css";

// ========================================
// STORE NAVIGATION
// ========================================

const navigationLinks = [
    {
        name: "Home",
        path: "/",
        icon: House
    },
    {
        name: "Shop All Products",
        path: "/shop",
        icon: ShoppingBag
    },
    {
        name: "New Arrivals",
        path: "/new-arrivals",
        icon: Sparkles,
        isNew: true
    }
];

// ========================================
// PRODUCT CATEGORIES
// ========================================

const categories = [
    {
        name: "Electronics",
        icon: Headphones
    },
    {
        name: "Fashion",
        icon: Shirt
    },
    {
        name: "Home & Living",
        icon: Sofa
    },
    {
        name: "Gaming",
        icon: Gamepad2
    },
    {
        name: "Sports & Fitness",
        icon: Dumbbell
    }
];

// ========================================
// MOBILE MENU COMPONENT
// ========================================

const MobileMenu = () => {
    const navigate = useNavigate();

    const reduceMotion = useReducedMotion();

    const drawerRef = useRef(null);
    const closeButtonRef = useRef(null);

    const [categoriesOpen, setCategoriesOpen] =
        useState(false);

    // ====================================
    // GLOBAL UI STATE
    // ====================================

    const isOpen = useUIStore(
        state => state.isMobileMenuOpen
    );

    const closeMenu = useUIStore(
        state => state.closeMobileMenu
    );

    const openSearch = useUIStore(
        state => state.openSearch
    );

    // ====================================
    // AUTHENTICATION STATE
    // ====================================

    const user = useAuthStore(
        state => state.user
    );

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const logout = useAuthStore(
        state => state.logout
    );

    const isAdmin =
        isAuthenticated &&
        user?.role === "admin";

    // ====================================
    // SHOPPING COUNTERS
    // ====================================

    const cartCount = useCartStore(
        state => state.totalItems
    );

    const wishlistCount = useWishlistStore(
        state => state.totalItems
    );

    // ====================================
    // KEYBOARD AND FOCUS MANAGEMENT
    // ====================================

    useEffect(() => {
        if (!isOpen) return;

        const previousFocus =
            document.activeElement;

        const previousOverflow =
            document.body.style.overflow;

        const appRoot =
            document.getElementById("root");

        const previousInert =
            appRoot?.inert ?? false;

        document.body.style.overflow = "hidden";

        if (appRoot) {
            appRoot.inert = true;
        }

        const focusFrame = requestAnimationFrame(() => {
            closeButtonRef.current?.focus();
        });

        const handleKeyDown = event => {
            if (event.key === "Escape") {
                closeMenu();
                return;
            }

            if (
                event.key !== "Tab" ||
                !drawerRef.current
            ) {
                return;
            }

            const focusableElements = Array.from(
                drawerRef.current.querySelectorAll(
                    'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]'
                )
            ).filter(element =>
                element.getClientRects().length > 0
            );

            if (!focusableElements.length) {
                event.preventDefault();
                drawerRef.current.focus();
                return;
            }

            const first = focusableElements[0];

            const last = focusableElements[
                focusableElements.length - 1
            ];

            if (
                !drawerRef.current.contains(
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
            handleKeyDown
        );

        return () => {
            cancelAnimationFrame(focusFrame);

            document.body.style.overflow =
                previousOverflow;

            if (appRoot) {
                appRoot.inert = previousInert;
            }

            document.removeEventListener(
                "keydown",
                handleKeyDown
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
    }, [isOpen, closeMenu]);

    // ====================================
    // CLOSE ON DESKTOP RESIZE
    // ====================================

    useEffect(() => {
        if (!isOpen) return;

        const mediaQuery = window.matchMedia(
            "(min-width: 1025px)"
        );

        const handleResize = event => {
            if (event.matches) {
                closeMenu();
            }
        };

        handleResize(mediaQuery);

        mediaQuery.addEventListener(
            "change",
            handleResize
        );

        return () => {
            mediaQuery.removeEventListener(
                "change",
                handleResize
            );
        };
    }, [isOpen, closeMenu]);

    // ====================================
    // PROTECTED NAVIGATION
    // ====================================

    const handleProtectedNavigation = path => {
        closeMenu();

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
    // CATEGORY NAVIGATION
    // ====================================

    const handleCategory = category => {
        closeMenu();

        navigate(
            `/shop?category=${encodeURIComponent(category)}`
        );
    };

    // ====================================
    // LOGOUT
    // ====================================

    const handleLogout = () => {
        logout();

        closeMenu();

        toast.success(
            "Logged out successfully"
        );

        navigate("/", {
            replace: true
        });
    };

    // ====================================
    // ACCOUNT LINKS
    // ====================================

    const accountLinks = [
        {
            name: "My Wishlist",
            path: "/wishlist",
            icon: Heart,
            count: wishlistCount
        },
        {
            name: "Shopping Cart",
            path: "/cart",
            icon: ShoppingCart,
            count: cartCount
        },
        {
            name: "My Orders",
            path: "/account/orders",
            icon: Package
        },
        {
            name: "My Account",
            path: "/account",
            icon: UserRound
        },
        {
            name: "Settings",
            path: "/account/settings",
            icon: Settings
        }
    ];

    // ====================================
    // ANIMATION VARIANTS
    // ====================================

    const drawerVariants = {
        hidden: {
            x: reduceMotion ? 0 : "-100%",
            opacity: reduceMotion ? 0 : 1
        },

        visible: {
            x: 0,
            opacity: 1,
            transition: reduceMotion
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 300,
                    damping: 30
                }
        },

        exit: {
            x: reduceMotion ? 0 : "-100%",
            opacity: reduceMotion ? 0 : 1,
            transition: {
                duration: reduceMotion ? 0 : 0.25,
                ease: "easeInOut"
            }
        }
    };

    const contentVariants = {
        hidden: {
            opacity: 0
        },

        visible: {
            opacity: 1,
            transition: {
                delayChildren: reduceMotion ? 0 : 0.1,
                staggerChildren: reduceMotion ? 0 : 0.04
            }
        }
    };

    const itemVariants = {
        hidden: {
            opacity: 0,
            x: reduceMotion ? 0 : -15
        },

        visible: {
            opacity: 1,
            x: 0,
            transition: {
                duration: reduceMotion ? 0 : 0.25
            }
        }
    };

    // ====================================
    // STORE LINK RENDERER
    // ====================================

    const renderNavigationLink = link => {
        const Icon = link.icon;

        return (
            <motion.div
                key={link.path}
                variants={itemVariants}
            >
                <NavLink
                    to={link.path}
                    end={link.path === "/"}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                        `ar-mobile-link ${
                            isActive
                                ? "ar-mobile-link-active"
                                : ""
                        }`
                    }
                >
                    <Icon size={20} />

                    <span className="ar-mobile-link-text">
                        {link.name}
                    </span>

                    {link.isNew && (
                        <span className="ar-mobile-new-badge">
                            New
                        </span>
                    )}

                    <ChevronRight
                        size={16}
                        className="ar-mobile-link-arrow"
                    />
                </NavLink>
            </motion.div>
        );
    };

    // ====================================
    // RENDER DRAWER
    // ====================================

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="ar-mobile-menu-root"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{
                        duration: reduceMotion ? 0 : 0.2
                    }}
                >
                    {/* Background Overlay */}

                    <div
                        className="ar-mobile-menu-backdrop"
                        onClick={closeMenu}
                        aria-hidden="true"
                    />

                    <motion.aside
                        ref={drawerRef}
                        className="ar-mobile-drawer"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Mobile navigation"
                        tabIndex={-1}
                        variants={drawerVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                    >
                        {/* Decorative Effects */}

                        <div
                            className="ar-mobile-effects"
                            aria-hidden="true"
                        >
                            <div className="ar-mobile-glow-top" />

                            <div className="ar-mobile-glow-bottom" />

                            <div className="ar-mobile-wave ar-mobile-wave-one" />

                            <div className="ar-mobile-wave ar-mobile-wave-two" />

                            <div className="ar-mobile-wave ar-mobile-wave-three" />
                        </div>

                        {/* Header */}

                        <div className="ar-mobile-header">

                            <Logo
                                size="medium"
                                animated={false}
                                linkTo={null}
                            />

                            <button
                                ref={closeButtonRef}
                                type="button"
                                className="ar-mobile-close"
                                aria-label="Close navigation menu"
                                onClick={closeMenu}
                            >
                                <X size={23} />
                            </button>

                        </div>

                        {/* Scrollable Content */}

                        <motion.div
                            className="ar-mobile-content"
                            variants={contentVariants}
                            initial="hidden"
                            animate="visible"
                        >
                            {/* Profile Card */}

                            <motion.div
                                variants={itemVariants}
                                className={`ar-mobile-user ${
                                    isAdmin
                                        ? "ar-mobile-user-admin"
                                        : ""
                                }`}
                            >
                                <div className="ar-mobile-avatar">

                                    {isAuthenticated ? (
                                        <>
                                            <span>
                                                {user?.name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "U"}
                                            </span>

                                            {user?.avatar && (
                                                <img
                                                    key={user.avatar}
                                                    src={user.avatar}
                                                    alt=""
                                                    referrerPolicy="no-referrer"
                                                    onError={event => {
                                                        event.currentTarget.style.display =
                                                            "none";
                                                    }}
                                                />
                                            )}
                                        </>
                                    ) : (
                                        <UserRound size={25} />
                                    )}

                                    {isAuthenticated && (
                                        <span
                                            className="ar-mobile-online-dot"
                                            aria-hidden="true"
                                        />
                                    )}

                                </div>

                                <div className="ar-mobile-user-info">

                                    <strong>
                                        {isAuthenticated
                                            ? user?.name
                                            : "Welcome to AR STORE"}
                                    </strong>

                                    <span>
                                        {isAuthenticated
                                            ? user?.email
                                            : "Discover. Shop. Elevate."}
                                    </span>

                                    {isAuthenticated && (
                                        <span
                                            className={`ar-mobile-role ${
                                                isAdmin
                                                    ? "ar-mobile-role-admin"
                                                    : ""
                                            }`}
                                        >
                                            {isAdmin && (
                                                <Crown size={12} />
                                            )}

                                            {isAdmin
                                                ? "Administrator"
                                                : "Customer"}
                                        </span>
                                    )}

                                </div>
                            </motion.div>

                            {/* Search */}

                            <motion.button
                                variants={itemVariants}
                                type="button"
                                className="ar-mobile-search"
                                onClick={openSearch}
                            >
                                <Search size={20} />

                                <span>
                                    Search products...
                                </span>
                            </motion.button>

                            {/* Store Navigation */}

                            <nav
                                className="ar-mobile-section"
                                aria-label="Store navigation"
                            >
                                <h3 className="ar-mobile-section-title">
                                    Explore Store
                                </h3>

                                {renderNavigationLink(
                                    navigationLinks[0]
                                )}

                                {renderNavigationLink(
                                    navigationLinks[1]
                                )}

                                {/* Expandable Categories */}

                                <motion.div
                                    variants={itemVariants}
                                    className="ar-mobile-category-wrapper"
                                >
                                    <button
                                        type="button"
                                        className={`ar-mobile-link ${
                                            categoriesOpen
                                                ? "ar-mobile-link-active"
                                                : ""
                                        }`}
                                        aria-expanded={categoriesOpen}
                                        aria-controls="ar-mobile-categories"
                                        onClick={() =>
                                            setCategoriesOpen(
                                                previous => !previous
                                            )
                                        }
                                    >
                                        <LayoutGrid size={20} />

                                        <span className="ar-mobile-link-text">
                                            Categories
                                        </span>

                                        <ChevronDown
                                            size={17}
                                            className={`ar-mobile-category-arrow ${
                                                categoriesOpen
                                                    ? "ar-mobile-arrow-open"
                                                    : ""
                                            }`}
                                        />
                                    </button>

                                    <AnimatePresence initial={false}>
                                        {categoriesOpen && (
                                            <motion.div
                                                id="ar-mobile-categories"
                                                className="ar-mobile-categories"
                                                initial={{
                                                    height: 0,
                                                    opacity: 0
                                                }}
                                                animate={{
                                                    height: "auto",
                                                    opacity: 1
                                                }}
                                                exit={{
                                                    height: 0,
                                                    opacity: 0
                                                }}
                                                transition={{
                                                    duration:
                                                        reduceMotion
                                                            ? 0
                                                            : 0.25
                                                }}
                                            >
                                                {categories.map(category => {
                                                    const Icon =
                                                        category.icon;

                                                    return (
                                                        <button
                                                            key={category.name}
                                                            type="button"
                                                            className="ar-mobile-category-link"
                                                            onClick={() =>
                                                                handleCategory(
                                                                    category.name
                                                                )
                                                            }
                                                        >
                                                            <Icon size={17} />

                                                            <span>
                                                                {category.name}
                                                            </span>
                                                        </button>
                                                    );
                                                })}

                                                <Link
                                                    to="/categories"
                                                    className="ar-mobile-category-link ar-mobile-view-categories"
                                                    onClick={closeMenu}
                                                >
                                                    <ArrowRight size={17} />

                                                    View All Categories
                                                </Link>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </motion.div>

                                {renderNavigationLink(
                                    navigationLinks[2]
                                )}
                            </nav>

                            <div className="ar-mobile-divider" />

                            {/* Account Navigation */}

                            <nav
                                className="ar-mobile-section"
                                aria-label="Account navigation"
                            >
                                <h3 className="ar-mobile-section-title">
                                    {isAdmin
                                        ? "Admin & Account"
                                        : "Your Account"}
                                </h3>

                                {isAdmin && (
                                    <motion.button
                                        variants={itemVariants}
                                        type="button"
                                        className="ar-mobile-link ar-mobile-admin-link"
                                        onClick={() =>
                                            handleProtectedNavigation(
                                                "/admin"
                                            )
                                        }
                                    >
                                        <LayoutDashboard size={20} />

                                        <span className="ar-mobile-link-text">
                                            Admin Dashboard
                                        </span>

                                        <ChevronRight size={16} />
                                    </motion.button>
                                )}

                                {accountLinks.map(link => {
                                    const Icon = link.icon;

                                    return (
                                        <motion.button
                                            key={link.path}
                                            variants={itemVariants}
                                            type="button"
                                            className="ar-mobile-link"
                                            onClick={() =>
                                                handleProtectedNavigation(
                                                    link.path
                                                )
                                            }
                                        >
                                            <Icon size={20} />

                                            <span className="ar-mobile-link-text">
                                                {link.name}
                                            </span>

                                            {link.count > 0 && (
                                                <motion.span
                                                    key={link.count}
                                                    className="ar-mobile-counter"
                                                    initial={
                                                        reduceMotion
                                                            ? false
                                                            : { scale: 0.6 }
                                                    }
                                                    animate={{
                                                        scale: 1
                                                    }}
                                                >
                                                    {link.count > 99
                                                        ? "99+"
                                                        : link.count}
                                                </motion.span>
                                            )}

                                            <ChevronRight
                                                size={15}
                                                className="ar-mobile-link-arrow"
                                            />
                                        </motion.button>
                                    );
                                })}
                            </nav>

                        </motion.div>

                        {/* Authentication Footer */}

                        <div className="ar-mobile-footer">

                            {isAuthenticated ? (
                                <button
                                    type="button"
                                    className="ar-mobile-logout"
                                    onClick={handleLogout}
                                >
                                    <LogOut size={19} />

                                    Sign Out
                                </button>
                            ) : (
                                <div className="ar-mobile-auth-buttons">

                                    <Link
                                        to="/login"
                                        className="ar-mobile-login"
                                        onClick={closeMenu}
                                    >
                                        <LogIn size={19} />

                                        Sign In
                                    </Link>

                                    <Link
                                        to="/register"
                                        className="ar-mobile-register"
                                        onClick={closeMenu}
                                    >
                                        <UserPlus size={18} />

                                        Create Account
                                    </Link>

                                </div>
                            )}

                            <p className="ar-mobile-copyright">
                                © {new Date().getFullYear()} AR STORE
                            </p>

                        </div>
                    </motion.aside>
                </motion.div>
            )}
        </AnimatePresence>,

        document.body
    );
};

export default MobileMenu;
