
import { create } from "zustand";

// ========================================
// INITIAL UI STATE
// ========================================

const initialState = {
    isMobileMenuOpen: false,
    isCartDrawerOpen: false,
    isSearchOpen: false,
    isSidebarOpen: false,
    isPageLoading: false,
    isGlobalLoading: false,

    searchQuery: "",
    loadingMessage: "",

    confirmation: null
};

// ========================================
// GLOBAL UI STORE
// ========================================

const useUIStore = create((set, get) => ({

    ...initialState,

    // ====================================
    // MOBILE NAVIGATION MENU
    // ====================================

    openMobileMenu: () => {
        set({
            isMobileMenuOpen: true,
            isCartDrawerOpen: false,
            isSearchOpen: false
        });
    },

    closeMobileMenu: () => {
        set({
            isMobileMenuOpen: false
        });
    },

    toggleMobileMenu: () => {
        if (get().isMobileMenuOpen) {
            get().closeMobileMenu();
        } else {
            get().openMobileMenu();
        }
    },

    // ====================================
    // SHOPPING CART DRAWER
    // ====================================

    openCartDrawer: () => {
        set({
            isCartDrawerOpen: true,
            isMobileMenuOpen: false,
            isSearchOpen: false
        });
    },

    closeCartDrawer: () => {
        set({
            isCartDrawerOpen: false
        });
    },

    toggleCartDrawer: () => {
        if (get().isCartDrawerOpen) {
            get().closeCartDrawer();
        } else {
            get().openCartDrawer();
        }
    },

    // ====================================
    // SEARCH OVERLAY
    // ====================================

    openSearch: () => {
        set({
            isSearchOpen: true,
            isMobileMenuOpen: false,
            isCartDrawerOpen: false
        });
    },

    closeSearch: () => {
        set({
            isSearchOpen: false
        });
    },

    toggleSearch: () => {
        if (get().isSearchOpen) {
            get().closeSearch();
        } else {
            get().openSearch();
        }
    },

    setSearchQuery: (query) => {
        set({
            searchQuery:
                typeof query === "string"
                    ? query.slice(0, 100)
                    : ""
        });
    },

    clearSearch: () => {
        set({
            searchQuery: ""
        });
    },

    // ====================================
    // DASHBOARD SIDEBAR
    // ====================================

    openSidebar: () => {
        set({
            isSidebarOpen: true
        });
    },

    closeSidebar: () => {
        set({
            isSidebarOpen: false
        });
    },

    toggleSidebar: () => {
        set(state => ({
            isSidebarOpen: !state.isSidebarOpen
        }));
    },

    // ====================================
    // PAGE LOADING STATE
    // ====================================

    setPageLoading: (loading) => {
        set({
            isPageLoading: Boolean(loading)
        });
    },

    // ====================================
    // GLOBAL LOADING OVERLAY
    // ====================================

    showLoading: (message = "Please wait...") => {
        set({
            isGlobalLoading: true,
            loadingMessage: message
        });
    },

    hideLoading: () => {
        set({
            isGlobalLoading: false,
            loadingMessage: ""
        });
    },

    // ====================================
    // CONFIRMATION DIALOG
    // ====================================

    showConfirmation: ({
        title = "Are you sure?",
        message = "Do you want to continue?",
        confirmText = "Confirm",
        cancelText = "Cancel",
        variant = "danger",
        onConfirm
    } = {}) => {
        set({
            confirmation: {
                title,
                message,
                confirmText,
                cancelText,
                variant,
                onConfirm
            }
        });
    },

    closeConfirmation: () => {
        set({
            confirmation: null
        });
    },

    confirmAction: async () => {
        const confirmation = get().confirmation;

        if (!confirmation) {
            return;
        }

        set({
            confirmation: null
        });

        if (
            typeof confirmation.onConfirm === "function"
        ) {
            await confirmation.onConfirm();
        }
    },

    // ====================================
    // CLOSE ALL OVERLAYS
    // ====================================

    closeAllOverlays: () => {
        set({
            isMobileMenuOpen: false,
            isCartDrawerOpen: false,
            isSearchOpen: false,
            isSidebarOpen: false,
            confirmation: null
        });
    },

    // ====================================
    // RESET GLOBAL UI STATE
    // ====================================

    resetUI: () => {
        set({
            ...initialState
        });
    }
}));

export default useUIStore;
