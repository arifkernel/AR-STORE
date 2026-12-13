
import { create } from "zustand";

import api, {
    getErrorMessage
} from "../services/api";

// ========================================
// LOCAL STORAGE CONFIGURATION
// ========================================

const TOKEN_KEY = "ar_store_token";
const USER_KEY = "ar_store_user";

// ========================================
// RESTORE SAVED SESSION
// ========================================

const getSavedSession = () => {
    try {
        const token = localStorage.getItem(TOKEN_KEY);

        const savedUser = localStorage.getItem(USER_KEY);

        const user = savedUser
            ? JSON.parse(savedUser)
            : null;

        if (!token || !user || !user.id) {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);

            return {
                token: null,
                user: null
            };
        }

        return {
            token,
            user
        };

    } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);

        return {
            token: null,
            user: null
        };
    }
};

const savedSession = getSavedSession();

// ========================================
// SAVE AUTHENTICATION SESSION
// ========================================

const saveSession = (token, user) => {
    localStorage.setItem(TOKEN_KEY, token);

    localStorage.setItem(
        USER_KEY,
        JSON.stringify(user)
    );
};

// ========================================
// CLEAR AUTHENTICATION SESSION
// ========================================

const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
};

let sessionVersion = 0;

// ========================================
// AUTHENTICATION STORE
// ========================================

const useAuthStore = create((set, get) => ({
    user: savedSession.user,

    token: savedSession.token,

    isAuthenticated: Boolean(
        savedSession.token && savedSession.user
    ),

    isLoading: false,

    isInitializing: Boolean(savedSession.token),

    error: null,

    // ====================================
    // CUSTOMER REGISTRATION
    // ====================================

    register: async (userData) => {
        const version = ++sessionVersion;

        set({
            isLoading: true,
            error: null
        });

        try {
            const { data } = await api.post(
                "/auth/register",
                userData
            );

            if (version !== sessionVersion) {
                return { success: false };
            }

            if (!data.token || !data.user) {
                throw new Error("Invalid session response");
            }

            saveSession(data.token, data.user);

            set({
                user: data.user,
                token: data.token,
                isAuthenticated: true,
                isLoading: false,
                isInitializing: false,
                error: null
            });

            return {
                success: true,
                user: data.user,
                message: data.message
            };

        } catch (error) {
            const message = getErrorMessage(error);

            if (version === sessionVersion) {
                set({
                    isLoading: false,
                    error: message
                });
            }

            return {
                success: false,
                message
            };
        }
    },

    // ====================================
    // USER LOGIN
    // ====================================

    login: async (credentials) => {
        const version = ++sessionVersion;

        set({
            isLoading: true,
            error: null
        });

        try {
            const { data } = await api.post(
                "/auth/login",
                credentials
            );

            if (version !== sessionVersion) {
                return { success: false };
            }

            if (!data.token || !data.user) {
                throw new Error("Invalid session response");
            }

            saveSession(data.token, data.user);

            set({
                user: data.user,
                token: data.token,
                isAuthenticated: true,
                isLoading: false,
                isInitializing: false,
                error: null
            });

            return {
                success: true,
                user: data.user,
                message: data.message
            };

        } catch (error) {
            const message = getErrorMessage(error);

            if (version === sessionVersion) {
                set({
                    isLoading: false,
                    error: message
                });
            }

            return {
                success: false,
                message
            };
        }
    },

    // ====================================
    // USER LOGOUT
    // ====================================

    logout: () => {
        sessionVersion++;

        clearSession();

        set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            isInitializing: false,
            error: null
        });
    },

    // ====================================
    // VERIFY EXISTING SESSION
    // ====================================

    initializeAuth: async () => {
        const token = get().token;
        const version = sessionVersion;

        if (!token) {
            set({
                isInitializing: false
            });

            return;
        }

        set({
            isInitializing: true
        });

        try {
            const { data } = await api.get("/profile");

            if (
                version !== sessionVersion ||
                get().token !== token
            ) {
                return;
            }

            if (!data.user || !data.user.id) {
                throw new Error("Invalid profile response");
            }

            saveSession(token, data.user);

            set({
                user: data.user,
                isAuthenticated: true,
                isInitializing: false,
                error: null
            });

        } catch (error) {
            if (version !== sessionVersion) {
                return;
            }

            const status = error.response?.status;

            if ([401, 403, 404].includes(status)) {
                get().logout();
                return;
            }

            set({
                isInitializing: false,
                isAuthenticated: false,
                error: getErrorMessage(error)
            });
        }
    },

    // ====================================
    // UPDATE LOCAL USER INFORMATION
    // ====================================

    updateUser: (updatedUser) => {
        const currentUser = get().user;

        if (!currentUser || !get().token) {
            return;
        }

        const user = {
            ...currentUser,
            ...updatedUser
        };

        localStorage.setItem(
            USER_KEY,
            JSON.stringify(user)
        );

        set({ user });
    },

    // ====================================
    // ADMIN ROLE CHECK
    // ====================================

    isAdmin: () => {
        return (
            get().isAuthenticated &&
            get().user?.role === "admin"
        );
    },

    // ====================================
    // CLEAR AUTHENTICATION ERRORS
    // ====================================

    clearError: () => {
        set({
            error: null
        });
    }
}));

// ========================================
// HANDLE EXPIRED OR INVALID JWT
// ========================================

const handleUnauthorized = () => {
    useAuthStore.getState().logout();
};

window.addEventListener(
    "ar-store:unauthorized",
    handleUnauthorized
);

// Prevent duplicate listeners during Vite HMR
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        window.removeEventListener(
            "ar-store:unauthorized",
            handleUnauthorized
        );
    });
}

export default useAuthStore;
