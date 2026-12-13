
import { useEffect, useState } from "react";

import {
    Link,
    NavLink,
    Outlet,
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    LayoutDashboard,
    Package,
    Boxes,
    ShoppingBag,
    Users,
    Star,
    BarChart3,
    Settings,
    ExternalLink,
    LogOut,
    Menu,
    X
} from "lucide-react";

import useAuthStore from "../store/authStore";
import useUIStore from "../store/uiStore";

import "./AdminLayout.css";

// ========================================
// ADMIN NAVIGATION LINKS
// ========================================

const links = [
    [
        "Dashboard",
        "/admin",
        LayoutDashboard
    ],
    [
        "Products",
        "/admin/products",
        Package
    ],
    [
        "Inventory",
        "/admin/inventory",
        Boxes
    ],
    [
        "Orders",
        "/admin/orders",
        ShoppingBag
    ],
    [
        "Customers",
        "/admin/customers",
        Users
    ],
    [
        "Reviews",
        "/admin/reviews",
        Star
    ],
    [
        "Analytics",
        "/admin/analytics",
        BarChart3
    ],
    [
        "Settings",
        "/admin/settings",
        Settings
    ]
];

// ========================================
// ADMIN LAYOUT
// ========================================

export default function AdminLayout() {

    const [open, setOpen] = useState(false);

    const user = useAuthStore(
        state => state.user
    );

    const logout = useAuthStore(
        state => state.logout
    );

    const showConfirmation = useUIStore(
        state => state.showConfirmation
    );

    const navigate = useNavigate();

    const { pathname } = useLocation();

    // ====================================
    // CLOSE SIDEBAR ON NAVIGATION
    // ====================================

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    // ====================================
    // CLOSE SIDEBAR WITH ESCAPE
    // ====================================

    useEffect(() => {

        if (!open) return;

        const close = event => {

            if (event.key === "Escape") {
                setOpen(false);
            }

        };

        window.addEventListener(
            "keydown",
            close
        );

        return () => {

            window.removeEventListener(
                "keydown",
                close
            );

        };

    }, [open]);

    // ====================================
    // ADMIN SIGN OUT
    // ====================================

    const signOut = () => {

        showConfirmation({

            title: "Sign out?",

            message:
                "You will leave the admin panel.",

            confirmText: "Sign out",

            variant: "danger",

            onConfirm: () => {

                logout();

                navigate("/login", {
                    replace: true
                });

            }

        });

    };

    // ====================================
    // CURRENT PAGE TITLE
    // ====================================

    const current = links.find(
        ([, path]) =>
            path !== "/admin" &&
            (
                pathname === path ||
                pathname.startsWith(path + "/")
            )
    )?.[0] || "Dashboard";

    // ====================================
    // ADMIN LAYOUT RENDER
    // ====================================

    return (

        <div className="ar-admin-layout">

            {/* MOBILE SIDEBAR BACKDROP */}

            {open && (

                <button
                    type="button"
                    className="ar-admin-backdrop"
                    aria-label="Close navigation"
                    onClick={() => setOpen(false)}
                />

            )}

            {/* ADMIN SIDEBAR */}

            <aside
                id="admin-navigation"
                className={`ar-admin-sidebar ${
                    open ? "is-open" : ""
                }`}
            >

                {/* BRAND */}

                <Link
                    to="/admin"
                    className="ar-admin-brand"
                >

                    <span>AR</span>

                    <div>

                        AR STORE

                        <small>
                            ADMIN PANEL
                        </small>

                    </div>

                </Link>

                {/* CLOSE MOBILE MENU */}

                <button
                    type="button"
                    className="ar-admin-close"
                    aria-label="Close menu"
                    onClick={() => setOpen(false)}
                >
                    <X />
                </button>

                <p className="ar-admin-label">
                    WORKSPACE
                </p>

                {/* NAVIGATION LINKS */}

                <nav aria-label="Admin navigation">

                    {links.map(
                        ([label, path, Icon]) => (

                            <NavLink
                                key={path}
                                to={path}
                                end={path === "/admin"}
                            >

                                <Icon size={19} />

                                <span>
                                    {label}
                                </span>

                            </NavLink>

                        )
                    )}

                </nav>

                {/* SIDEBAR BOTTOM */}

                <div className="ar-admin-bottom">

                    <Link to="/">

                        <ExternalLink size={18} />

                        View Store

                    </Link>

                    <button
                        type="button"
                        onClick={signOut}
                    >

                        <LogOut size={18} />

                        Sign out

                    </button>

                </div>

            </aside>

            {/* ADMIN WORKSPACE */}

            <div className="ar-admin-workspace">

                {/* ADMIN HEADER */}

                <header className="ar-admin-header">

                    <div className="ar-admin-heading">

                        <button
                            type="button"
                            className="ar-admin-menu"
                            aria-label="Open menu"
                            aria-expanded={open}
                            aria-controls="admin-navigation"
                            onClick={() =>
                                setOpen(previous => !previous)
                            }
                        >

                            <Menu />

                        </button>

                        <div>

                            <small>
                                ADMIN WORKSPACE
                            </small>

                            <h1>
                                {current}
                            </h1>

                        </div>

                    </div>

                    {/* ADMIN PROFILE */}

                    <div className="ar-admin-user">

                        {user?.avatar ? (

                            <img
                                src={user.avatar}
                                alt=""
                            />

                        ) : (

                            <span>

                                {(user?.name || "Admin")
                                    .slice(0, 1)
                                    .toUpperCase()}

                            </span>

                        )}

                        <div>

                            <strong>
                                {user?.name || "Admin"}
                            </strong>

                            <small>
                                Administrator
                            </small>

                        </div>

                    </div>

                </header>

                {/* ADMIN PAGE CONTENT */}

                <main className="ar-admin-content">

                    <Outlet />

                </main>

            </div>

        </div>

    );

}
