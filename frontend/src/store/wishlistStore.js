
import { create } from "zustand";

import api, {
    getErrorMessage
} from "../services/api";

import useAuthStore from "./authStore";
import useCartStore from "./cartStore";

// ========================================
// INITIAL WISHLIST STATE
// ========================================

const initialState = {
    items: [],
    totalItems: 0,
    isLoading: false,
    isUpdating: false,
    error: null
};

let wishlistVersion = 0;

// ========================================
// AUTHENTICATION CHECK
// ========================================

const isAuthenticated = () => {
    return useAuthStore.getState().isAuthenticated;
};

// ========================================
// FORMAT WISHLIST RESPONSE
// ========================================

const formatWishlist = (data) => {
    const wishlist = data.wishlist || data;

    const items = Array.isArray(wishlist.items)
        ? wishlist.items
        : [];

    return {
        items,
        totalItems: items.length
    };
};

// ========================================
// WISHLIST STORE
// ========================================

const useWishlistStore = create((set, get) => ({

    ...initialState,

    // ====================================
    // FETCH CUSTOMER WISHLIST
    // ====================================

    fetchWishlist: async () => {
        if (!isAuthenticated()) {
            get().resetWishlist();

            return {
                success: false
            };
        }

        if (get().isUpdating) {
            return {
                success: false
            };
        }

        const version = ++wishlistVersion;

        set({
            isLoading: true,
            error: null
        });

        try {
            const { data } = await api.get(
                "/wishlist"
            );

            if (version !== wishlistVersion) {
                return { success: false };
            }

            set({
                ...formatWishlist(data),
                isLoading: false,
                error: null
            });

            return {
                success: true
            };

        } catch (error) {
            const message = getErrorMessage(error);

            if (version === wishlistVersion) {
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
    // SHARED WISHLIST MUTATION HANDLER
    // ====================================

    mutateWishlist: async (
        request,
        successMessage,
        refreshCart = false
    ) => {
        if (!isAuthenticated()) {
            return {
                success: false,
                requiresLogin: true,
                message:
                    "Please log in to manage your wishlist"
            };
        }

        if (get().isUpdating) {
            return {
                success: false,
                message:
                    "Please wait for the current wishlist update"
            };
        }

        const version = ++wishlistVersion;

        const token = useAuthStore.getState().token;

        set({
            isUpdating: true,
            isLoading: false,
            error: null
        });

        let mutationSucceeded = false;

        try {
            const response = await request();

            mutationSucceeded = true;

            if (
                version !== wishlistVersion ||
                token !== useAuthStore.getState().token
            ) {
                return { success: false };
            }

            // Synchronize wishlist and cart
            const results = await Promise.allSettled([
                api.get("/wishlist"),

                refreshCart
                    ? useCartStore.getState().fetchCart()
                    : Promise.resolve({
                        success: true
                    })
            ]);

            if (
                version !== wishlistVersion ||
                token !== useAuthStore.getState().token
            ) {
                return { success: false };
            }

            const wishlistResult = results[0];
            const cartResult = results[1];

            if (wishlistResult.status === "fulfilled") {
                set(
                    formatWishlist(
                        wishlistResult.value.data
                    )
                );
            }

            const synchronizationFailed =
                wishlistResult.status === "rejected" ||
                cartResult.status === "rejected" ||
                cartResult.value?.success === false;

            const message = synchronizationFailed
                ? "Wishlist updated, but synchronization failed. Please refresh."
                : response.data?.message ||
                  successMessage;

            set({
                isUpdating: false,
                error: synchronizationFailed
                    ? message
                    : null
            });

            return {
                success: true,
                needsRefresh: synchronizationFailed,
                message
            };

        } catch (error) {
            const message = mutationSucceeded
                ? "Wishlist updated, but synchronization failed."
                : getErrorMessage(error);

            if (version === wishlistVersion) {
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
    // ADD PRODUCT TO WISHLIST
    // ====================================

    addToWishlist: async (productId) => {
        if (!productId) {
            return {
                success: false,
                message: "Invalid product"
            };
        }

        return get().mutateWishlist(
            () => api.post("/wishlist", {
                productId
            }),

            "Product added to wishlist"
        );
    },

    // ====================================
    // REMOVE PRODUCT FROM WISHLIST
    // ====================================

    removeFromWishlist: async (productId) => {
        if (!productId) {
            return {
                success: false,
                message: "Invalid product"
            };
        }

        return get().mutateWishlist(
            () => api.delete(
                `/wishlist/${productId}`
            ),

            "Product removed from wishlist"
        );
    },

    // ====================================
    // TOGGLE WISHLIST PRODUCT
    // ====================================

    toggleWishlist: async (productId) => {
        if (get().isInWishlist(productId)) {
            return get().removeFromWishlist(
                productId
            );
        }

        return get().addToWishlist(productId);
    },

    // ====================================
    // MOVE PRODUCT TO SHOPPING CART
    // ====================================

    moveToCart: async (productId, quantity = 1) => {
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

        if (useCartStore.getState().isUpdating) {
            return {
                success: false,
                message:
                    "Please wait for the current cart update"
            };
        }

        return get().mutateWishlist(
            () => api.post(
                `/wishlist/${productId}/move-to-cart`,
                { quantity }
            ),

            "Product moved to shopping cart",

            true
        );
    },

    // ====================================
    // CLEAR WISHLIST
    // ====================================

    clearWishlist: async () => {
        return get().mutateWishlist(
            () => api.delete("/wishlist"),

            "Wishlist cleared successfully"
        );
    },

    // ====================================
    // CHECK PRODUCT IN WISHLIST
    // ====================================

    isInWishlist: (productId) => {
        return get().items.some(item => {
            return String(item.product?._id) ===
                String(productId);
        });
    },

    // ====================================
    // RESET LOCAL WISHLIST STATE
    // ====================================

    resetWishlist: () => {
        wishlistVersion++;

        set({
            ...initialState,
            items: []
        });
    },

    // ====================================
    // CLEAR WISHLIST ERRORS
    // ====================================

    clearError: () => {
        set({
            error: null
        });
    }
}));

// ========================================
// RESET WISHLIST ON AUTH SESSION CHANGE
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
            useWishlistStore.getState()
                .resetWishlist();
        }
    }
);

// Prevent duplicate subscriptions during Vite HMR
if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        unsubscribeAuth();
    });
}

export default useWishlistStore;
