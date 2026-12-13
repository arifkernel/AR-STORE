
import axios from "axios";

// ========================================
// API CONFIGURATION
// ========================================

const API_URL =
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api";

const api = axios.create({
    baseURL: API_URL,

    timeout: 30000,

    headers: {
        Accept: "application/json"
    }
});

// ========================================
// REQUEST INTERCEPTOR
// ========================================

api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem(
            "ar_store_token"
        );

        if (token) {
            config.headers.Authorization =
                `Bearer ${token}`;
        }

        return config;
    },

    (error) => {
        return Promise.reject(error);
    }
);

// ========================================
// RESPONSE INTERCEPTOR
// ========================================

api.interceptors.response.use(
    (response) => {
        return response;
    },

    (error) => {
        const status = error.response?.status;

        const requestToken =
            error.config?.headers?.Authorization;

        const currentToken = localStorage.getItem(
            "ar_store_token"
        );

        if (
            status === 401 &&
            currentToken &&
            requestToken === `Bearer ${currentToken}`
        ) {
            localStorage.removeItem("ar_store_token");
            localStorage.removeItem("ar_store_user");

            window.dispatchEvent(
                new Event("ar-store:unauthorized")
            );
        }

        return Promise.reject(error);
    }
);

// ========================================
// API ERROR MESSAGE HELPER
// ========================================

export const getErrorMessage = (error) => {
    if (error.code === "ECONNABORTED") {
        return "Request timed out. Please try again.";
    }

    if (!error.response) {
        return "Unable to connect to the server. Please check your connection.";
    }

    if (error.response.status === 429) {
        return "Too many requests. Please try again later.";
    }

    return (
        error.response.data?.message ||
        "Something went wrong. Please try again."
    );
};

export default api;
