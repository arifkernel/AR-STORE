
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
    User,
    UserPlus,
    Mail,
    LockKeyhole,
    Eye,
    EyeOff,
    ArrowRight,
    ArrowLeft,
    Sparkles,
    ShieldCheck,
    ShoppingBag,
    Heart,
    CheckCircle2,
    Circle,
    AlertCircle,
    Loader2
} from "lucide-react";

import toast from "react-hot-toast";

import Logo from "../../components/common/Logo";

import useAuthStore from "../../store/authStore";

import "./RegisterPage.css";

// ========================================
// SAFE REDIRECT
// ========================================

const getRedirectPath = from => {

    if (
        typeof from !== "string" ||
        !from.startsWith("/") ||
        from.startsWith("//") ||
        from.includes("\\")
    ) {
        return "/";
    }

    const pathname = from.split(/[?#]/)[0];

    if (
        pathname === "/login" ||
        pathname === "/register" ||
        pathname.startsWith("/admin")
    ) {
        return "/";
    }

    return from;
};

// ========================================
// PASSWORD REQUIREMENTS
// ========================================

const getPasswordRequirements = password => [

    {
        label: "At least 8 characters",
        valid: password.length >= 8
    },

    {
        label: "One uppercase letter",
        valid: /[A-Z]/.test(password)
    },

    {
        label: "One lowercase letter",
        valid: /[a-z]/.test(password)
    },

    {
        label: "One number",
        valid: /[0-9]/.test(password)
    },

    {
        label: "One special character",
        valid: /[^A-Za-z0-9\s]/.test(password)
    }
];

// ========================================
// PASSWORD STRENGTH
// ========================================

const getPasswordStrength = password => {

    if (!password) {

        return {
            score: 0,
            label: "",
            level: "empty"
        };
    }

    const score = getPasswordRequirements(
        password
    ).filter(item => item.valid).length;

    if (score <= 2) {

        return {
            score,
            label: "Weak",
            level: "weak"
        };
    }

    if (score === 3) {

        return {
            score,
            label: "Fair",
            level: "fair"
        };
    }

    if (score === 4) {

        return {
            score,
            label: "Good",
            level: "good"
        };
    }

    return {
        score,
        label: "Strong",
        level: "strong"
    };
};

// ========================================
// REGISTER PAGE
// ========================================

const RegisterPage = () => {

    const navigate = useNavigate();

    const location = useLocation();

    const reduceMotion = useReducedMotion();

    // ====================================
    // AUTHENTICATION STORE
    // ====================================

    const register = useAuthStore(
        state => state.register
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

        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const [
        showConfirmPassword,
        setShowConfirmPassword
    ] = useState(false);

    const [errors, setErrors] = useState({});

    const [serverError, setServerError] =
        useState("");

    const [isSubmitting, setIsSubmitting] =
        useState(false);

    const isBusy =
        isLoading ||
        isSubmitting ||
        isInitializing;

    const passwordRequirements =
        getPasswordRequirements(
            formData.password
        );

    const passwordStrength =
        getPasswordStrength(
            formData.password
        );

    const passwordsMatch =
        Boolean(formData.confirmPassword) &&
        formData.password ===
        formData.confirmPassword;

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

            [name]: "",

            ...(name === "password"
                ? { confirmPassword: "" }
                : {})
        }));

        setServerError("");
    };

    // ====================================
    // FORM VALIDATION
    // ====================================

    const validateForm = () => {

        const newErrors = {};

        const name = formData.name.trim();

        const email = formData.email.trim();

        if (!name) {

            newErrors.name =
                "Full name is required.";

        } else if (name.length < 2) {

            newErrors.name =
                "Name must contain at least 2 characters.";

        } else if (name.length > 50) {

            newErrors.name =
                "Name cannot exceed 50 characters.";
        }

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

        } else if (
            !passwordRequirements.every(
                item => item.valid
            )
        ) {

            newErrors.password =
                "Password must meet all requirements.";

        } else if (
            new TextEncoder().encode(
                formData.password
            ).length > 72
        ) {

            newErrors.password =
                "Password cannot exceed 72 bytes.";
        }

        if (!formData.confirmPassword) {

            newErrors.confirmPassword =
                "Please confirm your password.";

        } else if (!passwordsMatch) {

            newErrors.confirmPassword =
                "Passwords do not match.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    // ====================================
    // HANDLE REGISTRATION
    // ====================================

    const handleSubmit = async event => {

        event.preventDefault();

        if (isBusy) return;

        setServerError("");

        if (!validateForm()) return;

        setIsSubmitting(true);

        try {

            const result = await register({

                name: formData.name.trim(),

                email: formData.email
                    .trim()
                    .toLowerCase(),

                password: formData.password
            });

            if (!result.success) {

                const message =
                    result.message ||
                    "Unable to create your account.";

                setServerError(message);

                toast.error(message);

                return;
            }

            const firstName =
                result.user?.name?.split(" ")[0] ||
                formData.name.trim().split(" ")[0];

            toast.success(
                `Welcome to AR STORE, ${firstName}!`
            );

            navigate(
                getRedirectPath(
                    location.state?.from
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
    // AUTHENTICATED USER REDIRECT
    // ====================================

    if (!isInitializing && isAuthenticated) {

        return (

            <Navigate
                to={
                    user?.role === "admin"
                        ? "/admin"
                        : getRedirectPath(
                            location.state?.from
                        )
                }
                replace
            />
        );
    }

    // ====================================
    // REGISTER PAGE RENDER
    // ====================================

    return (

        <div className="ar-register-page">

            {/* BACKGROUND EFFECTS */}

            <div className="ar-register-background" />

            <div className="ar-register-glow ar-register-glow-one" />

            <div className="ar-register-glow ar-register-glow-two" />

            <div className="container">

                <div className="ar-register-layout">

                    {/* BRANDING SECTION */}

                    <motion.div
                        className="ar-register-branding"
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

                        <div className="ar-register-brand-logo">

                            <Logo
                                size="xl"
                                animated={true}
                                linkTo={null}
                            />

                        </div>

                        <div className="ar-register-brand-badge">

                            <Sparkles size={16} />

                            YOUR JOURNEY STARTS HERE

                        </div>

                        <h1>

                            Join the Next

                            <span className="gradient-text">

                                Generation.

                            </span>

                        </h1>

                        <p>

                            Create your AR STORE account
                            and discover a world of premium
                            technology, gaming and innovation.

                        </p>

                        {/* ACCOUNT BENEFITS */}

                        <div className="ar-register-features">

                            <div className="ar-register-feature">

                                <div className="ar-register-feature-icon">

                                    <ShoppingBag size={23} />

                                </div>

                                <div>

                                    <strong>

                                        Seamless Shopping

                                    </strong>

                                    <span>

                                        Shop and manage your orders

                                    </span>

                                </div>

                            </div>

                            <div className="ar-register-feature">

                                <div className="ar-register-feature-icon">

                                    <Heart size={23} />

                                </div>

                                <div>

                                    <strong>

                                        Personal Wishlist

                                    </strong>

                                    <span>

                                        Save your favourite products

                                    </span>

                                </div>

                            </div>

                            <div className="ar-register-feature">

                                <div className="ar-register-feature-icon">

                                    <ShieldCheck size={23} />

                                </div>

                                <div>

                                    <strong>

                                        Protected Account

                                    </strong>

                                    <span>

                                        Authenticated access to your account

                                    </span>

                                </div>

                            </div>

                        </div>

                    </motion.div>

                    {/* REGISTRATION CARD */}

                    <motion.div
                        className="ar-register-card"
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
                            className="ar-register-back"
                        >

                            <ArrowLeft size={16} />

                            Back to Home

                        </Link>

                        {/* FORM HEADER */}

                        <div className="ar-register-header">

                            <div className="ar-register-header-icon">

                                <UserPlus size={28} />

                            </div>

                            <span className="ar-register-label">

                                BECOME A MEMBER

                            </span>

                            <h2>

                                Create Your{" "}

                                <span className="gradient-text">

                                    Account.

                                </span>

                            </h2>

                            <p>

                                Start your premium shopping
                                experience today.

                            </p>

                        </div>

                        {/* SERVER ERROR */}

                        {serverError && (

                            <div
                                className="ar-register-server-error"
                                role="alert"
                            >

                                <AlertCircle size={19} />

                                <span>{serverError}</span>

                            </div>
                        )}

                        {/* REGISTRATION FORM */}

                        <form
                            className="ar-register-form"
                            onSubmit={handleSubmit}
                            noValidate
                            aria-busy={isBusy}
                        >

                            {/* FULL NAME */}

                            <div className="ar-register-field">

                                <label htmlFor="register-name">

                                    Full Name

                                </label>

                                <div
                                    className={`ar-register-input-wrapper ${
                                        errors.name
                                            ? "error"
                                            : ""
                                    }`}
                                >

                                    <User
                                        size={20}
                                        className="ar-register-input-icon"
                                    />

                                    <input
                                        id="register-name"
                                        type="text"
                                        name="name"
                                        placeholder="Enter your full name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        autoComplete="name"
                                        maxLength={50}
                                        disabled={isBusy}
                                        aria-invalid={
                                            Boolean(errors.name)
                                        }
                                        aria-describedby={
                                            errors.name
                                                ? "register-name-error"
                                                : undefined
                                        }
                                        required
                                    />

                                </div>

                                {errors.name && (

                                    <span
                                        id="register-name-error"
                                        className="ar-register-field-error"
                                        role="alert"
                                    >

                                        {errors.name}

                                    </span>
                                )}

                            </div>

                            {/* EMAIL ADDRESS */}

                            <div className="ar-register-field">

                                <label htmlFor="register-email">

                                    Email Address

                                </label>

                                <div
                                    className={`ar-register-input-wrapper ${
                                        errors.email
                                            ? "error"
                                            : ""
                                    }`}
                                >

                                    <Mail
                                        size={20}
                                        className="ar-register-input-icon"
                                    />

                                    <input
                                        id="register-email"
                                        type="email"
                                        name="email"
                                        placeholder="Enter your email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        autoComplete="email"
                                        maxLength={254}
                                        disabled={isBusy}
                                        aria-invalid={
                                            Boolean(errors.email)
                                        }
                                        aria-describedby={
                                            errors.email
                                                ? "register-email-error"
                                                : undefined
                                        }
                                        required
                                    />

                                </div>

                                {errors.email && (

                                    <span
                                        id="register-email-error"
                                        className="ar-register-field-error"
                                        role="alert"
                                    >

                                        {errors.email}

                                    </span>
                                )}

                            </div>

                            {/* PASSWORD */}

                            <div className="ar-register-field">

                                <label htmlFor="register-password">

                                    Password

                                </label>

                                <div
                                    className={`ar-register-input-wrapper ${
                                        errors.password
                                            ? "error"
                                            : ""
                                    }`}
                                >

                                    <LockKeyhole
                                        size={20}
                                        className="ar-register-input-icon"
                                    />

                                    <input
                                        id="register-password"
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        name="password"
                                        placeholder="Create a strong password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        maxLength={72}
                                        disabled={isBusy}
                                        aria-invalid={
                                            Boolean(errors.password)
                                        }
                                        aria-describedby={
                                            errors.password
                                                ? "register-password-error register-password-requirements"
                                                : "register-password-requirements"
                                        }
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="ar-register-password-toggle"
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

                                        {showPassword
                                            ? <EyeOff size={20} />
                                            : <Eye size={20} />
                                        }

                                    </button>

                                </div>

                                {errors.password && (

                                    <span
                                        id="register-password-error"
                                        className="ar-register-field-error"
                                        role="alert"
                                    >

                                        {errors.password}

                                    </span>
                                )}

                                {/* PASSWORD STRENGTH */}

                                {formData.password && (

                                    <div className="ar-register-strength">

                                        <div className="ar-register-strength-header">

                                            <span>

                                                Password Strength

                                            </span>

                                            <strong
                                                className={
                                                    passwordStrength.level
                                                }
                                                aria-live="polite"
                                            >

                                                {passwordStrength.label}

                                            </strong>

                                        </div>

                                        <div
                                            className={`ar-register-strength-bars ${
                                                passwordStrength.level
                                            }`}
                                            aria-hidden="true"
                                        >

                                            {[1, 2, 3, 4, 5].map(bar => (

                                                <span
                                                    key={bar}
                                                    className={
                                                        bar <= passwordStrength.score
                                                            ? "active"
                                                            : ""
                                                    }
                                                />

                                            ))}

                                        </div>

                                    </div>
                                )}

                                {/* PASSWORD REQUIREMENTS */}

                                <div
                                    id="register-password-requirements"
                                    className="ar-register-requirements"
                                >

                                    {passwordRequirements.map(item => (

                                        <div
                                            key={item.label}
                                            className={`ar-register-requirement ${
                                                item.valid
                                                    ? "valid"
                                                    : ""
                                            }`}
                                        >

                                            {item.valid
                                                ? <CheckCircle2 size={14} />
                                                : <Circle size={14} />
                                            }

                                            <span>{item.label}</span>

                                        </div>

                                    ))}

                                </div>

                            </div>

                            {/* CONFIRM PASSWORD */}

                            <div className="ar-register-field">

                                <label htmlFor="register-confirm-password">

                                    Confirm Password

                                </label>

                                <div
                                    className={`ar-register-input-wrapper ${
                                        errors.confirmPassword
                                            ? "error"
                                            : passwordsMatch
                                                ? "valid"
                                                : ""
                                    }`}
                                >

                                    <LockKeyhole
                                        size={20}
                                        className="ar-register-input-icon"
                                    />

                                    <input
                                        id="register-confirm-password"
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        name="confirmPassword"
                                        placeholder="Confirm your password"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        autoComplete="new-password"
                                        maxLength={72}
                                        disabled={isBusy}
                                        aria-invalid={
                                            Boolean(errors.confirmPassword)
                                        }
                                        aria-describedby={
                                            errors.confirmPassword
                                                ? "register-confirm-error"
                                                : passwordsMatch
                                                    ? "register-password-match"
                                                    : undefined
                                        }
                                        required
                                    />

                                    <button
                                        type="button"
                                        className="ar-register-password-toggle"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                previous => !previous
                                            )
                                        }
                                        aria-label={
                                            showConfirmPassword
                                                ? "Hide confirmed password"
                                                : "Show confirmed password"
                                        }
                                        aria-pressed={
                                            showConfirmPassword
                                        }
                                    >

                                        {showConfirmPassword
                                            ? <EyeOff size={20} />
                                            : <Eye size={20} />
                                        }

                                    </button>

                                </div>

                                {errors.confirmPassword && (

                                    <span
                                        id="register-confirm-error"
                                        className="ar-register-field-error"
                                        role="alert"
                                    >

                                        {errors.confirmPassword}

                                    </span>
                                )}

                                {passwordsMatch && (

                                    <span
                                        id="register-password-match"
                                        className="ar-register-password-match"
                                    >

                                        <CheckCircle2 size={14} />

                                        Passwords match

                                    </span>
                                )}

                            </div>

                            {/* SUBMIT BUTTON */}

                            <button
                                type="submit"
                                className="ar-register-submit"
                                disabled={isBusy}
                            >

                                {isBusy ? (

                                    <>

                                        <Loader2
                                            size={21}
                                            className="ar-register-spinner"
                                        />

                                        Creating Account...

                                    </>

                                ) : (

                                    <>

                                        Create Account

                                        <ArrowRight size={21} />

                                    </>
                                )}

                            </button>

                        </form>

                        {/* DIVIDER */}

                        <div className="ar-register-divider">

                            <span />

                            <p>ALREADY A MEMBER?</p>

                            <span />

                        </div>

                        {/* LOGIN LINK */}

                        <Link
                            to="/login"
                            state={{
                                from: location.state?.from
                            }}
                            className="ar-register-login"
                        >

                            Sign In to Your Account

                            <ArrowRight size={18} />

                        </Link>

                        {/* SECURITY NOTE */}

                        <div className="ar-register-security">

                            <ShieldCheck size={17} />

                            <span>

                                Your account uses protected
                                authentication.

                            </span>

                        </div>

                    </motion.div>

                </div>

            </div>

        </div>
    );
};

export default RegisterPage;
