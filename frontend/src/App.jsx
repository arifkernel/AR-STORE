
import { useEffect, useState } from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Link,
    Navigate,
    useLocation
} from "react-router-dom";

import {
    AnimatePresence,
    useReducedMotion
} from "framer-motion";

import { Toaster } from "react-hot-toast";

import { Analytics } from "@vercel/analytics/react";

import {
    Construction,
    ArrowLeft
} from "lucide-react";

// ========================================
// LAYOUTS
// ========================================

import MainLayout from "./layouts/MainLayout";
import AdminLayout from "./layouts/AdminLayout";

// ========================================
// COMMON COMPONENTS
// ========================================

import LoadingScreen from "./components/common/LoadingScreen";
import ConfirmationDialog from "./components/common/ConfirmationDialog";
import ScrollToTop from "./components/common/ScrollToTop";

// ========================================
// SHOP PAGES
// ========================================

import HomePage from "./pages/shop/HomePage";
import ShopPage from "./pages/shop/ShopPage";
import CategoriesPage from "./pages/shop/CategoriesPage";
import NewArrivalsPage from "./pages/shop/NewArrivalsPage";
import ProductDetailsPage from "./pages/shop/ProductDetailsPage";
import CartPage from "./pages/shop/CartPage";
import CheckoutPage from "./pages/shop/CheckoutPage";
import WishlistPage from "./pages/shop/WishlistPage";

// ========================================
// AUTHENTICATION PAGES
// ========================================

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";

// ========================================
// CUSTOMER SUPPORT PAGES
// ========================================

import ContactPage from "./pages/shop/ContactPage";
import ShippingPage from "./pages/shop/ShippingPage";
import FAQPage from "./pages/shop/FAQPage";
import PrivacyPolicyPage from "./pages/shop/PrivacyPolicyPage";
import TermsPage from "./pages/shop/TermsPage";

// ========================================
// CUSTOMER ACCOUNT PAGES
// ========================================

import AccountPage from "./pages/customer/AccountPage";
import MyOrdersPage from "./pages/customer/MyOrdersPage";
import OrderDetailsPage from "./pages/customer/OrderDetailsPage";
import EditProfilePage from "./pages/customer/EditProfilePage";
import AddressesPage from "./pages/customer/AddressesPage";
import AccountSettingsPage from "./pages/customer/AccountSettingsPage";

// ========================================
// ADMIN PAGES
// ========================================

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProductsPage from "./pages/admin/AdminProductsPage";
import ProductFormPage from "./pages/admin/ProductFormPage";
import AdminInventoryPage from "./pages/admin/AdminInventoryPage";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import AdminCustomersPage from "./pages/admin/AdminCustomersPage";
import AdminReviewsPage from "./pages/admin/AdminReviewsPage";
import AdminAnalyticsPage from "./pages/admin/AdminAnalyticsPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";

// ========================================
// GLOBAL STORES
// ========================================

import useAuthStore from "./store/authStore";
import useCartStore from "./store/cartStore";
import useWishlistStore from "./store/wishlistStore";
import useUIStore from "./store/uiStore";

import "./App.css";

// ========================================
// STARTUP CONFIGURATION
// ========================================

const STARTUP_DURATION = 2000;

// ========================================
// TEMPORARY PAGE COMPONENT
// ========================================

const ComingSoon = ({ title }) => {
    return (
        <section className="ar-coming-soon">

            <div className="ar-coming-soon-icon">
                <Construction size={42} />
            </div>

            <h1>{title}</h1>

            <p>
                This page is currently under
                development. Something amazing
                is coming soon.
            </p>

            <Link
                to="/"
                className="btn btn-primary"
            >
                <ArrowLeft size={18} />
                Back to Home
            </Link>

        </section>
    );
};

// ========================================
// PROTECTED ROUTES
// ========================================

const ProtectedRoute = ({
    children,
    adminOnly = false
}) => {
    const location = useLocation();

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const isInitializing = useAuthStore(
        state => state.isInitializing
    );

    const user = useAuthStore(
        state => state.user
    );

    if (isInitializing) {
        return null;
    }

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from:
                        location.pathname +
                        location.search
                }}
            />
        );
    }

    if (
        adminOnly &&
        user?.role !== "admin"
    ) {
        return <Navigate to="/" replace />;
    }

    return children;
};

// ========================================
// ACCOUNT SETTINGS ROUTER
// ========================================

const AccountSettingsRouter = () => {
    const { search } = useLocation();

    const tab = new URLSearchParams(search).get("tab");

    if (tab === "profile") {
        return (
            <Navigate
                to="/account/profile"
                replace
            />
        );
    }

    if (tab === "addresses") {
        return (
            <Navigate
                to="/account/addresses"
                replace
            />
        );
    }

    return <AccountSettingsPage />;
};

// ========================================
// APPLICATION CONTENT
// ========================================

const AppContent = () => {

    const reduceMotion = useReducedMotion();

    const [isStartupLoading, setIsStartupLoading] =
        useState(true);

    const [isLoaderExiting, setIsLoaderExiting] =
        useState(false);

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const isInitializing = useAuthStore(
        state => state.isInitializing
    );

    const token = useAuthStore(
        state => state.token
    );

    const initializeAuth = useAuthStore(
        state => state.initializeAuth
    );

    const fetchCart = useCartStore(
        state => state.fetchCart
    );

    const fetchWishlist = useWishlistStore(
        state => state.fetchWishlist
    );

    const isGlobalLoading = useUIStore(
        state => state.isGlobalLoading
    );

    const loadingMessage = useUIStore(
        state => state.loadingMessage
    );

    // ====================================
    // INITIALIZE AUTHENTICATION
    // ====================================

    useEffect(() => {
        initializeAuth();
    }, [initializeAuth]);

    // ====================================
    // CINEMATIC STARTUP LOADING
    // ====================================

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setIsStartupLoading(false);
        }, reduceMotion ? 0 : STARTUP_DURATION);

        return () => {
            window.clearTimeout(timer);
        };
    }, [reduceMotion]);

    // ====================================
    // LOADING SCREEN VISIBILITY
    // ====================================

    const showLoadingScreen =
        isStartupLoading ||
        isInitializing ||
        isGlobalLoading;

    const screenBlocked =
        showLoadingScreen || isLoaderExiting;

    const screenMessage =
        isStartupLoading || isInitializing
            ? "Preparing your experience"
            : loadingMessage || "Please wait...";

    // ====================================
    // PRESERVE BLOCKING DURING FADE OUT
    // ====================================

    useEffect(() => {
        if (showLoadingScreen) {
            setIsLoaderExiting(true);
        }
    }, [showLoadingScreen]);

    // ====================================
    // PREVENT SCROLLING WHILE LOADING
    // ====================================

    useEffect(() => {
        if (!screenBlocked) return;

        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };
    }, [screenBlocked]);

    // ====================================
    // SYNCHRONIZE CUSTOMER DATA
    // ====================================

    useEffect(() => {
        if (
            !isInitializing &&
            isAuthenticated &&
            token
        ) {
            fetchCart();
            fetchWishlist();
        }
    }, [
        isInitializing,
        isAuthenticated,
        token,
        fetchCart,
        fetchWishlist
    ]);

    // ====================================
    // APPLICATION RENDER
    // ====================================

    return (
        <div className="app">

            <div inert={screenBlocked ? true : undefined}>

                <ScrollToTop />

                <Routes>

                    <Route element={<MainLayout />}>

                        {/* HOMEPAGE */}

                        <Route
                            index
                            element={<HomePage />}
                        />

                        {/* SHOPPING PAGES */}

                        <Route
                            path="shop"
                            element={<ShopPage />}
                        />

                        <Route
                            path="categories"
                            element={<CategoriesPage />}
                        />

                        <Route
                            path="new-arrivals"
                            element={<NewArrivalsPage />}
                        />

                        <Route
                            path="product/:id"
                            element={<ProductDetailsPage />}
                        />

                        {/* AUTHENTICATION PAGES */}

                        <Route
                            path="login"
                            element={<LoginPage />}
                        />

                        <Route
                            path="register"
                            element={<RegisterPage />}
                        />

                        {/* PROTECTED SHOPPING PAGES */}

                        <Route
                            path="cart"
                            element={
                                <ProtectedRoute>
                                    <CartPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="wishlist"
                            element={
                                <ProtectedRoute>
                                    <WishlistPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="checkout"
                            element={
                                <ProtectedRoute>
                                    <CheckoutPage />
                                </ProtectedRoute>
                            }
                        />

                        {/* CUSTOMER ACCOUNT PAGES */}

                        <Route
                            path="account"
                            element={
                                <ProtectedRoute>
                                    <AccountPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="account/orders"
                            element={
                                <ProtectedRoute>
                                    <MyOrdersPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="account/orders/:id"
                            element={
                                <ProtectedRoute>
                                    <OrderDetailsPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="account/settings"
                            element={
                                <ProtectedRoute>
                                    <AccountSettingsRouter />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="account/profile"
                            element={
                                <ProtectedRoute>
                                    <EditProfilePage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="account/addresses"
                            element={
                                <ProtectedRoute>
                                    <AddressesPage />
                                </ProtectedRoute>
                            }
                        />

                        {/* CUSTOMER SUPPORT */}

                        <Route
                            path="contact"
                            element={<ContactPage />}
                        />

                        <Route
                            path="shipping"
                            element={<ShippingPage />}
                        />

                        <Route
                            path="faq"
                            element={<FAQPage />}
                        />

                        <Route
                            path="privacy-policy"
                            element={<PrivacyPolicyPage />}
                        />

                        <Route
                            path="terms"
                            element={<TermsPage />}
                        />

                        {/* PAGE NOT FOUND */}

                        <Route
                            path="*"
                            element={
                                <ComingSoon
                                    title="404 — Page Not Found"
                                />
                            }
                        />

                    </Route>

                    {/* ====================================
                        PROTECTED ADMIN ROUTES
                    ==================================== */}

                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute adminOnly>
                                <AdminLayout />
                            </ProtectedRoute>
                        }
                    >

                        <Route
                            index
                            element={<AdminDashboard />}
                        />

                        <Route
                            path="products"
                            element={<AdminProductsPage />}
                        />

                        <Route
                            path="products/new"
                            element={
                                <ProductFormPage key="new" />
                            }
                        />

                        <Route
                            path="products/:id/edit"
                            element={
                                <ProductFormPage key="edit" />
                            }
                        />

                        <Route
                            path="inventory"
                            element={<AdminInventoryPage />}
                        />

                        <Route
                            path="orders"
                            element={<AdminOrdersPage />}
                        />

                        <Route
                            path="customers"
                            element={<AdminCustomersPage />}
                        />

                        {/* ADMIN REVIEW MANAGEMENT */}

                        <Route
                            path="reviews"
                            element={<AdminReviewsPage />}
                        />

                        <Route
                            path="analytics"
                            element={<AdminAnalyticsPage />}
                        />

                        <Route
                            path="settings"
                            element={<AdminSettingsPage />}
                        />

                        <Route
                            path="*"
                            element={
                                <Navigate
                                    to="/admin"
                                    replace
                                />
                            }
                        />

                    </Route>

                </Routes>

                {/* GLOBAL CONFIRMATION DIALOG */}

                <ConfirmationDialog />

            </div>

            {/* ====================================
                CINEMATIC GLOBAL LOADING SCREEN
            ==================================== */}

            <AnimatePresence
                onExitComplete={() => {
                    setIsLoaderExiting(false);
                }}
            >

                {showLoadingScreen && (

                    <LoadingScreen
                        key="global-loading"
                        message={screenMessage}
                    />

                )}

            </AnimatePresence>

            {/* GLOBAL TOAST NOTIFICATIONS */}

            <Toaster
                position="top-right"
                gutter={12}
                containerStyle={{
                    zIndex: 10000
                }}
                toastOptions={{
                    duration: 3500,

                    style: {
                        background: "#1C1429",
                        color: "#F8FAFC",
                        border: "1px solid rgba(139, 92, 246, 0.35)",
                        borderRadius: "12px",
                        padding: "14px 16px",
                        fontSize: "13px",
                        boxShadow: "0 10px 35px rgba(0,0,0,0.35)"
                    },

                    success: {
                        iconTheme: {
                            primary: "#22C55E",
                            secondary: "#141420"
                        }
                    },

                    error: {
                        iconTheme: {
                            primary: "#EF4444",
                            secondary: "#141420"
                        }
                    }
                }}
            />

        </div>
    );
};

// ========================================
// ROOT APPLICATION
// ========================================

const App = () => {
    return (
        <BrowserRouter>
            <AppContent />
            <Analytics />
        </BrowserRouter>
    );
};

export default App;
