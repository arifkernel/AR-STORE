
import { useState } from "react";

import {
    Link,
    Navigate,
    useNavigate,
    useLocation
} from "react-router-dom";

import {
    motion,
    useReducedMotion
} from "framer-motion";

import {
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    Sparkles,
    ShieldCheck,
    ShoppingBag,
    Zap,
    Loader2,
    AlertCircle
} from "lucide-react";

import toast from "react-hot-toast";

import Logo from "../../components/common/Logo";

import useAuthStore from "../../store/authStore";

import "./LoginPage.css";

// ========================================
// SAFE REDIRECT
// ========================================

const getRedirectPath = (from, role) => {

    const fallback =
        role === "admin"
            ? "/admin"
            : "/";

    if (
        typeof from !== "string" ||
        !from.startsWith("/") ||
        from.startsWith("//") ||
        from.includes("\\")
    ) {
        return fallback;
    }

    const pathname = from.split(/[?#]/)[0];

    if (
        pathname === "/login" ||
        pathname === "/register"
    ) {
        return fallback;
    }

    if (
        pathname.startsWith("/admin") &&
        role !== "admin"
    ) {
        return "/";
    }

    return from;
};

// ========================================
// AR STORE — LOGIN PAGE
// ========================================

const LoginPage = () => {

    const navigate = useNavigate();

    const location = useLocation();

    const reduceMotion = useReducedMotion();

    // ====================================
    // AUTHENTICATION STORE
    // ====================================

    const login = useAuthStore(
        state => state.login
    );

    const user = useAuthStore(
        state => state.user
    );

    const isAuthenticated = useAuthStore(
        state => state.isAuthenticated
    );

    const isInitializing = useAuthStore(
        state => state.isInitializing
    );

    const isLoading = useAuthStore(
        state => state.isLoading
    );

    // ====================================
    // LOCAL STATE
    // ====================================

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [errors, setErrors] = useState({});

    const [serverError, setServerError] =
        useState("");

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const isBusy =
        isLoading || isSubmitting || isInitializing;

    // ====================================
    // HANDLE INPUT CHANGE
    // ====================================

    const handleChange = event => {

        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        setErrors(previous => ({
            ...previous,
            [name]: ""
        }));

        setServerError("");
    };

    // ====================================
    // FORM VALIDATION
    // ====================================

    const validateForm = () => {

        const newErrors = {};

        const email = formData.email.trim();

        if (!email) {

            newErrors.email =
                "Email address is required.";

        } else if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            newErrors.email =
                "Enter a valid email address.";
        }

        if (!formData.password) {

            newErrors.password =
                "Password is required.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    // ====================================
    // HANDLE LOGIN
    // ====================================

    const handleSubmit = async event => {

        event.preventDefault();

        if (isBusy) return;

        setServerError("");

        if (!validateForm()) return;

        setIsSubmitting(true);

        try {

            const result = await login({

                email:
                    formData.email.trim().toLowerCase(),

                password:
                    formData.password

            });

            if (!result.success) {

                const message =
                    result.message ||
                    "Unable to sign in. Please try again.";

                setServerError(message);

                toast.error(message);

                return;
            }

            const firstName =
                result.user?.name?.split(" ")[0] ||
                "Customer";

            toast.success(
                `Welcome back, ${firstName}!`
            );

            navigate(
                getRedirectPath(
                    location.state?.from,
                    result.user?.role
                ),
                {
                    replace: true
                }
            );

        } catch (error) {

            const message =
                error?.message ||
                "Something went wrong. Please try again.";

            setServerError(message);

            toast.error(message);

        } finally {

            setIsSubmitting(false);
        }
    };

    // ====================================
    // REDIRECT AUTHENTICATED USERS
    // ====================================

    if (!isInitializing && isAuthenticated) {

        return (
            <Navigate
                to={getRedirectPath(
                    location.state?.from,
                    user?.role
                )}
                replace
            />
        );
    }

    // ====================================
    // LOGIN PAGE RENDER
    // ====================================

    return (
        <div className="ar-login-page">

            {/* BACKGROUND EFFECTS */}

            <div className="ar-login-background" />

            <div className="ar-login-glow ar-login-glow-one" />

            <div className="ar-login-glow ar-login-glow-two" />

            <div className="container">

                <div className="ar-login-layout">

                    {/* BRANDING SECTION */}

                    <motion.div
                        className="ar-login-branding"
                        initial={
                            reduceMotion
                                ? false
                                : {
                                    opacity: 0,
                                    x: -30
                                }
                        }
                        animate={{
                            opacity: 1,
                            x: 0
                        }}
                        transition={{
                            duration: 0.5
                        }}
                    >

                        <div className="ar-login-brand-logo">

                            <Logo
                                size="xl"
                                animated={true}
                                linkTo={null}
                            />

                        </div>

                        <div className="ar-login-brand-badge">

                            <Sparkles size={16} />

                            THE FUTURE OF SHOPPING

                        </div>

                        <h1>

                            Discover. Shop.

                            <span className="gradient-text">

                                Elevate.

                            </span>

                        </h1>

                        <p>

                            Your gateway to premium technology,
                            next-generation gaming and
                            extraordinary shopping experiences.

                        </p>

                        {/* BRAND FEATURES */}

                        <div className="ar-login-features">

                            <div className="ar-login-feature">

                                <div className="ar-login-feature-icon">

                                    <ShieldCheck size={23} />

                                </div>

                                <div>

                                    <strong>
                                        Protected Account
                                    </strong>

                                    <span>
                                        Secure authentication
                                    </span>

                                </div>

                            </div>

                            <div className="ar-login-feature">

                                <div className="ar-login-feature-icon">

                                    <ShoppingBag size={23} />

                                </div>

                                <div>

                                    <strong>
                                        Premium Collection
                                    </strong>

                                    <span>
                                        Discover extraordinary products
                                    </span>

                                </div>

                            </div>

                            <div className="ar-login-feature">

                                <div className="ar-login-feature-icon">

                                    <Zap size={23} />

                                </div>

                                <div>

                                    <strong>
                                        Seamless Shopping
                                    </strong>

                                    <span>
                                        Manage your cart and orders
                                    </span>

                                </div>

                            </div>

                        </div>

                    </motion.div>

                    {/* LOGIN FORM SECTION */}

                    <motion.div
                        className="ar-login-card"
                        initial={
                            reduceMotion
                                ? false
                                : {
                                    opacity: 0,
                                    y: 25
                                }
                        }
                        animate={{
                            opacity: 1,
                            y: 0
                        }}
                        transition={{
                            duration: 0.5,
                            delay: reduceMotion ? 0 : 0.15
                        }}
                    >

                        <Link
                            to="/"
                            className="ar-login-back"
                        >

                            <ArrowLeft size={16} />

                            Back to Home

                        </Link>

                        {/* FORM HEADER */}

                        <div className="ar-login-header">

                            <div className="ar-login-header-icon">

                                <LockKeyhole size={28} />

                            </div>

                            <div className="ar-login-label">

                                YOUR ACCOUNT

                            </div>

                            <h2>

                                Welcome{" "}

                                <span className="gradient-text">

                                    Back.

                                </span>

                            </h2>

                            <p>

                                Sign in to continue your
                                AR STORE experience.

                            </p>

                        </div>

                        {/* SERVER ERROR */}

                        {serverError && (

                            <div
                                className="ar-login-server-error"
                                role="alert"
                            >

                                <AlertCircle size={19} />

                                <span>{serverError}</span>

                            </div>

                        )}

                        {/* LOGIN FORM */}

                        <form
                            className="ar-login-form"
                            onSubmit={handleSubmit}
                            noValidate
                            aria-busy={isBusy}
                        >

                            {/* EMAIL FIELD */}

                            <div className="ar-login-field">

                                <label htmlFor="login-email">

                                    Email Address

                                </label>

                                <div
                                    className={`ar-login-input-wrapper ${
                                        errors.email ? "error" : ""
                                    }`}
                                >

                                    <Mail
                                        size={20}
                                        className="ar-login-input-icon"
                                    />

                                    <input
                                        id="login-email"
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        autoComplete="email"
                                        maxLength={254}
                                        disabled={isBusy}
                                        aria-invalid={Boolean(errors.email)}
                                        aria-describedby={
                                            errors.email
                                                ? "login-email-error"
                                                : undefined
                                        }
                                        required
                                    />

                                </div>

                                {errors.email && (

                                    <span
                                        id="login-email-error"
                                        className="ar-login-field-error"
                                        role="alert"
                                    >

                                        {errors.email}

                                    </span>

                                )}

                            </div>

                            {/* PASSWORD FIELD */}

                            <div className="ar-login-field">

                                <label htmlFor="login-password">

                                    Password

                                </label>

                                <div
                                    className={`ar-login-input-wrapper ${
                                        errors.password ? "error" : ""
                                    }`}
                                >

                                    <LockKeyhole
                                        size={20}
                                        className="ar-login-input-icon"
                                    />

                                    <input
                                        id="login-password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        name="password"
                                        placeholder="Enter your password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="current-password"
                                        disabled={isBusy}
                                        aria-invalid={Boolean(errors.password)}
                                        aria-describedby={
                                            errors.password
                                                ? "login-password-error"
                                                : undefined
                                        }
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="ar-login-password-toggle"
                                        onClick={() =>
                                            setShowPassword(
                                                previous => !previous
                                            )
                                        }
                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                        aria-pressed={showPassword}
                                    >

                                        {showPassword ? (

                                            <EyeOff size={20} />

                                        ) : (

                                            <Eye size={20} />

                                        )}

                                    </button>

                                </div>

                                {errors.password && (

                                    <span
                                        id="login-password-error"
                                        className="ar-login-field-error"
                                        role="alert"
                                    >

                                        {errors.password}

                                    </span>

                                )}

                            </div>

                            {/* LOGIN BUTTON */}

                            <button
                                type="submit"
                                className="ar-login-submit"
                                disabled={isBusy}
                            >

                                {isBusy ? (

                                    <>

                                        <Loader2
                                            size={21}
                                            className="ar-login-spinner"
                                        />

                                        Signing In...

                                    </>

                                ) : (

                                    <>

                                        Sign In

                                        <ArrowRight size={21} />

                                    </>

                                )}

                            </button>

                        </form>

                        {/* DIVIDER */}

                        <div className="ar-login-divider">

                            <span />

                            <p>NEW TO AR STORE?</p>

                            <span />

                        </div>

                        {/* REGISTRATION LINK */}

                        <Link
                            to="/register"
                            state={{
                                from: location.state?.from
                            }}
                            className="ar-login-register"
                        >

                            Create an Account

                            <ArrowRight size={18} />

                        </Link>

                        {/* SECURITY NOTE */}

                        <div className="ar-login-security">

                            <ShieldCheck size={17} />

                            <span>

                                Your account is protected
                                with authenticated access.

                            </span>

                        </div>

                    </motion.div>

                </div>

            </div>

        </div>
    );
};

export default LoginPage;
