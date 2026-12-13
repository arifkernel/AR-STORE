
import {
    useState,
    useEffect,
    useRef
} from "react";

import {
    Link,
    NavLink,
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    motion,
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import {
    Search,
    Heart,
    ShoppingBag,
    UserRound,
    Menu,
    ChevronDown,
    LayoutDashboard,
    Package,
    Settings,
    LogOut,
    LogIn
} from "lucide-react";

import toast from "react-hot-toast";

import Logo from "../common/Logo";

import useAuthStore from "../../store/authStore";
import useCartStore from "../../store/cartStore";
import useWishlistStore from "../../store/wishlistStore";
import useUIStore from "../../store/uiStore";

import "./Navbar.css";

// ========================================
// NAVIGATION LINKS
// ========================================

const navigationLinks = [
    {
        name: "Home",
        path: "/"
    },
    {
        name: "Shop",
        path: "/shop"
    },
    {
        name: "Categories",
        path: "/categories"
    },
    {
        name: "New Arrivals",
        path: "/new-arrivals"
    }
];

// ========================================
// NAVBAR COMPONENT
// ========================================

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const reduceMotion = useReducedMotion();

    const accountRef = useRef(null);
    const accountButtonRef = useRef(null);

    const [isScrolled, setIsScrolled] =
        useState(false);

    const [isAccountOpen, setIsAccountOpen] =
        useState(false);

    // ====================================
    // AUTHENTICATION STATE
    // ====================================

    const user = useAuthStore(state => state.user);

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const logout = useAuthStore(
        state => state.logout
    );

    // ====================================
    // CART AND WISHLIST STATE
    // ====================================

    const cartCount = useCartStore(
        state => state.totalItems
    );

    const wishlistCount = useWishlistStore(
        state => state.totalItems
    );

    // ====================================
    // GLOBAL UI ACTIONS
    // ====================================

    const openMobileMenu = useUIStore(
        state => state.openMobileMenu
    );

    const openSearch = useUIStore(
        state => state.openSearch
    );

    const openCartDrawer = useUIStore(
        state => state.openCartDrawer
    );

    const closeAllOverlays = useUIStore(
        state => state.closeAllOverlays
    );

    // ====================================
    // SCROLL EFFECT
    // ====================================

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 20);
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
    // CLOSE ACCOUNT ON OUTSIDE CLICK
    // ====================================

    useEffect(() => {
        const handleOutsideClick = event => {
            if (
                accountRef.current &&
                !accountRef.current.contains(
                    event.target
                )
            ) {
                setIsAccountOpen(false);
            }
        };

        const handleEscape = event => {
            if (
                event.key === "Escape" &&
                isAccountOpen
            ) {
                setIsAccountOpen(false);
                accountButtonRef.current?.focus();
            }
        };

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };
    }, [isAccountOpen]);

    // ====================================
    // CLOSE MENUS ON ROUTE CHANGE
    // ====================================

    useEffect(() => {
        setIsAccountOpen(false);
        closeAllOverlays();
    }, [
        location.pathname,
        location.search,
        closeAllOverlays
    ]);

    // ====================================
    // WISHLIST NAVIGATION
    // ====================================

    const handleWishlist = () => {
        if (!isAuthenticated) {
            toast.error(
                "Please sign in to view your wishlist"
            );

            navigate("/login", {
                state: { from: "/wishlist" }
            });

            return;
        }

        navigate("/wishlist");
    };

    // ====================================
    // CART DRAWER
    // ====================================

    const handleCart = () => {
        if (!isAuthenticated) {
            toast.error(
                "Please sign in to view your cart"
            );

            navigate("/login", {
                state: { from: "/cart" }
            });

            return;
        }

        setIsAccountOpen(false);
        openCartDrawer();
    };

    // ====================================
    // ACCOUNT BUTTON
    // ====================================

    const handleAccount = () => {
        if (!isAuthenticated) {
            navigate("/login");
            return;
        }

        closeAllOverlays();

        setIsAccountOpen(previous => !previous);
    };

    // ====================================
    // LOGOUT
    // ====================================

    const handleLogout = () => {
        logout();

        closeAllOverlays();

        setIsAccountOpen(false);

        toast.success(
            "Logged out successfully"
        );

        navigate("/", {
            replace: true
        });
    };

    // ====================================
    // ACCOUNT MENU LINKS
    // ====================================

    const accountLinks = [
        {
            name: "My Account",
            path: "/account",
            icon: UserRound
        },
        {
            name: "My Orders",
            path: "/account/orders",
            icon: Package
        },
        {
            name: "My Wishlist",
            path: "/wishlist",
            icon: Heart
        },
        {
            name: "Settings",
            path: "/account/settings",
            icon: Settings
        }
    ];

    if (user?.role === "admin") {
        accountLinks.unshift({
            name: "Admin Dashboard",
            path: "/admin",
            icon: LayoutDashboard
        });
    }

    // ====================================
    // RENDER NAVBAR
    // ====================================

    return (
        <motion.header
            className={`ar-navbar ${
                isScrolled
                    ? "ar-navbar-scrolled"
                    : ""
            }`}
            initial={
                reduceMotion
                    ? false
                    : {
                        y: -30,
                        opacity: 0
                    }
            }
            animate={{
                y: 0,
                opacity: 1
            }}
            transition={{
                duration: reduceMotion ? 0 : 0.5
            }}
        >
            <div className="ar-navbar-container">

                {/* Mobile Menu Button */}

                <button
                    type="button"
                    className="ar-nav-icon ar-mobile-menu-button"
                    aria-label="Open navigation menu"
                    onClick={() => {
                        setIsAccountOpen(false);
                        openMobileMenu();
                    }}
                >
                    <Menu size={24} />
                </button>

                {/* Brand Logo */}

                <div className="ar-navbar-brand">
                    <Logo
                        size="medium"
                        animated={true}
                    />
                </div>

                {/* Desktop Navigation */}

                <nav
                    className="ar-desktop-navigation"
                    aria-label="Main navigation"
                >
                    {navigationLinks.map(link => (
                        <NavLink
                            key={link.path}
                            to={link.path}
                            end={link.path === "/"}
                            className={({ isActive }) =>
                                `ar-nav-link ${
                                    isActive
                                        ? "ar-nav-link-active"
                                        : ""
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <span>
                                        {link.name}
                                    </span>

                                    {isActive && (
                                        <motion.span
                                            className="ar-nav-active-line"
                                            layoutId="navbar-active-line"
                                            transition={
                                                reduceMotion
                                                    ? { duration: 0 }
                                                    : {
                                                        type: "spring",
                                                        stiffness: 380,
                                                        damping: 30
                                                    }
                                            }
                                        />
                                    )}
                                </>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* Navbar Actions */}

                <div className="ar-navbar-actions">

                    {/* Search */}

                    <button
                        type="button"
                        className="ar-nav-icon"
                        aria-label="Search products"
                        onClick={() => {
                            setIsAccountOpen(false);
                            openSearch();
                        }}
                    >
                        <Search size={21} />
                    </button>

                    {/* Wishlist */}

                    <button
                        type="button"
                        className="ar-nav-icon ar-nav-wishlist"
                        aria-label={`Wishlist, ${wishlistCount} items`}
                        onClick={handleWishlist}
                    >
                        <Heart size={21} />

                        {wishlistCount > 0 && (
                            <span
                                className="ar-nav-counter ar-wishlist-counter"
                                aria-hidden="true"
                            >
                                {wishlistCount > 99
                                    ? "99+"
                                    : wishlistCount}
                            </span>
                        )}
                    </button>

                    {/* Shopping Cart */}

                    <button
                        type="button"
                        className="ar-nav-icon"
                        aria-label={`Shopping cart, ${cartCount} items`}
                        onClick={handleCart}
                    >
                        <ShoppingBag size={21} />

                        {cartCount > 0 && (
                            <motion.span
                                key={cartCount}
                                className="ar-nav-counter"
                                initial={
                                    reduceMotion
                                        ? false
                                        : { scale: 0.5 }
                                }
                                animate={{ scale: 1 }}
                                aria-hidden="true"
                            >
                                {cartCount > 99
                                    ? "99+"
                                    : cartCount}
                            </motion.span>
                        )}
                    </button>

                    <span className="ar-nav-divider" />

                    {/* User Account */}

                    <div
                        className="ar-nav-account-wrapper"
                        ref={accountRef}
                    >
                        <button
                            ref={accountButtonRef}
                            type="button"
                            className="ar-nav-account-button"
                            aria-label={
                                isAuthenticated
                                    ? "My account"
                                    : "Sign in"
                            }
                            aria-expanded={
                                isAuthenticated
                                    ? isAccountOpen
                                    : undefined
                            }
                            onClick={handleAccount}
                        >
                            {isAuthenticated ? (
                                <>
                                    <div className="ar-nav-account-avatar">
                                        {user?.avatar ? (
                                            <img
                                                src={user.avatar}
                                                alt=""
                                                referrerPolicy="no-referrer"
                                                onError={event => {
                                                    event.currentTarget.style.display =
                                                        "none";
                                                }}
                                            />
                                        ) : null}

                                        <span>
                                            {user?.name
                                                ?.charAt(0)
                                                ?.toUpperCase() || "U"}
                                        </span>
                                    </div>

                                    <ChevronDown
                                        size={15}
                                        className={`ar-nav-account-chevron ${
                                            isAccountOpen
                                                ? "ar-nav-chevron-open"
                                                : ""
                                        }`}
                                    />
                                </>
                            ) : (
                                <>
                                    <UserRound size={20} />

                                    <span className="ar-nav-sign-in-text">
                                        Sign In
                                    </span>

                                    <LogIn
                                        size={16}
                                        className="ar-nav-sign-in-arrow"
                                    />
                                </>
                            )}
                        </button>

                        {/* Account Dropdown */}

                        <AnimatePresence>
                            {isAuthenticated &&
                                isAccountOpen && (
                                    <motion.div
                                        className="ar-nav-account-dropdown"
                                        initial={
                                            reduceMotion
                                                ? false
                                                : {
                                                    opacity: 0,
                                                    y: -8,
                                                    scale: 0.97
                                                }
                                        }
                                        animate={{
                                            opacity: 1,
                                            y: 0,
                                            scale: 1
                                        }}
                                        exit={{
                                            opacity: 0,
                                            y: -8
                                        }}
                                        transition={{
                                            duration:
                                                reduceMotion
                                                    ? 0
                                                    : 0.18
                                        }}
                                    >
                                        <div className="ar-nav-account-header">

                                            <div className="ar-nav-dropdown-avatar">
                                                {user?.name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "U"}
                                            </div>

                                            <div className="ar-nav-account-info">
                                                <strong>
                                                    {user?.name}
                                                </strong>

                                                <span>
                                                    {user?.email}
                                                </span>

                                                <small>
                                                    {user?.role === "admin"
                                                        ? "Administrator"
                                                        : "Customer"}
                                                </small>
                                            </div>

                                        </div>

                                        <div className="ar-nav-account-links">
                                            {accountLinks.map(item => {
                                                const Icon = item.icon;

                                                return (
                                                    <Link
                                                        key={item.path}
                                                        to={item.path}
                                                        className="ar-nav-account-link"
                                                        onClick={() =>
                                                            setIsAccountOpen(false)
                                                        }
                                                    >
                                                        <Icon size={18} />

                                                        <span>
                                                            {item.name}
                                                        </span>
                                                    </Link>
                                                );
                                            })}
                                        </div>

                                        <div className="ar-nav-account-footer">
                                            <button
                                                type="button"
                                                className="ar-nav-account-logout"
                                                onClick={handleLogout}
                                            >
                                                <LogOut size={18} />

                                                <span>
                                                    Sign Out
                                                </span>
                                            </button>
                                        </div>
                                    </motion.div>
                                )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </motion.header>
    );
};

export default Navbar;
