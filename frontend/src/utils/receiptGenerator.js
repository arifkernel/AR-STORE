
// ========================================
// AR STORE — PNG ORDER RECEIPT GENERATOR
// ========================================

const COLORS = {
    background: "#08090F",
    surface: "#141420",
    elevated: "#1C172B",
    primary: "#8B5CF6",
    primaryLight: "#C4B5FD",
    accent: "#D946EF",
    text: "#F8FAFC",
    secondary: "#A1A1B5",
    muted: "#85859B",
    success: "#4ADE80",
    warning: "#FBBF24",
    danger: "#F87171",
    border: "#332943"
};

// ========================================
// PRICE FORMATTER
// ========================================

const formatPrice = value => {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);
};

// ========================================
// DATE FORMATTER
// ========================================

const formatDate = value => {

    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata"
    }).format(date);
};

// ========================================
// ROUNDED RECTANGLE
// ========================================

const roundedRect = (
    ctx,
    x,
    y,
    width,
    height,
    radius,
    fill,
    stroke = null
) => {

    ctx.beginPath();

    ctx.roundRect(
        x,
        y,
        width,
        height,
        radius
    );

    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }

    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }
};

// ========================================
// DRAW TEXT
// ========================================

const drawText = (
    ctx,
    text,
    x,
    y,
    options = {}
) => {

    const {
        size = 24,
        weight = 400,
        color = COLORS.text,
        align = "left",
        maxWidth
    } = options;

    ctx.font = `${weight} ${size}px Arial, sans-serif`;

    ctx.fillStyle = color;

    ctx.textAlign = align;

    ctx.textBaseline = "middle";

    if (maxWidth) {

        ctx.fillText(
            String(text ?? ""),
            x,
            y,
            maxWidth
        );

    } else {

        ctx.fillText(
            String(text ?? ""),
            x,
            y
        );
    }
};

// ========================================
// DRAW DIVIDER
// ========================================

const drawDivider = (ctx, x1, x2, y) => {

    ctx.beginPath();

    ctx.moveTo(x1, y);

    ctx.lineTo(x2, y);

    ctx.strokeStyle = COLORS.border;

    ctx.lineWidth = 1.5;

    ctx.stroke();
};

// ========================================
// WRAP LONG PRODUCT NAMES
// ========================================

const wrapText = (
    ctx,
    text,
    maxWidth,
    maxLines = 2
) => {

    const words = String(text || "")
        .trim()
        .split(/\s+/);

    const lines = [];

    let currentLine = "";

    words.forEach(word => {

        const nextLine = currentLine
            ? `${currentLine} ${word}`
            : word;

        if (
            ctx.measureText(nextLine).width > maxWidth &&
            currentLine
        ) {

            lines.push(currentLine);

            currentLine = word;

        } else {

            currentLine = nextLine;
        }
    });

    if (currentLine) {
        lines.push(currentLine);
    }

    const result = lines.slice(0, maxLines);

    if (lines.length > maxLines) {
        result[result.length - 1] += "…";
    }

    return result.map(line => {

        if (ctx.measureText(line).width <= maxWidth) {
            return line;
        }

        let shortened = line;

        while (
            shortened.length > 0 &&
            ctx.measureText(
                `${shortened}…`
            ).width > maxWidth
        ) {
            shortened = shortened.slice(0, -1);
        }

        return `${shortened}…`;
    });
};

// ========================================
// LOAD PRODUCT IMAGE
// ========================================

const loadImage = source => {

    return new Promise(resolve => {

        if (!source || typeof source !== "string") {
            resolve(null);
            return;
        }

        let url;

        try {

            url = new URL(
                source,
                window.location.origin
            );

            if (!["https:", "http:"].includes(url.protocol)) {
                resolve(null);
                return;
            }

        } catch {

            resolve(null);
            return;
        }

        const image = new Image();

        image.crossOrigin = "anonymous";

        let settled = false;

        const finish = result => {

            if (settled) return;

            settled = true;

            clearTimeout(timeout);

            image.onload = null;
            image.onerror = null;

            resolve(result);
        };

        const timeout = setTimeout(
            () => finish(null),
            8000
        );

        image.onload = () => finish(image);

        image.onerror = () => finish(null);

        image.src = url.href;
    });
};

// ========================================
// GET PRODUCT IMAGE URL
// ========================================

const getImageUrl = item => {

    if (typeof item.image === "string") {
        return item.image;
    }

    return (
        item.image?.url ||
        item.product?.images?.[0]?.url ||
        item.images?.[0]?.url ||
        ""
    );
};

// ========================================
// DRAW PRODUCT IMAGE
// ========================================

const drawProductImage = (
    ctx,
    image,
    x,
    y,
    size
) => {

    roundedRect(
        ctx,
        x,
        y,
        size,
        size,
        16,
        "#0D0E17",
        COLORS.border
    );

    if (!image) {

        drawText(
            ctx,
            "AR",
            x + size / 2,
            y + size / 2,
            {
                size: 32,
                weight: 700,
                color: COLORS.primaryLight,
                align: "center"
            }
        );

        return;
    }

    const padding = 12;

    const availableSize = size - padding * 2;

    const scale = Math.min(
        availableSize / image.naturalWidth,
        availableSize / image.naturalHeight
    );

    const width = image.naturalWidth * scale;

    const height = image.naturalHeight * scale;

    ctx.save();

    ctx.beginPath();

    ctx.roundRect(
        x,
        y,
        size,
        size,
        16
    );

    ctx.clip();

    ctx.drawImage(
        image,
        x + (size - width) / 2,
        y + (size - height) / 2,
        width,
        height
    );

    ctx.restore();
};

// ========================================
// DRAW INFORMATION ROW
// ========================================

const drawInfoRow = (
    ctx,
    label,
    value,
    y,
    options = {}
) => {

    drawText(ctx, label, 75, y, {
        size: 23,
        color: COLORS.secondary
    });

    drawText(ctx, value, 925, y, {
        size: 23,
        weight: 600,
        color: options.color || COLORS.text,
        align: "right",
        maxWidth: 510
    });
};

// ========================================
// CONVERT CANVAS TO PNG
// ========================================

const canvasToBlob = canvas => {

    return new Promise((resolve, reject) => {

        canvas.toBlob(blob => {

            if (!blob) {

                reject(
                    new Error(
                        "Unable to generate receipt image."
                    )
                );

                return;
            }

            resolve(blob);

        }, "image/png");
    });
};

// ========================================
// GENERATE ORDER RECEIPT
// ========================================

export const generateOrderReceipt = async order => {

    if (!order || !order._id) {

        throw new Error(
            "Valid order information is required."
        );
    }

    const items = Array.isArray(order.items)
        ? order.items
        : Array.isArray(order.orderItems)
            ? order.orderItems
            : [];

    if (items.length === 0) {

        throw new Error(
            "No purchased products found in this order."
        );
    }

    // ====================================
    // ORDER INFORMATION
    // ====================================

    const orderNumber =
        order.orderNumber || order._id;

    const customerName =
        order.shippingAddress?.fullName ||
        order.user?.name ||
        "AR STORE Customer";

    const paymentStatus =
        order.paymentStatus || "Pending";

    const orderStatus =
        order.orderStatus || "Pending";

    const paymentMethod =
        order.paymentMethod === "COD"
            ? "Cash on Delivery"
            : order.paymentMethod || "Not available";

    const calculatedSubtotal = items.reduce(
        (sum, item) => {

            return sum +
                Math.round(
                    Number(item.price || 0) * 100
                ) * Number(item.quantity || 0);

        },
        0
    ) / 100;

    const subtotal = Number(
        order.subtotal ??
        order.itemsPrice ??
        calculatedSubtotal
    );

    const shipping = Number(
        order.shippingPrice ??
        order.shippingCharge ??
        order.shippingFee ??
        order.shippingCost ??
        0
    );

    const tax = Number(
        order.taxPrice ??
        order.tax ??
        0
    );

    const total = Number(
        order.totalPrice ??
        order.totalAmount ??
        order.total ??
        subtotal + shipping + tax
    );

    // ====================================
    // CANVAS CONFIGURATION
    // ====================================

    const WIDTH = 1000;

    const PRODUCT_HEIGHT = 180;

    const HEIGHT =
        1160 + items.length * PRODUCT_HEIGHT;

    // Prevent excessive canvas allocation.

    if (HEIGHT > 16000) {

        throw new Error(
            "This order is too large for a single receipt image."
        );
    }

    const canvas = document.createElement("canvas");

    canvas.width = WIDTH;

    canvas.height = HEIGHT;

    const ctx = canvas.getContext("2d");

    if (!ctx) {

        throw new Error(
            "Canvas is not supported by this browser."
        );
    }

    // ====================================
    // LOAD PURCHASED PRODUCT IMAGES
    // ====================================

    const productImages = await Promise.all(

        items.map(item =>
            loadImage(getImageUrl(item))
        )
    );

    // ====================================
    // RECEIPT BACKGROUND
    // ====================================

    ctx.fillStyle = COLORS.background;

    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT
    );

    const glow = ctx.createRadialGradient(
        500,
        100,
        20,
        500,
        100,
        650
    );

    glow.addColorStop(
        0,
        "rgba(139, 92, 246, 0.20)"
    );

    glow.addColorStop(
        1,
        "rgba(139, 92, 246, 0)"
    );

    ctx.fillStyle = glow;

    ctx.fillRect(
        0,
        0,
        WIDTH,
        HEIGHT
    );

    roundedRect(
        ctx,
        30,
        30,
        WIDTH - 60,
        HEIGHT - 60,
        30,
        null,
        COLORS.border
    );

    // ====================================
    // TOP GRADIENT ACCENT
    // ====================================

    const gradient = ctx.createLinearGradient(
        0,
        0,
        WIDTH,
        0
    );

    gradient.addColorStop(
        0,
        COLORS.primary
    );

    gradient.addColorStop(
        1,
        COLORS.accent
    );

    roundedRect(
        ctx,
        60,
        45,
        880,
        7,
        4,
        gradient
    );

    // ====================================
    // AR STORE BRANDING
    // ====================================

    drawText(ctx, "AR STORE", 500, 115, {
        size: 62,
        weight: 700,
        color: COLORS.primaryLight,
        align: "center"
    });

    drawText(
        ctx,
        "DISCOVER. SHOP. ELEVATE.",
        500,
        170,
        {
            size: 19,
            weight: 600,
            color: COLORS.secondary,
            align: "center"
        }
    );

    drawDivider(ctx, 75, 925, 205);

    // ====================================
    // ORDER RECEIPT STATUS ICON
    // ====================================

    const cancelled = orderStatus === "Cancelled";

    const statusColor = cancelled
        ? COLORS.danger
        : COLORS.success;

    ctx.beginPath();

    ctx.arc(
        500,
        275,
        42,
        0,
        Math.PI * 2
    );

    ctx.fillStyle = cancelled
        ? "rgba(239, 68, 68, 0.10)"
        : "rgba(34, 197, 94, 0.10)";

    ctx.fill();

    ctx.strokeStyle = statusColor;

    ctx.lineWidth = 2;

    ctx.stroke();

    ctx.beginPath();

    if (cancelled) {

        ctx.moveTo(484, 259);
        ctx.lineTo(516, 291);

        ctx.moveTo(516, 259);
        ctx.lineTo(484, 291);

    } else {

        ctx.moveTo(480, 275);
        ctx.lineTo(494, 289);
        ctx.lineTo(522, 260);
    }

    ctx.strokeStyle = statusColor;

    ctx.lineWidth = 6;

    ctx.lineCap = "round";

    ctx.lineJoin = "round";

    ctx.stroke();

    drawText(
        ctx,
        cancelled ? "Order Cancelled" : "Order Receipt",
        500,
        350,
        {
            size: 42,
            weight: 700,
            align: "center"
        }
    );

    drawText(
        ctx,
        cancelled
            ? "This order has been cancelled."
            : "Thank you for shopping with AR STORE.",
        500,
        395,
        {
            size: 21,
            color: COLORS.secondary,
            align: "center"
        }
    );

    // ====================================
    // ORDER DETAILS CARD
    // ====================================

    roundedRect(
        ctx,
        55,
        435,
        890,
        205,
        18,
        COLORS.surface,
        COLORS.border
    );

    drawInfoRow(
        ctx,
        "Order ID",
        orderNumber,
        470
    );

    drawInfoRow(
        ctx,
        "Customer",
        customerName,
        515
    );

    drawInfoRow(
        ctx,
        "Order Date",
        formatDate(order.createdAt),
        560
    );

    drawInfoRow(
        ctx,
        "Order Status",
        orderStatus,
        605,
        {
            color: cancelled
                ? COLORS.danger
                : COLORS.primaryLight
        }
    );

    // ====================================
    // PURCHASED PRODUCTS
    // ====================================

    drawText(
        ctx,
        "PURCHASED PRODUCTS",
        75,
        680,
        {
            size: 22,
            weight: 700,
            color: COLORS.primaryLight
        }
    );

    let y = 710;

    items.forEach((item, index) => {

        const name =
            item.name ||
            item.product?.name ||
            "Product";

        const quantity =
            Number(item.quantity) || 0;

        const price =
            Number(item.price) || 0;

        const itemTotal =
            Math.round(price * 100) *
            quantity / 100;

        roundedRect(
            ctx,
            55,
            y,
            890,
            160,
            17,
            COLORS.surface,
            COLORS.border
        );

        drawProductImage(
            ctx,
            productImages[index],
            75,
            y + 20,
            120
        );

        ctx.font = "600 26px Arial, sans-serif";

        const nameLines = wrapText(
            ctx,
            name,
            475,
            2
        );

        nameLines.forEach((line, lineIndex) => {

            drawText(
                ctx,
                line,
                220,
                y + 36 + lineIndex * 31,
                {
                    size: 26,
                    weight: 600,
                    maxWidth: 475
                }
            );
        });

        drawText(
            ctx,
            `Quantity: ${quantity}`,
            220,
            y + 105,
            {
                size: 21,
                color: COLORS.secondary
            }
        );

        drawText(
            ctx,
            `${formatPrice(price)} / unit`,
            220,
            y + 134,
            {
                size: 19,
                color: COLORS.muted
            }
        );

        drawText(
            ctx,
            formatPrice(itemTotal),
            920,
            y + 82,
            {
                size: 28,
                weight: 700,
                align: "right",
                maxWidth: 205
            }
        );

        y += PRODUCT_HEIGHT;
    });

    // ====================================
    // PAYMENT SUMMARY
    // ====================================

    drawDivider(
        ctx,
        75,
        925,
        y + 5
    );

    drawInfoRow(
        ctx,
        "Subtotal",
        formatPrice(subtotal),
        y + 40
    );

    drawInfoRow(
        ctx,
        "Shipping",
        shipping === 0
            ? "FREE"
            : formatPrice(shipping),
        y + 82,
        {
            color: shipping === 0
                ? COLORS.success
                : COLORS.text
        }
    );

    drawInfoRow(
        ctx,
        "Tax",
        formatPrice(tax),
        y + 124
    );

    drawInfoRow(
        ctx,
        "Payment Method",
        paymentMethod,
        y + 166
    );

    drawInfoRow(
        ctx,
        "Payment Status",
        paymentStatus,
        y + 208,
        {
            color: paymentStatus === "Paid"
                ? COLORS.success
                : paymentStatus === "Failed"
                    ? COLORS.danger
                    : COLORS.warning
        }
    );

    // ====================================
    // TOTAL AMOUNT
    // ====================================

    roundedRect(
        ctx,
        55,
        y + 245,
        890,
        90,
        16,
        COLORS.elevated,
        COLORS.primary
    );

    const totalLabel = cancelled
        ? "Original Order Total"
        : paymentStatus === "Paid"
            ? "Total Paid"
            : "Total Payable";

    drawText(
        ctx,
        totalLabel,
        80,
        y + 290,
        {
            size: 26,
            weight: 600
        }
    );

    drawText(
        ctx,
        formatPrice(total),
        920,
        y + 290,
        {
            size: 38,
            weight: 700,
            color: COLORS.primaryLight,
            align: "right",
            maxWidth: 420
        }
    );

    // ====================================
    // RECEIPT FOOTER
    // ====================================

    drawText(
        ctx,
        "THANK YOU FOR CHOOSING AR STORE",
        500,
        y + 370,
        {
            size: 20,
            weight: 700,
            color: COLORS.primaryLight,
            align: "center"
        }
    );

    drawText(
        ctx,
        "Designed & Developed by Arif Rahaman",
        500,
        y + 400,
        {
            size: 17,
            color: COLORS.secondary,
            align: "center"
        }
    );

    drawText(
        ctx,
        "Order receipt • Not a tax invoice",
        500,
        y + 425,
        {
            size: 14,
            color: COLORS.muted,
            align: "center"
        }
    );

    // ====================================
    // EXPORT PNG
    // ====================================

    return await canvasToBlob(canvas);
};

// ========================================
// DOWNLOAD ORDER RECEIPT
// ========================================

export const downloadOrderReceipt = async order => {

    const blob = await generateOrderReceipt(order);

    const orderNumber = String(
        order.orderNumber || order._id
    ).replace(
        /[^a-zA-Z0-9_-]/g,
        "-"
    );

    const filename =
        `AR-STORE-Order-${orderNumber}.png`;

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = filename;

    document.body.appendChild(link);

    try {

        link.click();

    } finally {

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 30000);
    }

    return {
        success: true,
        filename
    };
};

export default downloadOrderReceipt;
