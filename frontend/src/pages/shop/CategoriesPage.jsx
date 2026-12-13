
import { Link } from "react-router-dom";

import {
    motion,
    useReducedMotion
} from "framer-motion";

import {
    Headphones,
    Smartphone,
    Gamepad2,
    Watch,
    Laptop,
    Keyboard,
    ArrowUpRight,
    LayoutGrid,
    Sparkles,
    ShoppingBag
} from "lucide-react";

import "./CategoriesPage.css";

// ========================================
// PRODUCT CATEGORIES
// ========================================

const categories = [
    {
        id: 1,
        name: "Headphones",
        description:
            "Experience immersive sound and premium audio.",
        image: "/images/hero/headphones.webp",
        icon: Headphones,
        color: "#8b5cf6"
    },
    {
        id: 2,
        name: "Smartphones",
        description:
            "Discover powerful performance and innovation.",
        image: "/images/hero/iphone.png",
        icon: Smartphone,
        color: "#a78bfa"
    },
    {
        id: 3,
        name: "Gaming Consoles",
        description:
            "Unlock the next generation of gaming.",
        image: "/images/hero/ps5.png",
        icon: Gamepad2,
        color: "#d946ef"
    },
    {
        id: 4,
        name: "Smartwatches",
        description:
            "Stay connected and live smarter.",
        image: "/images/hero/smartwatch.webp",
        icon: Watch,
        color: "#38bdf8"
    },
    {
        id: 5,
        name: "Laptops",
        description:
            "Power your creativity and productivity.",
        image: null,
        icon: Laptop,
        color: "#818cf8"
    },
    {
        id: 6,
        name: "Accessories",
        description:
            "Upgrade your everyday technology.",
        image: null,
        icon: Keyboard,
        color: "#c084fc"
    }
];

// ========================================
// CATEGORY CARD
// ========================================

const CategoryCard = ({
    category,
    index,
    reduceMotion
}) => {

    const Icon = category.icon;

    return (
        <motion.div
            className="ar-category-card-wrapper"
            initial={
                reduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 30
                    }
            }
            animate={{
                opacity: 1,
                y: 0
            }}
            transition={{
                duration: 0.45,
                delay: reduceMotion ? 0 : index * 0.08
            }}
        >

            <Link
                to={`/shop?category=${encodeURIComponent(
                    category.name
                )}`}
                className="ar-category-card"
                style={{
                    "--category-color": category.color
                }}
            >

                {/* BACKGROUND EFFECTS */}

                <div className="ar-category-glow" />

                <div className="ar-category-orbit" />

                {/* CATEGORY HEADER */}

                <div className="ar-category-card-top">

                    <div className="ar-category-icon">

                        <Icon size={23} />

                    </div>

                    <div className="ar-category-arrow">

                        <ArrowUpRight size={20} />

                    </div>

                </div>

                {/* CATEGORY IMAGE */}

                <div className="ar-category-image">

                    {category.image ? (

                        <img
                            src={category.image}
                            alt={category.name}
                            loading="lazy"
                        />

                    ) : (

                        <div className="ar-category-fallback">

                            <Icon
                                size={110}
                                strokeWidth={1}
                            />

                        </div>

                    )}

                </div>

                {/* CATEGORY CONTENT */}

                <div className="ar-category-content">

                    <span className="ar-category-label">

                        PREMIUM COLLECTION

                    </span>

                    <h2>{category.name}</h2>

                    <p>{category.description}</p>

                    <div className="ar-category-explore">

                        Explore Collection

                        <ArrowUpRight size={16} />

                    </div>

                </div>

            </Link>

        </motion.div>
    );
};

// ========================================
// CATEGORIES PAGE
// ========================================

const CategoriesPage = () => {

    const reduceMotion = useReducedMotion();

    return (
        <div className="ar-categories-page">

            {/* BACKGROUND DECORATION */}

            <div className="ar-categories-background" />

            <div className="container">

                {/* PAGE HEADER */}

                <motion.div
                    className="ar-categories-header"
                    initial={
                        reduceMotion
                            ? false
                            : {
                                opacity: 0,
                                y: 20
                            }
                    }
                    animate={{
                        opacity: 1,
                        y: 0
                    }}
                    transition={{ duration: 0.5 }}
                >

                    <div className="ar-categories-badge">

                        <Sparkles size={16} />

                        DISCOVER YOUR WORLD

                    </div>

                    <h1>

                        Shop by{" "}

                        <span className="gradient-text">

                            Category

                        </span>

                    </h1>

                    <p>

                        Explore our curated collections
                        of premium technology, gaming
                        essentials and everyday innovations.

                    </p>

                    <div className="ar-categories-summary">

                        <LayoutGrid size={17} />

                        {categories.length} Categories

                    </div>

                </motion.div>

                {/* CATEGORY GRID */}

                <div className="ar-categories-grid">

                    {categories.map((category, index) => (

                        <CategoryCard
                            key={category.id}
                            category={category}
                            index={index}
                            reduceMotion={reduceMotion}
                        />

                    ))}

                </div>

                {/* EXPLORE ALL PRODUCTS */}

                <motion.div
                    className="ar-categories-bottom"
                    initial={
                        reduceMotion
                            ? false
                            : { opacity: 0 }
                    }
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                >

                    <div className="ar-categories-bottom-icon">

                        <ShoppingBag size={32} />

                    </div>

                    <h2>

                        Discover Something{" "}

                        <span className="gradient-text">

                            Extraordinary.

                        </span>

                    </h2>

                    <p>

                        Explore our entire collection
                        and find your next favorite product.

                    </p>

                    <Link
                        to="/shop#products"
                        className="btn btn-primary"
                    >

                        <ShoppingBag size={18} />

                        Explore All Products

                        <ArrowUpRight size={18} />

                    </Link>

                </motion.div>

            </div>

        </div>
    );
};

export default CategoriesPage;
