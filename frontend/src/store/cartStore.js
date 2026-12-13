
import { create } from "zustand";

import api, {
    getErrorMessage
} from "../services/api";

import useAuthStore from "./authStore";

// ========================================
// INITIAL CART STATE
// ========================================

const initialState = {
    items: [],
    totalItems: 0,
    totalPrice: 0,
    isLoading: false,
    isUpdating: false,
    error: null
};

let cartVersion = 0;

// ========================================
// AUTHENTICATION CHECK
// ========================================

const isAuthenticated = () => {
    return useAuthStore.getState().isAuthenticated;
};

// ========================================
// FORMAT CART RESPONSE
// ========================================

const formatCart = (data) => {
    const cart = data.cart || data;

    return {
        items: Array.isArray(cart.items)
            ? cart.items
            : [],

        totalItems: Number(cart.totalItems) || 0,

        totalPrice: Number(cart.totalPrice) || 0
    };
};

// ========================================
// SHOPPING CART STORE
// ========================================

const useCartStore = create((set, get) => ({

    ...initialState,

    // ====================================
    // FETCH CUSTOMER CART
    // ====================================

    fetchCart: async () => {
        if (!isAuthenticated()) {
            get().resetCart();
            return { success: false };
        }

        if (get().isUpdating) {
            return { success: false };
        }

        const version = ++cartVersion;

        set({
            isLoading: true,
            error: null
        });

        try {
            const { data } = await api.get("/cart");

            if (version !== cartVersion) {
                return { success: false };
            }

            set({
                ...formatCart(data),
                isLoading: false,
                error: null
            });

            return {
                success: true
            };

        } catch (error) {
            const message = getErrorMessage(error);

            if (version === cartVersion) {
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
    // SHARED CART MUTATION HANDLER
    // ====================================

    mutateCart: async (request, successMessage) => {
        if (!isAuthenticated()) {
            return {
                success: false,
                requiresLogin: true,
                message: "Please log in to manage your cart"
            };
        }

        if (get().isUpdating) {
            return {
                success: false,
                message: "Please wait for the current cart update"
            };
        }

        const version = ++cartVersion;

        set({
            isUpdating: true,
            isLoading: false,
            error: null
        });

        let mutationSucceeded = false;

        try {
            const response = await request();

            mutationSucceeded = true;

            if (version !== cartVersion) {
                return { success: false };
            }

            // Fetch authoritative cart from backend
            const { data } = await api.get("/cart");

            if (version !== cartVersion) {
                return { success: false };
            }

            set({
                ...formatCart(data),
                isUpdating: false,
                error: null
            });

            return {
                success: true,
                message:
                    response.data?.message ||
                    successMessage
            };

        } catch (error) {
            const message = mutationSucceeded
                ? "Cart updated, but synchronization failed. Please refresh your cart."
                : getErrorMessage(error);

            if (version === cartVersion) {
                set({
                    isUpdating: false,
                    error: message
                });
            }

            return {
                success: mutationSucceeded,
                needsRefresh: true,
                message
            };
        }
    },

    // ====================================
    // ADD PRODUCT TO CART
    // ====================================

    addToCart: async (productId, quantity = 1) => {
        if (
            !productId ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
        ) {
            return {
                success: false,
                message: "Invalid product or quantity"
            };
        }

        return get().mutateCart(
            () => api.post("/cart", {
                productId,
                quantity
            }),

            "Product added to cart"
        );
    },

    // ====================================
    // UPDATE PRODUCT QUANTITY
    // ====================================

    updateQuantity: async (productId, quantity) => {
        if (
            !productId ||
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > 99
        ) {
            return {
                success: false,
                message: "Quantity must be between 1 and 99"
            };
        }

        return get().mutateCart(
            () => api.put(
                `/cart/${productId}`,
                { quantity }
            ),

            "Cart quantity updated"
        );
    },

    // ====================================
    // REMOVE PRODUCT FROM CART
    // ====================================

    removeFromCart: async (productId) => {
        if (!productId) {
            return {
                success: false,
                message: "Invalid product"
            };
        }

        return get().mutateCart(
            () => api.delete(`/cart/${productId}`),

            "Product removed from cart"
        );
    },

    // ====================================
    // CLEAR SHOPPING CART
    // ====================================

    clearCart: async () => {
        return get().mutateCart(
            () => api.delete("/cart"),

            "Shopping cart cleared"
        );
    },

    // ====================================
    // CHECK IF PRODUCT EXISTS IN CART
    // ====================================

    isInCart: (productId) => {
        return get().items.some(item => {
            return String(item.product?._id) ===
                String(productId);
        });
    },

    // ====================================
    // GET PRODUCT QUANTITY
    // ====================================

    getProductQuantity: (productId) => {
        const item = get().items.find(item => {
            return String(item.product?._id) ===
                String(productId);
        });

        return item?.quantity || 0;
    },

    // ====================================
    // RESET LOCAL CART STATE
    // ====================================

    resetCart: () => {
        cartVersion++;

        set({
            ...initialState,
            items: []
        });
    },

    // ====================================
    // CLEAR CART ERRORS
    // ====================================

    clearError: () => {
        set({
            error: null
        });
    }
}));

// ========================================
// RESET CART WHEN AUTH SESSION CHANGES
// ========================================

const unsubscribeAuth = useAuthStore.subscribe(
    (state, previousState) => {
        if (
            state.token !== previousState.token ||
            (
                previousState.isAuthenticated &&
                !state.isAuthenticated
            )
        ) {
            useCartStore.getState().resetCart();
        }
    }
);

// Prevent duplicate subscriptions during Vite HMR
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        unsubscribeAuth();
    });
}

export default useCartStore;
