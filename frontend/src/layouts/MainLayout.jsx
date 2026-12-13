
import { Outlet } from "react-router-dom";

import Navbar from "../components/layout/Navbar";
import MobileMenu from "../components/layout/MobileMenu";
import SearchOverlay from "../components/layout/SearchOverlay";
import CartDrawer from "../components/layout/CartDrawer";
import Footer from "../components/layout/Footer";

import "./MainLayout.css";

const MainLayout = () => {
    return (
        <div className="ar-main-layout">

            <Navbar />

            <MobileMenu />

            <SearchOverlay />

            <CartDrawer />

            <main
                id="main-content"
                className="ar-main-content"
            >
                <Outlet />
            </main>

            <Footer />

        </div>
    );
};

export default MainLayout;
