
import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";

import {
    ArrowRight,
    ShoppingBag,
    Sparkles
} from "lucide-react";

import Logo from "../../components/common/Logo";

import "./HomePage.css";

const HomePage = () => {

    const reduceMotion = useReducedMotion();

    return (
        <section className="ar-home-preview">

            <div className="ar-home-preview-grid" />

            <div className="ar-home-preview-glow" />

            <motion.div
                className="ar-home-preview-content"
                initial={
                    reduceMotion
                        ? false
                        : { opacity: 0, y: 25 }
                }
                animate={{
                    opacity: 1,
                    y: 0
                }}
                transition={{ duration: 0.8 }}
            >

                <Logo
                    size="xl"
                    animated={true}
                    showTagline={false}
                    linkTo={null}
                />

                <div className="ar-home-preview-badge">

                    <Sparkles size={15} />

                    THE NEXT GENERATION OF SHOPPING

                </div>

                <h1>
                    Discover. Shop.{" "}
                    <span className="gradient-text">
                        Elevate.
                    </span>
                </h1>

                <p>
                    Experience a new era of online shopping.
                    Discover premium products, innovative
                    technology and exceptional style,
                    all in one destination.
                </p>

                <div className="ar-home-preview-actions">

                    <Link
                        to="/shop"
                        className="btn btn-primary"
                    >
                        <ShoppingBag size={20} />

                        Explore Products

                        <ArrowRight size={18} />
                    </Link>

                    <Link
                        to="/categories"
                        className="btn btn-outline"
                    >
                        Browse Categories
                    </Link>

                </div>

            </motion.div>

        </section>
    );
};

export default HomePage;
